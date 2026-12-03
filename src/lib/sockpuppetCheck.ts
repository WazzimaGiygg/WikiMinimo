import type {
  AccountCheckRecord,
  SockpuppetCaseRecord,
  UserBlockRecord,
  WikiPage,
  WikiRoleRecord,
} from '../types/wiki';

export type SockpuppetRiskLevel = 'crítico' | 'alto' | 'moderado' | 'baixo';

export interface SockpuppetSignalMatch {
  code:
    | 'device_token'
    | 'environment_hash'
    | 'shared_pages'
    | 'blocked_peer'
    | 'timezone_locale'
    | 'creation_proximity'
    | 'name_similarity';
  label: string;
  weight: number;
  detail: string;
}

export interface SharedPageCorrelation {
  slug: string;
  title: string;
  relationA: 'autor' | 'editor' | 'autor e editor';
  relationB: 'autor' | 'editor' | 'autor e editor';
}

export interface AccountComparisonResult {
  uidA: string;
  nameA: string;
  uidB: string;
  nameB: string;
  roleA: WikiRoleRecord | null;
  roleB: WikiRoleRecord | null;
  checkA: AccountCheckRecord | null;
  checkB: AccountCheckRecord | null;
  blockA: UserBlockRecord | null;
  blockB: UserBlockRecord | null;
  score: number;
  riskLevel: SockpuppetRiskLevel;
  signals: SockpuppetSignalMatch[];
  sharedPages: SharedPageCorrelation[];
  sameDeviceToken: boolean;
  sameEnvironment: boolean;
  sameTimezoneAndLocale: boolean;
  sameUserAgentFamily: boolean;
  existingCase: SockpuppetCaseRecord | null;
  suggestedSummary: string;
}

