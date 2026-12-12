import React, { useState } from 'react';
import { Edit3, Trash2, X, Plus } from 'lucide-react';
import {
  ChangeOrder,
  ChangeOrderStatus,
  CostLedgerItem,
  ModuleId,
  ProjectState,
} from '../../types/construction';
import { computeProjectKpis, createId, formatCurrency } from '../../utils/storage';
import { downloadTextFile, generateCsvText, getCsvField, ParsedCsv } from '../../utils/csv';
import { WorkspaceTopBar } from '../WorkspaceTopBar';
import { PrintHeader } from '../PrintHeader';
import { CsvTemplateConfig, SmartCsvModal } from '../SmartCsvModal';

interface BudgetModuleProps {
  state: ProjectState;
  onUpdateBudget: (costLedger: CostLedgerItem[], changeOrders: ChangeOrder[]) => void;
  onBackToMenu: () => void;
  onSelectModule: (id: ModuleId) => void;
}

const COST_LEDGER_TEMPLATE: CsvTemplateConfig = {
  filename: 'csi-cost-ledger-template.csv',
  headers: ['CSI Code', 'Description', 'Original Budget', 'Committed Cost', 'Actual Spend'],
  sampleRows: [
    ['07 10 00', 'Dampproofing & Basement Waterproofing', 85000, 82000, 64000],
    ['14 21 00', 'Passenger & Service Elevators (2x)', 310000, 305000, 91500],
  ],
};

