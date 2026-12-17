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

/** Build 1-hour time windows from the slot definitions' time range. */
export function hourWindows(slots: Record<string, SlotDef>): Array<{ start: string; end: string; startMinutes: number; endMinutes: number; label: string }> {
  let minStart = Infinity;
  let maxEnd = -Infinity;
  Object.values(slots).forEach((s) => {
    minStart = Math.min(minStart, slotMinutes(s.start));
    maxEnd = Math.max(maxEnd, slotMinutes(s.end));
  });
  if (minStart === Infinity) return [];
  const startHour = Math.floor(minStart / 60);
  const endHour = Math.ceil(maxEnd / 60);
  const windows: Array<{ start: string; end: string; startMinutes: number; endMinutes: number; label: string }> = [];
  for (let h = startHour; h < endHour; h++) {
    const startMinutes = h * 60;
    const endMinutes = (h + 1) * 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    windows.push({
      start: `${pad(Math.floor(startMinutes / 60))}:${pad(startMinutes % 60)}`,
      end: `${pad(Math.floor(endMinutes / 60))}:${pad(endMinutes % 60)}`,
      startMinutes,
      endMinutes,
      label: `${pad(Math.floor(startMinutes / 60))}:${pad(startMinutes % 60)} \u2013 ${pad(Math.floor(endMinutes / 60))}:${pad(endMinutes % 60)}`,
    });
  }
  return windows;
}

/** Sessions overlapping a given hour window on a given day. A lab spanning multiple hours
 *  appears in each overlapping hour cell. */
export function sessionsInHour(
  byDay: Record<string, TimetableSession[]>,
  day: string,
  hourStartMinutes: number,
  hourEndMinutes: number
): TimetableSession[] {
  return (byDay[day] ?? []).filter((s) => s.startMinutes < hourEndMinutes && s.endMinutes > hourStartMinutes);
}
