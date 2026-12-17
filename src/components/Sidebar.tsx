import { Link, useLocation } from 'react-router-dom';
import { Monitor, Lock, ChevronLeft, Settings, GraduationCap } from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: Monitor },
  { path: '/configure', label: 'Configure Timetable', icon: GraduationCap },
  { path: '/saved', label: 'Saved Timetables', icon: Lock },
];

export function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const isMobile = window.innerWidth < 768;

  return (
    <>
      {/* Mobile overlay */}
      {isMobile && isOpen && (
        <div className="sidebar-overlay" onClick={() => setIsOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`sidebar transition-transform duration-300 ${
          isMobile ? (isOpen ? 'translate-x-0' : '-translate-x-full') : 'translate-x-0 relative'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E8EAF1]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#635BFF] flex items-center justify-center text-white shadow-lg shadow-[#635BFF]/20">
              <Monitor className="w-5 h-5" />
            </div>
            <span className="font-semibold text-[#171A2B] tracking-tight">Timetable<span className="text-[#635BFF]">Gen</span></span>
          </div>
          {isMobile && (
            <button
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-2 text-[#73798C] hover:bg-[#F0F1F8] hover:text-[#171A2B] focus:outline-none"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
        </div>

        <nav className="flex-1 px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#635BFF]/10 text-[#635BFF] border-r-2 border-[#635BFF]'
                    : 'text-[#73798C] hover:bg-[#F0F1F8] hover:text-[#171A2B]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E8EAF1]">
          <button
            onClick={() => setIsOpen(false)}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium text-[#73798C] hover:bg-[#F0F1F8] hover:text-[#171A2B] transition-colors"
          >
            <Settings className="w-5 h-5" />
            <span>Settings</span>
          </button>
        </div>
      </aside>

      {/* Mobile hamburger button */}
      {isMobile && (
        <button
          className="fixed top-4 left-4 z-50 flex items-center gap-2 rounded-lg p-2.5 bg-white border border-[#E8EAF1] text-[#171A2B] shadow-md hover:bg-[#F0F1F8] focus:outline-none"
          onClick={() => setIsOpen(true)}
        >
          <span className="sr-only">Open navigation</span>
          <div className="w-5 h-5 flex flex-col gap-1">
            <span className="w-full h-0.5 bg-current rounded"></span>
            <span className="w-full h-0.5 bg-current rounded"></span>
            <span className="w-full h-0.5 bg-current rounded"></span>
          </div>
        </button>
      )}
    </>
  );
}