export const BudgetModule: React.FC<BudgetModuleProps> = ({
  state,
  onUpdateBudget,
  onBackToMenu,
  onSelectModule,
}) => {
  const [activeTab, setActiveTab] = useState<'ledger' | 'changeOrders'>('ledger');
  const [csvOpen, setCsvOpen] = useState(false);

  // Cost Item Modal
  const [costModalOpen, setCostModalOpen] = useState(false);
  const [editingCost, setEditingCost] = useState<CostLedgerItem | null>(null);
  const [costForm, setCostForm] = useState<Omit<CostLedgerItem, 'id'>>({
    csiCode: '',
    description: '',
    originalBudget: 0,
    committedCost: 0,
    actualSpend: 0,
  });

  // Change Order Modal
  const [coModalOpen, setCoModalOpen] = useState(false);
  const [editingCo, setEditingCo] = useState<ChangeOrder | null>(null);
  const [coForm, setCoForm] = useState<Omit<ChangeOrder, 'id'>>({
    coNumber: '',
    title: '',
    description: '',
    costImpact: 0,
    scheduleImpactDays: 0,
    status: 'Pending',
    submittedDate: new Date().toISOString().slice(0, 10),
  });

  const kpis = computeProjectKpis(state);

  const openAddModal = () => {
    if (activeTab === 'ledger') {
      setEditingCost(null);
      setCostForm({
        csiCode: '',
        description: '',
        originalBudget: 0,
        committedCost: 0,
        actualSpend: 0,
      });
      setCostModalOpen(true);
    } else {
      setEditingCo(null);
      setCoForm({
        coNumber: `CO-${String(state.changeOrders.length + 1).padStart(3, '0')}`,
        title: '',
        description: '',
        costImpact: 0,
        scheduleImpactDays: 0,
        status: 'Pending',
        submittedDate: new Date().toISOString().slice(0, 10),
      });
      setCoModalOpen(true);
    }
  };

  const handleSaveCostItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCost) {
      onUpdateBudget(
        state.costLedger.map((c) => (c.id === editingCost.id ? { ...editingCost, ...costForm } : c)),
        state.changeOrders
      );
    } else {
      onUpdateBudget(
        [...state.costLedger, { id: createId('cl'), ...costForm }],
        state.changeOrders
      );
    }
    setCostModalOpen(false);
  };

  const handleInlineCostChange = (
    id: string,
    field: 'originalBudget' | 'committedCost' | 'actualSpend',
    val: number
  ) => {
    onUpdateBudget(
      state.costLedger.map((c) => (c.id === id ? { ...c, [field]: val } : c)),
      state.changeOrders
    );
  };

  const handleSaveChangeOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCo) {
      onUpdateBudget(
        state.costLedger,
        state.changeOrders.map((co) => (co.id === editingCo.id ? { ...editingCo, ...coForm } : co))
      );
    } else {
      onUpdateBudget(state.costLedger, [
        { id: createId('co'), ...coForm },
        ...state.changeOrders,
      ]);
    }
    setCoModalOpen(false);
  };

  const handleExportCsv = () => {
    if (activeTab === 'ledger') {
      const headers = [
        'CSI Code',
        'Description',
        'Original Budget',
        'Committed Cost',
        'Actual Spend',
        'Remaining Balance',
        'Variance (Budget - Committed)',
      ];
      const rows = state.costLedger.map((c) => [
        c.csiCode,
        c.description,
        c.originalBudget,
        c.committedCost,
        c.actualSpend,
        c.originalBudget - c.actualSpend,
        c.originalBudget - c.committedCost,
      ]);
      downloadTextFile(`${state.project.projectCode}-cost-ledger.csv`, generateCsvText(headers, rows));
    } else {
      const headers = [
        'CO #',
        'Title',
        'Description',
        'Cost Impact ($)',
        'Schedule Impact (Days)',
        'Status',
        'Submitted Date',
      ];
      const rows = state.changeOrders.map((co) => [
        co.coNumber,
        co.title,
        co.description,
        co.costImpact,
        co.scheduleImpactDays,
        co.status,
        co.submittedDate,
      ]);
      downloadTextFile(
        `${state.project.projectCode}-change-orders.csv`,
        generateCsvText(headers, rows)
      );
    }
  };

  const handleCsvImport = (parsed: ParsedCsv, mode: 'append' | 'replace') => {
    const imported: CostLedgerItem[] = [];
    parsed.rows.forEach((row) => {
      const csiCode = getCsvField(row, ['CSI Code', 'Code', 'Cost Code']);
      const description = getCsvField(row, ['Description', 'Scope', 'Name']);
      if (!csiCode && !description) return;
      const parseNum = (v: string) => Number(v.replace(/[^0-9.-]/g, '')) || 0;
      imported.push({
        id: createId('cl'),
        csiCode: csiCode || '00 00 00',
        description: description || 'Imported Cost Line',
        originalBudget: parseNum(getCsvField(row, ['Original Budget', 'Budget'])),
        committedCost: parseNum(getCsvField(row, ['Committed Cost', 'Committed'])),
        actualSpend: parseNum(getCsvField(row, ['Actual Spend', 'Actual', 'Spent'])),
      });
    });
    onUpdateBudget(
      mode === 'replace' ? imported : [...state.costLedger, ...imported],
      state.changeOrders
    );
    return { importedCount: imported.length, skippedCount: parsed.rows.length - imported.length };
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <WorkspaceTopBar
        activeModule="budget"
        projectName={state.project.projectName}
        onBackToMenu={onBackToMenu}
        onSelectModule={onSelectModule}
        addLabel={activeTab === 'ledger' ? 'Add CSI Line' : 'New Change Order'}
        onAdd={openAddModal}
        importLabel="Import Cost Ledger (.CSV)"
        onImport={() => setCsvOpen(true)}
        exportLabel="Export CSV"
        onExport={handleExportCsv}
        onPrint={() => window.print()}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-5">
        <PrintHeader
          project={state.project}
          reportTitle="Project Budget, Cost Ledger & Change Orders"
          subtitle={`Revised Budget: ${formatCurrency(kpis.revisedBudget)} · Actual Spend: ${formatCurrency(kpis.totalActualSpend)}`}
        />

        {/* Financial Summary Strip */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Original Budget</div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
              {formatCurrency(kpis.originalBudget)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Approved COs</div>
            <div className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
              +{formatCurrency(kpis.approvedChangeOrdersTotal)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-900 bg-slate-900 p-4 text-white">
            <div className="text-xs font-medium text-slate-300">Revised Budget</div>
            <div className="mt-1 font-mono text-lg font-extrabold tabular-nums">
              {formatCurrency(kpis.revisedBudget)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Committed Cost</div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
              {formatCurrency(kpis.totalCommitted)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Actual Spend</div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
              {formatCurrency(kpis.totalActualSpend)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Remaining Balance</div>
            <div
              className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                kpis.remainingBudget < 0 ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {formatCurrency(kpis.remainingBudget)}
            </div>
          </div>
        </section>

        {/* Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 print:hidden">
          <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`min-h-[38px] rounded px-4 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                activeTab === 'ledger'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              CSI Cost Ledger ({state.costLedger.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('changeOrders')}
              className={`min-h-[38px] rounded px-4 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                activeTab === 'changeOrders'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Change Orders ({state.changeOrders.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'ledger' ? (
              <button
                type="button"
                onClick={() => setCsvOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Import Cost Ledger (.CSV) / Template
              </button>
            ) : (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
              >
                <Plus className="h-3.5 w-3.5" /> Log Change Order
              </button>
            )}
          </div>
        </div>

        {/* CSI Cost Ledger Table */}
        {activeTab === 'ledger' ? (
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3 whitespace-nowrap">CSI Code</th>
                    <th className="px-4 py-3">Cost Division / Description</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Original Budget</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Committed Cost</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Actual Spend</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Remaining</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Variance</th>
                    <th className="px-4 py-3 text-right print:hidden">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {state.costLedger.map((item) => {
                    const remaining = item.originalBudget - item.actualSpend;
                    const variance = item.originalBudget - item.committedCost;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap tabular-nums">
                          {item.csiCode}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {item.description}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            value={item.originalBudget}
                            onChange={(e) =>
                              handleInlineCostChange(
                                item.id,
                                'originalBudget',
                                Number(e.target.value) || 0
                              )
                            }
                            aria-label={`Original budget for ${item.csiCode}`}
                            className="w-28 rounded border border-slate-200 px-2 py-1.5 text-right font-mono text-sm tabular-nums focus:border-amber-500 focus:outline-none print:border-0 print:p-0"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            value={item.committedCost}
                            onChange={(e) =>
                              handleInlineCostChange(
                                item.id,
                                'committedCost',
                                Number(e.target.value) || 0
                              )
                            }
                            aria-label={`Committed cost for ${item.csiCode}`}
                            className="w-28 rounded border border-slate-200 px-2 py-1.5 text-right font-mono text-sm tabular-nums focus:border-amber-500 focus:outline-none print:border-0 print:p-0"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            value={item.actualSpend}
                            onChange={(e) =>
                              handleInlineCostChange(
                                item.id,
                                'actualSpend',
                                Number(e.target.value) || 0
                              )
                            }
                            aria-label={`Actual spend for ${item.csiCode}`}
                            className="w-28 rounded border border-slate-200 px-2 py-1.5 text-right font-mono text-sm tabular-nums focus:border-amber-500 focus:outline-none print:border-0 print:p-0"
                          />
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                            remaining < 0 ? 'text-red-600' : 'text-slate-900'
                          }`}
                        >
                          {formatCurrency(remaining)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                            variance < 0 ? 'text-red-600' : 'text-emerald-700'
                          }`}
                        >
                          {formatCurrency(variance)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap print:hidden">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCost(item);
                              setCostForm({ ...item });
                              setCostModalOpen(true);
                            }}
                            className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBudget(
                                state.costLedger.filter((c) => c.id !== item.id),
                                state.changeOrders
                              )
                            }
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 bg-slate-50 font-mono text-sm font-bold text-slate-900 tabular-nums">
                    <td className="px-4 py-3" colSpan={2}>
                      CSI LEDGER TOTALS
                    </td>
                    <td className="px-4 py-3 text-right">{formatCurrency(kpis.originalBudget)}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(kpis.totalCommitted)}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(kpis.totalActualSpend)}</td>
                    <td className="px-4 py-3 text-right">
                      {formatCurrency(kpis.originalBudget - kpis.totalActualSpend)}
                    </td>
                    <td className="px-4 py-3 text-right text-emerald-700">
                      {formatCurrency(kpis.originalBudget - kpis.totalCommitted)}
                    </td>
                    <td className="print:hidden" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        ) : (
          /* Change Orders Table */
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3 whitespace-nowrap">CO #</th>
                    <th className="px-4 py-3">Title &amp; Scope Impact</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Cost Impact</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Schedule Impact</th>
                    <th className="px-4 py-3 whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 text-right print:hidden">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {state.changeOrders.map((co) => (
                    <tr key={co.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {co.coNumber}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{co.title}</div>
                        <div className="text-xs text-slate-500">
                          {co.description} · Submitted {co.submittedDate}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(co.costImpact)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        +{co.scheduleImpactDays} days
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          value={co.status}
                          onChange={(e) =>
                            onUpdateBudget(
                              state.costLedger,
                              state.changeOrders.map((x) =>
                                x.id === co.id
                                  ? { ...x, status: e.target.value as ChangeOrderStatus }
                                  : x
                              )
                            )
                          }
                          className={`min-h-[36px] rounded border px-2.5 py-1 text-xs font-bold ${
                            co.status === 'Approved'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : co.status === 'Rejected'
                              ? 'border-red-300 bg-red-50 text-red-800'
                              : 'border-amber-300 bg-amber-50 text-amber-800'
                          }`}
                        >
                          <option value="Draft">Draft</option>
                          <option value="Pending">Pending</option>
                          <option value="Approved">Approved</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap print:hidden">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCo(co);
                            setCoForm({ ...co });
                            setCoModalOpen(true);
                          }}
                          className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateBudget(
                              state.costLedger,
                              state.changeOrders.filter((x) => x.id !== co.id)
                            )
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
          </div>
        )}
      </main>

      {/* Add/Edit CSI Cost Line Modal */}
      {costModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSaveCostItem}
            className="w-full max-w-lg rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingCost ? `Edit CSI ${editingCost.csiCode}` : 'Add CSI Cost Code'}
              </h3>
              <button type="button" onClick={() => setCostModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">CSI Code *</label>
                <input
                  required
                  type="text"
                  value={costForm.csiCode}
                  onChange={(e) => setCostForm({ ...costForm, csiCode: e.target.value })}
                  placeholder="e.g., 05 12 00"
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Description *</label>
                <input
                  required
                  type="text"
                  value={costForm.description}
                  onChange={(e) => setCostForm({ ...costForm, description: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Original Budget ($)</label>
                <input
                  type="number"
                  value={costForm.originalBudget}
                  onChange={(e) =>
                    setCostForm({ ...costForm, originalBudget: Number(e.target.value) || 0 })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Committed ($)</label>
                <input
                  type="number"
                  value={costForm.committedCost}
                  onChange={(e) =>
                    setCostForm({ ...costForm, committedCost: Number(e.target.value) || 0 })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Actual Spend ($)</label>
                <input
                  type="number"
                  value={costForm.actualSpend}
                  onChange={(e) =>
                    setCostForm({ ...costForm, actualSpend: Number(e.target.value) || 0 })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setCostModalOpen(false)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Save Cost Line
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add/Edit Change Order Modal */}
      {coModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSaveChangeOrder}
            className="w-full max-w-lg rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingCo ? `Edit ${editingCo.coNumber}` : 'Create Change Order'}
              </h3>
              <button type="button" onClick={() => setCoModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">CO # *</label>
                <input
                  required
                  type="text"
                  value={coForm.coNumber}
                  onChange={(e) => setCoForm({ ...coForm, coNumber: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={coForm.status}
                  onChange={(e) =>
                    setCoForm({ ...coForm, status: e.target.value as ChangeOrderStatus })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="Draft">Draft</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved (Updates Revised Budget)</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Title *</label>
              <input
                required
                type="text"
                value={coForm.title}
                onChange={(e) => setCoForm({ ...coForm, title: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Scope Justification</label>
              <textarea
                rows={3}
                value={coForm.description}
                onChange={(e) => setCoForm({ ...coForm, description: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Cost Impact ($)</label>
                <input
                  type="number"
                  value={coForm.costImpact}
                  onChange={(e) => setCoForm({ ...coForm, costImpact: Number(e.target.value) || 0 })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Schedule (Days)</label>
                <input
                  type="number"
                  value={coForm.scheduleImpactDays}
                  onChange={(e) =>
                    setCoForm({ ...coForm, scheduleImpactDays: Number(e.target.value) || 0 })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Date</label>
                <input
                  type="date"
                  value={coForm.submittedDate}
                  onChange={(e) => setCoForm({ ...coForm, submittedDate: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setCoModalOpen(false)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Save Change Order
              </button>
            </div>
          </form>
        </div>
      )}

      <SmartCsvModal
        open={csvOpen}
        title="Import CSI Cost Ledger (.CSV)"
        description="Bulk-load CSI cost estimates, committed values, and actual spend."
        template={COST_LEDGER_TEMPLATE}
        existingCount={state.costLedger.length}
        onClose={() => setCsvOpen(false)}
        onImport={handleCsvImport}
      />
    </div>
  );
};
