import { useTimetable, useTimetableToast } from '@/context/TimetableContext';
import { requiredBucketIds, subjectColor, getSessionsForOffering } from '@/lib/dataService';
import { buildTimetable, dayLabel, hourWindows, slotMinutes } from '@/lib/timetableUtils';
import { DAYS } from '@/types/timetable';
import type { TimetableSession } from '@/types/timetable';
import { useNavigate } from 'react-router-dom';
import { useCallback, useMemo, useState } from 'react';
import { Save, Image, EyeOff, Maximize, AlertTriangle, ToggleRight, Microscope, GraduationCap, Check, Clock } from 'lucide-react';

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
  const { add } = useTimetableToast();

  if (!data) return null;

  const required = requiredBucketIds(data);
  const missing = required.filter((b) => !selections[b]);
  const allFilled = missing.length === 0;

  const handleGenerate = useCallback(() => {
    const result = generate();
    if (!result) return;
    if (result.conflicts.length > 0) {
      add({ type: 'warning', title: 'Conflicts detected', message: 'Please resolve conflicts before generating.' });
      return;
    }
    navigate('/timetable');
  }, [generate, navigate, add]);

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
    const candidateOffering = data.buckets.flatMap(b => b.offerings).find(o => o.id === offeringId);
    if (!candidateOffering) return;

    let targetBucketId: string | null = null;
    for (const bucket of data.buckets) {
      const o = bucket.offerings.find((x) => x.id === offeringId);
      if (o) {
        targetBucketId = bucket.id;
        break;
      }
    }
    if (!targetBucketId) return;

    const existingSelection = selections[targetBucketId];
    if (existingSelection && existingSelection !== offeringId) {
      const remainingSessions = allSelectedSessions.filter((s) => s.offering_id !== existingSelection);
      const candidateSessions = getSessionsForOffering(data, offeringId);
      const allCandidateSessions = [...remainingSessions, ...candidateSessions];

      for (let i = 0; i < allCandidateSessions.length; i++) {
        const c = allCandidateSessions[i];
        const cSlot = data.slot_definitions[c.slot_code];
        if (!cSlot) continue;
        const cStart = slotMinutes(cSlot.start);
        const cEnd = slotMinutes(cSlot.end);
        for (let j = i + 1; j < allCandidateSessions.length; j++) {
          const cur = allCandidateSessions[j];
          if (cur.day_of_week !== c.day_of_week) continue;
          const curSlot = data.slot_definitions[cur.slot_code];
          if (!curSlot) continue;
          const curStart = slotMinutes(curSlot.start);
          const curEnd = slotMinutes(curSlot.end);
          const overlaps = cStart < curEnd && curStart < cEnd;
          if (!overlaps) continue;
          if (c.faculty_id === cur.faculty_id) {
            add({ type: 'warning', title: 'Conflict detected', message: 'Faculty ' + c.faculty_name + ' is double-booked. Please resolve before changing.' });
            return;
          }
          if (c.slot_code === cur.slot_code && c.day_of_week === cur.day_of_week) {
            add({ type: 'warning', title: 'Conflict detected', message: 'Class time overlaps with another session. Please resolve before changing.' });
            return;
          }
        }
      }
    }

    setSelection(targetBucketId, offeringId);
  }, [data, setSelection, add, selections, allSelectedSessions]);

  const handleRemoveSelection = useCallback((bucketId: string) => {
    setSelection(bucketId, null);
  }, [setSelection]);

  const [filters, setFilters] = useState({
    hideTeachers: false,
    hideRooms: false,
    compact: false,
    showConflicts: false,
    autoSave: false,
  });

  const toggleFilter = (key: keyof typeof filters) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-screen space-y-0">
      {/* Compact Page Header */}
      <div className="border-b border-[#25344B] bg-[#0D1728] px-4 py-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-[#3B82F6]" />
              <span className="text-[10px] font-semibold text-[#3B82F6] uppercase tracking-wider">Configure Timetable</span>
            </div>
            <h1 className="text-lg font-semibold text-[#F8FAFC] mt-1">Configure Your Timetable</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-[8px] rounded-full bg-[#25344B] overflow-hidden">
              <div className="h-full bg-[#3B82F6] transition-all duration-300" style={{ width: `${((required.length - missing.length) / Math.max(required.length, 1)) * 100}%` }} />
            </div>
            <span className="text-[10px] font-medium text-[#718096]">
              {required.length - missing.length}/{required.length} sections
            </span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2 border-b border-[#25344B] bg-[#0D1728]/50">
        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerate}
            disabled={!allFilled}
            className="btn-primary disabled:opacity-50 disabled:pointer-events-none"
          >
            <Save className="w-4 h-4 mr-2" /> Generate Timetable
          </button>
          <button className="btn-ghost" title="Save as PNG">
            <Image className="w-4 h-4" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[10px] text-[#718096] font-medium mr-1">Filters:</span>
          {[
            { label: 'Hide Teachers', key: 'hideTeachers' as const, icon: EyeOff },
            { label: 'Hide Rooms', key: 'hideRooms' as const, icon: EyeOff },
            { label: 'Compact View', key: 'compact' as const, icon: Maximize },
            { label: 'Show Conflicts', key: 'showConflicts' as const, icon: AlertTriangle },
            { label: 'Auto Save', key: 'autoSave' as const, icon: ToggleRight },
          ].map(({ label, key, icon: Icon }) => (
            <button
              key={key}
              onClick={() => toggleFilter(key)}
              className={`text-[10px] rounded-lg border px-2.5 py-1 ${
                filters[key]
                  ? 'bg-[#3B82F6]/10 border-[#3B82F6]/30 text-[#3B82F6]'
                  : 'border-[#25344B] bg-[#0D1728] text-[#94A3B8] hover:bg-[#1B2A42] hover:text-[#F8FAFC]'
              }`}
            >
              <Icon className="w-3 h-3 mr-1" /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Workspace: two panels side by side */}
      <div className="px-4 py-3 flex-1 overflow-hidden">
        <div className="flex flex-col gap-4 w-full min-w-0 sm:grid sm:grid-cols-[minmax(320px,_0.35fr)_minmax(0,_0.65fr)] sm:gap-4">
          {/* Left: Subject Selection */}
          <div className="min-w-0 flex flex-col gap-4 overflow-hidden sm:flex-1">
            <div className="section-card flex flex-col shrink-0 sm:min-h-[400px]">
              <div className="section-header">
                <h2 className="text-xs font-semibold text-[#F8FAFC] uppercase tracking-wider">
                  All Subjects ({subjects.length})
                </h2>
              </div>
              <div className="flex-1 p-3 space-y-2 overflow-y-auto min-h-[0]">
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
            </div>
          </div>

          {/* Right: Timetable Preview */}
          <div className="min-w-0 flex flex-col gap-4 overflow-hidden flex-1">
            <div className="section-card flex flex-col flex-1 min-h-[0] sm:shrink-0 sm:min-h-[400px]">
              <div className="section-header flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[#F8FAFC] uppercase tracking-wider">Live Timetable</h2>
                <span className="text-[10px] font-semibold text-[#3B82F6] flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {allSelectedSessions.length} sessions
                </span>
              </div>
              <div className="flex-1 w-full overflow-hidden min-h-[0]">
                <TimetableGridPreview
                  byDay={byDay}
                  windows={windows}
                  hideTeachers={filters.hideTeachers}
                  hideRooms={filters.hideRooms}
                  compact={filters.compact}
                />
              </div>
            </div>

            <div className="section-card p-3 shrink-0 sm:min-h-[150px]">
              <h2 className="text-xs font-semibold text-[#F8FAFC] uppercase tracking-wider mb-3">Schedule Statistics</h2>
              <div className="grid grid-cols-2 gap-2">
                <StatChip label="Total Classes" value={stats.totalSessions} />
                <StatChip label="Theory Hours" value={stats.totalHours.toFixed(1) + 'h'} />
                <StatChip label="Lab Hours" value="0.0h" />
                <StatChip label="Free Hours" value="54.0h" />
              </div>
            </div>

            <div className="section-card flex-1 sm:min-h-[200px] overflow-y-auto">
              <div className="section-header">
                <h2 className="text-xs font-semibold text-[#F8FAFC] uppercase tracking-wider">
                  Your Selections ({Object.keys(selections).length}/{required.length})
                </h2>
              </div>
              <div className="p-3 space-y-2 min-h-[0]">
                {required.length === 0 ? (
                  <p className="text-[11px] text-[#718096] text-center py-3">No required buckets</p>
                ) : (
                  data.buckets.map((b) => {
                    const id = selections[b.id];
                    const o = id ? b.offerings.find((x) => x.id === id) : null;
                    return (
                      <div key={b.id} className="flex items-center justify-between px-2 py-2 rounded-lg border border-[#25344B] bg-[#0D1728]/50">
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-medium text-[#F8FAFC] truncate">{b.name.split(' · ')[0]}</span>
                          <span className="text-[10px] text-[#718096] block">{b.name.split(' · ').slice(1).join(' · ') || 'General'}</span>
                        </div>
                        {o ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-medium text-[#F8FAFC]">{o.course_code}</span>
                            <span className="text-[10px] text-[#718096]">{o.faculty_name}</span>
                            <button
                              onClick={() => handleRemoveSelection(b.id)}
                              className="rounded p-1 text-[#F87171] hover:bg-[#F87171]/10 hover:text-[#F87171] focus:outline-none"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-[#FBBF24] font-medium">Not selected</span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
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
    <div className="rounded-lg border border-[#25344B] bg-[#111B2D] p-2">
      <div className="text-[10px] text-[#718096] uppercase">{label}</div>
      <div className="text-base font-semibold text-[#F8FAFC] mt-0.5">{value}</div>
    </div>
  );
}

interface TimetableGridPreviewProps {
  byDay: Record<string, TimetableSession[]>;
  windows: Array<{ start: string; end: string; startMinutes: number; endMinutes: number; label: string }>;
  hideTeachers: boolean;
  hideRooms: boolean;
  compact: boolean;
}

function TimetableGridPreview({ byDay, windows, hideTeachers, hideRooms, compact }: TimetableGridPreviewProps) {
  const cellSessions = (day: string, startMinutes: number, endMinutes: number) =>
    (byDay[day] ?? []).filter((s) => s.startMinutes < endMinutes && s.endMinutes > startMinutes);

  const cellHeight = compact ? 'min-h-[36px]' : 'min-h-[48px]';
  const labelSize = compact ? 'text-[9px]' : 'sm:text-[11px] text-[9px]';
  const courseSize = compact ? 'text-[10px]' : 'sm:text-xs text-[10px]';

  return (
    <div className={`rounded-xl border border-[#25344B] bg-[#111B2D] overflow-hidden ${compact ? 'compact' : ''}`}>
      {/* Header row: Time + days (equal width columns) */}
      <div className="grid grid-cols-[1fr,_repeat(6,_minmax(0,_1fr))] border-b border-[#25344B] bg-[#0D1728]/50">
        <div className={`px-2 py-2.5 ${labelSize} font-semibold text-[#718096] border-r border-[#25344B] min-w-0`}>
          Time <span className="block text-[9px] text-[#9CA3AF]">Period</span>
        </div>
        {DAYS.map((d: string) => (
          <div
            key={d}
            className={`px-1 py-2 sm:px-2 sm:py-2.5 ${labelSize} font-semibold text-[#718096] border-r border-[#25344B] text-center min-w-0`}
          >
            <span className="block text-[9px] sm:text-[10px] font-semibold text-[#718096]">{d.slice(0, 2)}</span>
            <span className="hidden sm:block text-[9px] text-[#9CA3AF]">{dayLabel(d)}</span>
          </div>
        ))}
      </div>

      {/* Body: rows per time slot */}
      <div className="grid grid-cols-[1fr,_repeat(6,_minmax(0,_1fr))]">
        {windows.map((window) => (
          <>
            <div key={`${window.startMinutes}-label`} className={`px-1 py-2 sm:px-2 ${labelSize} font-medium text-[#718096] border-r border-b border-[#25344B] bg-[#070B14] min-w-0`}>
              {window.label}
            </div>
            {DAYS.map((day: string) => (
              <div key={`${day}-${window.startMinutes}`} className={`cell border-t border-r border-b border-[#25344B] bg-[#111B2D] ${cellHeight} relative min-w-0`}>
                {cellSessions(day, window.startMinutes, window.endMinutes).map((s) => (
                  <div key={s.id} className="rounded-lg p-1.5 border border-current/20 relative group" style={{ borderLeftColor: subjectColor(s.course_code), borderLeftWidth: '3px' }}>
                    <div className="flex items-start justify-between gap-1 mb-0.5">
                      <span
                        className={`${courseSize} font-bold uppercase tracking-wider block`}
                        style={{ color: subjectColor(s.course_code) }}
                      >
                        {s.course_code}
                      </span>
                      {s.slot_code.includes('_L') && <Microscope className={compact ? 'w-2 h-2' : 'w-2.5 h-2.5'} />}
                    </div>
                    <div className={`${courseSize} font-medium`}>{window.start} – {window.end}</div>
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-[#070B14]/95 text-white rounded p-2 pointer-events-none flex flex-col">
                      <div className="text-[10px] font-bold text-[#F8FAFC]">{s.course_code}</div>
                      <div className="text-xs text-[#A1AEC2]">{s.course_name}</div>
                      {!hideTeachers && <div className="text-xs text-[#A1AEC2]">{s.faculty_name}</div>}
                      <div className="text-[9px] text-[#3B82F6]">{window.start} – {window.end}</div>
                      <div className="text-[9px] text-[#718096]">{dayLabel(s.day_of_week)}</div>
                      {!hideRooms && <div className="text-[9px] text-[#718096]">{s.room_name ?? 'TBA'}</div>}
                    </div>
                  </div>
                ))}
                {cellSessions(day, window.startMinutes, window.endMinutes).length === 0 && (
                  <div className="text-[9px] text-[#4B5563]">—</div>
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
  const [expandedStaff, setExpandedStaff] = useState<string | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);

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

  return (
    <div className="subject-card">
      <div className="p-3">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <span
                className="subject-badge border-transparent bg-transparent font-bold"
                style={{ color: subjectColor(subject.code) }}
              >
                {subject.code}
              </span>
              {subject.type === 'lab' && (
                <span className="text-[9px] px-2 py-0.5 rounded bg-[#1B2A42] text-[#FBBF24] border-[#FBBF24]/30 font-medium">
                  LAB
                </span>
              )}
            </div>
            <div className="text-xs font-medium text-[#F8FAFC]">{subject.name}</div>
          </div>
          {selectedOfferingId ? (
            <button
              onClick={() => onRemove(bucketForSubject!.id)}
              className="rounded p-1.5 text-[#F87171] hover:bg-[#F87171]/10 hover:text-[#F87171] focus:outline-none"
            >
              <span className="w-4 h-4 flex items-center justify-center">✕</span>
            </button>
          ) : null}
        </div>

        <div>
          <label className="label">Faculty</label>
          <select
            value={selectedStaffId ?? ''}
            onChange={(e) => {
              const staffId = e.target.value || null;
              setSelectedStaffId(staffId);
              setExpandedStaff(staffId);
            }}
            className="input-field mb-2"
          >
            <option value="">Select faculty member</option>
            {subject.staff.map((staff) => (
              <option key={staff.id} value={staff.id}>
                {staff.name}
              </option>
            ))}
          </select>
        </div>

        {selectedStaffId && expandedStaff && (
          <div>
            <label className="label">Group / Batch</label>
            <select
              value={selectedOfferingId ?? ''}
              onChange={(e) => onSelect(e.target.value)}
              className="input-field"
            >
              <option value="">Select group / batch</option>
              {subject.staff.find((s) => s.id === selectedStaffId)?.groupBatches.map((gb) => (
                <option key={gb.id} value={gb.id} disabled={gb.seatsRemaining <= 0}>
                  {gb.group != null ? `Group ${gb.group}` : 'Group n/a'}{gb.batch != null ? ` · Batch ${gb.batch}` : ''} ({gb.seatsRemaining}/{gb.maxSeats} seats)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
