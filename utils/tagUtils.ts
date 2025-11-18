export const ROLE_LABELS: Record<string, string> = {
  COZINHEIRO: 'Cozinheiro',
  AUXILIAR: 'Auxiliar',
  CHEF: 'Chef',
  CONFEITEIRO: 'Confeiteiro',
  GARCOM: 'Garçom',
  OUTROS: 'Outros',
};

export const INTEREST_LABELS: Record<string, string> = {
  FREELANCE: 'Freelancer',
  CONTRATO: 'Emprego Fixo',
  AMBOS: 'Ambos',
};

const trimUpper = (value?: string | null) => {
  if (!value) return '';
  return value.toString().trim().toUpperCase();
};

const findDictionaryKeyByLabel = (dictionary: Record<string, string>, label: string) => {
  const normalized = trimUpper(label);
  if (!normalized) return null;
  const match = Object.entries(dictionary).find(
    ([, dictLabel]) => trimUpper(dictLabel) === normalized
  );
  return match ? match[0] : null;
};

const normalizeTagValueBase = (
  value?: string | null,
  dictionary?: Record<string, string>,
  prefix?: string
): string | null => {
  const trimmed = trimUpper(value);
  if (!trimmed) return null;
  const dict = dictionary ?? {};
  const normalizedPrefix = trimUpper(prefix);

  if (normalizedPrefix && trimmed.startsWith(normalizedPrefix)) {
    const extracted = trimmed.slice(normalizedPrefix.length).trim();
    return extracted || null;
  }

  if (dict[trimmed]) {
    return trimmed;
  }

  const byLabel = findDictionaryKeyByLabel(dict, trimmed);
  if (byLabel) return byLabel;

  return trimmed;
};

export const normalizeRoleTagValue = (value?: string | null) => {
  const base = normalizeTagValueBase(value, ROLE_LABELS, 'ROLE:');
  if (!base) return null;
  // Aliases para valores não padronizados vindos da API / BD
  const aliasMap: Record<string, string> = {
    // Cozinheiro
    COOK: 'COZINHEIRO',
    LINECOOK: 'COZINHEIRO',
    LINE_COOK: 'COZINHEIRO',
    'LINE-COOK': 'COZINHEIRO',
    KITCHEN: 'COZINHEIRO',
    KITCHENCOOK: 'COZINHEIRO',
    KITCHEN_COOK: 'COZINHEIRO',
    // Auxiliar
    AUX: 'AUXILIAR',
    ASSISTANT: 'AUXILIAR',
    HELP: 'AUXILIAR',
    HELPER: 'AUXILIAR',
    SUPPORT: 'AUXILIAR',
    SUPORTE: 'AUXILIAR',
    KITCHENHELP: 'AUXILIAR',
    KITCHEN_HELP: 'AUXILIAR',
    KITCHEN_HELPER: 'AUXILIAR',
    // Chef / variações
    CHEFE: 'CHEF',
    HEAD_CHEF: 'CHEF',
    HEADCHEF: 'CHEF',
    EXECUTIVE_CHEF: 'CHEF',
    EXECUTIVECHEF: 'CHEF',
    SOUS_CHEF: 'CHEF',
    SOUSCHEF: 'CHEF',
    // Confeiteiro / pastry
    BAKER: 'CONFEITEIRO',
    PASTRY: 'CONFEITEIRO',
    PASTRY_CHEF: 'CONFEITEIRO',
    PASTRYCHEF: 'CONFEITEIRO',
    PATISSIER: 'CONFEITEIRO',
    PATISSIERE: 'CONFEITEIRO',
    // Garçom
    GARÇOM: 'GARCOM',
    WAITER: 'GARCOM',
    WAITRESS: 'GARCOM',
    SERVER: 'GARCOM',
    // Outros
    OUTRO: 'OUTROS',
    OUTRA: 'OUTROS',
    OUTRAS: 'OUTROS',
    OTHER: 'OUTROS',
    OTHERS: 'OUTROS',
    MISC: 'OUTROS',
    GENERAL: 'OUTROS',
    DEFAULT: 'OUTROS',
  };
  const upper = base.toUpperCase();
  // Placeholders que não devem gerar exibição de tag
  if (['UNSPECIFIED', 'NONE', 'N/A', 'NA', 'NULL', 'SEM', 'VAZIO', 'EMPTY'].includes(upper)) {
    return null;
  }
  return aliasMap[upper] ? aliasMap[upper] : upper;
};

