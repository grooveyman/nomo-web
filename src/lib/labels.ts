import type { ChainItem, Level, Modifier, Network, NumberStatus } from '../api/types';

export const CHAIN_ITEMS: ChainItem[] = [
  'BAIT_FAKE_ALERT', 'BAIT_SMISHING', 'CALLER_UNFAMILIAR', 'CALLER_HIDDEN', 'CALLER_LINKED_BAIT',
  'CALLER_REPORTED', 'ACTION_MENU_DURING_CALL', 'ACTION_AUTH_AFTER_CALL', 'ACTION_AUTH_DURING_CALL',
];

export const ITEM_LABELS: Record<ChainItem | Modifier, string> = {
  BAIT_FAKE_ALERT: 'Fake credit alert',
  BAIT_SMISHING: 'Scam SMS',
  CALLER_UNFAMILIAR: 'Unknown caller',
  CALLER_HIDDEN: 'Hidden number',
  CALLER_LINKED_BAIT: 'Caller linked to the SMS',
  CALLER_REPORTED: 'Reported number',
  ACTION_MENU_DURING_CALL: 'Opened MoMo menu on the call',
  ACTION_AUTH_AFTER_CALL: 'Code or payment just after the call',
  ACTION_AUTH_DURING_CALL: 'Code or payment during the call',
  MOD_FAMILIAR: 'Familiar caller',
  MOD_USER_STARTED: 'User started the payment',
};

export const itemLabel = (code: string) => (ITEM_LABELS as Record<string, string>)[code] ?? code;

/** Stage of the chain, used for a subtle tint on each chip. */
export const itemKind = (code: string) =>
  code.startsWith('BAIT_') ? 'bait' : code.startsWith('CALLER_') ? 'caller' : code.startsWith('ACTION_') ? 'action' : 'mod';

export const splitSignature = (sig: string | null | undefined) => (sig ? sig.split('>').filter(Boolean) : []);

export const LEVEL_COLORS: Record<Level, string> = { LOW: '#6B7280', MEDIUM: '#D97706', HIGH: '#DC2626' };

export const STATUS_COLORS: Record<NumberStatus, string> = {
  REPORTED: '#D97706',
  CONFIRMED: '#DC2626',
  UNDER_REVIEW: '#2563EB',
  CLEARED: '#16A34A',
};

export const STATUS_LABELS: Record<NumberStatus, string> = {
  REPORTED: 'Reported',
  CONFIRMED: 'Confirmed',
  UNDER_REVIEW: 'Under review',
  CLEARED: 'Cleared',
};

export const NUMBER_STATUSES: NumberStatus[] = ['REPORTED', 'CONFIRMED', 'UNDER_REVIEW', 'CLEARED'];

export const humanize = (code: string | null | undefined) =>
  !code ? '—' : code.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());

const CORRECTION_TEXT: Record<string, string> = {
  MISSED_SCAM: 'reported missed scams',
  FALSE_ALARM_HIGH: 'reported false alarms at HIGH',
  FALSE_ALARM_MEDIUM: 'reported false alarms at MEDIUM',
};

/** "+10 because 3 phones reported missed scams" */
export const correctionSentence = (delta: number, devices: number, reason: string) =>
  `${signed(delta)} because ${devices} phone${devices === 1 ? '' : 's'} ${CORRECTION_TEXT[reason] ?? humanize(reason).toLowerCase()}`;

export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
export const adjClass = (n: number) => (n > 0 ? 'adj-pos' : n < 0 ? 'adj-neg' : 'adj-zero');

export const NETWORKS: Network[] = ['MTN', 'TELECEL', 'AIRTELTIGO'];
export const NETWORK_LABELS: Record<Network, string> = { MTN: 'MTN', TELECEL: 'Telecel', AIRTELTIGO: 'AT' };
export const NETWORK_STYLES: Record<Network, { bg: string; fg: string }> = {
  MTN: { bg: '#FFCB05', fg: '#1A1A1A' },
  TELECEL: { bg: '#E60000', fg: '#FFFFFF' },
  AIRTELTIGO: { bg: '#0B4EA2', fg: '#FFFFFF' },
};
export const isNetwork = (v: unknown): v is Network => typeof v === 'string' && (NETWORKS as string[]).includes(v);
