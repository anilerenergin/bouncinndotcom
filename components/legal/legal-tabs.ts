// Order defines the /legal/{n} numbering (1-based).
export const LEGAL_TABS = ['kvkk', 'community', 'terms'] as const;
export type LegalTab = (typeof LEGAL_TABS)[number];
