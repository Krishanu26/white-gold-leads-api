import { jsonError } from "@/lib/http";
import { ConfigurationError } from "@/lib/supabase";
import { InvalidCanadianPhoneError } from "@/lib/leads/phone";
import { LeadServiceError } from "@/lib/leads/service";

export function handleApiError(error: unknown): Response {
  if (error instanceof LeadServiceError) {
    return jsonError(error.status, error.code, error.message);
  }

  if (error instanceof InvalidCanadianPhoneError) {
    return jsonError(400, "INVALID_PHONE", error.message, [
      { field: "phone", message: error.message }
    ]);
  }

  if (error instanceof ConfigurationError) {
    console.error(error.message);
    return jsonError(
      503,
      "SERVICE_UNAVAILABLE",
      "The database service is not configured. Please try again later."
    );
  }

  // Keep customer payloads and database details out of public-facing logs.
  console.error("Unexpected API error");
  return jsonError(500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred.");
}
