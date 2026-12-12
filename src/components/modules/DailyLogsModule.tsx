import React, { useState } from 'react';
import {
  Copy,
  Plus,
  Trash2,
  Download,
  CloudSun,
  Users,
  Truck,
  PackageCheck,
} from 'lucide-react';
import {
  DailyLog,
  EquipmentEntry,
  ManpowerEntry,
  MaterialDeliveryEntry,
  ModuleId,
  ProjectState,
  WeatherCondition,
} from '../../types/construction';
import { createId } from '../../utils/storage';
import { downloadTextFile, generateCsvText } from '../../utils/csv';
import { WorkspaceTopBar } from '../WorkspaceTopBar';
import { PrintHeader } from '../PrintHeader';
import { PhotoGallerySection } from '../PhotoGallerySection';

interface DailyLogsModuleProps {
  state: ProjectState;
  onUpdateLogs: (logs: DailyLog[]) => void;
  onBackToMenu: () => void;
  onSelectModule: (id: ModuleId) => void;
}

export const DailyLogsModule: React.FC<DailyLogsModuleProps> = ({
  state,
  onUpdateLogs,
  onBackToMenu,
  onSelectModule,
}) => {
  const logs = [...state.dailyLogs].sort((a, b) => b.date.localeCompare(a.date));
  const [selectedLogId, setSelectedLogId] = useState<string>(logs[0]?.id ?? '');
  const activeLog = logs.find((l) => l.id === selectedLogId) ?? logs[0] ?? null;

  const updateActiveLog = (patch: Partial<DailyLog>) => {
    if (!activeLog) return;
    onUpdateLogs(
      state.dailyLogs.map((l) => (l.id === activeLog.id ? { ...l, ...patch } : l))
    );
  };

  const handleNewBlankLog = () => {
    const today = new Date().toISOString().slice(0, 10);
    const created: DailyLog = {
      id: createId('log'),
      date: today,
      author: state.project.superintendent,
      weather: 'Clear',
      temperature: '18°C',
      manpower: [{ id: createId('mp'), trade: 'General Labor', headcount: 6, hours: 8 }],
      equipment: [],
      deliveries: [],
      siteNotes: '',
      delayNotes: '',
      photos: [],
    };
    onUpdateLogs([created, ...state.dailyLogs]);
    setSelectedLogId(created.id);
  };

  const handleDuplicateFromYesterday = () => {
    const source = activeLog || logs[0];
    if (!source) {
      handleNewBlankLog();
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const created: DailyLog = {
      id: createId('log'),
      date: today,
      author: source.author,
      weather: source.weather,
      temperature: source.temperature,
      manpower: source.manpower.map((m) => ({ ...m, id: createId('mp') })),
      equipment: source.equipment.map((e) => ({ ...e, id: createId('eq') })),
      deliveries: [],
      siteNotes: `Carried forward from ${source.date}. `,
      delayNotes: '',
      photos: [],
    };
    onUpdateLogs([created, ...state.dailyLogs]);
    setSelectedLogId(created.id);
  };

  const handleDeleteLog = (id: string) => {
    const next = state.dailyLogs.filter((l) => l.id !== id);
    onUpdateLogs(next);
    if (selectedLogId === id) {
      setSelectedLogId(next[0]?.id ?? '');
    }
  };

  const exportLogCsv = (targetLogs: DailyLog[], filename: string) => {
    const headers = [
      'Date',
      'Author',
      'Weather',
      'Temp',
      'Total Headcount',
      'Total Man-Hours',
      'Manpower Breakdown',
      'Equipment',
      'Deliveries',
      'Site Notes',
      'Delay Notes',
      'Attached Photos',
    ];
    const rows = targetLogs.map((log) => {
      const headcount = log.manpower.reduce((s, m) => s + Number(m.headcount || 0), 0);
      const manHours = log.manpower.reduce(
        (s, m) => s + Number(m.headcount || 0) * Number(m.hours || 0),
        0
      );
      return [
        log.date,
        log.author,
        log.weather,
        log.temperature,
        headcount,
        manHours,
        log.manpower.map((m) => `${m.trade}: ${m.headcount}x${m.hours}h`).join('; '),
        log.equipment.map((e) => `${e.name} (${e.quantity} · ${e.hoursActive}h)`).join('; '),
        log.deliveries.map((d) => `${d.material} [${d.quantity}] - ${d.condition}`).join('; '),
        log.siteNotes,
        log.delayNotes,
        log.photos.length,
      ];
    });
    downloadTextFile(filename, generateCsvText(headers, rows));
  };

  const totalHeadcount = activeLog
    ? activeLog.manpower.reduce((s, m) => s + Number(m.headcount || 0), 0)
    : 0;
  const totalManHours = activeLog
    ? activeLog.manpower.reduce((s, m) => s + Number(m.headcount || 0) * Number(m.hours || 0), 0)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <WorkspaceTopBar
        activeModule="dailyLogs"
        projectName={state.project.projectName}
        onBackToMenu={onBackToMenu}
        onSelectModule={onSelectModule}
        addLabel="New Daily Log"
        onAdd={handleNewBlankLog}
        exportLabel="Export All Logs CSV"
        onExport={() => exportLogCsv(logs, `${state.project.projectCode}-all-daily-logs.csv`)}
        onPrint={() => window.print()}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-5">
        <PrintHeader
          project={state.project}
          reportTitle="Daily Field Log Report"
          subtitle={activeLog ? `Report Date: ${activeLog.date} · Author: ${activeLog.author}` : 'No Report Selected'}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* Left: Past Logs History */}
          <aside className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 print:hidden">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Daily Log History ({logs.length})
              </h2>
              <button
                type="button"
                onClick={handleDuplicateFromYesterday}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-amber-50 hover:border-amber-300"
              >
                <Copy className="h-3.5 w-3.5 text-amber-600" />
                Duplicate Latest
              </button>
            </div>

            {logs.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No daily logs yet. Click "+ New Daily Log" to create today's field report.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {logs.map((log) => {
                  const hc = log.manpower.reduce((s, m) => s + Number(m.headcount || 0), 0);
                  const isActive = activeLog?.id === log.id;
                  return (
                    <li key={log.id} className="py-2">
                      <button
                        type="button"
                        onClick={() => setSelectedLogId(log.id)}
                        className={`flex w-full items-center justify-between rounded-md p-3 text-left transition-colors ${
                          isActive
                            ? 'border border-amber-400 bg-amber-50/70'
                            : 'border border-transparent hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {log.date}
                          </div>
                          <div className="text-xs text-slate-600">
                            {log.weather} · {log.temperature} · {hc} crew
                            {log.photos.length > 0 ? ` · ${log.photos.length} photo${log.photos.length > 1 ? 's' : ''}` : ''}
                          </div>
                        </div>
                        <span className="text-xs font-medium text-slate-500">{log.author}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          {/* Right: Active Daily Log Editor */}
          <section className="lg:col-span-8 space-y-5">
            {!activeLog ? (
              <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
                <p className="text-sm text-slate-600">Select a daily log or create a new site report.</p>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-6">
                {/* Report Header & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-xs font-semibold text-amber-700">DAILY SITE REPORT</div>
                    <h2 className="font-mono text-xl font-extrabold text-slate-900 tabular-nums">
                      {activeLog.date}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() =>
                        exportLogCsv([activeLog], `${state.project.projectCode}-daily-log-${activeLog.date}.csv`)
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export This Log
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(activeLog.id)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Log
                    </button>
                  </div>
                </div>

                {/* Weather & Meta */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Report Date</label>
                    <input
                      type="date"
                      value={activeLog.date}
                      onChange={(e) => updateActiveLog({ date: e.target.value })}
                      className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Prepared By</label>
                    <input
                      type="text"
                      value={activeLog.author}
                      onChange={(e) => updateActiveLog({ author: e.target.value })}
                      className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <CloudSun className="h-3.5 w-3.5 text-amber-600" /> Weather
                    </label>
                    <select
                      value={activeLog.weather}
                      onChange={(e) =>
                        updateActiveLog({ weather: e.target.value as WeatherCondition })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    >
                      <option value="Clear">Clear</option>
                      <option value="Partly Cloudy">Partly Cloudy</option>
                      <option value="Overcast">Overcast</option>
                      <option value="Rain">Rain</option>
                      <option value="High Wind">High Wind</option>
                      <option value="Extreme Heat">Extreme Heat</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Temperature</label>
                    <input
                      type="text"
                      value={activeLog.temperature}
                      onChange={(e) => updateActiveLog({ temperature: e.target.value })}
                      placeholder="e.g., 18°C / 64°F"
                      className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Manpower Table */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-amber-600" />
                      <h3 className="text-sm font-bold text-slate-900">Manpower Log</h3>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {totalHeadcount} workers · {totalManHours} total man-hours
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveLog({
                          manpower: [
                            ...activeLog.manpower,
                            { id: createId('mp'), trade: '', headcount: 1, hours: 8 },
                          ],
                        })
                      }
                      className="inline-flex min-h-[36px] items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 print:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Trade
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-md border border-slate-200">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="px-3 py-2">Trade / Subcontractor Crew</th>
                          <th className="w-28 px-3 py-2 text-right">Headcount</th>
                          <th className="w-28 px-3 py-2 text-right">Hours / Ea</th>
                          <th className="w-28 px-3 py-2 text-right">Man-Hours</th>
                          <th className="w-12 px-2 py-2 print:hidden" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {activeLog.manpower.map((row) => (
                          <tr key={row.id}>
                            <td className="p-2">
                              <input
                                type="text"
                                value={row.trade}
                                placeholder="e.g., Structural Rebar Crew"
                                onChange={(e) =>
                                  updateActiveLog({
                                    manpower: activeLog.manpower.map((m) =>
                                      m.id === row.id ? { ...m, trade: e.target.value } : m
                                    ),
                                  })
                                }
                                className="min-h-[38px] w-full rounded border border-slate-200 px-2.5 text-sm focus:border-amber-500 focus:outline-none"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="number"
                                min={0}
                                value={row.headcount}
                                onChange={(e) =>
                                  updateActiveLog({
                                    manpower: activeLog.manpower.map((m) =>
                                      m.id === row.id
                                        ? { ...m, headcount: Math.max(0, Number(e.target.value)) }
                                        : m
                                    ),
                                  })
                                }
                                className="min-h-[38px] w-full rounded border border-slate-200 px-2.5 text-right font-mono text-sm tabular-nums focus:border-amber-500 focus:outline-none"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="number"
                                min={0}
                                step={0.5}
                                value={row.hours}
                                onChange={(e) =>
                                  updateActiveLog({
                                    manpower: activeLog.manpower.map((m) =>
                                      m.id === row.id
                                        ? { ...m, hours: Math.max(0, Number(e.target.value)) }
                                        : m
                                    ),
                                  })
                                }
                                className="min-h-[38px] w-full rounded border border-slate-200 px-2.5 text-right font-mono text-sm tabular-nums focus:border-amber-500 focus:outline-none"
                              />
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-sm font-bold text-slate-900 tabular-nums">
                              {row.headcount * row.hours}
                            </td>
                            <td className="p-2 text-center print:hidden">
                              <button
                                type="button"
                                onClick={() =>
                                  updateActiveLog({
                                    manpower: activeLog.manpower.filter((m) => m.id !== row.id),
                                  })
                                }
                                className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                                aria-label="Remove trade row"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Equipment Log */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-amber-600" />
                      <h3 className="text-sm font-bold text-slate-900">Equipment on Site</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveLog({
                          equipment: [
                            ...activeLog.equipment,
                            {
                              id: createId('eq'),
                              name: '',
                              quantity: 1,
                              hoursActive: 8,
                              status: 'Active',
                            },
                          ],
                        })
                      }
                      className="inline-flex min-h-[36px] items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 print:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Equipment
                    </button>
                  </div>

                  {activeLog.equipment.length > 0 && (
                    <div className="overflow-x-auto rounded-md border border-slate-200">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <th className="px-3 py-2">Equipment Name</th>
                            <th className="w-20 px-3 py-2 text-right">Qty</th>
                            <th className="w-24 px-3 py-2 text-right">Hrs</th>
                            <th className="w-36 px-3 py-2">Status</th>
                            <th className="w-12 px-2 py-2 print:hidden" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {activeLog.equipment.map((eq: EquipmentEntry) => (
                            <tr key={eq.id}>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={eq.name}
                                  placeholder="e.g., Tower Crane, Bobcat"
                                  onChange={(e) =>
                                    updateActiveLog({
                                      equipment: activeLog.equipment.map((x) =>
                                        x.id === eq.id ? { ...x, name: e.target.value } : x
                                      ),
                                    })
                                  }
                                  className="min-h-[38px] w-full rounded border border-slate-200 px-2.5 text-sm"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="number"
                                  min={1}
                                  value={eq.quantity}
                                  onChange={(e) =>
                                    updateActiveLog({
                                      equipment: activeLog.equipment.map((x) =>
                                        x.id === eq.id
                                          ? { ...x, quantity: Math.max(1, Number(e.target.value)) }
                                          : x
                                      ),
                                    })
                                  }
                                  className="min-h-[38px] w-full rounded border border-slate-200 px-2 text-right font-mono text-sm tabular-nums"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="number"
                                  min={0}
                                  step={0.5}
                                  value={eq.hoursActive}
                                  onChange={(e) =>
                                    updateActiveLog({
                                      equipment: activeLog.equipment.map((x) =>
                                        x.id === eq.id
                                          ? { ...x, hoursActive: Math.max(0, Number(e.target.value)) }
                                          : x
                                      ),
                                    })
                                  }
                                  className="min-h-[38px] w-full rounded border border-slate-200 px-2 text-right font-mono text-sm tabular-nums"
                                />
                              </td>
                              <td className="p-2">
                                <select
                                  value={eq.status}
                                  onChange={(e) =>
                                    updateActiveLog({
                                      equipment: activeLog.equipment.map((x) =>
                                        x.id === eq.id
                                          ? {
                                              ...x,
                                              status: e.target.value as EquipmentEntry['status'],
                                            }
                                          : x
                                      ),
                                    })
                                  }
                                  className="min-h-[38px] w-full rounded border border-slate-200 px-2 text-xs font-semibold"
                                >
                                  <option value="Active">Active</option>
                                  <option value="Standby">Standby</option>
                                  <option value="Maintenance">Maintenance</option>
                                </select>
                              </td>
                              <td className="p-2 text-center print:hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateActiveLog({
                                      equipment: activeLog.equipment.filter((x) => x.id !== eq.id),
                                    })
                                  }
                                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Material Deliveries */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PackageCheck className="h-4 w-4 text-amber-600" />
                      <h3 className="text-sm font-bold text-slate-900">Material Deliveries</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveLog({
                          deliveries: [
                            ...activeLog.deliveries,
                            {
                              id: createId('del'),
                              material: '',
                              supplier: '',
                              quantity: '',
                              ticketNumber: '',
                              condition: 'Accepted',
                            },
                          ],
                        })
                      }
                      className="inline-flex min-h-[36px] items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 print:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Delivery
                    </button>
                  </div>

                  {activeLog.deliveries.length > 0 && (
                    <div className="overflow-x-auto rounded-md border border-slate-200">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <th className="px-3 py-2">Material</th>
                            <th className="px-3 py-2">Supplier</th>
                            <th className="px-3 py-2">Qty</th>
                            <th className="px-3 py-2">Ticket #</th>
                            <th className="px-3 py-2">Condition</th>
                            <th className="w-12 px-2 py-2 print:hidden" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {activeLog.deliveries.map((del: MaterialDeliveryEntry) => (
                            <tr key={del.id}>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={del.material}
                                  placeholder="Material description"
                                  onChange={(e) =>
                                    updateActiveLog({
                                      deliveries: activeLog.deliveries.map((x) =>
                                        x.id === del.id ? { ...x, material: e.target.value } : x
                                      ),
                                    })
                                  }
                                  className="min-h-[38px] w-full rounded border border-slate-200 px-2 text-sm"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={del.supplier}
                                  placeholder="Vendor"
                                  onChange={(e) =>
                                    updateActiveLog({
                                      deliveries: activeLog.deliveries.map((x) =>
                                        x.id === del.id ? { ...x, supplier: e.target.value } : x
                                      ),
                                    })
                                  }
                                  className="min-h-[38px] w-full rounded border border-slate-200 px-2 text-sm"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={del.quantity}
                                  placeholder="e.g., 12 Tons"
                                  onChange={(e) =>
                                    updateActiveLog({
                                      deliveries: activeLog.deliveries.map((x) =>
                                        x.id === del.id ? { ...x, quantity: e.target.value } : x
                                      ),
                                    })
                                  }
                                  className="min-h-[38px] w-full rounded border border-slate-200 px-2 text-sm"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={del.ticketNumber}
                                  placeholder="DC-#"
                                  onChange={(e) =>
                                    updateActiveLog({
                                      deliveries: activeLog.deliveries.map((x) =>
                                        x.id === del.id ? { ...x, ticketNumber: e.target.value } : x
                                      ),
                                    })
                                  }
                                  className="min-h-[38px] w-full rounded border border-slate-200 px-2 font-mono text-xs"
                                />
                              </td>
                              <td className="p-2">
                                <select
                                  value={del.condition}
                                  onChange={(e) =>
                                    updateActiveLog({
                                      deliveries: activeLog.deliveries.map((x) =>
                                        x.id === del.id
                                          ? {
                                              ...x,
                                              condition: e.target.value as MaterialDeliveryEntry['condition'],
                                            }
                                          : x
                                      ),
                                    })
                                  }
                                  className="min-h-[38px] w-full rounded border border-slate-200 px-2 text-xs font-semibold"
                                >
                                  <option value="Accepted">Accepted</option>
                                  <option value="Partial / Damaged">Partial / Damaged</option>
                                  <option value="Rejected">Rejected</option>
                                </select>
                              </td>
                              <td className="p-2 text-center print:hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateActiveLog({
                                      deliveries: activeLog.deliveries.filter((x) => x.id !== del.id),
                                    })
                                  }
                                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Site Notes & Delays */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Site Progress &amp; Inspection Notes
                    </label>
                    <textarea
                      rows={4}
                      value={activeLog.siteNotes}
                      onChange={(e) => updateActiveLog({ siteNotes: e.target.value })}
                      placeholder="Concrete pours, inspections passed, work zones active..."
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Delays, Weather Holds &amp; Safety Notes
                    </label>
                    <textarea
                      rows={4}
                      value={activeLog.delayNotes}
                      onChange={(e) => updateActiveLog({ delayNotes: e.target.value })}
                      placeholder="Any delays, RFI bottlenecks, or weather interruptions..."
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Photo Attachment & Defect Markup */}
                <div className="border-t border-slate-200 pt-5">
                  <PhotoGallerySection
                    photos={activeLog.photos}
                    title="Daily Site Photos & Canvas Defect Markup"
                    onChange={(nextPhotos) => updateActiveLog({ photos: nextPhotos })}
                  />
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
