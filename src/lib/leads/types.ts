export const LEAD_SOURCES = [
  "website",
  "instagram",
  "facebook",
  "phone",
  "referral"
] as const;

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "closed_won",
  "closed_lost"
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type Lead = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  source: LeadSource;
  budget: number | null;
  looking_for: string | null;
  status: LeadStatus;
  created_at: string;
  updated_at: string;
};

export type LeadNote = {
  id: string;
  lead_id: string;
  note: string;
  created_at: string;
};
