import React, { useRef } from 'react';
import {
  LayoutDashboard,
  Map,
  FileQuestion,
  CalendarRange,
  ClipboardList,
  DollarSign,
  ShieldCheck,
  HardHat,
  Upload,
  Download,
  RotateCcw,
  ArrowUpRight,
} from 'lucide-react';
import { ModuleId, ProjectState } from '../types/construction';
import { computeProjectKpis, formatCurrency } from '../utils/storage';

interface HomeHubProps {
  state: ProjectState;
  onOpenModule: (id: ModuleId) => void;
  onExportBackup: () => void;
  onImportBackupFile: (file: File) => void;
  onRequestResetSample: () => void;
}

export const HomeHub: React.FC<HomeHubProps> = ({
  state,
  onOpenModule,
  onExportBackup,
  onImportBackupFile,
  onRequestResetSample,
}) => {
  const backupInputRef = useRef<HTMLInputElement>(null);
  const kpis = computeProjectKpis(state);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackupFile(file);
    }
    if (backupInputRef.current) backupInputRef.current.value = '';
  };

  const modules: {
    id: ModuleId;
    index: string;
    title: string;
    description: string;
    primaryCounter: string;
    secondaryMeta: string;
    alert?: boolean;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'overview',
      index: '01',
      title: 'Executive Project Overview',
      description: 'Auto-calculated project KPIs, schedule & cost rollups, and site metadata.',
      primaryCounter: `${kpis.schedulePercent}% Schedule Complete`,
      secondaryMeta: `${formatCurrency(kpis.totalActualSpend)} spent of ${formatCurrency(kpis.revisedBudget)}`,
      icon: <LayoutDashboard className="h-5 w-5 text-amber-600" />,
    },
    {
      id: 'blueprints',
      index: '02',
      title: '2D Blueprints & Plan Markup',
      description: 'Interactive 2D floor plan viewer with pan/zoom, pins, and field photo markup.',
      primaryCounter: `${state.blueprints.length} Drawing Sheets`,
      secondaryMeta: `${state.blueprintPins.filter((p) => p.status !== 'Resolved').length} active pins · ${state.blueprintPins.length} total`,
      icon: <Map className="h-5 w-5 text-amber-600" />,
    },
    {
      id: 'rfis',
      index: '03',
      title: 'RFIs & Material Submittals',
      description: 'Log technical queries, issue official responses, and track shop drawing reviews.',
      primaryCounter: `${kpis.openRfisCount} Open RFIs`,
      secondaryMeta: `${kpis.pendingSubmittalsCount} pending submittals · ${state.rfis.length} total RFIs`,
      alert: kpis.openRfisCount > 0,
      icon: <FileQuestion className="h-5 w-5 text-amber-600" />,
    },
    {
      id: 'schedule',
      index: '04',
      title: 'Dynamic Schedule & Lookahead',
      description: 'Master Gantt timeline, 2-week field lookahead board, and delay tracking.',
      primaryCounter: `${state.scheduleTasks.length} Tracked Activities`,
      secondaryMeta:
        kpis.delayedTasksCount > 0
          ? `${kpis.delayedTasksCount} delayed task${kpis.delayedTasksCount > 1 ? 's' : ''} flagged`
          : 'All activities on baseline',
      alert: kpis.delayedTasksCount > 0,
      icon: <CalendarRange className="h-5 w-5 text-amber-600" />,
    },
    {
      id: 'dailyLogs',
      index: '05',
      title: 'Daily Field Logs',
      description: 'Mobile-ready daily site reports for weather, crew hours, equipment & photos.',
      primaryCounter: `${state.dailyLogs.length} Daily Reports`,
      secondaryMeta: state.dailyLogs[0]
        ? `Latest: ${state.dailyLogs[0].date} · ${state.dailyLogs[0].manpower.reduce((s, m) => s + m.headcount, 0)} crew`
        : 'No logs recorded yet',
      icon: <ClipboardList className="h-5 w-5 text-amber-600" />,
    },
    {
      id: 'budget',
      index: '06',
      title: 'Budget, Cost Ledger & COs',
      description: 'CSI cost code ledger, committed vs actual spend, and change order register.',
      primaryCounter: `${formatCurrency(kpis.revisedBudget)} Revised Budget`,
      secondaryMeta: `${state.changeOrders.filter((c) => c.status === 'Pending').length} pending COs · ${formatCurrency(kpis.remainingBudget)} left`,
      icon: <DollarSign className="h-5 w-5 text-amber-600" />,
    },
    {
      id: 'qualitySafety',
      index: '07',
      title: 'Quality (Punch) & Site Safety',
      description: 'Snag list tracking with photo defect markup, toolbox talks & inspections.',
      primaryCounter: `${kpis.openPunchCount} Open Punch Items`,
      secondaryMeta: `Safety Score ${kpis.safetyScore}/100 · ${kpis.openSafetyIssuesCount} open safety action${kpis.openSafetyIssuesCount === 1 ? '' : 's'}`,
      alert: kpis.criticalHighPunchCount > 0 || kpis.openSafetyIssuesCount > 0,
      icon: <ShieldCheck className="h-5 w-5 text-amber-600" />,
    },
    {
      id: 'subcontractors',
      index: '08',
      title: 'Subcontractor Management',
      description: 'Trade directory, insurance expiry tracking, and linked RFI & punch lists.',
      primaryCounter: `${kpis.activeSubcontractorsCount} Active Trades`,
      secondaryMeta:
        kpis.expiringOrExpiredInsuranceCount > 0
          ? `${kpis.expiringOrExpiredInsuranceCount} insurance alert${kpis.expiringOrExpiredInsuranceCount > 1 ? 's' : ''} · ${state.subcontractors.length} total`
          : `All ${state.subcontractors.length} COIs compliant`,
      alert: kpis.expiringOrExpiredInsuranceCount > 0,
      icon: <HardHat className="h-5 w-5 text-amber-600" />,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
              Construction master by Spanwork
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4 text-slate-600" />
              <span>Import Project Backup (.JSON)</span>
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>Export Full Project (.JSON)</span>
            </button>

            <button
              type="button"
              onClick={onRequestResetSample}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Sample Data</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 space-y-8">
        {/* Active Project Summary Strip */}
        <section className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span className="font-mono font-semibold text-amber-700">{state.project.projectCode}</span>
                <span aria-hidden="true">·</span>
                <span>{state.project.siteLocation}</span>
                <span aria-hidden="true">·</span>
                <span>Client: {state.project.client}</span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl text-balance">
                {state.project.projectName}
              </h2>
              <p className="max-w-3xl text-sm text-slate-600">
                PM: {state.project.projectManager} · Superintendent: {state.project.superintendent} · Timeline:{' '}
                <span className="font-mono tabular-nums">
                  {state.project.startDate} to {state.project.completionDate}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 border-t border-slate-200 pt-4 sm:grid-cols-4 lg:border-t-0 lg:pt-0">
              <div>
                <div className="text-xs font-medium text-slate-500">Schedule</div>
                <div className="mt-0.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {kpis.schedulePercent}%
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Budget Spent</div>
                <div className="mt-0.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {formatCurrency(kpis.totalActualSpend)}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Open RFIs</div>
                <div className="mt-0.5 font-mono text-2xl font-bold text-amber-600 tabular-nums">
                  {kpis.openRfisCount}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Safety Score</div>
                <div className="mt-0.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                  {kpis.safetyScore}/100
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8-Module Tool Launcher Grid */}
        <section aria-label="Construction Management Modules">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Field &amp; Project Modules</h3>
              <p className="text-sm text-slate-600">
                Select a module to enter data, inspect 2D drawings, mark up defect photos, or import/export CSV reports.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {modules.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => onOpenModule(mod.id)}
                className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors hover:border-amber-500 hover:bg-amber-50/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-slate-50 group-hover:border-amber-200 group-hover:bg-amber-50">
                        {mod.icon}
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                        {mod.index}
                      </span>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber-600" />
                  </div>

                  <h4 className="mt-4 text-base font-bold text-slate-900 group-hover:text-amber-900">
                    {mod.title}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {mod.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3.5">
                  <div
                    className={`font-mono text-sm font-bold tabular-nums ${
                      mod.alert ? 'text-amber-700' : 'text-slate-900'
                    }`}
                  >
                    {mod.primaryCounter}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-slate-500">
                    {mod.secondaryMeta}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
