"use client";

import { useCallback, useState } from "react";
import { signIn as apiSignIn, signOut as apiSignOut } from "@/lib/auth";
import type { User } from "@/types/auth";

/** Client hook for auth forms — replace with real session when FastAPI JWT is wired */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const u = await apiSignIn(email, password);
      setUser(u);
      return u;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign in failed");
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await apiSignOut();
    setUser(null);
  }, []);

  return { user, loading, error, signIn, signOut };
}
