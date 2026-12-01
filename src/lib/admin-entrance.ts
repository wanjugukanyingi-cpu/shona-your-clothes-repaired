// This controls navigation visibility only; /admin and its handlers enforce access.
// A failed check (e.g. a session token not yet attached right after Google sign-in
// on a phone) is retried; a definite "not staff" answer is final.
export async function canShowAdminEntrance(
  userId: string | null,
  checkStaff: () => Promise<unknown>,
  retryDelaysMs: number[] = [800, 2000, 4000],
  wait: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<boolean> {
  if (!userId) return false;
  for (let attempt = 0; ; attempt++) {
    try {
      return (await checkStaff()) === true;
    } catch {
      const delay = retryDelaysMs[attempt];
      if (delay === undefined) return false;
      await wait(delay);
    }
  }
}
