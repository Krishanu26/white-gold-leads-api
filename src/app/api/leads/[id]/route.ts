import { z } from "zod";
import { authorizeRequest } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { patchLeadSchema, toFieldIssues } from "@/lib/leads/validation";
import { getLead, patchLead } from "@/lib/leads/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const uuidSchema = z.uuid();

function validateId(id: string): Response | null {
  const parsed = uuidSchema.safeParse(id);
  if (parsed.success) return null;
  return jsonError(400, "INVALID_ID", "The lead ID must be a valid UUID.");
}

export async function GET(request: Request, context: RouteContext) {
  const authError = authorizeRequest(request);
  if (authError) return authError;

  const { id } = await context.params;
  const idError = validateId(id);
  if (idError) return idError;

  try {
    const result = await getLead(id);
    if (!result) return jsonError(404, "LEAD_NOT_FOUND", "Lead was not found.");
    return jsonSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const authError = authorizeRequest(request);
  if (authError) return authError;

  const { id } = await context.params;
  const idError = validateId(id);
  if (idError) return idError;

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = patchLeadSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Provide a valid status, a non-empty note, or both.",
      toFieldIssues(parsed.error.issues)
    );
  }

  try {
    const result = await patchLead(id, parsed.data);
    return jsonSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
