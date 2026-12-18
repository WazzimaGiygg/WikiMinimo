import {
  getRiskLevelFromScore,
  type AccountComparisonResult,
  type SockpuppetRiskLevel,
} from './sockpuppetCheck';
import type {
  AccountCheckRecord,
  SockpuppetCaseRecord,
  SockpuppetVerdict,
  UserBlockRecord,
  WikiRoleRecord,
} from '../types/wiki';

export type SockpuppetFsItemKind = 'folder' | 'file';

export interface SockpuppetFileClassification {
  kind: SockpuppetFsItemKind;
  typeLabel: 'Pasta' | 'Arquivo';
  mimeType: 'inode/directory' | 'text/plain';
  extension: string;
}

export type SockpuppetEvaluationStatusKey =
  | SockpuppetVerdict
  | 'triaging'
  | 'monitored';

export interface UserEvaluationLink {
  id: string;
  otherUid: string;
  otherName: string;
  score: number;
  riskLevel: SockpuppetRiskLevel;
  statusKey: SockpuppetEvaluationStatusKey;
  statusLabel: string;
  roleInEvaluation: 'principal' | 'verificada' | 'par';
  pair: AccountComparisonResult | null;
  existingCase: SockpuppetCaseRecord | null;
}

export interface SockpuppetFsItem {
  id: string;
  name: string;
  displayName: string;
  subtitle: string;
  path: string;
  parentPath: string;
  kind: SockpuppetFsItemKind;
  classification: SockpuppetFileClassification;
  uid?: string;
  roleRecord?: WikiRoleRecord | null;
  accountCheck?: AccountCheckRecord | null;
  activeBlock?: UserBlockRecord | null;
  maxScore: number;
  riskLevel: SockpuppetRiskLevel;
  statusKey: SockpuppetEvaluationStatusKey;
  statusLabel: string;
  links: UserEvaluationLink[];
  sizeBytes: number;
}

export interface SockpuppetFolderListing {
  path: string;
  folderName: string;
  description: string;
  items: SockpuppetFsItem[];
}

export const SOCKPUPPET_EVALUATED_PATH = '/em-avaliacao';
export const SOCKPUPPET_CONFIRMED_PATH = '/confirmadas';
export const SOCKPUPPET_INVESTIGATING_PATH = '/em-investigacao';
export const SOCKPUPPET_TRIAGE_PATH = '/triagem-automatica';
export const SOCKPUPPET_CLOSED_PATH = '/encerradas';
export const SOCKPUPPET_ALL_ACCOUNTS_PATH = '/todas-as-contas';

export interface SockpuppetFolderDef {
  id: string;
  name: string;
  path: string;
  subtitle: string;
}

export const SOCKPUPPET_FOLDERS: SockpuppetFolderDef[] = [
  {
    id: 'dir-em-avaliacao',
    name: 'em-avaliacao',
    path: SOCKPUPPET_EVALUATED_PATH,
    subtitle: 'Todos os usuários avaliados como contas fantoches',
  },
  {
    id: 'dir-confirmadas',
    name: 'confirmadas',
    path: SOCKPUPPET_CONFIRMED_PATH,
    subtitle: 'Usuários com conta fantoche confirmada',
  },
  {
    id: 'dir-em-investigacao',
    name: 'em-investigacao',
    path: SOCKPUPPET_INVESTIGATING_PATH,
    subtitle: 'Usuários em investigação administrativa',
  },
  {
    id: 'dir-triagem-automatica',
    name: 'triagem-automatica',
    path: SOCKPUPPET_TRIAGE_PATH,
    subtitle: 'Usuários sinalizados na triagem automática',
  },
  {
    id: 'dir-encerradas',
    name: 'encerradas',
    path: SOCKPUPPET_CLOSED_PATH,
    subtitle: 'Usuários com avaliação inconclusiva ou sem relação',
  },
  {
    id: 'dir-todas-as-contas',
    name: 'todas-as-contas',
    path: SOCKPUPPET_ALL_ACCOUNTS_PATH,
    subtitle: 'Todas as contas registradas disponíveis para comparação',
  },
];

const STATUS_LABELS: Record<SockpuppetEvaluationStatusKey, string> = {
  confirmed: 'Confirmada (fantoche)',
  investigating: 'Em investigação',
  inconclusive: 'Inconclusiva',
  unrelated: 'Sem relação',
  triaging: 'Em triagem automática',
  monitored: 'Conta monitorada',
};

const STATUS_PRIORITY: Record<SockpuppetEvaluationStatusKey, number> = {
  confirmed: 6,
  investigating: 5,
  triaging: 4,
  inconclusive: 3,
  unrelated: 2,
  monitored: 1,
};

