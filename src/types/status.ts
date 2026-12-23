// Status vocabularies exactly as they appear in data/Production_Monitoring_Mock_Data.json.
// Phase 4 builds the full entity types on top of these unions.

export const MACHINE_STATUSES = ["Fault", "Maintenance", "Idle", "Running"] as const;
export type MachineStatus = (typeof MACHINE_STATUSES)[number];

export const ORDER_STATUSES = ["Queued", "Running", "Delayed", "Complete"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PRIORITIES = ["Urgent", "High", "Normal"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const SEVERITIES = ["Critical", "High", "Info"] as const;
export type Severity = (typeof SEVERITIES)[number];

export type AcknowledgementState = "Unacknowledged" | "Acknowledged";
