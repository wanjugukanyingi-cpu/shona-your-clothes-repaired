import { describe, expect, it, vi } from "vitest";
import { canShowAdminEntrance } from "./admin-entrance";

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
    expect(await canShowAdminEntrance("account", async () => { throw new Error("Unavailable"); })).toBe(false);
  });
  it("does not mistake a raw auth response for permission", async () => {
    expect(await canShowAdminEntrance("account", async () => new Response(null, { status: 401 }))).toBe(false);
  });
});