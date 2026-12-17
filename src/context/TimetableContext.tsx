import { createContext, useContext, useCallback, useState, useEffect, useMemo, type ReactNode } from 'react';
import type { MenuData, Offering, SavedTimetable, TimetableStats } from '@/types/timetable';
import {
  loadMenu,
  getSessionsForOffering,
  isOfferingSelectable,
  isBlocked,
} from '@/lib/dataService';
import { detectConflicts, missingSessionWarnings } from '@/lib/conflictDetection';
import { computeStats } from '@/lib/statistics';
import { useToast } from '@/components/Toast';
const STORAGE_KEY = 'utg_saved_timetables_v1';

interface TimetableContextValue {
  data: MenuData | null;
  loading: boolean;
  error: string | null;
  selections: Record<string, string>;
  setSelection: (bucketId: string, offeringId: string | null) => void;
  clearSelection: (bucketId: string) => void;
  generate: () => {
    sessions: any[];
    conflicts: any[];
    warnings: any[];
    stats: TimetableStats;
  } | null;
  saved: SavedTimetable[];
  saveTimetable: (name: string) => void;
  loadSaved: (id: string) => boolean;
  deleteSaved: (id: string) => void;
  renameSaved: (id: string, name: string) => void;
}

const TimetableContext = createContext<TimetableContextValue | null>(null);

export function TimetableProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<MenuData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<SavedTimetable[]>([]);

  useEffect(() => {
    loadMenu()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSaved(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      /* ignore */
    }
  }, [saved]);

  const setSelection = useCallback((bucketId: string, offeringId: string | null) => {
    setSelections((prev) => {
      if (offeringId === null) {
        const { [bucketId]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [bucketId]: offeringId };
    });
  }, []);

  const clearSelection = useCallback((bucketId: string) => {
    setSelection(bucketId, null);
  }, [setSelection]);

  const generate = useCallback(() => {
    if (!data) return null;
    const sessionLists = Object.entries(selections).map(([_bucketId, offeringId]) =>
      getSessionsForOffering(data, offeringId)
    );
    const sessions = sessionLists.flat();
    const conflicts = detectConflicts(sessions, data.slot_definitions);
    const warnings = missingSessionWarnings(selections, data);
    const stats = computeStats(sessions, data.slot_definitions);
    return { sessions, conflicts, warnings, stats };
  }, [data, selections]);

  const saveTimetable = useCallback(
    (name: string) => {
      if (!data) return;
      const entry: SavedTimetable = {
        id: crypto.randomUUID(),
        name: name.trim() || 'Untitled Timetable',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        departmentId: data.department_id,
        studyYear: data.study_year,
        studySemester: data.study_semester,
        selections,
      };
      setSaved((prev) => [entry, ...prev]);
    },
    [data, selections]
  );

  const loadSaved = useCallback((id: string): boolean => {
    const entry = saved.find((s) => s.id === id);
    if (!entry) return false;
    setSelections(entry.selections);
    return true;
  }, [saved]);

  const deleteSaved = useCallback((id: string) => {
    setSaved((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const renameSaved = useCallback((id: string, name: string) => {
    setSaved((prev) =>
      prev.map((s) => (s.id === id ? { ...s, name: name.trim(), updatedAt: new Date().toISOString() } : s))
    );
  }, []);

  const value = useMemo(
    () => ({
      data,
      loading,
      error,
      selections,
      setSelection,
      clearSelection,
      generate,
      saved,
      saveTimetable,
      loadSaved,
      deleteSaved,
      renameSaved,
    }),
    [data, loading, error, selections, generate, saved, saveTimetable, loadSaved, deleteSaved, renameSaved]
  );

  return <TimetableContext.Provider value={value}>{children}</TimetableContext.Provider>;
}

export function useTimetable() {
  const ctx = useContext(TimetableContext);
  if (!ctx) throw new Error('useTimetable must be used within TimetableProvider');
  return ctx;
}

export function useTimetableToast() {
  return useToast();
}

export function isSelectable(offering: Offering) {
  return isOfferingSelectable(offering);
}

export function isBlockedOffering(data: MenuData, offeringId: string) {
  return isBlocked(data, offeringId);
}
