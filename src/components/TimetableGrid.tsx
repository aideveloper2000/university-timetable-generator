import type { Session, SlotDef, TimetableSession } from '@/types/timetable';
import { DAYS } from '@/types/timetable';
import { buildTimetable, dayLabel, hourWindows, sessionsInHour } from '@/lib/timetableUtils';
import { subjectColor } from '@/lib/dataService';
import { Microscope } from 'lucide-react';

interface TimetableGridProps {
  sessions: Session[];
  slots: Record<string, SlotDef>;
  compact?: boolean;
  hideTeachers?: boolean;
  hideRooms?: boolean;
  hideBatches?: boolean;
}

export function TimetableGrid({ sessions, slots, compact = false, hideTeachers = false, hideRooms = false, hideBatches = false }: TimetableGridProps) {
  const { byDay } = buildTimetable(sessions, slots);
  const windows = hourWindows(slots);

  const byHour: Record<string, Record<number, TimetableSession[]>> = {};
  DAYS.forEach((d) => {
    byHour[d] = {};
    windows.forEach((w) => {
      byHour[d][w.startMinutes] = sessionsInHour(byDay, d, w.startMinutes, w.endMinutes);
    });
  });

  const cellHeight = compact ? 'min-h-[40px]' : 'min-h-[64px]';
  const labelSize = compact ? 'text-[9px]' : 'text-[11px]';
  const courseSize = compact ? 'text-[10px]' : 'text-xs';

  return (
    <div className={`rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden ${compact ? 'compact' : ''}`}>
      {/* Header row: Time + days (equal width, no scrolling) */}
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
        <div className={`px-2 py-3 ${labelSize} font-semibold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700`}>
          Time <span className="block text-[9px] text-slate-400">Period</span>
        </div>
        {DAYS.map((day: string) => (
          <div
            key={day}
            className={`px-2 py-3 ${labelSize} font-semibold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700 text-center`}
          >
            {dayLabel(day)} <span className="block text-[9px] text-slate-400">{day.slice(0, 2)}</span>
          </div>
        ))}
      </div>

      {/* Body: 1-hour rows x days (fills width, no horizontal scroll) */}
      <div className="grid grid-cols-7">
        {windows.map((window) => (
          <>
            <div
              key={`${window.startMinutes}-label`}
              className={`px-2 py-2.5 ${labelSize} font-medium text-slate-500 dark:text-slate-400 border-r border-b border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30`}
            >
              {window.label} <br />
              <span className="text-[9px] uppercase tracking-wider text-slate-400">
                {window.startMinutes < 12 * 60 ? 'Morning' : 'Afternoon'}
              </span>
            </div>
            {DAYS.map((day: string) => (
              <div
                key={`${day}-${window.startMinutes}`}
                className={`cell border-t border-r border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${cellHeight}`}
              >
                {byHour[day][window.startMinutes].map((s) => (
                  <div
                    key={s.id}
                    className="rounded-lg p-1.5 border border-current/20 relative group"
                    style={{
                      borderLeftColor: subjectColor(s.course_code),
                      borderLeftWidth: '3px',
                    }}
                  >
                    <div className="flex items-start justify-between gap-1 mb-0.5">
                      <span
                        className={`${courseSize} font-bold uppercase tracking-wider block`}
                        style={{ color: subjectColor(s.course_code) }}
                      >
                        {s.course_code}
                      </span>
                      {s.slot_code.includes('_L') && <Microscope className={compact ? 'w-2 h-2' : 'w-2.5 h-2.5'} />}
                    </div>
                    <div className={`${courseSize} font-medium`}>{s.course_name}</div>
                    {!hideTeachers && (
                      <div className="text-[8px] text-slate-500 dark:text-slate-400 block">{s.faculty_name}</div>
                    )}
                    {!hideRooms && (
                      <div className="text-[8px] text-slate-500 dark:text-slate-400 block">
                        {s.room_name ?? 'TBA'}
                      </div>
                    )}
                    {!hideBatches && s.group_number != null && (
                      <div className="text-[8px] text-slate-500 dark:text-slate-400 block">
                        Group {s.group_number}{s.batch_name != null ? ` · Batch {s.batch_name}` : ''}
                      </div>
                    )}
                  </div>
                ))}
                {byHour[day][window.startMinutes].length === 0 && (
                  <div className="text-[9px] text-slate-300 dark:text-slate-700">—</div>
                )}
              </div>
            ))}
          </>
        ))}
      </div>
    </div>
  );
}
