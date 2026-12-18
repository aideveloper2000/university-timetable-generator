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
}

export function TimetableGrid({ sessions, slots, compact = false, hideTeachers = false, hideRooms = false }: TimetableGridProps) {
  const { byDay } = buildTimetable(sessions, slots);
  const windows = hourWindows(slots);

  const byHour: Record<string, Record<number, TimetableSession[]>> = {};
  DAYS.forEach((d) => {
    byHour[d] = {};
    windows.forEach((w) => {
      byHour[d][w.startMinutes] = sessionsInHour(byDay, d, w.startMinutes, w.endMinutes);
    });
  });

  const cellHeight = compact ? 'min-h-[40px]' : 'min-h-[56px]';
  const labelSize = compact ? 'text-[9px]' : 'sm:text-[11px] text-[9px]';
  const courseSize = compact ? 'text-[10px]' : 'sm:text-xs text-[10px]';

  return (
    <div className={`rounded-xl border border-[#25344B] bg-[#111B2D] overflow-hidden ${compact ? 'compact' : ''}`}>
      {/* Header row: Time + days (equal width, no scrolling) */}
      <div className="grid grid-cols-[1fr,_repeat(6,_minmax(0,_1fr))] border-b border-[#25344B] bg-[#0D1728]/50">
        <div className={`px-2 py-3 ${labelSize} font-semibold text-[#718096] border-r border-[#25344B]`}>
          Time <span className="block text-[9px] text-[#9CA3AF]">Period</span>
        </div>
        {DAYS.map((day: string) => (
          <div
            key={day}
            className={`px-1 py-2 sm:px-2 sm:py-3 ${labelSize} font-semibold text-[#718096] border-r border-[#25344B] text-center min-w-0`}
          >
            <span className="block text-[9px] sm:text-[10px] font-semibold text-[#718096]">{day.slice(0, 2)}</span>
            <span className="hidden sm:block text-[9px] text-[#9CA3AF]">{dayLabel(day)}</span>
          </div>
        ))}
      </div>

      {/* Body: 1-hour rows x days (fills width, no horizontal scroll) */}
      <div className="grid grid-cols-[1fr,_repeat(6,_minmax(0,_1fr))]">
        {windows.map((window) => (
          <>
            <div
              key={`${window.startMinutes}-label`}
              className={`px-2 py-2.5 ${labelSize} font-medium text-[#718096] border-r border-b border-[#25344B] bg-[#070B14] min-w-0`}
            >
              {window.label}
            </div>
            {DAYS.map((day: string) => (
              <div key={`${day}-${window.startMinutes}`} className={`cell border-t border-r border-b border-[#25344B] bg-[#111B2D] ${cellHeight} relative min-w-0`}>
                {byHour[day][window.startMinutes].map((s) => (
                  <div key={s.id} className="rounded-lg p-1.5 border border-current/20 relative group" style={{ borderLeftColor: subjectColor(s.course_code), borderLeftWidth: '3px' }}>
                    {/* Default: only subject code + start-end time */}
                    <div className="flex items-start justify-between gap-1 mb-0.5">
                      <span
                        className={`${courseSize} font-bold uppercase tracking-wider block`}
                        style={{ color: subjectColor(s.course_code) }}
                      >
                        {s.course_code}
                      </span>
                      {s.slot_code.includes('_L') && <Microscope className={compact ? 'w-2 h-2' : 'w-2.5 h-2.5'} />}
                    </div>
                    <div className={`${courseSize} font-medium`}>{window.start} – {window.end}</div>
                    {/* Hover tooltip */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-[#070B14]/95 text-white rounded p-2 pointer-events-none flex flex-col">
                      <div className="text-[10px] font-bold text-[#F8FAFC]">{s.course_code}</div>
                      <div className="text-xs text-[#A1AEC2]">{s.course_name}</div>
                      {!hideTeachers && <div className="text-xs text-[#A1AEC2]">{s.faculty_name}</div>}
                      <div className="text-[9px] text-[#3B82F6]">{window.start} – {window.end}</div>
                      <div className="text-[9px] text-[#718096]">{dayLabel(s.day_of_week)}</div>
                      {!hideRooms && <div className="text-[9px] text-[#718096]">{s.room_name ?? 'TBA'}</div>}
                    </div>
                  </div>
                ))}
                {byHour[day][window.startMinutes].length === 0 && (
                  <div className="text-[9px] text-[#4B5563]">—</div>
                )}
              </div>
            ))}
          </>
        ))}
      </div>
    </div>
  );
}
