import { NextResponse } from "next/server";

export type FieldIssue = {
  field: string;
  message: string;
};

export function jsonSuccess<T>(data: T, status = 200) {
  return NextResponse.json(
    { success: true, data },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  details?: FieldIssue[]
) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details && details.length > 0 ? { details } : {})
      }
    },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function readJsonBody(
  request: Request
): Promise<{ ok: true; data: unknown } | { ok: false; response: Response }> {
  try {
    return { ok: true, data: await request.json() };
  } catch {
    return {
      ok: false,
      response: jsonError(400, "INVALID_JSON", "Request body must contain valid JSON.")
    };
  }
}
