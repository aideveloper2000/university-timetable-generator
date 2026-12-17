import { useTimetable } from '@/context/TimetableContext';
import { requiredBucketIds, subjectColor } from '@/lib/dataService';
import { buildTimetable, dayLabel, hourWindows, slotMinutes } from '@/lib/timetableUtils';
import { DAYS } from '@/types/timetable';
import type { TimetableSession } from '@/types/timetable';
import { useNavigate } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Save, Image, Filter, EyeOff, Maximize, AlertTriangle, ToggleRight, Microscope, Plus } from 'lucide-react';

interface GroupBatchOption {
  id: string;
  group: number | null;
  batch: number | null;
  seatsRemaining: number;
  maxSeats: number;
}

interface StaffOption {
  id: string;
  name: string;
  groupBatches: GroupBatchOption[];
}

interface SubjectOption {
  code: string;
  name: string;
  type: 'theory' | 'lab';
  staff: StaffOption[];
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

  // Build subject data: subject -> staff -> group/batch
  const subjects = useMemo(() => {
    const byCode = new Map<string, SubjectOption>();
    data.buckets.forEach((bucket) => {
      bucket.offerings.forEach((o) => {
        const sessions = data.sessions_by_offering_id[o.id] ?? [];
        const crossRef = Object.values(data.sessions_by_offering_id)
          .flat()
          .filter((s) => s.offering_id === o.id);
        const allSessions = [...sessions, ...crossRef];
        const isLab = allSessions.some((s) => s.slot_code.includes('_L'));

        const existing = byCode.get(o.course_code);
        const groupBatch: GroupBatchOption = {
          id: o.id,
          group: o.group_number,
          batch: o.batch_number,
          seatsRemaining: o.seats_remaining ?? 0,
          maxSeats: o.max_seats,
        };

        if (!existing) {
          byCode.set(o.course_code, {
            code: o.course_code,
            name: o.course_name,
            type: isLab ? 'lab' : 'theory',
            staff: [
              {
                id: o.faculty_id,
                name: o.faculty_name,
                groupBatches: [groupBatch],
              },
            ],
          });
        } else {
          const staff = existing.staff.find((s) => s.id === o.faculty_id);
          if (!staff) {
            existing.staff.push({
              id: o.faculty_id,
              name: o.faculty_name,
              groupBatches: [groupBatch],
            });
          } else {
            const already = staff.groupBatches.find(
              (gb) => gb.group === o.group_number && gb.batch === o.batch_number
            );
            if (!already) staff.groupBatches.push(groupBatch);
          }
          if (isLab) existing.type = 'lab';
        }
      });
    });
    return [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code));
  }, [data]);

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

  const handleSelectGroupBatch = useCallback((offeringId: string) => {
    // Find which bucket this offering belongs to
    for (const bucket of data.buckets) {
      const o = bucket.offerings.find((x) => x.id === offeringId);
      if (o) {
        setSelection(bucket.id, offeringId);
        return;
      }
    }
  }, [data, setSelection]);

  const handleRemoveSelection = useCallback((bucketId: string) => {
    setSelection(bucketId, null);
  }, [setSelection]);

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

      {/* Full-width two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: All subjects as separate cards */}
        <div className="lg:col-span-5 space-y-4">
          <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30 px-4 py-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                All Subjects ({subjects.length})
              </h3>
            </div>
            <div className="p-4 space-y-3">
              {subjects.map((subject) => (
                <SubjectCard
                  key={subject.code}
                  subject={subject}
                  selections={selections}
                  onSelect={handleSelectGroupBatch}
                  onRemove={handleRemoveSelection}
                  data={data}
                />
              ))}
            </div>
          </section>
        </div>

        {/* Right: Timetable preview + stats + current selections */}
        <div className="lg:col-span-7 space-y-4">
          {/* Timetable preview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30 px-4 py-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Live Timetable</h3>
              <span className="text-[10px] font-semibold text-slate-400 uppercase">{allSelectedSessions.length} sessions</span>
            </div>
            <div className="p-3 w-full overflow-x-auto">
              <div className="min-w-[900px]">
                <TimetableGridPreview
                  byDay={byDay}
                  windows={windows}
                  hideTeachers={filters.hideTeachers}
                  hideRooms={filters.hideRooms}
                  hideBatches={filters.hideBatches}
                  compact={filters.compact}
                />
              </div>
            </div>
          </div>

          {/* Schedule Statistics */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-3">Schedule Statistics</h3>
            <div className="grid grid-cols-2 gap-3">
              <StatChip label="Total Classes" value={stats.totalSessions} />
              <StatChip label="Theory Hours" value={stats.totalHours.toFixed(1) + 'h'} />
              <StatChip label="Lab Hours" value="0.0h" />
              <StatChip label="Free Hours" value="54.0h" />
            </div>
          </div>

          {/* Current selections */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30 px-4 py-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Your Selections ({Object.keys(selections).length}/{required.length})
              </h3>
            </div>
            <div className="p-3 space-y-2">
              {required.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center">No required buckets</p>
              ) : (
                data.buckets.map((b) => {
                  const id = selections[b.id];
                  const o = id ? b.offerings.find((x) => x.id === id) : null;
                  return (
                    <div key={b.id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50">
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">{b.name.split(' · ')[0]}</span>
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 block">{b.name.split(' · ').slice(1).join(' · ') || 'General'}</span>
                      </div>
                      {o ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-medium text-slate-900 dark:text-slate-100">{o.course_code}</span>
                          <span className="text-[9px] text-slate-500 dark:text-slate-400">{o.faculty_name}</span>
                          <button
                            onClick={() => handleRemoveSelection(b.id)}
                            className="text-[9px] text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 px-1.5 py-0.5 rounded"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <span className="text-[9px] text-amber-600 dark:text-amber-400 font-medium">Not selected</span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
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

interface TimetableGridPreviewProps {
  byDay: Record<string, TimetableSession[]>;
  windows: Array<{ start: string; end: string; startMinutes: number; endMinutes: number; label: string }>;
  hideTeachers: boolean;
  hideRooms: boolean;
  hideBatches: boolean;
  compact: boolean;
}

function TimetableGridPreview({ byDay, windows, hideTeachers, hideRooms, hideBatches, compact }: TimetableGridPreviewProps) {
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
              {window.label}
            </div>
            {DAYS.map((day) => (
              <div key={`${day}-${window.startMinutes}`} className={`cell border-t border-r border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${cellHeight} relative`}>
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
                    {/* Hover tooltip */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-black/90 text-white rounded p-2 pointer-events-none flex flex-col">
                      <div className="text-[10px] font-bold text-slate-200">{s.course_code}</div>
                      <div className="text-xs text-slate-300">{s.course_name}</div>
                      <div className="text-xs text-slate-300">{s.faculty_name}</div>
                      <div className="text-[9px] text-academic-300">{window.start} – {window.end}</div>
                      <div className="text-[9px] text-slate-400">{dayLabel(s.day_of_week)}</div>
                      {!hideRooms && <div className="text-[9px] text-slate-400">{s.room_name ?? 'TBA'}</div>}
                    </div>
                  </div>
                ))}
                {cellSessions(day, window.startMinutes, window.endMinutes).length === 0 && (
                  <div className="text-[9px] text-slate-300 dark:text-slate-700">—</div>
                )}
              </div>
            ))}
          </>
        ))}
      </div>
    </div>
  );
}

interface SubjectCardProps {
  subject: SubjectOption;
  selections: Record<string, string>;
  onSelect: (offeringId: string) => void;
  onRemove: (bucketId: string) => void;
  data: any;
}

function SubjectCard({ subject, selections, onSelect, onRemove, data }: SubjectCardProps) {
  // Find which bucket this subject belongs to
  const bucketForSubject = useMemo(() => {
    for (const bucket of data.buckets) {
      const o = bucket.offerings.find((x: any) => x.course_code === subject.code);
      if (o) return bucket;
    }
    return null;
  }, [data, subject.code]);

  const selectedOfferingId = useMemo(() => {
    if (!bucketForSubject) return null;
    return selections[bucketForSubject.id];
  }, [selections, bucketForSubject]);

  const selectedStaffId = useMemo(() => {
    if (!selectedOfferingId) return null;
    return subject.staff.find((s) => s.groupBatches.some((gb) => gb.id === selectedOfferingId))?.id;
  }, [selectedOfferingId, subject.staff]);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="p-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className="subject-badge"
                style={{ color: subjectColor(subject.code) }}
              >
                {subject.code}
              </span>
              {subject.type === 'lab' && (
                <span className="text-[9px] px-1.5 py-0.5 rounded border bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-700 text-[9px] font-medium">
                  LAB
                </span>
              )}
            </div>
            <div className="text-xs font-medium text-slate-900 dark:text-slate-100">{subject.name}</div>
          </div>
          {selectedOfferingId ? (
            <button
              onClick={() => onRemove(bucketForSubject!.id)}
              className="text-[9px] text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 px-1.5 py-0.5 rounded"
            >
              Remove
            </button>
          ) : null}
        </div>

        {/* Staff options as selectable items */}
        <div className="space-y-1.5">
          {subject.staff.map((staff) => (
            <div key={staff.id} className="space-y-1">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => {
                    // Select the first available group/batch for this staff
                    const gb = staff.groupBatches[0];
                    if (gb) onSelect(gb.id);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-all ${
                    selectedStaffId === staff.id
                      ? 'bg-academic-50 dark:bg-academic-900/30 border-academic-200 dark:border-academic-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{staff.name}</span>
                    {staff.groupBatches.length > 1 && (
                      <span className="text-[9px] text-slate-400">{staff.groupBatches.length} options</span>
                    )}
                  </div>
                  <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400">
                    {staff.groupBatches.reduce((sum, gb) => sum + gb.seatsRemaining, 0)}/{staff.groupBatches.reduce((sum, gb) => sum + gb.maxSeats, 0)} seats
                  </div>
                </button>
                {selectedStaffId === staff.id && (
                  <Plus className="w-4 h-4 text-academic-600 dark:text-academic-400" />
                )}
              </div>
              {selectedStaffId === staff.id && (
                <div className="space-y-1 pl-4">
                  {staff.groupBatches.map((gb) => {
                    const isSelected = selectedOfferingId === gb.id;
                    const isFull = gb.seatsRemaining <= 0;
                    return (
                      <button
                        key={gb.id}
                        onClick={() => onSelect(gb.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-all ${
                          isSelected
                            ? 'bg-academic-100 dark:bg-academic-900/30 border-academic-200 dark:border-academic-600 text-academic-700 dark:text-academic-300'
                            : isFull
                              ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700 text-red-600 dark:text-red-400 cursor-not-allowed'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                        disabled={isFull}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {gb.group != null ? `Group ${gb.group}` : 'Group n/a'}
                          </span>
                          {gb.batch != null && <span className="text-[9px] text-slate-400">· Batch {gb.batch}</span>}
                        </div>
                        <div className="text-[9px] font-mono">
                          {isFull ? 'Full' : `${gb.seatsRemaining}/${gb.maxSeats}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
