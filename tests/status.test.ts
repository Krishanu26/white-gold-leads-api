import { describe, expect, it } from "vitest";
import { isAllowedStatusTransition } from "@/lib/leads/status";

describe("lead status transitions", () => {
  it("allows new to contacted", () => {
    expect(isAllowedStatusTransition("new", "contacted")).toBe(true);
  });

  it("allows qualified to closed_won", () => {
    expect(isAllowedStatusTransition("qualified", "closed_won")).toBe(true);
  });

  it("allows a lead to be marked closed_lost from an active status", () => {
    expect(isAllowedStatusTransition("new", "closed_lost")).toBe(true);
    expect(isAllowedStatusTransition("contacted", "closed_lost")).toBe(true);
    expect(isAllowedStatusTransition("qualified", "closed_lost")).toBe(true);
  });

  it("rejects skipping from new directly to qualified", () => {
    expect(isAllowedStatusTransition("new", "qualified")).toBe(false);
  });

  it("does not allow reopening a closed lead", () => {
    expect(isAllowedStatusTransition("closed_won", "contacted")).toBe(false);
    expect(isAllowedStatusTransition("closed_lost", "qualified")).toBe(false);
  });

  it("allows an idempotent request to retain the current status", () => {
    expect(isAllowedStatusTransition("contacted", "contacted")).toBe(true);
  });
});
