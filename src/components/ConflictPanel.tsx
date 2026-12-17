import type { Session } from '@/types/timetable';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

interface ConflictPanelProps {
  conflicts: Array<{ type: string; severity: string; message: string; sessions: Session[] }>;
  warnings: Array<{ bucketId: string; bucketName: string; offeringId: string; offeringCode: string }>;
}

export function ConflictPanel({ conflicts, warnings }: ConflictPanelProps) {
  if (conflicts.length === 0 && warnings.length === 0) return null;

  return (
    <section className="rounded-xl border p-4 mb-6">
      {conflicts.length > 0 && (
        <>
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <h3 className="font-semibold text-red-800 dark:text-red-400">Conflict detection ({conflicts.length})</h3>
          </div>
          <div className="space-y-2">
            {conflicts.map((c, i) => (
              <div key={i} className="rounded-lg border border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/20 p-3">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-red-700 dark:text-red-300">{c.message}</p>
                    <div className="mt-1 flex gap-2">
                      {c.sessions.map((s) => (
                        <span
                          key={s.id}
                          className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-400 font-semibold border border-red-200 dark:border-red-700"
                        >
                          {s.course_code} {s.day_of_week} {s.slot_code}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {warnings.length > 0 && (
        <>
          <div className={conflicts.length > 0 ? 'mt-6 pt-6 border-t border-slate-200 dark:border-slate-700' : 'mb-3'}>
            <div className="flex items-center gap-2 mb-3">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
              <h3 className="font-semibold text-amber-800 dark:text-amber-400">Missing sessions ({warnings.length})</h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
              These selected offerings have no scheduled sessions in menu.json:
            </p>
            <ul className="space-y-1 text-sm">
              {warnings.map((w) => (
                <li key={w.offeringId} className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-800 text-amber-700 dark:text-amber-400 font-semibold">
                    {w.offeringCode}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">in “{w.bucketName}”</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
