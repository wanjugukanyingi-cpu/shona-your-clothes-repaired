import { describe, expect, it, vi } from "vitest";
import { canShowAdminEntrance, checkStaffAccess } from "./admin-entrance";

describe("Admin homepage access", () => {
  it("hides admin access when signed out without calling a protected handler", async () => {
    const check = vi.fn(async () => true);
    expect(await canShowAdminEntrance(null, check)).toBe(false);
    expect(check).not.toHaveBeenCalled();
  });
  it("shows access for a signed-in account authorised by the server", async () => {
    expect(await canShowAdminEntrance("admin-account", async () => true)).toBe(true);
  });
  it.each(["customer", "fundi", "rider"])("hides access for a non-admin %s", async (id) => {
    expect(await canShowAdminEntrance(id, async () => false)).toBe(false);
  });
  it("fails closed when permission checking fails", async () => {
    expect(await canShowAdminEntrance("account", async () => { throw new Error("Unavailable"); }, [], async () => {})).toBe(false);
  });
  it("does not mistake a raw auth response for permission", async () => {
    expect(await canShowAdminEntrance("account", async () => new Response(null, { status: 401 }))).toBe(false);
  });
});
describe("Admin homepage access after sign-in", () => {
  const noWait = async () => {};
  it("shows access when the first check fails but a retry is authorised", async () => {
    let calls = 0;
    const check = async () => { calls += 1; if (calls === 1) throw new Error("Unauthorized"); return true; };
    expect(await canShowAdminEntrance("admin-account", check, [1], noWait)).toBe(true);
    expect(calls).toBe(2);
  });
  it("does not retry a definite non-admin answer", async () => {
    const check = vi.fn(async () => false);
    expect(await canShowAdminEntrance("customer", check, [1, 1], noWait)).toBe(false);
    expect(check).toHaveBeenCalledTimes(1);
  });
  it("fails closed after every retry fails", async () => {
    const check = vi.fn(async () => { throw new Error("Unavailable"); });
    expect(await canShowAdminEntrance("account", check, [1, 1], noWait)).toBe(false);
    expect(check).toHaveBeenCalledTimes(3);
  });
});

describe("Admin sign-in decision", () => {
  const noWait = async () => {};
  it("reports unknown, not a refusal, when the check keeps failing", async () => {
    expect(await checkStaffAccess(async () => { throw new Error("Unauthorized"); }, [1], noWait)).toBe("unknown");
  });
  it("reports a definite refusal for a non-admin", async () => {
    expect(await checkStaffAccess(async () => false, [1], noWait)).toBe("not_staff");
  });
});
