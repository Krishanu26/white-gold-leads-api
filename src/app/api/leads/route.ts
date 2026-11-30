import { NextRequest } from "next/server";
import { authorizeRequest } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { createLeadSchema, parseListLeadQuery, toFieldIssues } from "@/lib/leads/validation";
import { createLead, listLeads } from "@/lib/leads/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const authError = authorizeRequest(request);
  if (authError) return authError;

  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = createLeadSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "The request contains invalid lead data.",
      toFieldIssues(parsed.error.issues)
    );
  }

  try {
    const lead = await createLead(parsed.data);
    return jsonSuccess(lead, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(request: NextRequest) {
  const authError = authorizeRequest(request);
  if (authError) return authError;

  const parsed = parseListLeadQuery(request.nextUrl.searchParams);
  if (!parsed.success) {
    return jsonError(
      400,
      "INVALID_QUERY",
      "One or more query parameters are invalid.",
      toFieldIssues(parsed.error.issues)
    );
  }

  try {
    const result = await listLeads(parsed.data);
    return jsonSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
