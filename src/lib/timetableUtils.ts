import type { Session, SlotDef, TimetableSession } from '@/types/timetable';
import { DAYS, DAY_LABELS } from '@/types/timetable';

export function slotMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function enrichSession(s: Session, slots: Record<string, SlotDef>): TimetableSession {
  const slot = slots[s.slot_code];
  return {
    ...s,
    startMinutes: slot ? slotMinutes(slot.start) : 0,
    endMinutes: slot ? slotMinutes(slot.end) : 0,
  };
}

export function buildTimetable(sessions: Session[], slots: Record<string, SlotDef>) {
  const enriched = sessions.map((s) => enrichSession(s, slots));
  const byDay: Record<string, TimetableSession[]> = {};
  DAYS.forEach((d) => (byDay[d] = []));
  enriched.forEach((s) => {
    if (byDay[s.day_of_week]) byDay[s.day_of_week].push(s);
    else byDay[s.day_of_week] = [s];
  });
  Object.values(byDay).forEach((arr) =>
    arr.sort((a, b) => a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes)
  );
  return { sessions: enriched, byDay };
}

/** Canonical grid rows: unique slot codes across the week, ordered by start time. */
export function gridRows(slots: Record<string, SlotDef>): SlotDef[] {
  const byCode = new Map<string, SlotDef>();
  Object.entries(slots).forEach(([code, s]) => {
    const def = { ...s, slot_code: code };
    if (!byCode.has(code) || slotMinutes(def.start) < slotMinutes(byCode.get(code)!.start)) {
      byCode.set(code, def);
    }
  });
  return [...byCode.values()].sort(
    (a, b) => slotMinutes(a.start) - slotMinutes(b.start) || a.slot_code.localeCompare(b.slot_code)
  );
}

export function sessionsInCell(byDay: Record<string, Session[]>, day: string, slotCode: string): Session[] {
  return (byDay[day] ?? []).filter((s) => s.slot_code === slotCode);
}

export function formatTimeRange(slot: SlotDef | null): string {
  if (!slot) return '--:--';
  return `${slot.start} \u2013 ${slot.end}`;
}

export function dayLabel(code: string): string {
  return DAY_LABELS[code] ?? code;
}
