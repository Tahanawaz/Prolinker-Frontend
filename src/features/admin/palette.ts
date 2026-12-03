export const SERIES = {
  blue: '#257de0',
  orange: '#f47230',
  aqua: '#00b894',
  yellow: '#f2a600',
  magenta: '#ee7fac',
  green: '#008a17',
  violet: '#6a4ce2',
  red: '#ec4647',
} as const;
export const CATEGORICAL = Object.values(SERIES);

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
export const compactNumber = (n: number): string => compact.format(n);
