import { useTimetable } from '@/context/TimetableContext';
import { SavedTimetablesPanel } from '@/components/SavedTimetablesPanel';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useToast } from '@/components/Toast';

export function SavedPage() {
  const { saved, loadSaved, deleteSaved, renameSaved } = useTimetable();
  const { add } = useToast();
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Saved timetables</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Timetables are saved in your browser's localStorage and reference offering/session IDs only.
          </p>
        </div>
        <Link to="/" className="btn-outline">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to home
        </Link>
      </div>

      <SavedTimetablesPanel
        saved={saved}
        onLoad={(id) => {
          if (loadSaved(id)) {
            navigate('/timetable');
            add({ type: 'success', title: 'Timetable loaded', message: 'Selections restored. Generate to view.' });
          }
        }}
        onDelete={(id) => {
          if (window.confirm('Delete this saved timetable?')) {
            deleteSaved(id);
            add({ type: 'success', title: 'Deleted', message: 'Timetable removed from saved list' });
          }
        }}
        onRename={renameSaved}
        loadingId={null}
      />
    </div>
  );
}
