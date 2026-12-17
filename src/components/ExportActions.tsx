import { Download, File, Image, Printer, Calendar } from 'lucide-react';
import type { Session, SlotDef, TimetableStats } from '@/types/timetable';
import {
  exportPDF,
  exportExcel,
  exportPNG,
  printTimetable,
  exportICS,
} from '@/lib/exportUtils';

interface ExportActionsProps {
  timetableRef: React.RefObject<HTMLDivElement | null>;
  sessions: Session[];
  slots: Record<string, SlotDef>;
  stats: TimetableStats;
  info: { department: string; year: number; semester: number };
}

export function ExportActions({ timetableRef, sessions, slots, stats, info }: ExportActionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => exportPDF(sessions, slots, stats, info)}
        className="btn-ghost"
        title="Download PDF"
      >
        <Download className="w-4 h-4" /> <span className="hidden sm:inline">PDF</span>
      </button>
      <button
        onClick={() => exportExcel(sessions, slots, stats, info)}
        className="btn-ghost"
        title="Download Excel"
      >
        <File className="w-4 h-4" /> <span className="hidden sm:inline">Excel</span>
      </button>
      <button
        onClick={() => exportPNG(timetableRef.current!)}
        className="btn-ghost"
        title="Download PNG"
      >
        <Image className="w-4 h-4" /> <span className="hidden sm:inline">PNG</span>
      </button>
      <button onClick={printTimetable} className="btn-ghost" title="Print">
        <Printer className="w-4 h-4" /> <span className="hidden sm:inline">Print</span>
      </button>
      <button
        onClick={() => exportICS(sessions, slots, info)}
        className="btn-ghost"
        title="Export ICS calendar"
      >
        <Calendar className="w-4 h-4" /> <span className="hidden sm:inline">ICS</span>
      </button>
    </div>
  );
}
