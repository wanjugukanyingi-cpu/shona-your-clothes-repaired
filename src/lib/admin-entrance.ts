// This controls navigation visibility only; /admin and its handlers enforce access.
// A failed check (e.g. a session token not yet attached right after Google sign-in
// on a phone) is retried; a definite "not staff" answer is final.
export type StaffAccess = "staff" | "not_staff" | "unknown";
type Wait = (ms: number) => Promise<void>;
const sleep: Wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const STAFF_RETRY_DELAYS_MS = [800, 2000, 4000];

export async function checkStaffAccess(
  checkStaff: () => Promise<unknown>,
  retryDelaysMs: number[] = STAFF_RETRY_DELAYS_MS,
  wait: Wait = sleep,
): Promise<StaffAccess> {
  for (let attempt = 0; ; attempt++) {
    try {
      return (await checkStaff()) === true ? "staff" : "not_staff";
    } catch {
      const delay = retryDelaysMs[attempt];
      if (delay === undefined) return "unknown";
      await wait(delay);
    }
  }
}

export async function canShowAdminEntrance(
  userId: string | null,
  checkStaff: () => Promise<unknown>,
  retryDelaysMs: number[] = STAFF_RETRY_DELAYS_MS,
  wait: Wait = sleep,
): Promise<boolean> {
  if (!userId) return false;
  return (await checkStaffAccess(checkStaff, retryDelaysMs, wait)) === "staff";
}
