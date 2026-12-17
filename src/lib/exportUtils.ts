import jsPDF from 'jspdf';
import 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { toPng } from 'html-to-image';
import type { Session, SlotDef, TimetableStats } from '@/types/timetable';
import { DAY_LABELS } from '@/types/timetable';
import { slotMinutes } from '@/lib/timetableUtils';

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'];

export function buildGridBody(
  sessions: Session[],
  slots: Record<string, SlotDef>
): { head: string[][]; body: (string | string[])[][] } {
  const byDaySlot = new Map<string, Session[]>();
  sessions.forEach((s) => {
    const key = `${s.day_of_week}_${s.slot_code}`;
    const arr = byDaySlot.get(key) ?? [];
    arr.push(s);
    byDaySlot.set(key, arr);
  });

  const rows = Object.entries(slots)
    .filter(([_, s]) => DAYS.includes(s.day))
    .map(([code, s]) => ({ ...s, slot_code: code }))
    .sort((a, b) => slotMinutes(a.start) - slotMinutes(b.start) || a.slot_code.localeCompare(b.slot_code));

  const head = [['Time / Period', ...DAYS.map((d) => DAY_LABELS[d])]];
  const body = rows.map((slot) => {
    const time = `${slot.start} \u2013 ${slot.end} (${slot.type === 'lab' ? 'Lab' : 'Theory'})`;
    const cells: (string | string[])[] = [time];
    DAYS.forEach((day) => {
      const cell = byDaySlot.get(`${day}_${slot.slot_code}`) ?? [];
      cells.push(
        cell.map(
          (s) =>
            `${s.course_code}\n${s.course_name}\n${s.faculty_name}\n${s.room_name} (${s.room_code})`
        )
      );
    });
    return cells;
  });
  return { head, body };
}

function subjectColorHex(code: string): [number, number, number] {
  const colors: [number, number, number][] = [
    [37, 99, 235], [220, 38, 38], [5, 150, 105], [217, 119, 6], [124, 58, 237],
    [190, 24, 93], [8, 145, 178], [101, 163, 13], [194, 65, 12], [79, 70, 229],
  ];
  let h = 0;
  for (let i = 0; i < code.length; i++) {
    h = (h * 31 + code.charCodeAt(i)) % colors.length;
  }
  return colors[h];
}

export function exportPDF(
  sessions: Session[],
  slots: Record<string, SlotDef>,
  stats: TimetableStats,
  info: { department: string; year: number; semester: number },
  filename = 'university-timetable.pdf'
) {
  const { head, body } = buildGridBody(sessions, slots);
  const doc = new jsPDF('l', 'mm', 'a4');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('University Timetable Generator', 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(
    `${info.department} \u2022 Year ${info.year} Semester ${info.semester}`,
    14,
    24
  );
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 32);

  const autoTable = (doc as any).autoTable;
  autoTable({
    startY: 42,
    head,
    body,
    theme: 'striped',
    styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak', rowHeight: 14 },
    headStyles: { fillColor: [37, 99, 235] },
    alternateRowStyles: { fillColor: [240, 249, 255] },
    margin: { left: 14, right: 14 },
    didDrawCell: (data: any) => {
      if (data.section === 'body' && data.column.index > 0) {
        const cell = data.cell.raw as string[];
        if (cell && cell.length) {
          const color = subjectColorHex(cell[0]);
          doc.setFillColor(color[0], color[1], color[2]);
          doc.rect(data.cell.x, data.cell.y, 4, data.cell.height, 'F');
        }
      }
    },
  });

  const statsY = (doc as any).lastAutoTable?.finalY ?? 100;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Statistics', 14, statsY + 12);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  const lines = [
    `Total scheduled sessions: ${stats.totalSessions}`,
    `Total class hours: ${stats.totalHours}`,
    `Number of subjects: ${stats.subjects}`,
    `Number of faculty members: ${stats.faculty}`,
    `Free slots: ${stats.freeSlots}`,
    `Earliest class: ${stats.earliest?.label ?? '—'}`,
    `Latest class: ${stats.latest?.label ?? '—'}`,
  ];
  lines.forEach((line, i) => doc.text(line, 14, statsY + 22 + i * 7));

  doc.save(filename);
}

