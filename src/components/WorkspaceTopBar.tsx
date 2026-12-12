import React from 'react';
import {
  ArrowLeft,
  Plus,
  Upload,
  Download,
  Printer,
  ChevronDown,
} from 'lucide-react';
import { ModuleId } from '../types/construction';

export const MODULE_DIRECTORY: {
  id: ModuleId;
  title: string;
  shortTitle: string;
  subtitle: string;
}[] = [
  {
    id: 'overview',
    title: 'Executive Project Overview',
    shortTitle: 'Project Overview',
    subtitle: 'Live KPIs, schedule & budget rollups, project metadata',
  },
  {
    id: 'blueprints',
    title: '2D Blueprints & Plan Markup',
    shortTitle: '2D Blueprints',
    subtitle: 'Floor plan viewer, pan/zoom, color-coded field pins & photos',
  },
  {
    id: 'rfis',
    title: 'RFIs & Material Submittals',
    shortTitle: 'RFIs & Submittals',
    subtitle: 'Field queries, official responses, submittal review log',
  },
  {
    id: 'schedule',
    title: 'Dynamic Schedule & Lookahead',
    shortTitle: 'Schedule & Lookahead',
    subtitle: 'Master Gantt timeline, 2-week field board, delay tracking',
  },
  {
    id: 'dailyLogs',
    title: 'Daily Field Logs',
    shortTitle: 'Daily Field Logs',
    subtitle: 'Weather, manpower, equipment, deliveries & site photos',
  },
  {
    id: 'budget',
    title: 'Budget, Cost Ledger & COs',
    shortTitle: 'Budget & Cost Ledger',
    subtitle: 'CSI cost codes, committed vs actuals, change orders',
  },
  {
    id: 'qualitySafety',
    title: 'Quality (Punch) & Site Safety',
    shortTitle: 'Punch Lists & Safety',
    subtitle: 'Snag tracking with photo markup, toolbox talks & inspections',
  },
  {
    id: 'subcontractors',
    title: 'Subcontractor Management',
    shortTitle: 'Subcontractors',
    subtitle: 'Trade directory, insurance expiry tracking, RFI & punch links',
  },
];

interface WorkspaceTopBarProps {
  activeModule: ModuleId;
  projectName: string;
  onBackToMenu: () => void;
  onSelectModule: (id: ModuleId) => void;
  addLabel?: string;
  onAdd?: () => void;
  importLabel?: string;
  onImport?: () => void;
  exportLabel?: string;
  onExport?: () => void;
  onPrint?: () => void;
}

export const WorkspaceTopBar: React.FC<WorkspaceTopBarProps> = ({
  activeModule,
  projectName,
  onBackToMenu,
  onSelectModule,
  addLabel = '+ Add Entry',
  onAdd,
  importLabel = 'Import Data',
  onImport,
  exportLabel = 'Export CSV',
  onExport,
  onPrint,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Back + Module Switcher */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4 text-slate-600" />
            <span>Back to Tools Menu</span>
          </button>

          <div className="relative">
            <select
              aria-label="Switch construction module"
              value={activeModule}
              onChange={(e) => onSelectModule(e.target.value as ModuleId)}
              className="min-h-[42px] appearance-none rounded-md border border-slate-300 bg-slate-50 py-2 pl-3.5 pr-9 text-sm font-bold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
            >
              {MODULE_DIRECTORY.map((mod) => (
                <option key={mod.id} value={mod.id}>
                  {mod.title}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          </div>

          <span className="hidden xl:inline text-xs font-medium text-slate-500 truncate max-w-[260px]">
            {projectName}
          </span>
        </div>

        {/* Right: Primary Workspace Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-700 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>{addLabel.replace(/^\+\s*/, '')}</span>
            </button>
          )}

          {onImport && (
            <button
              type="button"
              onClick={onImport}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4 text-slate-600" />
              <span>{importLabel}</span>
            </button>
          )}

          {onExport && (
            <button
              type="button"
              onClick={onExport}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4 text-slate-600" />
              <span>{exportLabel}</span>
            </button>
          )}

          {onPrint && (
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-slate-300 bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Printer className="h-4 w-4" />
              <span>Print / PDF</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
