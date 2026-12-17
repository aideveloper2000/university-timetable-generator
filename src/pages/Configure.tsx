import { useTimetable } from '@/context/TimetableContext';
import { requiredBucketIds, subjectColor } from '@/lib/dataService';
import { buildTimetable, dayLabel, slotMinutes } from '@/lib/timetableUtils';
import { DAYS } from '@/types/timetable';
import { useNavigate } from 'react-router-dom';
import { useCallback, useEffect, useMemo } from 'react';
import { Save, Image, Filter } from 'lucide-react';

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

  const rows = useMemo(() => {
    const byCode = new Map<string, { day: string; start: string; end: string; type: string; slot_code: string }>();
    Object.entries(data.slot_definitions).forEach(([code, s]) => {
      if (!byCode.has(code) || slotMinutes(s.start) < slotMinutes(byCode.get(code)!.start)) {
        byCode.set(code, { ...s, slot_code: code });
      }
    });
    return [...byCode.values()].sort(
      (a, b) => slotMinutes(a.start) - slotMinutes(b.start) || a.slot_code.localeCompare(b.slot_code)
    );
  }, [data.slot_definitions]);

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
              Year {data.study_year} \u00b7 Semester {data.study_semester}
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
          {['Hide Teachers', 'Hide Rooms', 'Hide Batches', 'Compact View', 'Show Only Conflicts', 'Auto Save'].map((label) => (
            <button key={label} className="text-xs rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">
              {label}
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
            <div className="p-4 overflow-x-auto">
              <div className="min-w-[700px]">
                <LiveGrid byDay={byDay} rows={rows} />
              </div>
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
  byDay: Record<string, any[]>;
  rows: Array<{ day: string; start: string; end: string; type: string; slot_code: string }>;
}

function LiveGrid({ byDay, rows }: LiveGridProps) {
  const cellSessions = (day: string, slotCode: string) =>
    (byDay[day] ?? []).filter((s) => s.slot_code === slotCode);

  return (
    <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30">
      <div className="px-2 py-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700">Time</div>
      {DAYS.map((d) => (
        <div key={d} className="px-2 py-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700 text-center">
          {dayLabel(d)}
        </div>
      ))}
      {rows.map((slot) => (
        <>
          <div key={`${slot.slot_code}-label`} className="px-2 py-2 text-[10px] font-medium text-slate-500 dark:text-slate-400 border-r border-b border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30">
            {slot.start} \u2013 {slot.end}
          </div>
          {DAYS.map((day) => (
            <div key={`${day}-${slot.slot_code}`} className="cell border-t border-r border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-[44px]">
              {cellSessions(day, slot.slot_code).map((s) => (
                <div key={s.id} className="rounded p-1.5 border border-current/20 relative group" style={{ borderLeftColor: subjectColor(s.course_code), borderLeftWidth: '3px' }}>
                  <span className="text-[9px] font-bold uppercase tracking-wider block" style={{ color: subjectColor(s.course_code) }}>{s.course_code}</span>
                  <span className="text-[8px] text-slate-500 dark:text-slate-400 block">{s.faculty_name}</span>
                  <span className="text-[8px] text-slate-500 dark:text-slate-400 block">{s.room_name ?? 'TBA'}</span>
                </div>
              ))}
              {cellSessions(day, slot.slot_code).length === 0 && <div className="text-[9px] text-slate-300 dark:text-slate-700">—</div>}
            </div>
          ))}
        </>
      ))}
    </div>
  );
}