export async function exportExcel(
  sessions: Session[],
  slots: Record<string, SlotDef>,
  stats: TimetableStats,
  info: { department: string; year: number; semester: number },
  filename = 'university-timetable.xlsx'
) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Timetable');

  const days = DAYS;
  sheet.columns = [
    { header: 'Time / Period', key: 'time', width: 30 },
    ...days.map((d) => ({ header: DAY_LABELS[d], key: d, width: 42 })),
  ];

  const byDaySlot = new Map<string, Session[]>();
  sessions.forEach((s) => {
    const key = `${s.day_of_week}_${s.slot_code}`;
    const arr = byDaySlot.get(key) ?? [];
    arr.push(s);
    byDaySlot.set(key, arr);
  });

  const rows = Object.values(slots)
    .filter((s) => days.includes(s.day))
    .sort((a, b) => slotMinutes(a.start) - slotMinutes(b.start) || a.slot_code.localeCompare(b.slot_code));

  rows.forEach((slot) => {
    const row: Record<string, string> = { time: `${slot.start} \u2013 ${slot.end} (${slot.type === 'lab' ? 'Lab' : 'Theory'})` };
    days.forEach((day) => {
      const cell = byDaySlot.get(`${day}_${slot.slot_code}`) ?? [];
      row[day] = cell
        .map((s) => `${s.course_code} \u2014 ${s.course_name}\n${s.faculty_name}\n${s.room_name} (${s.room_code})`)
        .join('\n\n---\n\n');
    });
    sheet.addRow(row);
  });

  const statsSheet = workbook.addWorksheet('Statistics');
  statsSheet.columns = [{ header: 'Metric', key: 'm', width: 30 }, { header: 'Value', key: 'v', width: 20 }];
  statsSheet.addRow(['Department', info.department]);
  statsSheet.addRow(['Year', info.year]);
  statsSheet.addRow(['Semester', info.semester]);
  statsSheet.addRow(['Total scheduled sessions', stats.totalSessions]);
  statsSheet.addRow(['Total class hours', stats.totalHours]);
  statsSheet.addRow(['Number of subjects', stats.subjects]);
  statsSheet.addRow(['Number of faculty members', stats.faculty]);
  statsSheet.addRow(['Free slots', stats.freeSlots]);
  statsSheet.addRow(['Earliest class', stats.earliest?.label ?? '—']);
  statsSheet.addRow(['Latest class', stats.latest?.label ?? '—']);

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  downloadBlob(blob, filename);
}

export function exportPNG(element: HTMLElement, filename = 'university-timetable.png') {
  toPng(element, { cacheBust: true, pixelRatio: 2 }).then((dataUrl) => {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });
}

export function printTimetable() {
  window.print();
}

export function exportICS(
  sessions: Session[],
  slots: Record<string, SlotDef>,
  info: { department: string; year: number; semester: number },
  filename = 'university-timetable.ics'
) {
  const startOfTerm = upcomingMonday();
  const dayOffset: Record<string, number> = { MON: 0, TUE: 1, WED: 2, THU: 3, FRI: 4, SAT: 5 };

  const lines: string[] = [];
  lines.push('BEGIN:VCALENDAR');
  lines.push('VERSION:2.0');
  lines.push('PRODID:-//University Timetable Generator//EN');
  lines.push('CALSCALE:GREGORIAN');
  lines.push('METHOD:PUBLISH');
  lines.push(
    `X-WR-CALNAME:Timetable \u2014 ${info.department} Year ${info.year} Sem ${info.semester}`
  );

  sessions.forEach((s) => {
    const offset = dayOffset[s.day_of_week] ?? 0;
    const eventDate = new Date(startOfTerm);
    eventDate.setDate(eventDate.getDate() + offset);
    const slot = slots[s.slot_code];
    const hh = slot ? parseInt(slot.start.split(':')[0], 10) : 8;
    const mm = slot ? parseInt(slot.start.split(':')[1], 10) : 0;
    const eh = slot ? parseInt(slot.end.split(':')[0], 10) : 9;
    const em = slot ? parseInt(slot.end.split(':')[1], 10) : 0;

    eventDate.setHours(hh, mm, 0, 0);
    const endDate = new Date(eventDate.getTime());
    endDate.setHours(eh, em, 0, 0);

    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${s.id}@timetable-generator.local`);
    lines.push(`DTSTAMP:${fmt(new Date())}`);
    lines.push(`DTSTART:${fmt(eventDate)}`);
    lines.push(`DTEND:${fmt(endDate)}`);
    lines.push('RRULE:FREQ=WEEKLY;COUNT=10');
    lines.push(`SUMMARY:${s.course_code} \u2014 ${s.course_name}`);
    lines.push(
      `LOCATION:${s.room_name ?? 'TBA'}${s.room_code ? ` (${s.room_code})` : ''}`
    );
    lines.push(
      `DESCRIPTION:Faculty: ${s.faculty_name}\\nCourse: ${s.course_code} \u2014 ${s.course_name}\\nSession: ${s.session_id}\\nDay: ${DAY_LABELS[s.day_of_week] ?? s.day_of_week} ${slot ? slot.start + ' \u2013 ' + slot.end : ''}`
    );
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  downloadBlob(blob, filename);
}

function upcomingMonday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const offset = day === 1 ? 0 : day === 0 ? 1 : 8 - day;
  d.setDate(d.getDate() + offset);
  return d;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
