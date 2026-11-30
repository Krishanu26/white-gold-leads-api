import { afterEach, describe, expect, it, vi } from "vitest";
import { authorizeRequest } from "@/lib/auth";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("API key authentication", () => {
  it("returns 503 if the server key is not configured", async () => {
    vi.stubEnv("API_KEY", "");
    const response = authorizeRequest(new Request("http://localhost/api/leads"));
    expect(response?.status).toBe(503);
  });

  it("rejects a request without x-api-key", async () => {
    vi.stubEnv("API_KEY", "a".repeat(64));
    const response = authorizeRequest(new Request("http://localhost/api/leads"));
    expect(response?.status).toBe(401);
  });

  it("rejects an incorrect key", () => {
    vi.stubEnv("API_KEY", "a".repeat(64));
    const request = new Request("http://localhost/api/leads", {
      headers: { "x-api-key": "b".repeat(64) }
    });
    expect(authorizeRequest(request)?.status).toBe(401);
  });

  it("accepts the configured key", () => {
    const apiKey = "a".repeat(64);
    vi.stubEnv("API_KEY", apiKey);
    const request = new Request("http://localhost/api/leads", {
      headers: { "x-api-key": apiKey }
    });
    expect(authorizeRequest(request)).toBeNull();
  });
});
