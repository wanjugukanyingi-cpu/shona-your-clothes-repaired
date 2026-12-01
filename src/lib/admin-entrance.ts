// This controls navigation visibility only; /admin and its handlers enforce access.
export async function canShowAdminEntrance(
  userId: string | null,
  checkStaff: () => Promise<unknown>,
): Promise<boolean> {
  if (!userId) return false;
  return checkStaff().then((allowed) => allowed === true).catch(() => false);
}