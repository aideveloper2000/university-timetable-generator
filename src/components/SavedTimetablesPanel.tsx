import { Trash2, Edit3, Play, Loader2 } from 'lucide-react';
import type { SavedTimetable } from '@/types/timetable';

interface SavedTimetablesPanelProps {
  saved: SavedTimetable[];
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  loadingId: string | null;
}

export function SavedTimetablesPanel({
  saved,
  onLoad,
  onDelete,
  onRename,
  loadingId,
}: SavedTimetablesPanelProps) {
  if (saved.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30 p-8 text-center">
        <Play className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">No saved timetables</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Generate a timetable and save it to appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {saved.map((s) => (
        <div
          key={s.id}
          className="glass-panel rounded-xl p-3 flex items-center justify-between gap-3 animate-fade-in"
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-slate-900 dark:text-slate-100 truncate">{s.name}</h4>
              {loadingId === s.id && (
                <Loader2 className="w-3 h-3 text-academic-600 animate-spin" />
              )}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Year {s.studyYear} \u00b7 Semester {s.studySemester} \u00b7
              {new Date(s.createdAt).toLocaleDateString()} \u00b7 {Object.keys(s.selections).length} selections
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onLoad(s.id)}
              className="btn-ghost text-xs"
              disabled={loadingId === s.id}
              title="Load timetable"
            >
              <Play className="w-3 h-3" />
            </button>
            <button
              onClick={() => {
                const name = prompt('Rename timetable:', s.name);
                if (name !== null) onRename(s.id, name);
              }}
              className="btn-ghost text-xs"
              title="Rename"
            >
              <Edit3 className="w-3 h-3" />
            </button>
            <button
              onClick={() => onDelete(s.id)}
              className="btn-ghost text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-800"
              title="Delete"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
