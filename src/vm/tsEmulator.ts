import { evaluateWaybackProtection } from '../lib/archiveGuard';

export interface MwmlNode {
  tag: string;
  attributes: Record<string, string>;
  children: MwmlNode[];
}

export interface TsEmulatorContract {
  hostTag: string;
  mountRole: string;
  isolation: string;
  obfuscateDom: boolean;
  antiTrackerGate: boolean;
}

export interface TsBootResult {
  mountElement: HTMLElement;
  contract: TsEmulatorContract;
  enums: Record<string, Record<string, string>>;
  cleanup: () => void;
}

const MWML_NAMESPACE = 'urn:minimowiki:ts-emulator:v1';

function parseMwmlXml(rawXml: string): MwmlNode {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawXml.trim(), 'application/xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) {
    throw new Error('Falha ao interpretar código MWML não-HTML.');
  }

  const root = doc.documentElement;
  if (!root || root.tagName.toLowerCase() === 'html') {
    throw new Error('Especificação MWML inválida: HTML padrão não permitido.');
  }

  const mapElement = (el: Element): MwmlNode => {
    const tag = el.tagName;
    if (!tag.startsWith('mwml:')) {
      throw new Error(`Tag não autorizada no emulador MWML: ${tag}`);
    }
    const attributes: Record<string, string> = {};
    for (let i = 0; i < el.attributes.length; i += 1) {
      const attr = el.attributes[i];
      attributes[attr.name] = attr.value;
    }
    const children: MwmlNode[] = [];
    for (let i = 0; i < el.children.length; i += 1) {
      children.push(mapElement(el.children[i]));
    }
    return { tag, attributes, children };
  };

  return mapElement(root);
}

function decodeXorHex(hexPayload: string, hexKey: string): string {
  const cleanPayload = hexPayload.trim();
  const cleanKey = hexKey.trim();
  if (
    cleanPayload.length % 2 !== 0 ||
    cleanKey.length < 2 ||
    cleanKey.length % 2 !== 0
  ) {
    return '';
  }

  const keyBytes: number[] = [];
  for (let i = 0; i < cleanKey.length; i += 2) {
    keyBytes.push(parseInt(cleanKey.slice(i, i + 2), 16));
  }

  let decoded = '';
  for (let i = 0; i < cleanPayload.length; i += 2) {
    const byteVal = parseInt(cleanPayload.slice(i, i + 2), 16);
    const keyByte = keyBytes[(i / 2) % keyBytes.length];
    decoded += String.fromCharCode(byteVal ^ keyByte);
  }
  return decoded;
}

function validateContractAgainstMwmlInterface(
  interfaceNode: MwmlNode | undefined,
  contract: Record<string, unknown>,
  enums: Record<string, Record<string, string>>
): TsEmulatorContract {
  if (!interfaceNode) {
    throw new Error('Contrato TypeScript emulado ausente no código MWML.');
  }

  for (const fieldNode of interfaceNode.children) {
    if (fieldNode.tag !== 'mwml:field') continue;
    const name = fieldNode.attributes.name;
    const typeSpec = fieldNode.attributes.type || 'string';
    const required = fieldNode.attributes.required === 'true';
    const val = contract[name];

    if (required && (val === undefined || val === null || val === '')) {
      throw new Error(`Campo obrigatório ausente no contrato emulado: ${name}`);
    }

    if (typeSpec === 'string' && typeof val !== 'string') {
      throw new Error(`Tipo incompatível para ${name}: esperado string`);
    }
    if (typeSpec === 'boolean' && typeof val !== 'boolean') {
      throw new Error(`Tipo incompatível para ${name}: esperado boolean`);
    }
    if (typeSpec !== 'string' && typeSpec !== 'boolean') {
      const enumDef = enums[typeSpec];
      if (!enumDef || typeof val !== 'string' || !(val in enumDef)) {
        throw new Error(`Valor fora do enum ${typeSpec} para ${name}`);
      }
    }
  }

  return contract as unknown as TsEmulatorContract;
}

function syncHeadStylesIntoShadowRoot(shadowRoot: ShadowRoot): () => void {
  const styleBucket = document.createElement('div');
  styleBucket.setAttribute('data-mw-style-mirror', 'true');
  shadowRoot.appendChild(styleBucket);

  const rebuildStyles = () => {
    const fragment = document.createDocumentFragment();

    // Base host layout ensuring full-height editorial presentation inside closed Shadow DOM
    const hostReset = document.createElement('style');
    hostReset.textContent =
      ':host { display: block; min-height: 100vh; background-color: #ffffff; color: #202122; }';
    fragment.appendChild(hostReset);

    const headNodes = document.head.querySelectorAll(
      'style, link[rel="stylesheet"]'
    );
    headNodes.forEach((node) => {
      if (node.tagName === 'STYLE') {
        const cloned = document.createElement('style');
        const rawCss = node.textContent || '';
        // Ensure any :root CSS variables also bind to :host inside the closed ShadowRoot
        cloned.textContent = rawCss.replace(/(^|[},\s]):root\b/g, '$1:root,:host');
        fragment.appendChild(cloned);
      } else if (node.tagName === 'LINK') {
        const href = node.getAttribute('href') || '';
        // External Google Fonts @font-face rules in document.head cascade globally;
        // mirror local/bundled CSS stylesheets directly into the closed ShadowRoot.
        if (href && !/^https:\/\/fonts\.googleapis\.com/i.test(href)) {
          const clonedLink = document.createElement('link');
          clonedLink.rel = 'stylesheet';
          clonedLink.href = href;
          const crossOrigin = node.getAttribute('crossorigin');
          if (crossOrigin !== null) {
            clonedLink.setAttribute('crossorigin', crossOrigin);
          }
          fragment.appendChild(clonedLink);
        }
      }
    });

    styleBucket.replaceChildren(fragment);
  };

  rebuildStyles();

  const observer = new MutationObserver(() => {
    rebuildStyles();
  });
  observer.observe(document.head, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  return () => observer.disconnect();
}

