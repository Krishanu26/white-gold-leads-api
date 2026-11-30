import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as createRoute, GET as listRoute } from "@/app/api/leads/route";
import { GET as getRoute, PATCH as patchRoute } from "@/app/api/leads/[id]/route";
import { LeadServiceError } from "@/lib/leads/service";
import * as leadService from "@/lib/leads/service";

vi.mock("@/lib/leads/service", () => ({
  createLead: vi.fn(),
  listLeads: vi.fn(),
  getLead: vi.fn(),
  patchLead: vi.fn(),
  LeadServiceError: class LeadServiceError extends Error {
    constructor(message: string, public status: number, public code: string) {
      super(message);
    }
  }
}));

const apiKey = "a".repeat(64);
const leadId = "11111111-1111-4111-8111-111111111111";
const sampleLead = {
  id: leadId,
  name: "Alex Morgan",
  phone: "+14162345678",
  email: null,
  source: "website",
  budget: null,
  looking_for: null,
  status: "new",
  created_at: "2026-11-30T10:00:00.000Z",
  updated_at: "2026-11-30T10:00:00.000Z"
};

function authHeaders() {
  return { "x-api-key": apiKey, "content-type": "application/json" };
}

beforeEach(() => {
  vi.stubEnv("API_KEY", apiKey);
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("leads API route handlers", () => {
  it("rejects a create request without an API key", async () => {
    const request = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Alex", phone: "4162345678", source: "website" })
    });
    const response = await createRoute(request);
    expect(response.status).toBe(401);
    expect(leadService.createLead).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid create input before calling the service", async () => {
    const request = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ name: "Alex", phone: "4162345678", email: "bad", source: "website" })
    });
    const response = await createRoute(request);
    expect(response.status).toBe(400);
    expect(leadService.createLead).not.toHaveBeenCalled();
  });

  it("returns 201 for a valid lead creation", async () => {
    vi.mocked(leadService.createLead).mockResolvedValue(sampleLead as never);
    const request = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ name: "Alex Morgan", phone: "416-234-5678", source: "website" })
    });
    const response = await createRoute(request);
    expect(response.status).toBe(201);
    expect((await response.json()).data.id).toBe(leadId);
  });

  it("returns 400 for malformed JSON", async () => {
    const request = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: authHeaders(),
      body: "{invalid-json"
    });
    const response = await createRoute(request);
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("INVALID_JSON");
  });

  it("returns 400 for invalid list filters", async () => {
    const request = new NextRequest("http://localhost/api/leads?status=waiting", {
      headers: { "x-api-key": apiKey }
    });
    const response = await listRoute(request);
    expect(response.status).toBe(400);
    expect(leadService.listLeads).not.toHaveBeenCalled();
  });

  it("returns a paginated list for valid query parameters", async () => {
    vi.mocked(leadService.listLeads).mockResolvedValue({
      leads: [sampleLead as never],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 }
    });
    const request = new NextRequest("http://localhost/api/leads?source=website&page=1&limit=20", {
      headers: { "x-api-key": apiKey }
    });
    const response = await listRoute(request);
    expect(response.status).toBe(200);
    expect((await response.json()).data.pagination.total).toBe(1);
  });

  it("returns 404 when a valid UUID does not exist", async () => {
    vi.mocked(leadService.getLead).mockResolvedValue(null);
    const response = await getRoute(
      new Request(`http://localhost/api/leads/${leadId}`, { headers: authHeaders() }),
      { params: Promise.resolve({ id: leadId }) }
    );
    expect(response.status).toBe(404);
  });

  it("returns a lead with its note history", async () => {
    vi.mocked(leadService.getLead).mockResolvedValue({
      lead: sampleLead as never,
      notes: []
    });
    const response = await getRoute(
      new Request(`http://localhost/api/leads/${leadId}`, { headers: authHeaders() }),
      { params: Promise.resolve({ id: leadId }) }
    );
    expect(response.status).toBe(200);
    expect((await response.json()).data.lead.id).toBe(leadId);
  });

  it("returns 400 for an invalid lead ID", async () => {
    const response = await getRoute(
      new Request("http://localhost/api/leads/not-a-uuid", { headers: authHeaders() }),
      { params: Promise.resolve({ id: "not-a-uuid" }) }
    );
    expect(response.status).toBe(400);
    expect(leadService.getLead).not.toHaveBeenCalled();
  });

  it("returns 400 when PATCH has neither status nor note", async () => {
    const response = await patchRoute(
      new Request(`http://localhost/api/leads/${leadId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({})
      }),
      { params: Promise.resolve({ id: leadId }) }
    );
    expect(response.status).toBe(400);
    expect(leadService.patchLead).not.toHaveBeenCalled();
  });

  it("returns 200 when a PATCH updates the lead and appends a note", async () => {
    vi.mocked(leadService.patchLead).mockResolvedValue({
      lead: { ...sampleLead, status: "contacted" } as never,
      notes: []
    });
    const response = await patchRoute(
      new Request(`http://localhost/api/leads/${leadId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status: "contacted", note: "Called the customer." })
      }),
      { params: Promise.resolve({ id: leadId }) }
    );
    expect(response.status).toBe(200);
    expect((await response.json()).data.lead.status).toBe("contacted");
  });

  it("maps a duplicate lead to 409", async () => {
    vi.mocked(leadService.createLead).mockRejectedValue(
      new LeadServiceError("A lead with this phone number already exists.", 409, "DUPLICATE_LEAD")
    );
    const request = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ name: "Alex Morgan", phone: "416-234-5678", source: "website" })
    });
    const response = await createRoute(request);
    expect(response.status).toBe(409);
  });

  it("maps an invalid status transition to 409", async () => {
    vi.mocked(leadService.patchLead).mockRejectedValue(
      new LeadServiceError("This status transition is not allowed.", 409, "INVALID_STATUS_TRANSITION")
    );
    const response = await patchRoute(
      new Request(`http://localhost/api/leads/${leadId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status: "closed_won" })
      }),
      { params: Promise.resolve({ id: leadId }) }
    );
    expect(response.status).toBe(409);
  });
});
