import { describe, expect, it } from "vitest";
import {
  createLeadSchema,
  parseListLeadQuery,
  patchLeadSchema
} from "@/lib/leads/validation";

const validLead = {
  name: "  Alex Morgan  ",
  phone: "416-234-5678",
  source: "website"
};

describe("createLeadSchema", () => {
  it("accepts required fields and trims the name", () => {
    const result = createLeadSchema.safeParse(validLead);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBe("Alex Morgan");
  });

  it("accepts optional lead information", () => {
    const result = createLeadSchema.safeParse({
      ...validLead,
      email: "alex@example.com",
      budget: 650000,
      looking_for: "  Detached house  "
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.looking_for).toBe("Detached house");
      expect(result.data.budget).toBe(650000);
    }
  });

  it("rejects a missing required name", () => {
    expect(createLeadSchema.safeParse({ phone: validLead.phone, source: "website" }).success)
      .toBe(false);
  });

  it("treats blank or null optional values as omitted", () => {
    const result = createLeadSchema.safeParse({
      ...validLead,
      email: null,
      budget: null,
      looking_for: " "
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBeUndefined();
      expect(result.data.budget).toBeUndefined();
      expect(result.data.looking_for).toBeUndefined();
    }
  });

  it("rejects an invalid email", () => {
    expect(createLeadSchema.safeParse({ ...validLead, email: "not-an-email" }).success)
      .toBe(false);
  });

  it("rejects an unsupported source", () => {
    expect(createLeadSchema.safeParse({ ...validLead, source: "tiktok" }).success)
      .toBe(false);
  });

  it("rejects a negative budget", () => {
    expect(createLeadSchema.safeParse({ ...validLead, budget: -1 }).success).toBe(false);
  });

  it("rejects caller-supplied status because status is API-managed", () => {
    expect(
      createLeadSchema.safeParse({ ...validLead, status: "closed_won" }).success
    ).toBe(false);
  });
});

describe("patchLeadSchema", () => {
  it("accepts a status change", () => {
    expect(patchLeadSchema.safeParse({ status: "contacted" }).success).toBe(true);
  });

  it("accepts a note and trims surrounding whitespace", () => {
    const result = patchLeadSchema.safeParse({ note: "  Called customer.  " });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.note).toBe("Called customer.");
  });

  it("rejects an empty patch", () => {
    expect(patchLeadSchema.safeParse({}).success).toBe(false);
  });

  it("rejects an empty note", () => {
    expect(patchLeadSchema.safeParse({ note: "  " }).success).toBe(false);
  });
});

describe("parseListLeadQuery", () => {
  it("uses safe defaults", () => {
    const result = parseListLeadQuery(new URLSearchParams());
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toEqual({ page: 1, limit: 20 });
  });

  it("parses filters and pagination", () => {
    const result = parseListLeadQuery(
      new URLSearchParams("status=qualified&source=website&page=2&limit=50")
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        status: "qualified",
        source: "website",
        page: 2,
        limit: 50
      });
    }
  });

  it("rejects an unsupported filter", () => {
    expect(parseListLeadQuery(new URLSearchParams("status=pending")).success).toBe(false);
  });

  it("rejects a page size greater than 100", () => {
    expect(parseListLeadQuery(new URLSearchParams("limit=101")).success).toBe(false);
  });
});