async function resolveMwmlSource(): Promise<string> {
  const inlineSpec = document.getElementById('mw-vm-spec');
  if (inlineSpec && inlineSpec.textContent && inlineSpec.textContent.trim()) {
    return inlineSpec.textContent;
  }

  const res = await fetch('/mw-vm/app.mwml', {
    method: 'GET',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('Não foi possível carregar a especificação MWML.');
  }
  return await res.text();
}

export async function bootTypeScriptEmulator(): Promise<TsBootResult> {
  const rawMwml = await resolveMwmlSource();
  const ast = parseMwmlXml(rawMwml);

  if (ast.attributes['xmlns:mwml'] !== MWML_NAMESPACE) {
    throw new Error('Namespace MWML não reconhecido.');
  }

  // 1. Register emulated TypeScript enums from <mwml:enum>
  const enums: Record<string, Record<string, string>> = {};
  for (const node of ast.children) {
    if (node.tag === 'mwml:enum' && node.attributes.id) {
      const members = (node.attributes.tokens || '')
        .split('|')
        .map((t) => t.trim())
        .filter(Boolean);
      const map: Record<string, string> = {};
      for (const member of members) {
        map[member] = member;
      }
      enums[node.attributes.id] = Object.freeze(map);
    }
  }

  // 2. Decode obfuscated symbols via <mwml:pipe codec="xor-hex-v1">
  const tokens: Record<string, string> = {};
  for (const node of ast.children) {
    if (node.tag === 'mwml:pipe' && node.attributes.codec === 'xor-hex-v1') {
      const hexKey = node.attributes.key || '';
      for (const child of node.children) {
        if (child.tag === 'mwml:token' && child.attributes.name) {
          tokens[child.attributes.name] = decodeXorHex(
            child.attributes.value || '',
            hexKey
          );
        }
      }
    }
  }

  const mountNode = ast.children.find((n) => n.tag === 'mwml:mount');
  const guardNode = ast.children.find((n) => n.tag === 'mwml:guard');
  const interfaceNode = ast.children.find(
    (n) => n.tag === 'mwml:interface' && n.attributes.id === 'TsEmulatorContract'
  );

  // 3. Validate simulated TypeScript contract
  const hostTag = tokens[mountNode?.attributes.targetToken || 'hostTag'] || 'mw-portal';
  const mountRole = tokens[mountNode?.attributes.slotToken || 'mountRole'] || 'mw-viewport';
  const isolation = mountNode?.attributes.isolation || 'CLOSED_SHADOW';
  const obfuscateDom = mountNode?.attributes.obfuscateDom === 'true';
  const antiTrackerGate = guardNode?.attributes.strict === 'true';

  const contract = validateContractAgainstMwmlInterface(
    interfaceNode,
    {
      hostTag,
      mountRole,
      isolation,
      obfuscateDom,
      antiTrackerGate,
    },
    enums
  );

  // 4. Locate or create non-HTML custom host element
  let hostEl = document.body.querySelector(contract.hostTag) as HTMLElement | null;
  if (!hostEl) {
    hostEl = document.createElement(contract.hostTag);
    document.body.prepend(hostEl);
  }

  // Ensure zero readable light-DOM HTML remains exposed on the host element
  hostEl.replaceChildren();
  hostEl.setAttribute('data-ts-emulated', 'active');
  document.documentElement.setAttribute('data-mw-obfuscated', 'ts-emu');

  // Attach closed Shadow DOM so crawlers/DOM scrapers cannot query UI HTML
  const shadowRoot = hostEl.attachShadow({ mode: 'closed' });
  const stopCssSync = syncHeadStylesIntoShadowRoot(shadowRoot);

  // 5. Execute anti-tracker/archive gate inside isolated TypeScript VM before mounting UI
  if (contract.antiTrackerGate) {
    const protection = evaluateWaybackProtection();
    if (!protection.allowed) {
      const blockedBox = document.createElement('section');
      blockedBox.className = 'min-h-screen flex items-center justify-center p-6 bg-white';
      const card = document.createElement('div');
      card.className = 'max-w-lg w-full border border-[#BA0000]/40 bg-[#FEE7E6] p-6 text-[#8B0000]';
      const title = document.createElement('h1');
      title.className = 'font-serif text-xl mb-2';
      title.textContent = protection.reason || 'Access denied.';
      card.appendChild(title);
      blockedBox.appendChild(card);
      shadowRoot.appendChild(blockedBox);
      throw new Error(protection.reason || 'Access denied by TypeScript Emulator gate.');
    }
  }

  const mountElement = document.createElement('div');
  mountElement.setAttribute('data-mw-slot', contract.mountRole);
  shadowRoot.appendChild(mountElement);

  return {
    mountElement,
    contract,
    enums,
    cleanup: stopCssSync,
  };
}
