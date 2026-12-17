import { Link, useLocation } from 'react-router-dom';
import { Monitor, Lock, ChevronLeft, Settings, GraduationCap } from 'lucide-react';
import { useState, useEffect } from 'react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: Monitor },
  { path: '/configure', label: 'Configure Timetable', icon: GraduationCap },
  { path: '/saved', label: 'Saved Timetables', icon: Lock },
];

export function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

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
        <div className="flex items-center justify-between px-4 py-4 border-b border-[#25344B]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#3B82F6]/10 flex items-center justify-center text-[#3B82F6]">
              <Monitor className="w-5 h-5" />
            </div>
            <span className="font-semibold text-[#F8FAFC] tracking-tight">
              Timetable<span className="text-[#3B82F6]">Gen</span>
            </span>
          </div>
          {isMobile && (
            <button
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1.5 text-[#718096] hover:bg-[#1B2A42] hover:text-[#F8FAFC] focus:outline-none"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
        </div>

        <nav className="flex-1 px-3 py-2 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#1E3A5F]/40 text-[#3B82F6] border-r-2 border-[#3B82F6]'
                    : 'text-[#94A3B8] hover:bg-[#1B2A42] hover:text-[#F8FAFC]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#25344B]">
          <button
            onClick={() => setIsOpen(false)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#94A3B8] hover:bg-[#1B2A42] hover:text-[#F8FAFC] transition-colors"
          >
            <Settings className="w-5 h-5" />
            <span>Settings</span>
          </button>
        </div>
      </aside>

      {/* Mobile hamburger button */}
      {isMobile && (
        <button
          className="fixed top-3 left-3 z-50 flex items-center gap-2 rounded-lg p-2 bg-[#111B2D] border border-[#25344B] text-[#F8FAFC] shadow-lg hover:bg-[#1B2A42] focus:outline-none"
          onClick={() => setIsOpen(true)}
        >
          <span className="sr-only">Open navigation</span>
          <div className="w-5 h-5 flex flex-col gap-1">
            <span className="w-full h-[1px] bg-current rounded"></span>
            <span className="w-full h-[1px] bg-current rounded"></span>
            <span className="w-full h-[1px] bg-current rounded"></span>
          </div>
        </button>
      )}
    </>
  );
}
