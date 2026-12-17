import type { Bucket } from '@/types/timetable';
import { useTimetable } from '@/context/TimetableContext';
import { OfferingCard } from './OfferingCard';
import { Target } from 'lucide-react';

interface BucketCardProps {
  bucket: Bucket;
}

export function BucketCard({ bucket }: BucketCardProps) {
  const { selections, setSelection } = useTimetable();
  const selectedId = selections[bucket.id];
  const selectedOffering = bucket.offerings.find((o) => o.id === selectedId);
  const selectableCount = bucket.offerings.filter((o) => (o.seats_remaining ?? 0) > 0 && !o.is_frozen).length;

  return (
    <section className="glass-panel rounded-xl p-4 mb-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">{bucket.name}</h3>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span className="flex items-center gap-1">
              <Target className="w-3 h-3" /> {bucket.selection_policy}
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {bucket.min_selection}\u2013{bucket.max_selection} selection{bucket.max_selection !== 1 ? 's' : ''}
            </span>
            {bucket.parallel_group_number != null && (
              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                Parallel group {bucket.parallel_group_number}
              </span>
            )}
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {selectableCount}/{bucket.offerings.length} available
            </span>
          </div>
        </div>
        {selectedOffering && (
          <div className="flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <div className="text-xs text-slate-500 dark:text-slate-400">Selected</div>
              <div className="text-sm font-semibold">{selectedOffering.course_code}</div>
              <div className="text-xs text-slate-600 dark:text-slate-400">{selectedOffering.faculty_name}</div>
            </div>
            <button
              onClick={() => setSelection(bucket.id, null)}
              className="text-xs rounded px-2 py-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-800"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {bucket.offerings.map((o) => (
          <OfferingCard
            key={o.id}
            offering={o}
            selected={selectedId === o.id}
            onSelect={(id) => setSelection(bucket.id, id)}
          />
        ))}
      </div>
    </section>
  );
}
