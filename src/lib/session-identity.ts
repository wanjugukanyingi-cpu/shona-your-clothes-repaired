/** Restore an existing session without allowing a slow read to overwrite sign-out. */
export function observeSessionIdentity(
  readIdentity: () => Promise<string | null>,
  subscribe: (update: (userId: string | null) => void) => () => void,
  publish: (userId: string | null) => void,
) {
  let active = true;
  let revision = 0;
  const unsubscribe = subscribe((userId) => {
    revision += 1;
    if (active) publish(userId);
  });
  const initialRevision = revision;
  void readIdentity().catch(() => null).then((userId) => {
    if (active && revision === initialRevision) publish(userId);
  });
  return () => { active = false; unsubscribe(); };
}