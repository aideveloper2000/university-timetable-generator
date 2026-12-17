import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Monitor, Clock, Settings } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { useTimetable } from '@/context/TimetableContext';

export function Navbar() {
  const { data } = useTimetable();
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-40 glass-panel border-b border-white/30 dark:border-slate-800/60 backdrop-blur bg-white/80 dark:bg-slate-950/80">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-academic-600 flex items-center justify-center text-white font-bold shadow-lg shadow-academic-600/20">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-lg tracking-tight">University Timetable<span className="text-academic-600 dark:text-academic-400">Generator</span></div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {data ? `Year ${data.study_year} \u00b7 Semester ${data.study_semester} \u00b7 ${data.window.status}` : ''}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/"
            className={`btn-ghost ${isActive('/') ? 'bg-academic-50 dark:bg-slate-800 text-academic-700 dark:text-academic-300 border-academic-100/30' : ''}`}
          >
            <BookOpen className="w-4 h-4" /> <span className="hidden sm:inline">Home</span>
          </Link>
          <Link
            to="/saved"
            className={`btn-ghost ${isActive('/saved') ? 'bg-academic-50 dark:bg-slate-800 text-academic-700 dark:text-academic-300 border-academic-100/30' : ''}`}
          >
            <Clock className="w-4 h-4" /> <span className="hidden sm:inline">Saved</span>
          </Link>
          <ThemeToggle />
          <button
            onClick={() => navigate('/configure')}
            className="btn-primary"
            disabled={!data}
          >
            <Settings className="w-4 h-4" /> <span className="hidden sm:inline">Configure Timetable</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