function normalizeNameTokens(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function computeNameSimilarity(nameA: string, nameB: string): number {
  const a = normalizeNameTokens(nameA);
  const b = normalizeNameTokens(nameB);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const shorter = a.length <= b.length ? a : b;
  const longer = a.length <= b.length ? b : a;
  if (shorter.length >= 4 && longer.includes(shorter)) {
    return shorter.length / longer.length;
  }
  const bigrams = (s: string): Map<string, number> => {
    const map = new Map<string, number>();
    for (let i = 0; i < s.length - 1; i += 1) {
      const bg = s.slice(i, i + 2);
      map.set(bg, (map.get(bg) ?? 0) + 1);
    }
    return map;
  };
  if (a.length < 2 || b.length < 2) return 0;
  const mapA = bigrams(a);
  const mapB = bigrams(b);
  let intersection = 0;
  for (const [bg, countA] of mapA.entries()) {
    const countB = mapB.get(bg) ?? 0;
    intersection += Math.min(countA, countB);
  }
  return (2 * intersection) / (a.length - 1 + (b.length - 1));
}

export function buildDeterministicCaseId(uidA: string, uidB: string): string {
  const sorted = [uidA, uidB].sort();
  return `${sorted[0]}__${sorted[1]}`
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .slice(0, 128);
}

export function getRiskLevelFromScore(score: number): SockpuppetRiskLevel {
  if (score >= 70) return 'crítico';
  if (score >= 45) return 'alto';
  if (score >= 25) return 'moderado';
  return 'baixo';
}

function getPageRelation(
  page: WikiPage,
  uid: string
): 'autor' | 'editor' | 'autor e editor' | null {
  const isAuthor = page.authorId === uid;
  const isLastEditor = page.lastEditorId === uid;
  if (isAuthor && isLastEditor) return 'autor e editor';
  if (isAuthor) return 'autor';
  if (isLastEditor) return 'editor';
  return null;
}

export function compareTwoAccounts(params: {
  uidA: string;
  uidB: string;
  rolesByUid: Map<string, WikiRoleRecord>;
  checksByUid: Map<string, AccountCheckRecord>;
  blocksByUid: Map<string, UserBlockRecord>;
  pages: WikiPage[];
  casesByPairKey: Map<string, SockpuppetCaseRecord>;
}): AccountComparisonResult {
  const {
    uidA,
    uidB,
    rolesByUid,
    checksByUid,
    blocksByUid,
    pages,
    casesByPairKey,
  } = params;

  const roleA = rolesByUid.get(uidA) ?? null;
  const roleB = rolesByUid.get(uidB) ?? null;
  const checkA = checksByUid.get(uidA) ?? null;
  const checkB = checksByUid.get(uidB) ?? null;
  const blockA = blocksByUid.get(uidA) ?? null;
  const blockB = blocksByUid.get(uidB) ?? null;

  const nameA = roleA?.displayName || checkA?.displayName || uidA.slice(0, 12);
  const nameB = roleB?.displayName || checkB?.displayName || uidB.slice(0, 12);

  const signals: SockpuppetSignalMatch[] = [];
  let rawScore = 0;

  const sameDeviceToken = Boolean(
    checkA && checkB && checkA.deviceTokenHash === checkB.deviceTokenHash
  );
  if (sameDeviceToken) {
    rawScore += 60;
    signals.push({
      code: 'device_token',
      label: 'Mesmo identificador local de dispositivo',
      weight: 60,
      detail:
        'Ambas as contas autenticaram usando o mesmo navegador/armazenamento local (hash SHA-256 idêntico).',
    });
  }

  const sameEnvironment = Boolean(
    checkA && checkB && checkA.environmentHash === checkB.environmentHash
  );
  if (sameEnvironment) {
    rawScore += 25;
    signals.push({
      code: 'environment_hash',
      label: 'Mesma assinatura técnica de ambiente',
      weight: 25,
      detail:
        'Parâmetros técnicos combinados (navegador, tela, fuso horário e idioma) geraram o mesmo hash.',
    });
  }

  const sameTimezoneAndLocale = Boolean(
    checkA &&
      checkB &&
      checkA.timezone === checkB.timezone &&
      checkA.browserLocale === checkB.browserLocale
  );
  const sameUserAgentFamily = Boolean(
    checkA && checkB && checkA.userAgentSummary === checkB.userAgentSummary
  );

  if (sameTimezoneAndLocale && !sameEnvironment) {
    rawScore += 8;
    signals.push({
      code: 'timezone_locale',
      label: 'Mesmo fuso horário e idioma de navegador',
      weight: 8,
      detail: `${checkA?.timezone} · ${checkA?.browserLocale}`,
    });
  }

  const sharedPages: SharedPageCorrelation[] = [];
  for (const page of pages) {
    const relA = getPageRelation(page, uidA);
    const relB = getPageRelation(page, uidB);
    if (relA && relB) {
      sharedPages.push({
        slug: page.slug,
        title: page.title,
        relationA: relA,
        relationB: relB,
      });
    }
  }
  if (sharedPages.length > 0) {
    const pageWeight = Math.min(20, 8 + (sharedPages.length - 1) * 6);
    rawScore += pageWeight;
    signals.push({
      code: 'shared_pages',
      label: `Sobreposição em ${sharedPages.length} ${sharedPages.length === 1 ? 'artigo' : 'artigos'}`,
      weight: pageWeight,
      detail: `Atuação conjunta detectada em: ${sharedPages
        .slice(0, 3)
        .map((p) => p.title)
        .join(', ')}.`,
    });
  }

  if ((blockA && !blockB) || (!blockA && blockB)) {
    const blockedName = blockA ? nameA : nameB;
    if (sameDeviceToken || sameEnvironment || sharedPages.length > 0) {
      rawScore += 12;
      signals.push({
        code: 'blocked_peer',
        label: 'Possível evasão de bloqueio ativo',
        weight: 12,
        detail: `A conta ${blockedName} possui bloqueio temporário ativo enquanto há sinais técnicos ou editoriais em comum.`,
      });
    }
  }

  if (checkA?.accountCreatedAt && checkB?.accountCreatedAt) {
    const diffHours =
      Math.abs(
        checkA.accountCreatedAt.toMillis() - checkB.accountCreatedAt.toMillis()
      ) /
      (1000 * 60 * 60);
    if (diffHours <= 24) {
      rawScore += 10;
      signals.push({
        code: 'creation_proximity',
        label: 'Registros próximos no tempo',
        weight: 10,
        detail: `Contas registradas com ${Math.max(1, Math.round(diffHours))}h de diferença entre si.`,
      });
    }
  }

  const nameSimilarity = computeNameSimilarity(nameA, nameB);
  if (nameSimilarity >= 0.65) {
    rawScore += 12;
    signals.push({
      code: 'name_similarity',
      label: 'Nomes de exibição semelhantes',
      weight: 12,
      detail: `Similaridade textual estimada em ${Math.round(nameSimilarity * 100)}%.`,
    });
  }

  const score = Math.min(100, Math.round(rawScore));
  const riskLevel = getRiskLevelFromScore(score);
  const existingCase =
    casesByPairKey.get(buildDeterministicCaseId(uidA, uidB)) ?? null;

  const suggestedSummary =
    signals.length > 0
      ? signals.map((s) => `${s.label} (+${s.weight}): ${s.detail}`).join(' | ')
      : 'Sem indícios técnicos ou editoriais automáticos entre as duas contas no momento.';

  return {
    uidA,
    nameA,
    uidB,
    nameB,
    roleA,
    roleB,
    checkA,
    checkB,
    blockA,
    blockB,
    score,
    riskLevel,
    signals,
    sharedPages,
    sameDeviceToken,
    sameEnvironment,
    sameTimezoneAndLocale,
    sameUserAgentFamily,
    existingCase,
    suggestedSummary: suggestedSummary.slice(0, 1000),
  };
}

export function analyzeSockpuppetPairs(params: {
  roles: WikiRoleRecord[];
  checks: AccountCheckRecord[];
  blocks: UserBlockRecord[];
  pages: WikiPage[];
  cases: SockpuppetCaseRecord[];
  minScore?: number;
}): AccountComparisonResult[] {
  const { roles, checks, blocks, pages, cases, minScore = 15 } = params;

  const rolesByUid = new Map<string, WikiRoleRecord>();
  for (const r of roles) rolesByUid.set(r.uid, r);

  const checksByUid = new Map<string, AccountCheckRecord>();
  for (const c of checks) checksByUid.set(c.uid, c);

  const blocksByUid = new Map<string, UserBlockRecord>();
  for (const b of blocks) blocksByUid.set(b.uid, b);

  const casesByPairKey = new Map<string, SockpuppetCaseRecord>();
  for (const c of cases) {
    casesByPairKey.set(buildDeterministicCaseId(c.primaryUid, c.suspectedUid), c);
  }

  const allUids = Array.from(
    new Set([...roles.map((r) => r.uid), ...checks.map((c) => c.uid)])
  );

  const results: AccountComparisonResult[] = [];
  for (let i = 0; i < allUids.length; i += 1) {
    for (let j = i + 1; j < allUids.length; j += 1) {
      const comparison = compareTwoAccounts({
        uidA: allUids[i],
        uidB: allUids[j],
        rolesByUid,
        checksByUid,
        blocksByUid,
        pages,
        casesByPairKey,
      });
      if (comparison.score >= minScore || comparison.existingCase) {
        results.push(comparison);
      }
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}
