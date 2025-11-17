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

export const normalizeRoleTagValue = (value?: string | null) =>
  normalizeTagValueBase(value, ROLE_LABELS, 'ROLE:');

export const normalizeInterestTagValue = (value?: string | null) =>
  normalizeTagValueBase(value, INTEREST_LABELS, 'INTEREST:');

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
    if (normalized) {
      return normalized;
    }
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