export function classifySockpuppetUserAsFile(): SockpuppetFileClassification {
  return {
    kind: 'file',
    typeLabel: 'Arquivo',
    mimeType: 'text/plain',
    extension: '.arq',
  };
}

export function classifySockpuppetFolder(): SockpuppetFileClassification {
  return {
    kind: 'folder',
    typeLabel: 'Pasta',
    mimeType: 'inode/directory',
    extension: '',
  };
}

export function normalizeSockpuppetExplorerPath(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/\/+$/, '')
    .toLowerCase();

  if (!cleaned || cleaned === '/') return '/';
  const normalized = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;

  for (const folder of SOCKPUPPET_FOLDERS) {
    if (normalized === folder.path) {
      return folder.path;
    }
  }
  return SOCKPUPPET_EVALUATED_PATH;
}

export function getSockpuppetExplorerParentPath(path: string): string {
  const norm = normalizeSockpuppetExplorerPath(path);
  if (norm === '/') return '/';
  return '/';
}

function toSafeUserFilename(displayName: string, uid: string): string {
  const slug = displayName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const base = slug || `usuario_${uid.slice(0, 6)}`;
  return `${base}.arq`;
}

export interface BuildSockpuppetBrowserParams {
  accountOptions: WikiRoleRecord[];
  rolesByUid: Map<string, WikiRoleRecord>;
  checksByUid: Map<string, AccountCheckRecord>;
  blocksByUid: Map<string, UserBlockRecord>;
  suspiciousPairs: AccountComparisonResult[];
  sockpuppetCases: SockpuppetCaseRecord[];
}

interface AggregatedUserEval {
  uid: string;
  displayName: string;
  maxScore: number;
  statusKey: SockpuppetEvaluationStatusKey;
  inAutoTriage: boolean;
  links: UserEvaluationLink[];
}

