import { api } from './client';
import type {
  Alert, Appeal, AuditItem, Candidate, ChainItem, Correction, Health, Level, LoginResult, Modifier, Network, NetworkDecision,
  NumberDetail, NumberItem, NumberStatus, Page, Provider, Sequence, Stats, Tactic, TacticBody,
} from './types';

const qs = (o: Record<string, unknown>) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => v !== undefined && v !== '' && p.set(k, String(v)));
  const s = p.toString();
  return s ? '?' + s : '';
};
const enc = (n: string) => encodeURIComponent(n);

export const Api = {
  health: () => api<Health>('/v1/health'),
  login: (email: string, password: string) =>
    api<LoginResult>('/v1/auth/login', { method: 'POST', json: { email, password } }),
  stats: () => api<Stats>('/v1/stats'),
  alerts: (since?: string, page = 1, provider?: Provider) =>
    api<Page<Alert>>('/v1/alerts' + qs({ since, page, page_size: 100, provider })),
  numbers: (p: { status?: NumberStatus; network?: Network; q?: string; page?: number }) =>
    api<Page<NumberItem>>('/v1/numbers' + qs({ ...p, page_size: 50 })),
  number: (n: string) => api<NumberDetail>(`/v1/numbers/${enc(n)}`),
  setStatus: (n: string, status: NumberStatus, reason: string) =>
    api<NumberItem>(`/v1/numbers/${enc(n)}`, { method: 'PATCH', json: { status, reason } }),
  sequences: () => api<Page<Sequence>>('/v1/sequences?page_size=200'),
  corrections: (status = 'PENDING') => api<Page<Correction>>('/v1/corrections' + qs({ status })),
  approveCorrection: (id: string, note?: string) =>
    api<Correction>(`/v1/corrections/${id}/approve`, { method: 'POST', json: { note } }),
  rejectCorrection: (id: string, note?: string) =>
    api<Correction>(`/v1/corrections/${id}/reject`, { method: 'POST', json: { note } }),
  candidates: (status = 'OPEN') => api<Page<Candidate>>('/v1/tactic-candidates' + qs({ status })),
  approveCandidate: (id: string, body: TacticBody) =>
    api<Tactic>(`/v1/tactic-candidates/${id}/approve`, { method: 'POST', json: body }),
  rejectCandidate: (id: string, note?: string) =>
    api<Candidate>(`/v1/tactic-candidates/${id}/reject`, { method: 'POST', json: { note } }),
  tactics: () => api<Page<Tactic>>('/v1/tactics?page_size=200'),
  createTactic: (body: TacticBody) => api<Tactic>('/v1/tactics', { method: 'POST', json: body }),
  patchTactic: (id: string, patch: { status?: 'ACTIVE' | 'INACTIVE'; bonus?: 20 | 40 }) =>
    api<Tactic>(`/v1/tactics/${id}`, { method: 'PATCH', json: patch }),
  appeals: (status = 'OPEN') => api<Page<Appeal>>('/v1/appeals' + qs({ status })),
  decideAppeal: (id: string, status: 'UPHELD' | 'REJECTED', note?: string) =>
    api<Appeal>(`/v1/appeals/${id}`, { method: 'PATCH', json: { status, note } }),
  submitAppeal: (number: string, contact: string, message: string) =>
    api<{ appeal_id: string }>('/v1/appeals', { method: 'POST', json: { number, contact, message } }),
  networkDecisions: (page = 1) =>
    api<Page<NetworkDecision>>('/v1/network/decisions' + qs({ page, page_size: 50 })),
  audit: (page = 1) => api<Page<AuditItem>>('/v1/audit' + qs({ page, page_size: 100 })),
  demoReset: () => api<{ ok: true }>('/v1/demo/reset', { method: 'POST', json: {} }),
  simulateReports: (number: string, count: number) =>
    api<{ created: number; number_status: NumberStatus; distinct_reporters: number }>('/v1/demo/simulate-reports', {
      method: 'POST',
      json: { number, count },
    }),
  simulateOutcomes: (body: {
    signature: string; items: ChainItem[]; modifiers: Modifier[]; level: Level;
    outcome: string; label_source: string; count: number;
  }) => api<{ created: number; correction_created: boolean }>('/v1/demo/simulate-outcomes', { method: 'POST', json: body }),
};

/** Paths for authenticated file downloads (use with `download` from client.ts). */
export const ExportPaths = {
  confirmedCsv: (network?: Network) => '/v1/exports/confirmed.csv' + qs({ network }),
  reportXlsx: (network?: Network) => '/v1/exports/report.xlsx' + qs({ network }),
};
