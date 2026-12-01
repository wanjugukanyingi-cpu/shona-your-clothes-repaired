import { expect, it, vi } from "vitest";
import { observeSessionIdentity } from "./session-identity";

it("restores a signed-in admin even when no initial auth event arrives", async () => {
  const publish = vi.fn();
  const stop = observeSessionIdentity(async () => "admin", () => () => {}, publish);
  await vi.waitFor(() => expect(publish).toHaveBeenCalledWith("admin"));
  stop();
});

it("does not restore stale admin identity after signing out", async () => {
  let finishRead: (value: string | null) => void = () => {};
  let update: (value: string | null) => void = () => {};
  const pending = new Promise<string | null>((resolve) => { finishRead = resolve; });
  const publish = vi.fn();
  const stop = observeSessionIdentity(() => pending, (listener) => { update = listener; return () => {}; }, publish);
  update(null);
  finishRead("admin");
  await pending;
  await Promise.resolve();
  expect(publish.mock.calls).toEqual([[null]]);
  stop();
});

it("tracks account changes instead of keeping the former admin identity", async () => {
  let update: (value: string | null) => void = () => {};
  const publish = vi.fn();
  const stop = observeSessionIdentity(async () => null, (listener) => { update = listener; return () => {}; }, publish);
  update("admin");
  update("customer");
  await Promise.resolve();
  expect(publish.mock.calls).toEqual([["admin"], ["customer"]]);
  stop();
});

it("fails closed if the existing session cannot be verified", async () => {
  const publish = vi.fn();
  const stop = observeSessionIdentity(async () => { throw new Error("Unavailable"); }, () => () => {}, publish);
  await vi.waitFor(() => expect(publish).toHaveBeenCalledWith(null));
  stop();
});