export function listSockpuppetExplorerFolder(
  rawPath: string,
  params: BuildSockpuppetBrowserParams
): SockpuppetFolderListing {
  const path = normalizeSockpuppetExplorerPath(rawPath);
  const {
    accountOptions,
    rolesByUid,
    checksByUid,
    blocksByUid,
    suspiciousPairs,
    sockpuppetCases,
  } = params;

  const evalMap = new Map<string, AggregatedUserEval>();

  const ensureUser = (uid: string, fallbackName?: string): AggregatedUserEval => {
    const existing = evalMap.get(uid);
    if (existing) return existing;
    const role = rolesByUid.get(uid) ?? null;
    const check = checksByUid.get(uid) ?? null;
    const displayName =
      role?.displayName || check?.displayName || fallbackName || uid.slice(0, 12);
    const created: AggregatedUserEval = {
      uid,
      displayName,
      maxScore: 0,
      statusKey: 'monitored',
      inAutoTriage: false,
      links: [],
    };
    evalMap.set(uid, created);
    return created;
  };

  const applyStatus = (
    entry: AggregatedUserEval,
    nextStatus: SockpuppetEvaluationStatusKey,
    score: number
  ) => {
    if (score > entry.maxScore) {
      entry.maxScore = score;
    }
    if (STATUS_PRIORITY[nextStatus] > STATUS_PRIORITY[entry.statusKey]) {
      entry.statusKey = nextStatus;
    }
  };

  const pairByEdgeKey = new Map<string, AccountComparisonResult>();
  for (const pair of suspiciousPairs) {
    pairByEdgeKey.set(`${pair.uidA}__${pair.uidB}`, pair);
    pairByEdgeKey.set(`${pair.uidB}__${pair.uidA}`, pair);

    const statusKey: SockpuppetEvaluationStatusKey = pair.existingCase
      ? pair.existingCase.verdict
      : 'triaging';

    const entryA = ensureUser(pair.uidA, pair.nameA);
    entryA.inAutoTriage = true;
    applyStatus(entryA, statusKey, pair.score);
    entryA.links.push({
      id: `pair-${pair.uidA}-${pair.uidB}`,
      otherUid: pair.uidB,
      otherName: pair.nameB,
      score: pair.score,
      riskLevel: pair.riskLevel,
      statusKey,
      statusLabel: STATUS_LABELS[statusKey],
      roleInEvaluation: 'par',
      pair,
      existingCase: pair.existingCase,
    });

    const entryB = ensureUser(pair.uidB, pair.nameB);
    entryB.inAutoTriage = true;
    applyStatus(entryB, statusKey, pair.score);
    entryB.links.push({
      id: `pair-${pair.uidB}-${pair.uidA}`,
      otherUid: pair.uidA,
      otherName: pair.nameA,
      score: pair.score,
      riskLevel: pair.riskLevel,
      statusKey,
      statusLabel: STATUS_LABELS[statusKey],
      roleInEvaluation: 'par',
      pair,
      existingCase: pair.existingCase,
    });
  }

  for (const c of sockpuppetCases) {
    const pairMatch = pairByEdgeKey.get(`${c.primaryUid}__${c.suspectedUid}`) ?? null;
    const score = Math.max(c.confidenceScore, pairMatch?.score ?? 0);
    const riskLevel = getRiskLevelFromScore(score);

    const primaryEntry = ensureUser(c.primaryUid, c.primaryName);
    applyStatus(primaryEntry, c.verdict, score);
    const existingPrimaryLink = primaryEntry.links.find(
      (l) => l.otherUid === c.suspectedUid
    );
    if (existingPrimaryLink) {
      existingPrimaryLink.existingCase = c;
      existingPrimaryLink.statusKey = c.verdict;
      existingPrimaryLink.statusLabel = STATUS_LABELS[c.verdict];
      existingPrimaryLink.roleInEvaluation = 'principal';
      existingPrimaryLink.score = score;
      existingPrimaryLink.riskLevel = riskLevel;
    } else {
      primaryEntry.links.push({
        id: `case-${c.caseId}-${c.primaryUid}`,
        otherUid: c.suspectedUid,
        otherName: c.suspectedName,
        score,
        riskLevel,
        statusKey: c.verdict,
        statusLabel: STATUS_LABELS[c.verdict],
        roleInEvaluation: 'principal',
        pair: pairMatch,
        existingCase: c,
      });
    }

    const suspectedEntry = ensureUser(c.suspectedUid, c.suspectedName);
    applyStatus(suspectedEntry, c.verdict, score);
    const existingSuspectedLink = suspectedEntry.links.find(
      (l) => l.otherUid === c.primaryUid
    );
    if (existingSuspectedLink) {
      existingSuspectedLink.existingCase = c;
      existingSuspectedLink.statusKey = c.verdict;
      existingSuspectedLink.statusLabel = STATUS_LABELS[c.verdict];
      existingSuspectedLink.roleInEvaluation = 'verificada';
      existingSuspectedLink.score = score;
      existingSuspectedLink.riskLevel = riskLevel;
    } else {
      suspectedEntry.links.push({
        id: `case-${c.caseId}-${c.suspectedUid}`,
        otherUid: c.primaryUid,
        otherName: c.primaryName,
        score,
        riskLevel,
        statusKey: c.verdict,
        statusLabel: STATUS_LABELS[c.verdict],
        roleInEvaluation: 'verificada',
        pair: pairMatch,
        existingCase: c,
      });
    }
  }

  const allEvaluatedEntries = Array.from(evalMap.values());

  const makeUserFileItem = (
    entry: AggregatedUserEval,
    folderPath: string
  ): SockpuppetFsItem => {
    const fileClass = classifySockpuppetUserAsFile();
    const roleRecord = rolesByUid.get(entry.uid) ?? null;
    const accountCheck = checksByUid.get(entry.uid) ?? null;
    const activeBlock = blocksByUid.get(entry.uid) ?? null;
    const sortedLinks = [...entry.links].sort((a, b) => b.score - a.score);
    const filename = toSafeUserFilename(entry.displayName, entry.uid);

    const peersSummary =
      sortedLinks.length > 0
        ? `Relacionado a ${sortedLinks
            .slice(0, 2)
            .map((l) => `${l.otherName} (${l.score}%)`)
            .join(', ')}${sortedLinks.length > 2 ? ` +${sortedLinks.length - 2}` : ''}`
        : `Conta registrada · ${roleRecord?.role ?? 'editor'}`;

    const serializedSize = JSON.stringify({
      uid: entry.uid,
      displayName: entry.displayName,
      role: roleRecord?.role ?? 'editor',
      status: entry.statusKey,
      maxScore: entry.maxScore,
      deviceHash: accountCheck?.deviceTokenHash ?? null,
      envHash: accountCheck?.environmentHash ?? null,
      links: sortedLinks.map((l) => ({
        other: l.otherUid,
        score: l.score,
        verdict: l.statusKey,
      })),
    }).length;

    return {
      id: `user-${entry.uid}`,
      name: filename,
      displayName: entry.displayName,
      subtitle: peersSummary,
      path: `${folderPath}/${filename}`,
      parentPath: folderPath,
      kind: 'file',
      classification: fileClass,
      uid: entry.uid,
      roleRecord,
      accountCheck,
      activeBlock,
      maxScore: entry.maxScore,
      riskLevel: getRiskLevelFromScore(entry.maxScore),
      statusKey: entry.statusKey,
      statusLabel: STATUS_LABELS[entry.statusKey],
      links: sortedLinks,
      sizeBytes: Math.max(128, serializedSize),
    };
  };

  if (path === '/') {
    const folderClass = classifySockpuppetFolder();
    const countForFolder = (folderPath: string): number => {
      if (folderPath === SOCKPUPPET_EVALUATED_PATH) return allEvaluatedEntries.length;
      if (folderPath === SOCKPUPPET_CONFIRMED_PATH) {
        return allEvaluatedEntries.filter((e) =>
          e.links.some((l) => l.statusKey === 'confirmed')
        ).length;
      }
      if (folderPath === SOCKPUPPET_INVESTIGATING_PATH) {
        return allEvaluatedEntries.filter((e) =>
          e.links.some((l) => l.statusKey === 'investigating')
        ).length;
      }
      if (folderPath === SOCKPUPPET_TRIAGE_PATH) {
        return allEvaluatedEntries.filter((e) => e.inAutoTriage).length;
      }
      if (folderPath === SOCKPUPPET_CLOSED_PATH) {
        return allEvaluatedEntries.filter((e) =>
          e.links.some(
            (l) => l.statusKey === 'inconclusive' || l.statusKey === 'unrelated'
          )
        ).length;
      }
      return accountOptions.length;
    };

    return {
      path: '/',
      folderName: 'Sistema de Verificação de Contas',
      description:
        'Diretório raiz do navegador de arquivos de contas avaliadas como possíveis fantoches.',
      items: SOCKPUPPET_FOLDERS.map((folder) => ({
        id: folder.id,
        name: folder.name,
        displayName: folder.name,
        subtitle: `${folder.subtitle} (${countForFolder(folder.path)})`,
        path: folder.path,
        parentPath: '/',
        kind: 'folder',
        classification: folderClass,
        maxScore: 0,
        riskLevel: 'baixo',
        statusKey: 'monitored',
        statusLabel: 'Pasta do sistema',
        links: [],
        sizeBytes: 0,
      })),
    };
  }

  let selectedEntries: AggregatedUserEval[] = [];
  let folderName = 'em-avaliacao';
  let description =
    'Todos os usuários em triagem automática ou com registro de avaliação de contas fantoches, classificados como Arquivo.';

  if (path === SOCKPUPPET_EVALUATED_PATH) {
    selectedEntries = allEvaluatedEntries;
  } else if (path === SOCKPUPPET_CONFIRMED_PATH) {
    folderName = 'confirmadas';
    description =
      'Usuários com confirmação formal de conta fantoche, classificados como Arquivo.';
    selectedEntries = allEvaluatedEntries.filter((e) =>
      e.links.some((l) => l.statusKey === 'confirmed')
    );
  } else if (path === SOCKPUPPET_INVESTIGATING_PATH) {
    folderName = 'em-investigacao';
    description =
      'Usuários atualmente em investigação pela administração, classificados como Arquivo.';
    selectedEntries = allEvaluatedEntries.filter((e) =>
      e.links.some((l) => l.statusKey === 'investigating')
    );
  } else if (path === SOCKPUPPET_TRIAGE_PATH) {
    folderName = 'triagem-automatica';
    description =
      'Usuários com indícios automáticos de coincidência técnica ou editorial, classificados como Arquivo.';
    selectedEntries = allEvaluatedEntries.filter((e) => e.inAutoTriage);
  } else if (path === SOCKPUPPET_CLOSED_PATH) {
    folderName = 'encerradas';
    description =
      'Usuários com avaliações inconclusivas ou sem relação confirmada, classificados como Arquivo.';
    selectedEntries = allEvaluatedEntries.filter((e) =>
      e.links.some(
        (l) => l.statusKey === 'inconclusive' || l.statusKey === 'unrelated'
      )
    );
  } else if (path === SOCKPUPPET_ALL_ACCOUNTS_PATH) {
    folderName = 'todas-as-contas';
    description =
      'Todas as contas registradas no MinimoWiki, classificadas como Arquivo para seleção direta no comparador.';
    selectedEntries = accountOptions.map((opt) => {
      const existing = evalMap.get(opt.uid);
      if (existing) return existing;
      return {
        uid: opt.uid,
        displayName: opt.displayName,
        maxScore: 0,
        statusKey: 'monitored',
        inAutoTriage: false,
        links: [],
      };
    });
  }

  return {
    path,
    folderName,
    description,
    items: selectedEntries.map((entry) => makeUserFileItem(entry, path)),
  };
}
