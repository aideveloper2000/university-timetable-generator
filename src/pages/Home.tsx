import { useTimetable } from '@/context/TimetableContext';
import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export function Home() {
  const { data, loading, error, saved, loadSaved } = useTimetable();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 animate-fade-in">
          <div className="w-10 h-10 border-4 border-academic-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-600 dark:text-slate-400">Loading timetable data…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center px-4">
        <div className="rounded-full bg-red-50 dark:bg-red-900/20 p-4 mb-4">
          <span className="text-red-600 dark:text-red-400 text-xl">⚠</span>
        </div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">Unable to load timetable data</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  const totalOfferings = data.buckets.reduce((sum, b) => sum + b.offerings.length, 0);
  const totalSessions = Object.values(data.sessions_by_offering_id).flat().length;

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-6 md:p-8 animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">
              University Timetable Generator
            </h1>
            <p className="text-slate-600 dark:text-slate-400">
              Build weekly timetables from your uploaded menu.json. All courses, faculty, rooms,
              and sessions come directly from your data \u2014 no mock data.
            </p>
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={() => navigate('/configure')}
              className="btn-primary"
            >
              Configure &amp; Generate <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">Department</div>
            <div className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
              AI &amp; Data Science
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {data.department_id}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">Year \u00b7 Semester</div>
            <div className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
              Year {data.study_year} \u00b7 Semester {data.study_semester}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Cohort {data.cohort_id.slice(0, 8)}…
            </div>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">Registration window</div>
            <div className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1 capitalize">
              {data.window.status}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              UTC \u00b7 {data.window.selection_kind}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <div className="p-4 rounded-xl bg-academic-50 dark:bg-academic-900/20 border border-academic-100/30 dark:border-academic-900/30">
            <div className="text-xs text-academic-600 dark:text-academic-400 uppercase tracking-wider">Buckets</div>
            <div className="text-2xl font-bold text-academic-900 dark:text-academic-100 mt-1">{data.buckets.length}</div>
            <div className="text-xs text-academic-700 dark:text-academic-300 mt-1">
              {data.required_bucket_ids.length} required
            </div>
          </div>
          <div className="p-4 rounded-xl bg-academic-50 dark:bg-academic-900/20 border border-academic-100/30 dark:border-academic-900/30">
            <div className="text-xs text-academic-600 dark:text-academic-400 uppercase tracking-wider">Offerings</div>
            <div className="text-2xl font-bold text-academic-900 dark:text-academic-100 mt-1">{totalOfferings}</div>
            <div className="text-xs text-academic-700 dark:text-academic-300 mt-1">
              Course \u00b7 faculty sections
            </div>
          </div>
          <div className="p-4 rounded-xl bg-academic-50 dark:bg-academic-900/20 border border-academic-100/30 dark:border-academic-900/30">
            <div className="text-xs text-academic-600 dark:text-academic-400 uppercase tracking-wider">Sessions</div>
            <div className="text-2xl font-bold text-academic-900 dark:text-academic-100 mt-1">{totalSessions}</div>
            <div className="text-xs text-academic-700 dark:text-academic-300 mt-1">
              Scheduled in slot_definitions
            </div>
          </div>
        </div>
      </div>

      {saved.length > 0 && (
        <section>
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Saved timetables</h3>
            <Link to="/saved" className="text-xs text-academic-600 dark:text-academic-400 hover:underline">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
            {saved.slice(0, 3).map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3"
              >
                <div className="font-medium text-slate-900 dark:text-slate-100 truncate">{s.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {Object.keys(s.selections).length} selections \u00b7 {new Date(s.updatedAt).toLocaleDateString()}
                </div>
                <button
                  onClick={() => {
                    if (loadSaved(s.id)) navigate('/timetable');
                  }}
                  className="mt-2 text-xs text-academic-600 dark:text-academic-400 hover:underline"
                >
                  Load
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-3">How it works</h3>
        <ol className="list-disc list-inside text-sm text-slate-600 dark:text-slate-400 space-y-2">
          <li>Data is loaded from <code className="font-mono text-slate-700 dark:text-slate-300">/menu.json</code> (your uploaded file).</li>
          <li>Choose one offering per bucket on the Configure page. Fully booked offerings cannot be selected.</li>
          <li>Generate the timetable: actual sessions from menu.json are placed on a weekly grid (Mon\u2013Fri).</li>
          <li>Review conflicts, statistics, then save, print, or export as PDF, Excel, PNG, or ICS.</li>
        </ol>
      </div>
    </div>
  );
}
