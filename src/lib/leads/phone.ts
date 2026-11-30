import { parsePhoneNumberFromString } from "libphonenumber-js";

export class InvalidCanadianPhoneError extends Error {
  constructor() {
    super("Phone must be a valid Canadian phone number.");
    this.name = "InvalidCanadianPhoneError";
  }
}

/** Accept common Canadian input formats and store one E.164 representation. */
export function normalizeCanadianPhone(input: string): string {
  const parsed = parsePhoneNumberFromString(input, "CA");

  if (!parsed || parsed.ext || !parsed.isValid() || parsed.country !== "CA") {
    throw new InvalidCanadianPhoneError();
  }

  return parsed.number;
}
