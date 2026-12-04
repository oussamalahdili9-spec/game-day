"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SAMPLE_SETS } from "./sample-sets";
import { readJSON, writeJSON } from "./storage";
import type { QuestionSet } from "./types";
import { uid } from "./utils";

/** Teacher's own question sets, kept in the browser (mock database). */
const KEY = "gameday.sets";

function starterSets(): QuestionSet[] {
  return SAMPLE_SETS.slice(0, 3).map((s) => ({ ...s, id: uid("set"), updatedAt: Date.now() }));
}

interface SetsContextValue {
  sets: QuestionSet[];
  ready: boolean;
  getSet: (id: string) => QuestionSet | undefined;
  saveSet: (set: Omit<QuestionSet, "id" | "updatedAt"> & { id?: string }) => QuestionSet;
  deleteSet: (id: string) => void;
}

const SetsContext = createContext<SetsContextValue | null>(null);

export function SetsProvider({ children }: { children: React.ReactNode }) {
  const [sets, setSets] = useState<QuestionSet[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = readJSON<QuestionSet[] | null>(KEY, null);
    const initial = stored ?? starterSets();
    setSets(initial);
    if (!stored) writeJSON(KEY, initial);
    setReady(true);
  }, []);

  const persist = useCallback((next: QuestionSet[]) => {
    setSets(next);
    writeJSON(KEY, next);
  }, []);

  const getSet = useCallback((id: string) => sets.find((s) => s.id === id), [sets]);

  const saveSet = useCallback<SetsContextValue["saveSet"]>(
    (input) => {
      const record: QuestionSet = { ...input, id: input.id ?? uid("set"), updatedAt: Date.now() };
      const exists = sets.some((s) => s.id === record.id);
      persist(exists ? sets.map((s) => (s.id === record.id ? record : s)) : [record, ...sets]);
      return record;
    },
    [sets, persist],
  );

  const deleteSet = useCallback((id: string) => persist(sets.filter((s) => s.id !== id)), [sets, persist]);

  const value = useMemo(() => ({ sets, ready, getSet, saveSet, deleteSet }), [sets, ready, getSet, saveSet, deleteSet]);
  return <SetsContext.Provider value={value}>{children}</SetsContext.Provider>;
}

export function useSets(): SetsContextValue {
  const ctx = useContext(SetsContext);
  if (!ctx) throw new Error("useSets must be used inside <SetsProvider>");
  return ctx;
}
