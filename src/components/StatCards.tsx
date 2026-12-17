import type { TimetableStats } from '@/types/timetable';
import { Users, Clock, GraduationCap, Briefcase, Timer, Activity } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  color: string;
}

export function StatCard({ label, value, sub, icon: Icon, color }: StatCardProps) {
  return (
    <div className="glass-panel rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{value}</div>
          {sub && <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{sub}</div>}
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export function StatCards({ stats }: { stats: TimetableStats }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <StatCard
        label="Scheduled sessions"
        value={stats.totalSessions}
        icon={Activity}
        color="bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
      />
      <StatCard
        label="Total class hours"
        value={stats.totalHours}
        sub="Derived from slot_definitions in menu.json"
        icon={Clock}
        color="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400"
      />
      <StatCard
        label="Subjects"
        value={stats.subjects}
        sub="Unique course codes"
        icon={GraduationCap}
        color="bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400"
      />
      <StatCard
        label="Faculty members"
        value={stats.faculty}
        sub="Unique faculty names"
        icon={Users}
        color="bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
      />
      <StatCard
        label="Free slots"
        value={stats.freeSlots}
        sub="Empty periods in the week grid"
        icon={Timer}
        color="bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400"
      />
      <StatCard
        label="Earliest \u00b7 Latest"
        value={`${stats.earliest?.label ?? '—'} \u2022 ${stats.latest?.label ?? '—'}`}
        sub="First and last class of the week"
        icon={Briefcase}
        color="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
      />
    </div>
  );
}
