import type { Offering } from '@/types/timetable';
import { useTimetable, isBlockedOffering } from '@/context/TimetableContext';
import { subjectColor } from '@/lib/dataService';
import { User, Clock, ShieldAlert } from 'lucide-react';

interface OfferingCardProps {
  offering: Offering;
  selected: boolean;
  onSelect: (offeringId: string | null) => void;
}

export function OfferingCard({ offering, selected, onSelect }: OfferingCardProps) {
  const { data } = useTimetable();
  const blocked = data ? isBlockedOffering(data, offering.id) : false;
  const full = (offering.seats_remaining ?? 0) <= 0;
  // Selection is gated on seat availability. Blocked status is informational only.
  const disabled = full;

  return (
    <button
      onClick={disabled ? undefined : () => onSelect(selected ? null : offering.id)}
      disabled={disabled}
      className={`
        flex flex-col gap-2 p-3 rounded-xl border transition-all
        ${selected
          ? 'bg-academic-50 dark:bg-academic-900/30 border-academic-600 shadow-sm'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-academic-300 dark:hover:border-academic-500 hover:shadow-md'}
      `}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="subject-badge"
            style={{ color: subjectColor(offering.course_code) }}
          >
            {offering.course_code}
          </span>
          {offering.group_number != null && (
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Group {offering.group_number}
            </span>
          )}
        </div>
        {selected && <User className="w-4 h-4 text-academic-600 dark:text-academic-400" />}
      </div>

      <div className="text-sm font-semibold">{offering.course_name}</div>
      <div className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-400">
        <Clock className="w-3 h-3" /> {offering.faculty_name}
      </div>

      <div className="mt-1 flex items-center justify-between">
        {offering.batch_number != null && (
          <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            Batch {offering.batch_number}
          </div>
        )}
        <div className="text-xs font-mono">
          {offering.seats_remaining}/{offering.max_seats} seats
        </div>
      </div>

      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5">
        <div
          className="h-1.5 rounded-full bg-academic-600"
          style={{ width: `${Math.max(0, Math.min(100, ((offering.max_seats - (offering.seats_remaining ?? 0)) / offering.max_seats) * 100))}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-1">
        {full && (
          <span className="text-xs font-semibold bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 px-2 py-0.5 rounded">
            Fully booked
          </span>
        )}
        {blocked && !full && (
          <span className="text-xs font-semibold bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded">
            Blocked
          </span>
        )}
        {!disabled && !selected && (
          <ShieldAlert className="w-3 h-3 text-academic-600 dark:text-academic-400" />
        )}
      </div>
    </button>
  );
}
