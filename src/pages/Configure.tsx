import { useTimetable } from '@/context/TimetableContext';
import { requiredBucketIds } from '@/lib/dataService';
import { BucketCard } from '@/components/BucketCard';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { Play } from 'lucide-react';

export function Configure() {
  const { data, selections, generate } = useTimetable();
  const navigate = useNavigate();

  if (!data) return null;

  const required = requiredBucketIds(data);
  const missing = required.filter((b) => !selections[b]);
  const allFilled = missing.length === 0;

  const handleGenerate = () => {
    const result = generate();
    if (!result) return;
    navigate('/timetable');
  };

  useEffect(() => {
    if (allFilled) {
      navigate('/timetable');
    }
  }, [allFilled, navigate]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Configure timetable</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Select one offering for every required bucket. Selections are validated against min/max
            and seat availability from menu.json.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-sm">
            {missing.length > 0 ? (
              <span className="text-amber-700 dark:text-amber-400 font-semibold">
                {missing.length} required bucket{missing.length !== 1 ? 's' : ''} pending
              </span>
            ) : (
              <span className="text-green-700 dark:text-green-400 font-semibold">All buckets complete</span>
            )}
          </p>
          <button
            onClick={handleGenerate}
            disabled={!allFilled}
            className="btn-primary disabled:opacity-50"
          >
            {allFilled ? (
              <>
                <Play className="w-4 h-4 mr-2" /> Generate timetable
              </>
            ) : (
              <>Complete selections first</>
            )}
          </button>
        </div>
      </div>

      {data.buckets.map((b) => (
        <BucketCard key={b.id} bucket={b} />
      ))}

      <div className="glass-panel rounded-xl p-4">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">Selection summary</h3>
        <div className="space-y-2 text-sm">
          {data.buckets.map((b) => {
            const id = selections[b.id];
            const o = id ? b.offerings.find((x) => x.id === id) : null;
            return (
              <div key={b.id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50">
                <span className="text-slate-600 dark:text-slate-400">{b.name}</span>
                {o ? (
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{o.course_code}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{o.faculty_name}</span>
                  </div>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">Not selected</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <Link to="/" className="text-xs text-slate-500 dark:text-slate-400 hover:underline">
        &larr; Back to home
      </Link>
    </div>
  );
}
