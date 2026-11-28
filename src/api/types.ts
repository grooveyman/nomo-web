export type Role = 'ADMIN' | 'REVIEWER' | 'PARTNER';
export type Provider = 'MTN' | 'TELECEL' | 'AIRTELTIGO';
export type Network = Provider;
export type Level = 'LOW' | 'MEDIUM' | 'HIGH';
export type NumberStatus = 'REPORTED' | 'CONFIRMED' | 'UNDER_REVIEW' | 'CLEARED';
export type ChainItem =
  | 'BAIT_FAKE_ALERT' | 'BAIT_SMISHING' | 'CALLER_UNFAMILIAR' | 'CALLER_HIDDEN'
  | 'CALLER_LINKED_BAIT' | 'CALLER_REPORTED' | 'ACTION_MENU_DURING_CALL' | 'ACTION_AUTH_AFTER_CALL'
  | 'ACTION_AUTH_DURING_CALL';
export type Modifier = 'MOD_FAMILIAR' | 'MOD_USER_STARTED';
export interface Page<T> { items: T[]; total: number }

export interface User { user_id: string; name: string; email: string; role: Role; provider: Provider | null }
export interface LoginResult { token: string; user: User }
export interface Health { status: 'ok'; sync_version: number }

export interface Stats {
  reports_today: number; confirmed_numbers: number; calls_ended_today: number; warnings_today: number;
  alerts_today: number; pending_corrections: number; open_candidates: number; open_appeals: number;
  daily: { date: string; reports: number; calls_ended: number; warnings: number }[]; // 14 days, oldest first
  top_signatures: { signature: string; responses: number }[]; // top 5
}

export interface Alert {
  alert_id: string; client_alert_id: string; incident_id: string | null; provider: Provider;
  user_wallet_number: string | null; scam_number: string | null; signature: string; items: ChainItem[];
  score: number; level: Level; involved_auth: boolean; call_in_progress: boolean;
  occurred_at: string; received_at: string;
  scam_network?: Network | null; // network of the scam number, from its prefix
}

export interface NumberItem {
  number: string; status: NumberStatus; report_count: number; distinct_reporters: number;
  unblock_count: number; first_reported_at: string | null; last_reported_at: string | null;
  network?: Network | null; // from the number prefix
}
export interface NumberDetail extends NumberItem {
  reports: {
    source: string; reason: string; signature: string | null; level: Level | null;
    note?: string | null; // free text typed by the user (reason OTHER)
    occurred_at: string; device_id: string;
  }[];
  unblocks: { signature: string | null; occurred_at: string; device_id: string }[];
  appeals: {
    appeal_id: string; contact: string; message: string; status: AppealStatus; note: string | null;
    decided_by: string | null; decided_at: string | null; created_at: string;
  }[];
  history: { from_status: NumberStatus | null; to_status: NumberStatus; by: string; reason: string; at: string }[]; // newest first
}

export interface Sequence {
  signature: string; shared_adjustment: number; responses: number; real_scams: number;
  false_alarms: number; missed_scams: number; last_seen_at: string | null;
}

export type CorrectionReason = 'MISSED_SCAM' | 'FALSE_ALARM_HIGH' | 'FALSE_ALARM_MEDIUM';
export interface Correction {
  correction_id: string; signature: string; reason: CorrectionReason; delta: number; distinct_devices: number;
  current_adjustment: number; proposed_adjustment: number; status: 'PENDING' | 'APPROVED' | 'REJECTED';
  note: string | null; created_at: string; decided_by: string | null; decided_at: string | null;
}

export type CandidateExample =
  | { type: 'TACTIC_REPORT'; start_channel: string; posed_as: string; claim: string; asked_to: string[];
      happened_to: string; result: string; description: string | null; message_wording: string | null; occurred_at: string }
  | { type: 'OUTCOME'; signature: string; items: ChainItem[]; modifiers: Modifier[]; score: number; level: Level;
      label_source: string; occurred_at: string };
export interface Candidate {
  candidate_id: string; source: 'TACTIC_REPORTS' | 'MISSED_SCAM'; summary: string; distinct_devices: number;
  examples: CandidateExample[]; suggested_required_items: ChainItem[]; status: 'OPEN' | 'APPROVED' | 'REJECTED';
  note: string | null; decided_by: string | null; decided_at: string | null; created_at: string;
}

export interface Tactic {
  tactic_id: string; name: string; required_items: ChainItem[]; bonus: 20 | 40;
  messages: { en: string; tw?: string; ee?: string; gaa?: string; ha?: string };
  status: 'ACTIVE' | 'INACTIVE'; times_fired: number; false_alarms: number; created_at: string;
}
export interface TacticBody { name: string; required_items: ChainItem[]; bonus: 20 | 40; messages: { en: string } }

export type AppealStatus = 'OPEN' | 'UPHELD' | 'REJECTED';
export interface Appeal {
  appeal_id: string; number: string; contact: string; message: string; status: AppealStatus; note: string | null;
  decided_by: string | null; decided_at: string | null; created_at: string;
}

export interface AuditItem { at: string; user_email: string | null; action: string; target: string | null; details: Record<string, unknown> }

export type NetworkAction = 'allow' | 'warn' | 'delay' | 'reject';
export interface NetworkDecision {
  id: string; hook: string; network: string | null; action: NetworkAction; score: number; reasons: string[];
  amount: number | null; outcome: string | null; created_at: string;
}
