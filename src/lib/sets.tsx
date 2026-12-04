"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { idbAvailable, idbDelete, idbGetAll, idbPut } from "./idb";
import { cleanUnusedMedia } from "./media/store";
import { SAMPLE_SETS } from "./sample-sets";
import { readJSON, writeJSON } from "./storage";
import type { QuestionSet } from "./types";
import { uid } from "./utils";

/**
 * Teacher's own question sets (mock database).
 * Saved in IndexedDB, which has room for many sets with pictures. Falls back to
 * localStorage only if IndexedDB isn't available. Sets saved by the earlier
 * localStorage version are moved over automatically.
 */
const LEGACY_KEY = "gameday.sets";

function starterSets(): QuestionSet[] {
  const now = Date.now();
  return SAMPLE_SETS.slice(0, 3).map((s, i) => ({ ...s, id: uid("set"), updatedAt: now - i }));
}

const byRecent = (a: QuestionSet, b: QuestionSet) => b.updatedAt - a.updatedAt;

interface SetsContextValue {
  sets: QuestionSet[];
  ready: boolean;
  /** Last save problem, e.g. the browser is out of space. */
  error: string | null;
  getSet: (id: string) => QuestionSet | undefined;
  saveSet: (set: Omit<QuestionSet, "id" | "updatedAt"> & { id?: string }) => QuestionSet;
  saveMany: (sets: Array<Omit<QuestionSet, "id" | "updatedAt">>) => QuestionSet[];
  deleteSet: (id: string) => void;
}

const SetsContext = createContext<SetsContextValue | null>(null);

export function SetsProvider({ children }: { children: React.ReactNode }) {
  const [sets, setSets] = useState<QuestionSet[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const useIdb = useRef(false);
  const latest = useRef<QuestionSet[]>([]);

  const commit = useCallback((next: QuestionSet[]) => {
    latest.current = next;
    setSets(next);
    if (!useIdb.current) writeJSON(LEGACY_KEY, next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let loaded: QuestionSet[] = [];
      if (idbAvailable()) {
        try {
          loaded = await idbGetAll<QuestionSet>("sets");
          useIdb.current = true;
          if (!loaded.length) {
            const legacy = readJSON<QuestionSet[] | null>(LEGACY_KEY, null);
            loaded = legacy ?? starterSets();
            await Promise.all(loaded.map((s) => idbPut("sets", s)));
            if (legacy) writeJSON(LEGACY_KEY, null);
          }
        } catch {
          useIdb.current = false;
        }
      }
      if (!useIdb.current) {
        loaded = readJSON<QuestionSet[] | null>(LEGACY_KEY, null) ?? starterSets();
        writeJSON(LEGACY_KEY, loaded);
      }
      if (cancelled) return;
      const sorted = [...loaded].sort(byRecent);
      latest.current = sorted;
      setSets(sorted);
      setReady(true);
      if (useIdb.current) cleanUnusedMedia(sorted);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback((record: QuestionSet) => {
    if (!useIdb.current) return;
    idbPut("sets", record)
      .then(() => setError(null))
      .catch(() => setError("This browser is out of space, so the last change wasn't saved. Try removing some large pictures."));
  }, []);

  const getSet = useCallback((id: string) => sets.find((s) => s.id === id), [sets]);

  const saveSet = useCallback<SetsContextValue["saveSet"]>(
    (input) => {
      const record: QuestionSet = { ...input, id: input.id ?? uid("set"), updatedAt: Date.now() };
      const current = latest.current;
      const next = current.some((s) => s.id === record.id)
        ? current.map((s) => (s.id === record.id ? record : s))
        : [record, ...current];
      commit(next.sort(byRecent));
      persist(record);
      if (useIdb.current) setTimeout(() => cleanUnusedMedia(latest.current), 500);
      return record;
    },
    [commit, persist],
  );

  const saveMany = useCallback<SetsContextValue["saveMany"]>(
    (inputs) => {
      const now = Date.now();
      const records = inputs.map((input, i) => ({ ...input, id: uid("set"), updatedAt: now - i }));
      commit([...records, ...latest.current].sort(byRecent));
      records.forEach(persist);
      return records;
    },
    [commit, persist],
  );

  const deleteSet = useCallback(
    (id: string) => {
      const next = latest.current.filter((s) => s.id !== id);
      commit(next);
      if (useIdb.current) idbDelete("sets", id).then(() => cleanUnusedMedia(latest.current)).catch(() => undefined);
    },
    [commit],
  );

  const value = useMemo(
    () => ({ sets, ready, error, getSet, saveSet, saveMany, deleteSet }),
    [sets, ready, error, getSet, saveSet, saveMany, deleteSet],
  );
  return <SetsContext.Provider value={value}>{children}</SetsContext.Provider>;
}

export function useSets(): SetsContextValue {
  const ctx = useContext(SetsContext);
  if (!ctx) throw new Error("useSets must be used inside <SetsProvider>");
  return ctx;
}
