import React, { useState } from 'react';
import {
  Edit3,
  Check,
  X,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { ModuleId, ProjectMetadata, ProjectState } from '../../types/construction';
import { computeProjectKpis, formatCurrency, getInsuranceStatus } from '../../utils/storage';
import { downloadTextFile, generateCsvText } from '../../utils/csv';
import { WorkspaceTopBar } from '../WorkspaceTopBar';
import { PrintHeader } from '../PrintHeader';

interface OverviewModuleProps {
  state: ProjectState;
  onUpdateProject: (metadata: ProjectMetadata) => void;
  onBackToMenu: () => void;
  onSelectModule: (id: ModuleId) => void;
}

export const OverviewModule: React.FC<OverviewModuleProps> = ({
  state,
  onUpdateProject,
  onBackToMenu,
  onSelectModule,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ProjectMetadata>(state.project);
  const kpis = computeProjectKpis(state);

  const spendPercent =
    kpis.revisedBudget > 0
      ? Math.min(100, Math.round((kpis.totalActualSpend / kpis.revisedBudget) * 100))
      : 0;

  const handleStartEdit = () => {
    setDraft(state.project);
    setEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProject(draft);
    setEditing(false);
  };

  const handleExportExecutiveCsv = () => {
    const headers = ['Metric', 'Value', 'Notes'];
    const rows: (string | number)[][] = [
      ['Project Name', state.project.projectName, state.project.projectCode],
      ['Site Location', state.project.siteLocation, state.project.client],
      ['Project Manager', state.project.projectManager, `Super: ${state.project.superintendent}`],
      ['Timeline', `${state.project.startDate} to ${state.project.completionDate}`, state.project.contractType],
      ['Overall Schedule Progress %', `${kpis.schedulePercent}%`, `${kpis.delayedTasksCount} delayed tasks`],
      ['Original Budget', formatCurrency(kpis.originalBudget), 'CSI Ledger Total'],
      ['Approved Change Orders', formatCurrency(kpis.approvedChangeOrdersTotal), `${state.changeOrders.filter((c) => c.status === 'Approved').length} approved`],
      ['Revised Budget', formatCurrency(kpis.revisedBudget), 'Original + Approved COs'],
      ['Actual Spend', formatCurrency(kpis.totalActualSpend), `${spendPercent}% of revised budget`],
      ['Remaining Budget', formatCurrency(kpis.remainingBudget), 'Revised - Actual Spend'],
      ['Open RFIs', kpis.openRfisCount, `${state.rfis.length} total RFIs`],
      ['Pending Submittals', kpis.pendingSubmittalsCount, `${state.submittals.length} total submittals`],
      ['Open Punch Items', kpis.openPunchCount, `${kpis.criticalHighPunchCount} high/critical`],
      ['Safety Score', `${kpis.safetyScore}/100`, `${kpis.openSafetyIssuesCount} open hazards`],
      ['Active Subcontractors', kpis.activeSubcontractorsCount, `${kpis.expiringOrExpiredInsuranceCount} insurance alerts`],
    ];
    downloadTextFile(
      `${state.project.projectCode || 'project'}-executive-summary.csv`,
      generateCsvText(headers, rows)
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <WorkspaceTopBar
        activeModule="overview"
        projectName={state.project.projectName}
        onBackToMenu={onBackToMenu}
        onSelectModule={onSelectModule}
        addLabel="Edit Project Info"
        onAdd={handleStartEdit}
        exportLabel="Export Summary CSV"
        onExport={handleExportExecutiveCsv}
        onPrint={() => window.print()}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-6">
        <PrintHeader
          project={state.project}
          reportTitle="Executive Project Overview"
          subtitle="Live KPI rollup across schedule, cost ledger, RFIs, punch lists, safety, and subcontractors"
        />

        {/* Project Metadata Header Card */}
        <section className="rounded-lg border border-slate-200 bg-white p-6">
          {!editing ? (
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
              <div className="space-y-3 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                  <span className="font-mono font-bold text-amber-700">
                    {state.project.projectCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{state.project.contractType}</span>
                </div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl text-balance">
                  {state.project.projectName}
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  {state.project.description}
                </p>

                <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <div className="text-xs font-medium text-slate-500">Site Location</div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-900">
                      {state.project.siteLocation}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-500">Client / Owner</div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-900">
                      {state.project.client}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-500">Project Manager &amp; Super</div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-900">
                      {state.project.projectManager}
                    </div>
                    <div className="text-xs text-slate-500">
                      Site: {state.project.superintendent}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-500">Contract Dates</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {state.project.startDate} → {state.project.completionDate}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartEdit}
                className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 print:hidden"
              >
                <Edit3 className="h-4 w-4 text-amber-600" />
                <span>Edit Project Details</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-900">Edit Project Metadata</h3>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="text-slate-500 hover:text-slate-900"
                  aria-label="Cancel editing"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Project Name</label>
                  <input
                    required
                    type="text"
                    value={draft.projectName}
                    onChange={(e) => setDraft({ ...draft, projectName: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Project Code</label>
                  <input
                    type="text"
                    value={draft.projectCode}
                    onChange={(e) => setDraft({ ...draft, projectCode: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Site Location</label>
                  <input
                    required
                    type="text"
                    value={draft.siteLocation}
                    onChange={(e) => setDraft({ ...draft, siteLocation: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Client / Owner</label>
                  <input
                    required
                    type="text"
                    value={draft.client}
                    onChange={(e) => setDraft({ ...draft, client: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Project Manager</label>
                  <input
                    required
                    type="text"
                    value={draft.projectManager}
                    onChange={(e) => setDraft({ ...draft, projectManager: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Site Superintendent</label>
                  <input
                    type="text"
                    value={draft.superintendent}
                    onChange={(e) => setDraft({ ...draft, superintendent: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Start Date</label>
                  <input
                    type="date"
                    value={draft.startDate}
                    onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Completion Date</label>
                  <input
                    type="date"
                    value={draft.completionDate}
                    onChange={(e) => setDraft({ ...draft, completionDate: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Contract Type</label>
                  <input
                    type="text"
                    value={draft.contractType}
                    onChange={(e) => setDraft({ ...draft, contractType: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Scope Description</label>
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="min-h-[42px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
                >
                  <Check className="h-4 w-4" />
                  Save Changes
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Live Auto-Calculated KPI Grid */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-slate-500">Schedule Progress</div>
            <div className="mt-2 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
              {kpis.schedulePercent}%
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-sm bg-slate-100">
              <div
                className="h-full bg-amber-600"
                style={{ width: `${kpis.schedulePercent}%` }}
              />
            </div>
            <div className="mt-2 text-xs text-slate-600">
              {kpis.delayedTasksCount > 0 ? (
                <span className="font-semibold text-red-700">
                  {kpis.delayedTasksCount} delayed task{kpis.delayedTasksCount > 1 ? 's' : ''}
                </span>
              ) : (
                <span className="text-emerald-700 font-medium">On baseline schedule</span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-slate-500">Budget Spent vs Revised</div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(kpis.totalActualSpend)}
            </div>
            <div className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
              of {formatCurrency(kpis.revisedBudget)} ({spendPercent}%)
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-sm bg-slate-100">
              <div
                className="h-full bg-slate-900"
                style={{ width: `${spendPercent}%` }}
              />
            </div>
            <div className="mt-2 text-xs text-slate-600 tabular-nums">
              Remaining: <span className="font-mono font-semibold">{formatCurrency(kpis.remainingBudget)}</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-slate-500">Open RFIs &amp; Submittals</div>
            <div className="mt-2 font-mono text-3xl font-extrabold text-amber-600 tabular-nums">
              {kpis.openRfisCount}
            </div>
            <div className="mt-1 text-xs text-slate-600">
              Open / Pending RFIs ({state.rfis.length} total)
            </div>
            <div className="mt-3 border-t border-slate-100 pt-2 text-xs text-slate-600 tabular-nums">
              Pending Submittals: <span className="font-mono font-bold text-slate-900">{kpis.pendingSubmittalsCount}</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-slate-500">Site Safety Score</div>
            <div
              className={`mt-2 font-mono text-3xl font-extrabold tabular-nums ${
                kpis.safetyScore >= 85
                  ? 'text-emerald-700'
                  : kpis.safetyScore >= 70
                  ? 'text-amber-600'
                  : 'text-red-600'
              }`}
            >
              {kpis.safetyScore}/100
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              {kpis.incidentsCount} incidents · {kpis.toolboxTalksCount} toolbox talks
            </div>
            <div className="mt-3 border-t border-slate-100 pt-2 text-xs text-slate-600 tabular-nums">
              Open Hazards: <span className="font-mono font-bold text-slate-900">{kpis.openSafetyIssuesCount}</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-slate-500">Open Punch Items</div>
            <div className="mt-2 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
              {kpis.openPunchCount}
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              {kpis.criticalHighPunchCount} High / Critical priority
            </div>
            <div className="mt-3 border-t border-slate-100 pt-2 text-xs text-slate-600 tabular-nums">
              Closed:{' '}
              <span className="font-mono font-bold text-emerald-700">
                {state.punchItems.filter((p) => p.status === 'Closed').length}
              </span>
            </div>
          </div>
        </section>

        {/* Cross-Module Action Watchlist */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Attention Required */}
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">Field Attention &amp; Blockers</h3>
              <span className="text-xs font-medium text-slate-500">Auto-synced from modules</span>
            </div>
            <ul className="divide-y divide-slate-100">
              {state.scheduleTasks
                .filter((t) => t.delayed)
                .map((task) => (
                  <li key={task.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          Delayed Task: {task.name}
                        </div>
                        <div className="text-xs text-slate-600">{task.delayReason || task.subcontractor}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectModule('schedule')}
                      className="shrink-0 text-xs font-semibold text-amber-700 hover:underline print:hidden"
                    >
                      View
                    </button>
                  </li>
                ))}

              {state.subcontractors
                .filter((s) => getInsuranceStatus(s.insuranceExpiry).status !== 'Valid')
                .map((sub) => {
                  const ins = getInsuranceStatus(sub.insuranceExpiry);
                  return (
                    <li key={sub.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="flex items-start gap-2.5">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            COI {ins.status}: {sub.companyName}
                          </div>
                          <div className="text-xs text-slate-600">
                            {sub.trade} · Policy {sub.policyNumber} expires {sub.insuranceExpiry}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectModule('subcontractors')}
                        className="shrink-0 text-xs font-semibold text-amber-700 hover:underline print:hidden"
                      >
                        Manage
                      </button>
                    </li>
                  );
                })}

              {state.rfis
                .filter((r) => r.status === 'Open' || r.status === 'Pending Response')
                .slice(0, 3)
                .map((rfi) => (
                  <li key={rfi.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {rfi.rfiNumber}: {rfi.subject}
                        </div>
                        <div className="text-xs text-slate-600">
                          {rfi.status} · Due {rfi.dueDate} · Assigned to {rfi.assignedTo}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectModule('rfis')}
                      className="shrink-0 text-xs font-semibold text-amber-700 hover:underline print:hidden"
                    >
                      Respond
                    </button>
                  </li>
                ))}
            </ul>
          </div>

          {/* Financial & Change Order Summary */}
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">Budget &amp; Change Order Rollup</h3>
              <button
                type="button"
                onClick={() => onSelectModule('budget')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline print:hidden"
              >
                Open Cost Ledger <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Original CSI Contract Budget</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(kpis.originalBudget)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Approved Change Orders</dt>
                <dd className="font-mono font-semibold text-amber-700 tabular-nums">
                  +{formatCurrency(kpis.approvedChangeOrdersTotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <dt className="font-bold text-slate-900">Revised Project Budget</dt>
                <dd className="font-mono text-base font-extrabold text-slate-900 tabular-nums">
                  {formatCurrency(kpis.revisedBudget)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Committed Subcontracts &amp; POs</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(kpis.totalCommitted)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Actual Spend to Date</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(kpis.totalActualSpend)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <dt className="flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> Projected Buyout Variance
                </dt>
                <dd className="font-mono font-bold text-emerald-700 tabular-nums">
                  {formatCurrency(kpis.budgetVariance)}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </main>
    </div>
  );
};