export const normalizeInterestTagValue = (value?: string | null) => {
  const base = normalizeTagValueBase(value, INTEREST_LABELS, 'INTEREST:');
  if (!base) return null;
  const aliasMap: Record<string, string> = {
    // Freelancer
    FREELA: 'FREELANCE',
    FREELANCER: 'FREELANCE',
    PARTTIME: 'FREELANCE',
    PART_TIME: 'FREELANCE',
    'PART-TIME': 'FREELANCE',
    TEMP: 'FREELANCE',
    TEMPORARY: 'FREELANCE',
    SEASONAL: 'FREELANCE',
    EVENTUAL: 'FREELANCE',
    // Contrato (emprego fixo)
    FIXO: 'CONTRATO',
    EMPREGO: 'CONTRATO',
    TRABALHO_FIXO: 'CONTRATO',
    FULLTIME: 'CONTRATO',
    FULL_TIME: 'CONTRATO',
    'FULL-TIME': 'CONTRATO',
    PERMANENTE: 'CONTRATO',
    PERM: 'CONTRATO',
    EMPLOYMENT: 'CONTRATO',
    // Ambos
    BOTH: 'AMBOS',
    ANY: 'AMBOS',
    QUALQUER: 'AMBOS',
    TANTO_FAZ: 'AMBOS',
  };
  const upper = base.toUpperCase();
  if (['UNSPECIFIED', 'NONE', 'N/A', 'NA', 'NULL', 'SEM', 'VAZIO', 'EMPTY'].includes(upper)) {
    return null;
  }
  return aliasMap[upper] ? aliasMap[upper] : upper;
};

export const formatTagLabel = (value?: string | null, dictionary?: Record<string, string>) => {
  if (!value) return null;
  const normalized = dictionary
    ? normalizeTagValueBase(value, dictionary)
    : trimUpper(value);

  if (!normalized) return null;
  if (dictionary && dictionary[normalized]) {
    return dictionary[normalized];
  }

  // tenta mapear por label caso tenha vindo em pt-BR no array
  if (dictionary) {
    const key = findDictionaryKeyByLabel(dictionary, value);
    if (key && dictionary[key]) {
      return dictionary[key];
    }
  }

  // fallback: devolve com a primeira letra maiúscula
  return value.toString().charAt(0).toUpperCase() + value.toString().slice(1);
};

const coerceTagsToArray = (tags?: unknown): string[] => {
  if (!tags) return [];
  if (Array.isArray(tags)) {
    return tags
      .map((tag) => (typeof tag === 'string' ? tag : ''))
      .filter((tag) => Boolean(tag?.trim()));
  }
  return [];
};

const parseTagValueFromArray = (
  tags?: unknown,
  dictionary?: Record<string, string>,
  prefix?: string
): string | null => {
  const tagArray = coerceTagsToArray(tags);
  for (const tag of tagArray) {
    const normalized = normalizeTagValueBase(tag, dictionary, prefix);
    if (!normalized) continue;
    // Se houver dicionário, só aceita se for chave do dicionário ou label correspondente
    if (dictionary) {
      if (dictionary[normalized]) return normalized; // chave válida
      const byLabelKey = Object.entries(dictionary).find(([, lbl]) => trimUpper(lbl) === trimUpper(normalized));
      if (byLabelKey) return byLabelKey[0];
      continue; // ignora valores fora do conjunto
    }
    return normalized;
  }
  return null;
};

export const parseRoleFromTags = (tags?: unknown): string | null =>
  parseTagValueFromArray(tags, ROLE_LABELS, 'ROLE:');

export const parseInterestFromTags = (tags?: unknown): string | null =>
  parseTagValueFromArray(tags, INTEREST_LABELS, 'INTEREST:');

export const parseRoleInterestFromTags = (tags?: unknown) => {
  return {
    role: parseRoleFromTags(tags),
    interest: parseInterestFromTags(tags),
  };
};
