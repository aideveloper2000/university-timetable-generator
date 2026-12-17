import type { MenuData, Session, SlotDef, TimetableSession } from '@/types/timetable';
import { DAY_LABELS } from '@/types/timetable';
import { enrichSession } from './timetableUtils';

export function detectConflicts(sessions: Session[], slots: Record<string, SlotDef>) {
  const enriched: TimetableSession[] = sessions.map((s) => enrichSession(s, slots));

  const seen = new Set<string>();
  const duplicates: TimetableSession[] = [];
  const unique: TimetableSession[] = [];
  enriched.forEach((s) => {
    if (seen.has(s.id)) duplicates.push(s);
    else {
      seen.add(s.id);
      unique.push(s);
    }
  });

  const conflicts: Array<{
    type: 'duplicate' | 'overlap' | 'faculty';
    severity: 'error';
    message: string;
    sessions: Session[];
  }> = [];

  if (duplicates.length) {
    conflicts.push({
      type: 'duplicate',
      severity: 'error',
      message: `${duplicates.length} duplicate session entry/entries detected and merged`,
      sessions: duplicates,
    });
  }

  for (let i = 0; i < unique.length; i++) {
    for (let j = i + 1; j < unique.length; j++) {
      const a = unique[i];
      const b = unique[j];
      if (a.day_of_week !== b.day_of_week) continue;
      const overlaps = a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes;
      if (!overlaps) continue;
      const day = DAY_LABELS[a.day_of_week] ?? a.day_of_week;
      if (a.faculty_id === b.faculty_id) {
        conflicts.push({
          type: 'faculty',
          severity: 'error',
          message: `Faculty "${a.faculty_name}" is double-booked on ${day}: ${a.course_code} (${a.slot_code}) and ${b.course_code} (${b.slot_code})`,
          sessions: [a, b],
        });
      } else {
        conflicts.push({
          type: 'overlap',
          severity: 'error',
          message: `Overlapping sessions on ${day}: ${a.course_code} (${a.slot_code}) and ${b.course_code} (${b.slot_code})`,
          sessions: [a, b],
        });
      }
    }
  }

  return conflicts;
}

export function missingSessionWarnings(
  selections: Record<string, string>,
  data: MenuData
) {
  const warnings: Array<{
    bucketId: string;
    bucketName: string;
    offeringId: string;
    offeringCode: string;
  }> = [];
  for (const [bucketId, offeringId] of Object.entries(selections)) {
    const bucket = data.buckets.find((b) => b.id === bucketId);
    const offering = bucket?.offerings.find((o) => o.id === offeringId);
    if (!offering) continue;
    const sessions = data.sessions_by_offering_id[offeringId];
    const crossRef = Object.values(data.sessions_by_offering_id)
      .flat()
      .filter((s) => s.offering_id === offeringId);
    if (!sessions?.length && !crossRef.length) {
      warnings.push({
        bucketId,
        bucketName: bucket?.name ?? 'Bucket',
        offeringId,
        offeringCode: `${offering.course_code} — ${offering.course_name}`,
      });
    }
  }
  return warnings;
}
