import { z } from "zod";
import { LEAD_SOURCES, LEAD_STATUSES } from "./types";

const optionalEmail = z.preprocess(
  (value) =>
    value === null || (typeof value === "string" && value.trim() === "")
      ? undefined
      : value,
  z.string().trim().max(254).email().optional()
);

const optionalText = (max: number) =>
  z.preprocess(
    (value) =>
      value === null || (typeof value === "string" && value.trim() === "")
        ? undefined
        : value,
    z.string().trim().max(max).optional()
  );

export const createLeadSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(120),
    phone: z.string().trim().min(1, "Phone is required.").max(40),
    email: optionalEmail,
    source: z.enum(LEAD_SOURCES),
    budget: z.preprocess(
      (value) => (value === null ? undefined : value),
      z.number().finite().nonnegative().max(999999999999.99).optional()
    ),
    looking_for: optionalText(1000)
  })
  .strict();

export const patchLeadSchema = z
  .object({
    status: z.enum(LEAD_STATUSES).optional(),
    note: z.string().trim().min(1, "Note cannot be empty.").max(5000).optional()
  })
  .strict()
  .refine((value) => value.status !== undefined || value.note !== undefined, {
    message: "Provide a status, a note, or both.",
    path: []
  });

const listQuerySchema = z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  source: z.enum(LEAD_SOURCES).optional(),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type PatchLeadInput = z.infer<typeof patchLeadSchema>;
export type ListLeadQuery = z.infer<typeof listQuerySchema>;

export function parseListLeadQuery(searchParams: URLSearchParams) {
  return listQuerySchema.safeParse({
    status: searchParams.get("status") ?? undefined,
    source: searchParams.get("source") ?? undefined,
    page: searchParams.get("page") ?? undefined,
    limit: searchParams.get("limit") ?? undefined
  });
}

export function toFieldIssues(issues: readonly { path: readonly unknown[]; message: string }[]) {
  return issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : "body",
    message: issue.message
  }));
}
