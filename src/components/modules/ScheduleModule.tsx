import React, { useMemo, useState } from 'react';
import {
  Flag,
  Edit3,
  Trash2,
  X,
  Calendar,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { ModuleId, ProjectState, ScheduleTask } from '../../types/construction';
import { createId } from '../../utils/storage';
import { downloadTextFile, generateCsvText, getCsvField, ParsedCsv } from '../../utils/csv';
import { WorkspaceTopBar } from '../WorkspaceTopBar';
import { PrintHeader } from '../PrintHeader';
import { CsvTemplateConfig, SmartCsvModal } from '../SmartCsvModal';

interface ScheduleModuleProps {
  state: ProjectState;
  onUpdateTasks: (tasks: ScheduleTask[]) => void;
  onBackToMenu: () => void;
  onSelectModule: (id: ModuleId) => void;
}

const SCHEDULE_TEMPLATE: CsvTemplateConfig = {
  filename: 'schedule-tasks-template.csv',
  headers: [
    'Task Name',
    'Phase/Trade',
    'Start Date',
    'Duration Days',
    'Assigned Subcontractor',
    '% Complete',
  ],
  sampleRows: [
    [
      'Level 3 Slab Pour & Curing',
      'Superstructure',
      '2026-12-26',
      10,
      'Potohar Structural Builders',
      0,
    ],
    [
      'Riser Busway Installation',
      'Electrical',
      '2026-12-20',
      7,
      'Khyber Power & Switchgear',
      15,
    ],
  ],
};

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function diffDays(startStr: string, endStr: string): number {
  const a = new Date(startStr + 'T00:00:00').getTime();
  const b = new Date(endStr + 'T00:00:00').getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export const ScheduleModule: React.FC<ScheduleModuleProps> = ({
  state,
  onUpdateTasks,
  onBackToMenu,
  onSelectModule,
}) => {
  const [viewMode, setViewMode] = useState<'gantt' | 'lookahead'>('gantt');
  const [phaseFilter, setPhaseFilter] = useState<string>('ALL');
  const [lookaheadStart, setLookaheadStart] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [csvOpen, setCsvOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ScheduleTask | null>(null);
  const [taskForm, setTaskForm] = useState<Omit<ScheduleTask, 'id'>>({
    name: '',
    phase: 'Superstructure',
    startDate: new Date().toISOString().slice(0, 10),
    durationDays: 7,
    subcontractor: state.subcontractors[0]?.companyName ?? '',
    subcontractorId: state.subcontractors[0]?.id ?? '',
    percentComplete: 0,
    delayed: false,
    delayReason: '',
  });

  const phases = useMemo(() => {
    const set = new Set<string>();
    state.scheduleTasks.forEach((t) => set.add(t.phase));
    return Array.from(set);
  }, [state.scheduleTasks]);

  const filteredTasks = useMemo(() => {
    return [...state.scheduleTasks]
      .filter((t) => phaseFilter === 'ALL' || t.phase === phaseFilter)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [state.scheduleTasks, phaseFilter]);

  // Master Gantt Date Bounds
  const ganttBounds = useMemo(() => {
    if (filteredTasks.length === 0) {
      const today = new Date().toISOString().slice(0, 10);
      return { minDate: today, totalDays: 30 };
    }
    let minDate = filteredTasks[0].startDate;
    let maxEnd = addDays(filteredTasks[0].startDate, filteredTasks[0].durationDays);
    filteredTasks.forEach((t) => {
      if (t.startDate < minDate) minDate = t.startDate;
      const end = addDays(t.startDate, Math.max(1, t.durationDays));
      if (end > maxEnd) maxEnd = end;
    });
    const totalDays = Math.max(14, diffDays(minDate, maxEnd) + 2);
    return { minDate, totalDays };
  }, [filteredTasks]);

  // 2-Week Lookahead Window (14 days starting from lookaheadStart)
  const lookaheadDays = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => addDays(lookaheadStart, i));
  }, [lookaheadStart]);

  const lookaheadEnd = addDays(lookaheadStart, 13);

  const lookaheadTasks = useMemo(() => {
    return filteredTasks.filter((t) => {
      const taskEnd = addDays(t.startDate, Math.max(1, t.durationDays) - 1);
      return t.startDate <= lookaheadEnd && taskEnd >= lookaheadStart;
    });
  }, [filteredTasks, lookaheadStart, lookaheadEnd]);

  const openAddModal = () => {
    setEditingTask(null);
    setTaskForm({
      name: '',
      phase: 'Superstructure',
      startDate: lookaheadStart,
      durationDays: 7,
      subcontractor: state.subcontractors[0]?.companyName ?? '',
      subcontractorId: state.subcontractors[0]?.id ?? '',
      percentComplete: 0,
      delayed: false,
      delayReason: '',
    });
    setModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTask) {
      onUpdateTasks(
        state.scheduleTasks.map((t) =>
          t.id === editingTask.id ? { ...editingTask, ...taskForm } : t
        )
      );
    } else {
      onUpdateTasks([...state.scheduleTasks, { id: createId('tsk'), ...taskForm }]);
    }
    setModalOpen(false);
  };

  const handleProgressChange = (taskId: string, percent: number) => {
    onUpdateTasks(
      state.scheduleTasks.map((t) =>
        t.id === taskId ? { ...t, percentComplete: percent } : t
      )
    );
  };

  const handleToggleDelay = (task: ScheduleTask) => {
    onUpdateTasks(
      state.scheduleTasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              delayed: !t.delayed,
              delayReason: !t.delayed ? t.delayReason || 'Field delay flagged' : '',
            }
          : t
      )
    );
  };

  const handleExportCsv = () => {
    const headers = [
      'Task Name',
      'Phase/Trade',
      'Start Date',
      'Duration Days',
      'End Date',
      'Assigned Subcontractor',
      '% Complete',
      'Delayed',
      'Delay Reason',
    ];
    const rows = state.scheduleTasks.map((t) => [
      t.name,
      t.phase,
      t.startDate,
      t.durationDays,
      addDays(t.startDate, Math.max(1, t.durationDays) - 1),
      t.subcontractor,
      t.percentComplete,
      t.delayed ? 'Yes' : 'No',
      t.delayReason,
    ]);
    downloadTextFile(`${state.project.projectCode}-schedule.csv`, generateCsvText(headers, rows));
  };

  const handleCsvImport = (parsed: ParsedCsv, mode: 'append' | 'replace') => {
    const imported: ScheduleTask[] = [];
    parsed.rows.forEach((row) => {
      const name = getCsvField(row, ['Task Name', 'Task', 'Activity', 'Name']);
      if (!name) return;
      const subName = getCsvField(row, ['Assigned Subcontractor', 'Subcontractor', 'Assignee']);
      const matchedSub = state.subcontractors.find(
        (s) => s.companyName.toLowerCase() === subName.toLowerCase()
      );
      const duration = Math.max(1, parseInt(getCsvField(row, ['Duration Days', 'Duration']), 10) || 5);
      const pct = Math.min(
        100,
        Math.max(0, parseInt(getCsvField(row, ['% Complete', 'Percent Complete', 'Progress']), 10) || 0)
      );
      imported.push({
        id: createId('tsk'),
        name,
        phase: getCsvField(row, ['Phase/Trade', 'Phase', 'Trade']) || 'General',
        startDate: getCsvField(row, ['Start Date', 'Start']) || new Date().toISOString().slice(0, 10),
        durationDays: duration,
        subcontractor: subName || 'General Contractor',
        subcontractorId: matchedSub?.id,
        percentComplete: pct,
        delayed: false,
        delayReason: '',
      });
    });
    onUpdateTasks(mode === 'replace' ? imported : [...state.scheduleTasks, ...imported]);
    return { importedCount: imported.length, skippedCount: parsed.rows.length - imported.length };
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <WorkspaceTopBar
        activeModule="schedule"
        projectName={state.project.projectName}
        onBackToMenu={onBackToMenu}
        onSelectModule={onSelectModule}
        addLabel="Add Task"
        onAdd={openAddModal}
        importLabel="Import CSV"
        onImport={() => setCsvOpen(true)}
        exportLabel="Export CSV"
        onExport={handleExportCsv}
        onPrint={() => window.print()}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-5">
        <PrintHeader
          project={state.project}
          reportTitle={
            viewMode === 'gantt'
              ? 'Master Construction Schedule'
              : `2-Week Field Lookahead (${lookaheadStart} to ${lookaheadEnd})`
          }
          subtitle={`${filteredTasks.length} scheduled activities · ${state.scheduleTasks.filter((t) => t.delayed).length} flagged delayed`}
        />

        {/* Controls Bar */}
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between print:hidden">
          <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 self-start">
            <button
              type="button"
              onClick={() => setViewMode('gantt')}
              className={`min-h-[38px] rounded px-4 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                viewMode === 'gantt'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Master Gantt Schedule
            </button>
            <button
              type="button"
              onClick={() => setViewMode('lookahead')}
              className={`min-h-[38px] rounded px-4 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                viewMode === 'lookahead'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2-Week Field Lookahead ({lookaheadTasks.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {viewMode === 'lookahead' && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-500" />
                <label className="text-xs font-semibold text-slate-600">Window Start:</label>
                <input
                  type="date"
                  value={lookaheadStart}
                  onChange={(e) => setLookaheadStart(e.target.value)}
                  className="min-h-[38px] rounded-md border border-slate-300 px-2.5 font-mono text-xs font-semibold"
                />
              </div>
            )}

            <select
              value={phaseFilter}
              onChange={(e) => setPhaseFilter(e.target.value)}
              className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-amber-500 focus:outline-none"
            >
              <option value="ALL">All Phases / Trades</option>
              {phases.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Master Gantt View */}
        {viewMode === 'gantt' ? (
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="w-[290px] px-4 py-3">Activity &amp; Subcontractor</th>
                    <th className="w-[140px] px-3 py-3 whitespace-nowrap">Dates &amp; Dur</th>
                    <th className="w-[170px] px-3 py-3">Progress</th>
                    <th className="px-4 py-3">
                      <div className="flex items-center justify-between font-mono text-[11px] text-slate-500">
                        <span>{ganttBounds.minDate}</span>
                        <span>Timeline ({ganttBounds.totalDays}d span)</span>
                        <span>{addDays(ganttBounds.minDate, ganttBounds.totalDays)}</span>
                      </div>
                    </th>
                    <th className="w-[130px] px-3 py-3 text-right print:hidden">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                        No schedule tasks yet. Click "+ Add Task" or "Import CSV".
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((task) => {
                      const offsetDays = Math.max(0, diffDays(ganttBounds.minDate, task.startDate));
                      const leftPct = (offsetDays / ganttBounds.totalDays) * 100;
                      const widthPct = Math.max(
                        3,
                        (Math.max(1, task.durationDays) / ganttBounds.totalDays) * 100
                      );
                      const endDate = addDays(task.startDate, Math.max(1, task.durationDays) - 1);

                      return (
                        <tr key={task.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3">
                            <div className="flex items-start gap-2">
                              {task.delayed && (
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                              )}
                              <div>
                                <div className="font-semibold text-slate-900">{task.name}</div>
                                <div className="text-xs text-slate-500">
                                  {task.phase} · {task.subcontractor}
                                </div>
                                {task.delayed && task.delayReason && (
                                  <div className="mt-1 text-xs font-medium text-red-700">
                                    Delay: {task.delayReason}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                            <div>{task.startDate}</div>
                            <div className="text-slate-500">
                              → {endDate} ({task.durationDays}d)
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={task.percentComplete}
                                onChange={(e) =>
                                  handleProgressChange(task.id, Number(e.target.value))
                                }
                                className="w-24 accent-amber-600 cursor-pointer print:hidden"
                                aria-label={`Progress for ${task.name}`}
                              />
                              <span className="w-10 font-mono text-xs font-bold text-slate-900 tabular-nums">
                                {task.percentComplete}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="relative h-7 w-full rounded bg-slate-100 border border-slate-200">
                              <div
                                style={{
                                  left: `${Math.min(96, leftPct)}%`,
                                  width: `${Math.min(100 - Math.min(96, leftPct), widthPct)}%`,
                                }}
                                className={`absolute top-1 bottom-1 overflow-hidden rounded-sm ${
                                  task.delayed
                                    ? 'bg-red-200 border border-red-500'
                                    : task.percentComplete === 100
                                    ? 'bg-emerald-200 border border-emerald-600'
                                    : 'bg-amber-200 border border-amber-600'
                                }`}
                              >
                                <div
                                  style={{ width: `${task.percentComplete}%` }}
                                  className={`h-full ${
                                    task.delayed
                                      ? 'bg-red-600'
                                      : task.percentComplete === 100
                                      ? 'bg-emerald-600'
                                      : 'bg-amber-600'
                                  }`}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap print:hidden">
                            <button
                              type="button"
                              onClick={() => handleToggleDelay(task)}
                              title={task.delayed ? 'Clear delay flag' : 'Flag task delayed'}
                              className={`mr-1 rounded p-1.5 ${
                                task.delayed
                                  ? 'bg-red-100 text-red-700'
                                  : 'text-slate-400 hover:bg-slate-100 hover:text-amber-700'
                              }`}
                            >
                              <Flag className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTask(task);
                                setTaskForm({ ...task });
                                setModalOpen(true);
                              }}
                              className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              aria-label={`Edit ${task.name}`}
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateTasks(state.scheduleTasks.filter((x) => x.id !== task.id))
                              }
                              className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                              aria-label={`Delete ${task.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* 2-Week Field Lookahead Board */
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="w-[260px] px-4 py-3 font-bold">
                      2-Week Active Activity ({lookaheadTasks.length})
                    </th>
                    <th className="w-[140px] px-3 py-3 font-bold">Trade / Sub</th>
                    {lookaheadDays.map((dayStr) => {
                      const d = new Date(dayStr + 'T00:00:00');
                      const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
                      const dayNum = dayStr.slice(8, 10);
                      const monthNum = dayStr.slice(5, 7);
                      return (
                        <th
                          key={dayStr}
                          className="border-l border-slate-200 px-1.5 py-2 text-center font-mono tabular-nums"
                        >
                          <div className="text-[10px] font-semibold text-slate-500">{weekday}</div>
                          <div className="font-bold text-slate-900">
                            {monthNum}/{dayNum}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {lookaheadTasks.length === 0 ? (
                    <tr>
                      <td colSpan={16} className="px-4 py-10 text-center text-sm text-slate-500">
                        No tasks scheduled during {lookaheadStart} – {lookaheadEnd}. Adjust the window start date or add a task.
                      </td>
                    </tr>
                  ) : (
                    lookaheadTasks.map((task) => {
                      const taskEnd = addDays(task.startDate, Math.max(1, task.durationDays) - 1);
                      return (
                        <tr key={task.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                              {task.delayed ? (
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                              ) : task.percentComplete === 100 ? (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              ) : null}
                              <span>{task.name}</span>
                            </div>
                            <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                              {task.percentComplete}% complete · {task.durationDays}d
                            </div>
                          </td>
                          <td className="px-3 py-3 text-slate-700">
                            <div className="font-semibold">{task.phase}</div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[130px]">
                              {task.subcontractor}
                            </div>
                          </td>
                          {lookaheadDays.map((dayStr) => {
                            const active = dayStr >= task.startDate && dayStr <= taskEnd;
                            return (
                              <td
                                key={dayStr}
                                className="border-l border-slate-100 p-1 text-center"
                              >
                                {active && (
                                  <div
                                    className={`h-6 w-full rounded-sm ${
                                      task.delayed
                                        ? 'bg-red-500'
                                        : task.percentComplete === 100
                                        ? 'bg-emerald-500'
                                        : 'bg-amber-500'
                                    }`}
                                    title={`${task.name} (${dayStr})`}
                                  />
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Add/Edit Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSaveTask}
            className="w-full max-w-lg rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingTask ? 'Edit Schedule Activity' : 'Add Schedule Activity'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Task Name *</label>
              <input
                required
                type="text"
                value={taskForm.name}
                onChange={(e) => setTaskForm({ ...taskForm, name: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Phase / Trade</label>
                <input
                  type="text"
                  value={taskForm.phase}
                  onChange={(e) => setTaskForm({ ...taskForm, phase: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Subcontractor</label>
                <select
                  value={taskForm.subcontractorId || ''}
                  onChange={(e) => {
                    const sub = state.subcontractors.find((s) => s.id === e.target.value);
                    setTaskForm({
                      ...taskForm,
                      subcontractorId: e.target.value,
                      subcontractor: sub ? sub.companyName : taskForm.subcontractor,
                    });
                  }}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                >
                  <option value="">— Select Trade —</option>
                  {state.subcontractors.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.companyName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Start Date *</label>
                <input
                  required
                  type="date"
                  value={taskForm.startDate}
                  onChange={(e) => setTaskForm({ ...taskForm, startDate: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Duration (Days) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={365}
                  value={taskForm.durationDays}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, durationDays: Math.max(1, Number(e.target.value)) })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Percent Complete: <span className="font-mono">{taskForm.percentComplete}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={taskForm.percentComplete}
                onChange={(e) =>
                  setTaskForm({ ...taskForm, percentComplete: Number(e.target.value) })
                }
                className="mt-2 w-full accent-amber-600"
              />
            </div>

            <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={taskForm.delayed}
                  onChange={(e) => setTaskForm({ ...taskForm, delayed: e.target.checked })}
                  className="h-4 w-4 accent-red-600"
                />
                Flag Task as Delayed
              </label>
              {taskForm.delayed && (
                <input
                  type="text"
                  value={taskForm.delayReason}
                  onChange={(e) => setTaskForm({ ...taskForm, delayReason: e.target.value })}
                  placeholder="Enter delay cause (e.g., Pending RFI, material lead time)..."
                  className="min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              )}
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                {editingTask ? 'Save Task' : 'Add Task'}
              </button>
            </div>
          </form>
        </div>
      )}

      <SmartCsvModal
        open={csvOpen}
        title="Import Schedule Tasks from CSV"
        description="Bulk-import construction activities into the Master Schedule & 2-Week Lookahead."
        template={SCHEDULE_TEMPLATE}
        existingCount={state.scheduleTasks.length}
        onClose={() => setCsvOpen(false)}
        onImport={handleCsvImport}
      />
    </div>
  );
};
