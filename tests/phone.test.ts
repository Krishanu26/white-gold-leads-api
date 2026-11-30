import { describe, expect, it } from "vitest";
import { InvalidCanadianPhoneError, normalizeCanadianPhone } from "@/lib/leads/phone";

describe("normalizeCanadianPhone", () => {
  it("normalizes a 10-digit Canadian number to E.164", () => {
    expect(normalizeCanadianPhone("416-234-5678")).toBe("+14162345678");
  });

  it("normalizes the same number when country code and punctuation are present", () => {
    expect(normalizeCanadianPhone("+1 (416) 234-5678")).toBe("+14162345678");
  });

  it("rejects an invalid number", () => {
    expect(() => normalizeCanadianPhone("12345")).toThrow(InvalidCanadianPhoneError);
  });

  it("rejects extensions instead of silently discarding them", () => {
    expect(() => normalizeCanadianPhone("416-234-5678 ext. 123")).toThrow(
      InvalidCanadianPhoneError
    );
  });

  it("rejects a valid number from a different country", () => {
    expect(() => normalizeCanadianPhone("+44 20 7946 0958")).toThrow(
      InvalidCanadianPhoneError
    );
  });
});
