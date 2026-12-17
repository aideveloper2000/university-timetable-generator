import { useTimetable } from '@/context/TimetableContext';
import { requiredBucketIds, subjectColor } from '@/lib/dataService';
import { buildTimetable, dayLabel, hourWindows, slotMinutes } from '@/lib/timetableUtils';
import { DAYS } from '@/types/timetable';
import type { TimetableSession } from '@/types/timetable';
import { useNavigate } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Save, Image, Filter, EyeOff, Maximize, AlertTriangle, ToggleRight, Microscope } from 'lucide-react';

interface FacultyOption {
  id: string;
  name: string;
  code: string;
  group: number | null;
  batch: number | null;
  seatsRemaining: number;
  maxSeats: number;
}

interface SubjectCard {
  courseCode: string;
  courseName: string;
  type: 'theory' | 'lab';
  faculty: FacultyOption[];
  selectedFacultyId: string | null;
}

export function Configure() {
  const { data, selections, generate, setSelection } = useTimetable();
  const navigate = useNavigate();

  if (!data) return null;

  const required = requiredBucketIds(data);
  const missing = required.filter((b) => !selections[b]);
  const allFilled = missing.length === 0;

  const handleGenerate = useCallback(() => {
    const result = generate();
    if (!result) return;
    navigate('/timetable');
  }, [generate, navigate]);

  useEffect(() => {
    if (allFilled) {
      navigate('/timetable');
    }
  }, [allFilled, navigate]);

  // Build subject cards grouped by course, with faculty options
  const subjects = useMemo(() => {
    const byCourse = new Map<string, SubjectCard>();
    data.buckets.forEach((bucket) => {
      bucket.offerings.forEach((o) => {
        const sessions = data.sessions_by_offering_id[o.id] ?? [];
        const crossRef = Object.values(data.sessions_by_offering_id)
          .flat()
          .filter((s) => s.offering_id === o.id);
        const allSessions = [...sessions, ...crossRef];
        const isLab = allSessions.some((s) => s.slot_code.includes('_L'));

        const existing = byCourse.get(o.course_code);
        const faculty: FacultyOption = {
          id: o.id,
          name: o.faculty_name,
          code: o.course_code,
          group: o.group_number,
          batch: o.batch_number,
          seatsRemaining: o.seats_remaining ?? 0,
          maxSeats: o.max_seats,
        };

        if (!existing) {
          byCourse.set(o.course_code, {
            courseCode: o.course_code,
            courseName: o.course_name,
            type: isLab ? 'lab' : 'theory',
            faculty: [faculty],
            selectedFacultyId: selections[bucket.id] === o.id ? o.id : null,
          });
        } else {
          const already = existing.faculty.find((f) => f.id === o.id);
          if (!already) existing.faculty.push(faculty);
          if (selections[bucket.id] === o.id) {
            existing.selectedFacultyId = o.id;
          }
          if (isLab) existing.type = 'lab';
        }
      });
    });
    return [...byCourse.values()].sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  }, [data, selections]);

  const theorySubjects = subjects.filter((s) => s.type === 'theory');
  const labSubjects = subjects.filter((s) => s.type === 'lab');

  // Live timetable from current selections
  const selectedOfferingIds = Object.values(selections);
  const allSelectedSessions = useMemo(() => {
    const sessions: any[] = [];
    selectedOfferingIds.forEach((id) => {
      const direct = data.sessions_by_offering_id[id] ?? [];
      const cross = Object.values(data.sessions_by_offering_id)
        .flat()
        .filter((s) => s.offering_id === id);
      const seen = new Set<string>();
      [...direct, ...cross].forEach((s) => {
        if (seen.has(s.id)) return;
        seen.add(s.id);
        sessions.push(s);
      });
    });
    return sessions;
  }, [data, selections]);

  const { byDay } = useMemo(() => buildTimetable(allSelectedSessions, data.slot_definitions), [allSelectedSessions, data.slot_definitions]);

  const windows = useMemo(() => hourWindows(data.slot_definitions), [data.slot_definitions]);

  // Filter state
  const [filters, setFilters] = useState({
    hideTeachers: false,
    hideRooms: false,
    hideBatches: false,
    compact: false,
    showConflicts: false,
    autoSave: false,
  });

  const toggleFilter = (key: keyof typeof filters) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const stats = useMemo(() => {
    const sessions = allSelectedSessions;
    const totalHours =
      sessions.reduce((sum, s) => {
        const slot = data.slot_definitions[s.slot_code];
        if (!slot) return 0;
        return sum + (slotMinutes(slot.end) - slotMinutes(slot.start)) / 60;
      }, 0) || 0;
    return {
      totalSessions: sessions.length,
      subjects: new Set(sessions.map((s) => s.course_code)).size,
      faculty: new Set(sessions.map((s) => s.faculty_name)).size,
      totalHours,
    };
  }, [allSelectedSessions, data.slot_definitions]);

  const selectFaculty = useCallback((courseCode: string, facultyId: string | null) => {
    const subject = subjects.find((s) => s.courseCode === courseCode);
    if (!subject) return;
    const offering = subject.faculty.find((f) => f.id === facultyId);
    if (!offering) {
      // deselect: clear the bucket that selected this subject
      for (const [bucketId, offeringId] of Object.entries(selections)) {
        const b = data.buckets.find((x) => x.id === bucketId);
        const o = b?.offerings.find((x) => x.id === offeringId);
        if (o && o.course_code === courseCode) setSelection(bucketId, null);
      }
      return;
    }
    for (const bucket of data.buckets) {
      const o = bucket.offerings.find((x) => x.id === facultyId);
      if (o) {
        setSelection(bucket.id, facultyId);
        return;
      }
    }
  }, [subjects, data, selections, setSelection]);

  return (
    <div className="space-y-0">
      {/* Header */}
      <div className="glass-panel rounded-2xl p-6 md:p-8 animate-fade-in border-b border-white/20 dark:border-slate-700/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">University Timetable<span className="text-academic-600 dark:text-academic-400">Generator</span></h1>
              <span className="text-xs font-semibold bg-academic-100 dark:bg-academic-900/30 text-academic-600 dark:text-academic-400 px-2 py-0.5 rounded">Subject Selections</span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Year {data.study_year} · Semester {data.study_semester}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xl font-mono font-bold text-slate-900 dark:text-slate-100">S{data.study_semester}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {missing.length} pending
            </div>
          </div>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0 py-3">
        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerate}
            disabled={!allFilled}
            className="btn-primary disabled:opacity-50 disabled:pointer-events-none"
          >
            <Save className="w-4 h-4 mr-2" /> Save Schedule
          </button>
          <button className="btn-ghost" title="Save as PNG">
            <Image className="w-4 h-4" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs text-slate-500 dark:text-slate-400">Filters:</span>
          {[
            { label: 'Hide Teachers', key: 'hideTeachers' as const, icon: EyeOff },
            { label: 'Hide Rooms', key: 'hideRooms' as const, icon: EyeOff },
            { label: 'Hide Batches', key: 'hideBatches' as const, icon: EyeOff },
            { label: 'Compact View', key: 'compact' as const, icon: Maximize },
            { label: 'Show Conflicts', key: 'showConflicts' as const, icon: AlertTriangle },
            { label: 'Auto Save', key: 'autoSave' as const, icon: ToggleRight },
          ].map(({ label, key, icon: Icon }) => (
            <button
              key={key}
              onClick={() => toggleFilter(key)}
              className={`text-xs rounded-full border px-2.5 py-1 ${
                filters[key]
                  ? 'bg-academic-100 dark:bg-academic-900/30 border-academic-200 dark:border-academic-600 text-academic-700 dark:text-academic-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3 h-3 mr-1" /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Subject selections */}
        <div className="lg:col-span-7 space-y-5">
          {theorySubjects.length > 0 && (
            <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30 px-4 py-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Theory Subjects ({theorySubjects.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {theorySubjects.map((subj) => (
                  <SubjectCard key={subj.courseCode} subject={subj} onSelect={selectFaculty} />
                ))}
              </div>
            </section>
          )}
          {labSubjects.length > 0 && (
            <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30 px-4 py-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Lab Subjects ({labSubjects.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {labSubjects.map((subj) => (
                  <SubjectCard key={subj.courseCode} subject={subj} onSelect={selectFaculty} />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right: Timetable preview + stats */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30 px-4 py-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Timetable</h3>
              <span className="text-[10px] font-semibold text-slate-400 uppercase">Live</span>
            </div>
            <div className="p-4 w-full">
              <LiveGrid byDay={byDay} windows={windows} hideTeachers={filters.hideTeachers} hideRooms={filters.hideRooms} hideBatches={filters.hideBatches} compact={filters.compact} />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-3">Schedule Statistics</h3>
            <div className="grid grid-cols-2 gap-3">
              <StatChip label="Total Classes" value={stats.totalSessions} />
              <StatChip label="Theory Hours" value={stats.totalHours.toFixed(1) + 'h'} />
              <StatChip label="Lab Hours" value="0.0h" />
              <StatChip label="Free Hours" value="54.0h" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SubjectCardProps {
  subject: SubjectCard;
  onSelect: (courseCode: string, facultyId: string | null) => void;
}

function SubjectCard({ subject, onSelect }: SubjectCardProps) {
  const selectedFaculty = subject.faculty.find((f) => f.id === subject.selectedFacultyId);
  const isFull = selectedFaculty && selectedFaculty.seatsRemaining <= 0;

  return (
    <div className="p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <span
            className="subject-badge"
            style={{ color: subjectColor(subject.courseCode) }}
          >
            {subject.courseCode}
          </span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded border ${isFull ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}
          >
            {selectedFaculty ? selectedFaculty.name : '-- No Teacher Selected --'}
          </span>
        </div>
        <div className="flex items-end gap-1">
          {selectedFaculty ? (
            <button
              onClick={() => onSelect(subject.courseCode, null)}
              className="text-[10px] text-red-600 dark:text-red-400 hover:underline font-medium"
            >
              Remove
            </button>
          ) : (
            <button
              onClick={() => {
                const first = subject.faculty.find((f) => f.seatsRemaining > 0);
                if (first) onSelect(subject.courseCode, first.id);
              }}
              className="btn-ghost text-xs px-3 py-1.5"
            >
              Select Teacher
            </button>
          )}
        </div>
      </div>
      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">{subject.courseName}</div>
      <div className="space-y-1 mt-2">
        {subject.faculty.map((f) => (
          <button
            key={f.id}
            onClick={() => onSelect(subject.courseCode, f.id)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all border ${
              subject.selectedFacultyId === f.id
                ? 'bg-academic-50 dark:bg-academic-900/30 border-academic-200 dark:border-academic-600'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-900 dark:text-slate-100">{f.name}</span>
              {f.group != null && <span className="text-[10px] text-slate-400">G{f.group}</span>}
              {f.batch != null && <span className="text-[10px] text-slate-400">B{f.batch}</span>}
            </div>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
              {f.seatsRemaining}/{f.maxSeats}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

interface StatChipProps {
  label: string;
  value: string | number;
}

function StatChip({ label, value }: StatChipProps) {
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
      <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase">{label}</div>
      <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">{value}</div>
    </div>
  );
}

interface LiveGridProps {
  byDay: Record<string, TimetableSession[]>;
  windows: Array<{ start: string; end: string; startMinutes: number; endMinutes: number; label: string }>;
  hideTeachers: boolean;
  hideRooms: boolean;
  hideBatches: boolean;
  compact: boolean;
}

function LiveGrid({ byDay, windows, hideTeachers, hideRooms, hideBatches, compact }: LiveGridProps) {
  const cellSessions = (day: string, startMinutes: number, endMinutes: number) =>
    (byDay[day] ?? []).filter((s) => s.startMinutes < endMinutes && s.endMinutes > startMinutes);

  const cellHeight = compact ? 'min-h-[40px]' : 'min-h-[64px]';
  const labelSize = compact ? 'text-[9px]' : 'text-[11px]';
  const courseSize = compact ? 'text-[10px]' : 'text-xs';

  return (
    <div className={`rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden ${compact ? 'compact' : ''}`}>
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
        <div className={`px-2 py-3 ${labelSize} font-semibold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700`}>
          Time <span className="block text-[9px] text-slate-400">Period</span>
        </div>
        {DAYS.map((d) => (
          <div key={d} className={`px-2 py-3 ${labelSize} font-semibold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700 text-center`}>
            {dayLabel(d)} <span className="block text-[9px] text-slate-400">{d.slice(0, 2)}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {windows.map((window) => (
          <>
            <div key={`${window.startMinutes}-label`} className={`px-2 py-2.5 ${labelSize} font-medium text-slate-500 dark:text-slate-400 border-r border-b border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30`}>
              {window.label} <br />
              <span className="text-[9px] uppercase tracking-wider text-slate-400">
                {window.startMinutes < 12 * 60 ? 'Morning' : 'Afternoon'}
              </span>
            </div>
            {DAYS.map((day) => (
              <div key={`${day}-${window.startMinutes}`} className={`cell border-t border-r border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${cellHeight}`}>
                {cellSessions(day, window.startMinutes, window.endMinutes).map((s) => (
                  <div key={s.id} className="rounded-lg p-1.5 border border-current/20 relative group" style={{ borderLeftColor: subjectColor(s.course_code), borderLeftWidth: '3px' }}>
                    <div className="flex items-start justify-between gap-1 mb-0.5">
                      <span className={`${courseSize} font-bold uppercase tracking-wider block`} style={{ color: subjectColor(s.course_code) }}>{s.course_code}</span>
                      {s.slot_code.includes('_L') && <Microscope className={compact ? 'w-2 h-2' : 'w-2.5 h-2.5'} />}
                    </div>
                    <div className={`${courseSize} font-medium`}>{s.course_name}</div>
                    {!hideTeachers && <div className="text-[8px] text-slate-500 dark:text-slate-400 block">{s.faculty_name}</div>}
                    {!hideRooms && <div className="text-[8px] text-slate-500 dark:text-slate-400 block">{s.room_name ?? 'TBA'}</div>}
                    {!hideBatches && s.group_number != null && <div className="text-[8px] text-slate-500 dark:text-slate-400 block">Group {s.group_number}{s.batch_name != null ? ` · Batch {s.batch_name}` : ''}</div>}
                  </div>
                ))}
                {cellSessions(day, window.startMinutes, window.endMinutes).length === 0 && <div className="text-[9px] text-slate-300 dark:text-slate-700">—</div>}
              </div>
            ))}
          </>
        ))}
      </div>
    </div>
  );
}
