import type { Session, SlotDef, TimetableStats } from '@/types/timetable';
import { DAYS, DAY_LABELS } from '@/types/timetable';
import { slotMinutes } from './timetableUtils';

export function computeStats(
  sessions: Session[],
  slots: Record<string, SlotDef>
): TimetableStats {
  const enriched = sessions.map((s) => {
    const slot = slots[s.slot_code];
    return {
      ...s,
      startMinutes: slot ? slotMinutes(slot.start) : 0,
      endMinutes: slot ? slotMinutes(slot.end) : 0,
    };
  });

  const totalSessions = enriched.length;
  const subjects = new Set(enriched.map((s) => s.course_code)).size;
  const faculty = new Set(enriched.map((s) => s.faculty_name)).size;
  const totalHours =
    enriched.reduce((sum, s) => sum + (s.endMinutes - s.startMinutes) / 60, 0) || 0;

  const allSlots = new Set(Object.entries(slots).map(([code]) => code));
  const usedSlots = new Set(enriched.map((s) => `${s.day_of_week}_${s.slot_code}`));
  const freeSlots = allSlots.size - usedSlots.size;

  const sorted = [...enriched].sort((a, b) => a.startMinutes - b.startMinutes);
  const fmt = (s: (typeof enriched)[number]) => {
    const slot = slots[s.slot_code];
    return slot ? `${s.slot_code} ${slot.start} \u2013 ${slot.end}` : s.slot_code;
  };

  const dailySummary: Record<string, { sessions: number; hours: number; label: string }> = {};
  DAYS.forEach((d) => {
    const ds = enriched.filter((s) => s.day_of_week === d);
    dailySummary[d] = {
      sessions: ds.length,
      hours: Math.round(
        ds.reduce((sum, s) => sum + (s.endMinutes - s.startMinutes) / 60, 0) * 10
      ) / 10,
      label: DAY_LABELS[d] ?? d,
    };
  });

  return {
    totalSessions,
    totalHours: Math.round(totalHours * 10) / 10,
    subjects,
    faculty,
    freeSlots,
    earliest: sorted[0] ? { slot: sorted[0].slot_code, label: fmt(sorted[0]) } : null,
    latest: sorted[sorted.length - 1]
      ? { slot: sorted[sorted.length - 1].slot_code, label: fmt(sorted[sorted.length - 1]) }
      : null,
    dailySummary,
  };
}
