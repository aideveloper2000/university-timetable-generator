import type { Session, SlotDef } from '@/types/timetable';
import { DAYS } from '@/types/timetable';
import { gridRows, sessionsInCell, dayLabel, formatTimeRange } from '@/lib/timetableUtils';
import { subjectColor } from '@/lib/dataService';
import { Microscope } from 'lucide-react';

interface TimetableGridProps {
  sessions: Session[];
  slots: Record<string, SlotDef>;
  compact?: boolean;
}

export function TimetableGrid({ sessions, slots, compact = false }: TimetableGridProps) {
  const rows = gridRows(slots);
  const byDay: Record<string, Session[]> = {};
  DAYS.forEach((d) => (byDay[d] = []));
  sessions.forEach((s) => {
    if (byDay[s.day_of_week]) byDay[s.day_of_week].push(s);
    else byDay[s.day_of_week] = [s];
  });

  return (
    <div className={`rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden ${compact ? 'compact' : ''}`}>
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
        <div className="px-2 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700">
          Time <span className="block text-[10px] text-slate-400">Period</span>
        </div>
        {DAYS.map((day: string) => (
          <div
            key={day}
            className="px-2 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700 text-center"
          >
            {dayLabel(day)} <span className="block text-[10px] text-slate-400">{day.slice(0, 2)}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {rows.map((slot) => (
          <>
            <div key={`${slot.slot_code}-label`} className="px-2 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 border-r border-b border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30">
              {formatTimeRange(slot)} <br />
              <span className="text-[10px] uppercase tracking-wider text-slate-400">
                {slot.type === 'lab' ? 'Lab' : 'Theory'}
              </span>
            </div>
            {DAYS.map((day: string) => (
              <div
                key={`${day}-${slot.slot_code}`}
                className="cell border-t border-r border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                {sessionsInCell(byDay, day, slot.slot_code).map((s) => (
                  <div
                    key={s.id}
                    className="rounded-lg p-2 border border-current relative group"
                    style={{
                      borderLeftColor: subjectColor(s.course_code),
                      borderLeftWidth: '3px',
                    }}
                  >
                    <div className="flex items-start justify-between gap-1 mb-0.5">
                      <span
                        className="text-xs font-bold uppercase tracking-wider"
                        style={{ color: subjectColor(s.course_code) }}
                      >
                        {s.course_code}
                      </span>
                      {s.slot_code.includes('_L') && <Microscope className="w-3 h-3" />}
                    </div>
                    <div className="text-xs font-medium">{s.course_name}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{s.faculty_name}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {s.room_name} ({s.room_code}) <span className="hidden sm:inline">· {dayLabel(s.day_of_week)}</span>
                    </div>
                  </div>
                ))}
                {sessionsInCell(byDay, day, slot.slot_code).length === 0 && (
                  <div className="text-[10px] text-slate-300 dark:text-slate-700">—</div>
                )}
              </div>
            ))}
          </>
        ))}
      </div>
    </div>
  );
}
