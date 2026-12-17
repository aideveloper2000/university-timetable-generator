import { useTimetable } from '@/context/TimetableContext';
import { Navbar } from '@/components/Navbar';
import { ToastProvider } from '@/components/Toast';
import { TimetableProvider } from '@/context/TimetableContext';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Home } from '@/pages/Home';
import { Configure } from '@/pages/Configure';
import { TimetableView } from '@/pages/TimetableView';
import { SavedPage as Saved } from '@/pages/Saved';

function RequireData({ children }: { children: React.ReactNode }) {
  const { data, loading, error } = useTimetable();
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) return null;
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center px-4">
        <div className="rounded-full bg-red-50 dark:bg-red-900/20 p-4 mb-4">
          <span className="text-red-600 dark:text-red-400 text-2xl">⚠</span>
        </div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
          Unable to load timetable data
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm">{error}</p>
      </div>
    );
  }
  if (!data && location.pathname !== '/') navigate('/');
  return <>{children}</>;
}

export default function App() {
  return (
    <TimetableProvider>
      <ToastProvider>
        <BrowserRouter>
          <Navbar />
          <main className="max-w-6xl mx-auto px-4 py-6">
            <Routes>
              <Route path="/" element={<RequireData><Home /></RequireData>} />
              <Route path="/configure" element={<RequireData><Configure /></RequireData>} />
              <Route path="/timetable" element={<RequireData><TimetableView /></RequireData>} />
              <Route path="/saved" element={<RequireData><Saved /></RequireData>} />
            </Routes>
          </main>
        </BrowserRouter>
      </ToastProvider>
    </TimetableProvider>
  );
}
