import type { LeadStatus } from "./types";

// Documentation/test mirror of the transition policy. PostgreSQL enforces the
// authoritative policy inside patch_lead() while holding a row lock.
const allowedTransitions: Record<LeadStatus, readonly LeadStatus[]> = {
  new: ["contacted", "closed_lost"],
  contacted: ["qualified", "closed_lost"],
  qualified: ["closed_won", "closed_lost"],
  closed_won: [],
  closed_lost: []
};

export function isAllowedStatusTransition(
  current: LeadStatus,
  next: LeadStatus
): boolean {
  // Repeating the current status is an idempotent no-op from the client's perspective.
  return current === next || allowedTransitions[current].includes(next);
}
