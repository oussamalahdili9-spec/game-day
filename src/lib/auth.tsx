"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { readJSON, writeJSON } from "./storage";
import type { Plan, User } from "./types";

/**
 * Mock authentication. Everything is stored in the browser so every flow works
 * without a backend. Swap these functions for your real auth provider later.
 */
const KEY = "gameday.user";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function nameFromEmail(email: string): string {
  const base = email.split("@")[0].replace(/[._-]+/g, " ").trim();
  return base ? base.replace(/\b\w/g, (c) => c.toUpperCase()) : "Teacher";
}

interface AuthContextValue {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (name: string, email: string, password: string, plan?: Plan) => Promise<User>;
  loginWithGoogle: (plan?: Plan) => Promise<User>;
  continueAsGuest: () => User;
  upgrade: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(readJSON<User | null>(KEY, null));
    setReady(true);
  }, []);

  const save = useCallback((next: User | null) => {
    setUser(next);
    writeJSON(KEY, next);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      await wait(650);
      if (!password) throw new Error("Please enter your password.");
      const previous = readJSON<User | null>(KEY, null);
      const next: User = {
        name: previous?.email === email ? previous.name : nameFromEmail(email),
        email: email.trim().toLowerCase(),
        plan: previous?.email === email ? previous.plan : "free",
      };
      save(next);
      return next;
    },
    [save],
  );

  const signup = useCallback(
    async (name: string, email: string, password: string, plan: Plan = "free") => {
      await wait(750);
      if (password.length < 8) throw new Error("Use at least 8 characters for your password.");
      const next: User = { name: name.trim(), email: email.trim().toLowerCase(), plan };
      save(next);
      return next;
    },
    [save],
  );

  const loginWithGoogle = useCallback(
    async (plan: Plan = "free") => {
      await wait(600);
      const next: User = { name: "Google Teacher", email: "teacher@gmail.com", plan };
      save(next);
      return next;
    },
    [save],
  );

  const continueAsGuest = useCallback(() => {
    const next: User = { name: "Guest Teacher", email: "guest@demo.local", plan: "free", isGuest: true };
    save(next);
    return next;
  }, [save]);

  const upgrade = useCallback(async () => {
    await wait(800);
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, plan: "pro" as Plan };
      writeJSON(KEY, next);
      return next;
    });
  }, []);

  const logout = useCallback(() => save(null), [save]);

  const value = useMemo(
    () => ({ user, ready, login, signup, loginWithGoogle, continueAsGuest, upgrade, logout }),
    [user, ready, login, signup, loginWithGoogle, continueAsGuest, upgrade, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
