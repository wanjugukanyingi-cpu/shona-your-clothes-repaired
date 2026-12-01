import { createContext, useContext } from "react";

// null until auth is resolved; never infer access from an email or browser storage.
export const SessionIdentityContext = createContext<string | null>(null);
export function useSessionIdentity() {
  return useContext(SessionIdentityContext);
}