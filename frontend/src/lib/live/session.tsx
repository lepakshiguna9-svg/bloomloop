"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, api, errorText, type S } from "./api";
import { getIdToken, signOut } from "./auth";

export type LiveUser = S["UserOut"];
export type LiveRole = LiveUser["role"];
type Status = "loading" | "signed-out" | "needs-onboarding" | "ready" | "error";

interface Ctx {
  status: Status;
  user: LiveUser | null;
  error: string | null;
  refresh: () => Promise<void>;
  logout: () => void;
}

const SessionContext = createContext<Ctx | null>(null);

export const liveRoleLabel: Record<LiveRole, string> = {
  organizer: "Organizer",
  decorator: "Decorator",
  recycler: "Recycler",
  collector: "Collector",
  admin: "Administrator",
};

export function LiveSessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<LiveUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const token = await getIdToken();
    if (!token) {
      setUser(null);
      setStatus("signed-out");
      return;
    }
    try {
      const me = await api.get<LiveUser>("/v1/me");
      setUser(me);
      setError(null);
      setStatus("ready");
    } catch (e) {
      if (e instanceof ApiError && (e.code === "profile_not_found" || e.status === 404)) {
        setUser(null);
        setStatus("needs-onboarding");
      } else if (e instanceof ApiError && e.status === 401) {
        setUser(null);
        setStatus("signed-out");
      } else {
        setError(errorText(e));
        setStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    // Reading the stored Cognito session is an external system, so this runs once on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const logout = useCallback(() => {
    signOut();
    setUser(null);
    setStatus("signed-out");
  }, []);

  const value = useMemo(() => ({ status, user, error, refresh, logout }), [status, user, error, refresh, logout]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useLiveSession(): Ctx {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useLiveSession must be used inside LiveSessionProvider");
  return ctx;
}
