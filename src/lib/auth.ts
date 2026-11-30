import { timingSafeEqual } from "node:crypto";
import { jsonError } from "@/lib/http";

/**
 * Every API route calls this before reading or processing the request body.
 * The expected key is a server-only environment variable and is never returned.
 */
export function authorizeRequest(request: Request): Response | null {
  const expectedKey = process.env.API_KEY;

  if (!expectedKey || expectedKey.length < 32) {
    return jsonError(
      503,
      "SERVER_MISCONFIGURED",
      "The API authentication secret is not configured correctly."
    );
  }

  const providedKey = request.headers.get("x-api-key");
  if (!providedKey) {
    return jsonError(401, "UNAUTHORIZED", "A valid x-api-key header is required.");
  }

  const expected = Buffer.from(expectedKey, "utf8");
  const provided = Buffer.from(providedKey, "utf8");

  // timingSafeEqual requires buffers of equal length.
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    return jsonError(401, "UNAUTHORIZED", "A valid x-api-key header is required.");
  }

  return null;
}
