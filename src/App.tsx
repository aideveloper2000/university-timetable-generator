import { useTimetable } from '@/context/TimetableContext';
import { Sidebar } from '@/components/Sidebar';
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
        <div className="rounded-full bg-[#E05252]/10 p-4 mb-4">
          <span className="text-[#E05252] text-2xl">⚠</span>
        </div>
        <h2 className="text-xl font-semibold text-[#171A2B] mb-2">Unable to load timetable data</h2>
        <p className="text-sm text-[#73798C] max-w-sm">{error}</p>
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
          <Sidebar />
          <main className={`flex-1 ml-64 transition-all duration-300 py-4 px-4 w-full max-w-none`}>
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
