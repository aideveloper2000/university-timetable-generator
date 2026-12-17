import { useTimetable } from '@/context/TimetableContext';
import { TimetableGrid } from '@/components/TimetableGrid';
import { StatCards } from '@/components/StatCards';
import { ConflictPanel } from '@/components/ConflictPanel';
import { ExportActions } from '@/components/ExportActions';
import { SavedTimetablesPanel } from '@/components/SavedTimetablesPanel';
import { useRef } from 'react';
import { ArrowLeft, Save, BookOpen } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '@/components/Toast';

export function TimetableView() {
  const {
    data,
    generate,
    saved,
    saveTimetable,
    deleteSaved,
    renameSaved,
    loadSaved,
  } = useTimetable();
  const { add } = useToast();
  const navigate = useNavigate();
  const timetableRef = useRef<HTMLDivElement>(null);

  if (!data) return null;
  const result = generate();
  if (!result || result.sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center px-4">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">No timetable generated</h2>
        <p className="text-slate-600 dark:text-slate-400 mb-4">Complete your selections on the Configure page first.</p>
        <Link to="/configure" className="btn-primary">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to configure
        </Link>
      </div>
    );
  }

  const { sessions, conflicts, warnings, stats } = result;
  const info = {
    department: 'Department of Artificial Intelligence and Data Science',
    year: data.study_year,
    semester: data.study_semester,
  };

  const handleSave = () => {
    const name = prompt('Save timetable as:', 'My Timetable');
    if (name !== null) {
      saveTimetable(name);
      add({ type: 'success', title: 'Timetable saved', message: `“${name}” saved to your browser` });
    }
  };

  return (
    <div className="space-y-5 no-print">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Generated timetable</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Year {data.study_year} · Semester {data.study_semester} ·
            {sessions.length} scheduled sessions from menu.json
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleSave} className="btn-ghost" title="Save timetable">
            <Save className="w-4 h-4" /> <span className="hidden sm:inline">Save</span>
          </button>
          <Link to="/saved" className="btn-ghost">
            <BookOpen className="w-4 h-4" /> <span className="hidden sm:inline">Saved</span>
          </Link>
          <Link to="/configure" className="btn-ghost">
            <ArrowLeft className="w-4 h-4" /> <span className="hidden sm:inline">Change selections</span>
          </Link>
        </div>
      </div>

      <ConflictPanel conflicts={conflicts} warnings={warnings} />
      <StatCards stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
            <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-3 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">Weekly timetable</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Mon\u2013Fri \u00b7 {sessions.length} sessions
              </span>
            </div>
            <div ref={timetableRef} className="p-4 lg:p-6 overflow-x-auto">
              <TimetableGrid sessions={sessions} slots={data.slot_definitions} />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <ExportActions
            timetableRef={timetableRef}
            sessions={sessions}
            slots={data.slot_definitions}
            stats={stats}
            info={info}
          />
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-4">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-3">Daily summary</h3>
            <div className="space-y-2">
              {['MON', 'TUE', 'WED', 'THU', 'FRI'].map((d) => {
                const s = stats.dailySummary[d];
                return (
                  <div key={d} className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50">
                    <span className="text-sm font-medium">{s.label}</span>
                    <span className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
                      {s.sessions} session{s.sessions !== 1 ? 's' : ''} \u00b7 {s.hours} hrs
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <SavedTimetablesPanel
            saved={saved}
            onLoad={(id) => {
              if (loadSaved(id)) {
                navigate('/timetable');
                add({ type: 'success', title: 'Timetable loaded', message: 'Selections restored' });
              }
            }}
            onDelete={deleteSaved}
            onRename={renameSaved}
            loadingId={null}
          />
        </div>
      </div>
    </div>
  );
}
