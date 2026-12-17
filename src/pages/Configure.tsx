import type { Offering } from '@/types/timetable';
import { useTimetable } from '@/context/TimetableContext';
import { requiredBucketIds } from '@/lib/dataService';
import { BucketCard } from '@/components/BucketCard';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useMemo } from 'react';
import { Play } from 'lucide-react';
import { getSessionsForOffering, subjectColor } from '@/lib/dataService';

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

  // Side preview: selected offerings with their scheduled sessions
  const selected = useMemo(() => {
    const items: Array<{ bucket: string; offering: Offering; sessions: number }> = [];
    for (const [bucketId, offeringId] of Object.entries(selections)) {
      const b = data.buckets.find((x) => x.id === bucketId);
      const o = b?.offerings.find((x) => x.id === offeringId);
      const sessions = offeringId ? getSessionsForOffering(data, offeringId).length : 0;
      if (o) items.push({ bucket: b?.name ?? '', offering: o, sessions });
    }
    return items;
  }, [selections, data]);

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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          {data.buckets.map((b) => (
            <BucketCard key={b.id} bucket={b} />
          ))}
        </div>

        <div className="lg:col-span-4">
          <div className="glass-panel rounded-xl p-4 sticky top-24">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
              <Play className="w-4 h-4 text-academic-600 dark:text-academic-400" />
              Timetable preview
            </h3>
            {selected.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30 p-6 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Select offerings to preview your timetable here.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                {selected.map(({ offering, sessions }) => (
                  <div
                    key={offering.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 p-3"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span
                        className="subject-badge"
                        style={{ color: subjectColor(offering.course_code) }}
                      >
                        {offering.course_code}
                      </span>
                      <span className="text-[10px] text-slate-400">{sessions} session{sessions !== 1 ? 's' : ''}</span>
                    </div>
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      {offering.course_name}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                      {offering.faculty_name}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                      {offering.group_number != null && <span>Group {offering.group_number}</span>}
                      {offering.batch_number != null && <span>· Batch {offering.batch_number}</span>}
                      <span>· {offering.seats_remaining}/{offering.max_seats} seats</span>
                    </div>
                  </div>
                ))}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {selected.length}/{required.length} buckets filled
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-xl p-4 hidden lg:block">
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
