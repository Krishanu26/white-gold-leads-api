import { getSupabase } from "@/lib/supabase";
import type { CreateLeadInput, ListLeadQuery, PatchLeadInput } from "./validation";
import { normalizeCanadianPhone } from "./phone";
import type { Lead, LeadNote } from "./types";

export class LeadServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string
  ) {
    super(message);
    this.name = "LeadServiceError";
  }
}

function throwSupabaseError(error: { code?: string }): never {
  if (error.code === "23505") {
    throw new LeadServiceError(
      "A lead with this phone number already exists.",
      409,
      "DUPLICATE_LEAD"
    );
  }

  // Avoid logging database details that could contain customer data.
  console.error("Supabase operation failed", { code: error.code });
  throw new LeadServiceError(
    "The database operation could not be completed.",
    500,
    "DATABASE_ERROR"
  );
}

export async function createLead(input: CreateLeadInput): Promise<Lead> {
  const phone = normalizeCanadianPhone(input.phone);
  const supabase = getSupabase();

  const payload = {
    name: input.name,
    phone,
    email: input.email ?? null,
    source: input.source,
    budget: input.budget ?? null,
    looking_for: input.looking_for ?? null,
    status: "new" as const
  };

  const { data, error } = await supabase
    .from("leads")
    .insert(payload)
    .select("*")
    .single();

  if (error) throwSupabaseError(error);
  return data as Lead;
}

export type LeadListResult = {
  leads: Lead[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export async function listLeads(filters: ListLeadQuery): Promise<LeadListResult> {
  const supabase = getSupabase();
  const offset = (filters.page - 1) * filters.limit;

  let query = supabase.from("leads").select("*", { count: "exact" });

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.source) query = query.eq("source", filters.source);

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + filters.limit - 1);
  if (error) throwSupabaseError(error);

  const total = count ?? 0;
  return {
    leads: (data ?? []) as Lead[],
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit)
    }
  };
}

export type LeadWithNotes = {
  lead: Lead;
  notes: LeadNote[];
};

export async function getLead(id: string): Promise<LeadWithNotes | null> {
  const supabase = getSupabase();
  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (leadError) throwSupabaseError(leadError);
  if (!lead) return null;

  const { data: notes, error: notesError } = await supabase
    .from("lead_notes")
    .select("id, lead_id, note, created_at")
    .eq("lead_id", id)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  if (notesError) throwSupabaseError(notesError);

  return {
    lead: lead as Lead,
    notes: (notes ?? []) as LeadNote[]
  };
}

export async function patchLead(
  id: string,
  input: PatchLeadInput
): Promise<LeadWithNotes> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc("patch_lead", {
    p_lead_id: id,
    p_status: input.status ?? null,
    p_note: input.note ?? null
  });

  if (error) {
    if (error.code === "P0002" || error.message?.includes("LEAD_NOT_FOUND")) {
      throw new LeadServiceError("Lead was not found.", 404, "LEAD_NOT_FOUND");
    }
    if (error.code === "P0001" || error.message?.includes("INVALID_STATUS_TRANSITION")) {
      throw new LeadServiceError(
        "This status transition is not allowed.",
        409,
        "INVALID_STATUS_TRANSITION"
      );
    }
    throwSupabaseError(error);
  }

  return data as LeadWithNotes;
}
