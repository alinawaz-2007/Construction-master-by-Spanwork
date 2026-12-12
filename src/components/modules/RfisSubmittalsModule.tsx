import React, { useState } from 'react';
import {
  Search,
  MessageSquare,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  ModuleId,
  ProjectState,
  RfiItem,
  RfiStatus,
  SubmittalItem,
  SubmittalStatus,
} from '../../types/construction';
import { createId } from '../../utils/storage';
import { downloadTextFile, generateCsvText, getCsvField, ParsedCsv } from '../../utils/csv';
import { WorkspaceTopBar } from '../WorkspaceTopBar';
import { PrintHeader } from '../PrintHeader';
import { CsvTemplateConfig, SmartCsvModal } from '../SmartCsvModal';

interface RfisSubmittalsModuleProps {
  state: ProjectState;
  onUpdateRfis: (rfis: RfiItem[]) => void;
  onUpdateSubmittals: (submittals: SubmittalItem[]) => void;
  onBackToMenu: () => void;
  onSelectModule: (id: ModuleId) => void;
}

const RFI_TEMPLATE: CsvTemplateConfig = {
  filename: 'rfis-import-template.csv',
  headers: [
    'RFI Number',
    'Subject',
    'Spec Section',
    'Question',
    'Submitted By',
    'Assigned To',
    'Submitted Date',
    'Due Date',
    'Cost Impact',
    'Schedule Impact',
    'Status',
  ],
  sampleRows: [
    [
      'RFI-006',
      'Roof Parapet Flashing Counter-Embed Height',
      '07 62 00',
      'Confirm reglet elevation above podium screed.',
      'Kamran Siddiqui',
      'Safa Interior Finishes',
      '2026-12-12',
      '2026-12-19',
      'None',
      'None',
      'Open',
    ],
  ],
};

const SUBMITTAL_TEMPLATE: CsvTemplateConfig = {
  filename: 'submittals-import-template.csv',
  headers: [
    'Submittal Number',
    'Title',
    'CSI Division',
    'Manufacturer',
    'Submitted By',
    'Reviewer',
    'Submitted Date',
    'Due Date',
    'Status',
  ],
  sampleRows: [
    [
      'SUB-0921-05',
      'Type-X 16mm Fire-Rated Gypsum Board & Track',
      '09 · Finishes',
      'Knauf Gypsum',
      'Safa Interior Finishes',
      'Lead Architect',
      '2026-12-12',
      '2026-12-21',
      'Pending',
    ],
  ],
};

export const RfisSubmittalsModule: React.FC<RfisSubmittalsModuleProps> = ({
  state,
  onUpdateRfis,
  onUpdateSubmittals,
  onBackToMenu,
  onSelectModule,
}) => {
  const [activeTab, setActiveTab] = useState<'rfis' | 'submittals'>('rfis');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [csvOpen, setCsvOpen] = useState(false);

  // RFI Modal & Drawer
  const [rfiModalOpen, setRfiModalOpen] = useState(false);
  const [editingRfi, setEditingRfi] = useState<RfiItem | null>(null);
  const [selectedRfiId, setSelectedRfiId] = useState<string | null>(null);
  const [rfiForm, setRfiForm] = useState<Omit<RfiItem, 'id'>>({
    rfiNumber: '',
    subject: '',
    specSection: '',
    question: '',
    submittedBy: state.project.superintendent,
    assignedTo: '',
    subcontractorId: '',
    submittedDate: '2026-12-12',
    dueDate: '2026-12-19',
    costImpact: 'None',
    scheduleImpact: 'None',
    status: 'Open',
    officialResponse: '',
    respondedBy: '',
    respondedDate: '',
  });

  // Submittal Modal & Drawer
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<SubmittalItem | null>(null);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [subForm, setSubForm] = useState<Omit<SubmittalItem, 'id'>>({
    submittalNumber: '',
    title: '',
    csiDivision: '03 · Concrete',
    manufacturer: '',
    submittedBy: '',
    reviewer: state.project.projectManager,
    submittedDate: '2026-12-12',
    dueDate: '2026-12-22',
    status: 'Pending',
    reviewNotes: '',
  });

  const selectedRfi = state.rfis.find((r) => r.id === selectedRfiId) ?? null;
  const selectedSub = state.submittals.find((s) => s.id === selectedSubId) ?? null;

  const filteredRfis = state.rfis.filter((r) => {
    const matchesSearch =
      !search.trim() ||
      `${r.rfiNumber} ${r.subject} ${r.assignedTo} ${r.specSection}`
        .toLowerCase()
        .includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredSubmittals = state.submittals.filter((s) => {
    const matchesSearch =
      !search.trim() ||
      `${s.submittalNumber} ${s.title} ${s.manufacturer} ${s.submittedBy}`
        .toLowerCase()
        .includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openAddModal = () => {
    if (activeTab === 'rfis') {
      setEditingRfi(null);
      setRfiForm({
        rfiNumber: `RFI-${String(state.rfis.length + 1).padStart(3, '0')}`,
        subject: '',
        specSection: '',
        question: '',
        submittedBy: state.project.superintendent,
        assignedTo: state.subcontractors[0]?.companyName ?? '',
        subcontractorId: state.subcontractors[0]?.id ?? '',
        submittedDate: new Date().toISOString().slice(0, 10),
        dueDate: '2026-12-22',
        costImpact: 'None',
        scheduleImpact: 'None',
        status: 'Open',
        officialResponse: '',
        respondedBy: '',
        respondedDate: '',
      });
      setRfiModalOpen(true);
    } else {
      setEditingSub(null);
      setSubForm({
        submittalNumber: `SUB-${String(state.submittals.length + 1).padStart(3, '0')}`,
        title: '',
        csiDivision: '03 · Concrete',
        manufacturer: '',
        submittedBy: state.subcontractors[0]?.companyName ?? '',
        reviewer: state.project.projectManager,
        submittedDate: new Date().toISOString().slice(0, 10),
        dueDate: '2026-12-24',
        status: 'Pending',
        reviewNotes: '',
      });
      setSubModalOpen(true);
    }
  };

  const handleSaveRfi = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRfi) {
      onUpdateRfis(
        state.rfis.map((r) => (r.id === editingRfi.id ? { ...editingRfi, ...rfiForm } : r))
      );
    } else {
      const created: RfiItem = { id: createId('rfi'), ...rfiForm };
      onUpdateRfis([created, ...state.rfis]);
      setSelectedRfiId(created.id);
    }
    setRfiModalOpen(false);
  };

  const handleSaveSubmittal = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSub) {
      onUpdateSubmittals(
        state.submittals.map((s) => (s.id === editingSub.id ? { ...editingSub, ...subForm } : s))
      );
    } else {
      const created: SubmittalItem = { id: createId('subm'), ...subForm };
      onUpdateSubmittals([created, ...state.submittals]);
      setSelectedSubId(created.id);
    }
    setSubModalOpen(false);
  };

  const handleExportCsv = () => {
    if (activeTab === 'rfis') {
      const headers = [
        'RFI Number',
        'Subject',
        'Spec Section',
        'Question',
        'Submitted By',
        'Assigned To',
        'Submitted Date',
        'Due Date',
        'Cost Impact',
        'Schedule Impact',
        'Status',
        'Official Response',
        'Responded By',
        'Responded Date',
      ];
      const rows = state.rfis.map((r) => [
        r.rfiNumber,
        r.subject,
        r.specSection,
        r.question,
        r.submittedBy,
        r.assignedTo,
        r.submittedDate,
        r.dueDate,
        r.costImpact,
        r.scheduleImpact,
        r.status,
        r.officialResponse,
        r.respondedBy,
        r.respondedDate,
      ]);
      downloadTextFile(`${state.project.projectCode}-rfis.csv`, generateCsvText(headers, rows));
    } else {
      const headers = [
        'Submittal Number',
        'Title',
        'CSI Division',
        'Manufacturer',
        'Submitted By',
        'Reviewer',
        'Submitted Date',
        'Due Date',
        'Status',
        'Review Notes',
      ];
      const rows = state.submittals.map((s) => [
        s.submittalNumber,
        s.title,
        s.csiDivision,
        s.manufacturer,
        s.submittedBy,
        s.reviewer,
        s.submittedDate,
        s.dueDate,
        s.status,
        s.reviewNotes,
      ]);
      downloadTextFile(`${state.project.projectCode}-submittals.csv`, generateCsvText(headers, rows));
    }
  };

  const handleCsvImport = (parsed: ParsedCsv, mode: 'append' | 'replace') => {
    if (activeTab === 'rfis') {
      const items: RfiItem[] = [];
      parsed.rows.forEach((row, idx) => {
        const subject = getCsvField(row, ['Subject', 'Title', 'Description']);
        if (!subject) return;
        const assignedTo = getCsvField(row, ['Assigned To', 'Subcontractor', 'Assignee']);
        const matchedSub = state.subcontractors.find(
          (s) => s.companyName.toLowerCase() === assignedTo.toLowerCase()
        );
        const statusRaw = getCsvField(row, ['Status']);
        const status: RfiStatus =
          statusRaw === 'Answered' || statusRaw === 'Closed' || statusRaw === 'Pending Response'
            ? statusRaw
            : 'Open';
        items.push({
          id: createId('rfi'),
          rfiNumber:
            getCsvField(row, ['RFI Number', 'RFI #', 'Number']) ||
            `RFI-${String(state.rfis.length + idx + 1).padStart(3, '0')}`,
          subject,
          specSection: getCsvField(row, ['Spec Section', 'Spec']),
          question: getCsvField(row, ['Question', 'Query', 'Details']) || subject,
          submittedBy: getCsvField(row, ['Submitted By', 'Author']) || state.project.superintendent,
          assignedTo,
          subcontractorId: matchedSub?.id,
          submittedDate: getCsvField(row, ['Submitted Date', 'Date']) || new Date().toISOString().slice(0, 10),
          dueDate: getCsvField(row, ['Due Date']) || '2026-12-22',
          costImpact: (getCsvField(row, ['Cost Impact']) as RfiItem['costImpact']) || 'None',
          scheduleImpact: (getCsvField(row, ['Schedule Impact']) as RfiItem['scheduleImpact']) || 'None',
          status,
          officialResponse: getCsvField(row, ['Official Response', 'Response']),
          respondedBy: getCsvField(row, ['Responded By']),
          respondedDate: getCsvField(row, ['Responded Date']),
        });
      });
      onUpdateRfis(mode === 'replace' ? items : [...items, ...state.rfis]);
      return { importedCount: items.length, skippedCount: parsed.rows.length - items.length };
    } else {
      const items: SubmittalItem[] = [];
      parsed.rows.forEach((row, idx) => {
        const title = getCsvField(row, ['Title', 'Subject', 'Description']);
        if (!title) return;
        const statusRaw = getCsvField(row, ['Status']);
        const status: SubmittalStatus =
          statusRaw === 'Approved' ||
          statusRaw === 'Approved as Noted' ||
          statusRaw === 'Revise & Resubmit'
            ? statusRaw
            : 'Pending';
        items.push({
          id: createId('subm'),
          submittalNumber:
            getCsvField(row, ['Submittal Number', 'Submittal #', 'Number']) ||
            `SUB-${String(state.submittals.length + idx + 1).padStart(3, '0')}`,
          title,
          csiDivision: getCsvField(row, ['CSI Division', 'Division']) || '01 · General',
          manufacturer: getCsvField(row, ['Manufacturer', 'Vendor']),
          submittedBy: getCsvField(row, ['Submitted By', 'Subcontractor']),
          reviewer: getCsvField(row, ['Reviewer']) || state.project.projectManager,
          submittedDate: getCsvField(row, ['Submitted Date', 'Date']) || new Date().toISOString().slice(0, 10),
          dueDate: getCsvField(row, ['Due Date']) || '2026-12-24',
          status,
          reviewNotes: getCsvField(row, ['Review Notes', 'Notes']),
        });
      });
      onUpdateSubmittals(mode === 'replace' ? items : [...items, ...state.submittals]);
      return { importedCount: items.length, skippedCount: parsed.rows.length - items.length };
    }
  };

  const renderRfiStatus = (status: RfiStatus) => {
    if (status === 'Answered' || status === 'Closed') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {status}
        </span>
      );
    }
    if (status === 'Pending Response') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
          <Clock className="h-3.5 w-3.5" />
          {status}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
        <AlertCircle className="h-3.5 w-3.5" />
        {status}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <WorkspaceTopBar
        activeModule="rfis"
        projectName={state.project.projectName}
        onBackToMenu={onBackToMenu}
        onSelectModule={onSelectModule}
        addLabel={activeTab === 'rfis' ? 'New RFI' : 'New Submittal'}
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
          reportTitle={activeTab === 'rfis' ? 'RFI Log & Technical Responses' : 'Material Submittal Register'}
          subtitle={`Total Records: ${activeTab === 'rfis' ? state.rfis.length : state.submittals.length}`}
        />

        {/* Tabs + Search + Filter Bar */}
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between print:hidden">
          <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 self-start">
            <button
              type="button"
              onClick={() => {
                setActiveTab('rfis');
                setStatusFilter('ALL');
                setSelectedSubId(null);
              }}
              className={`min-h-[38px] rounded px-4 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                activeTab === 'rfis'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              RFIs ({state.rfis.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('submittals');
                setStatusFilter('ALL');
                setSelectedRfiId(null);
              }}
              className={`min-h-[38px] rounded px-4 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                activeTab === 'submittals'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Material Submittals ({state.submittals.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={activeTab === 'rfis' ? 'Search RFIs...' : 'Search submittals...'}
                className="min-h-[40px] w-60 rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-amber-500 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              {activeTab === 'rfis' ? (
                <>
                  <option value="Open">Open</option>
                  <option value="Pending Response">Pending Response</option>
                  <option value="Answered">Answered</option>
                  <option value="Closed">Closed</option>
                </>
              ) : (
                <>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Approved as Noted">Approved as Noted</option>
                  <option value="Revise & Resubmit">Revise &amp; Resubmit</option>
                </>
              )}
            </select>
          </div>
        </div>

        {/* Table + Inline Detail Drawer */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          <div className={`${selectedRfi || selectedSub ? 'lg:col-span-7' : 'lg:col-span-12'} overflow-hidden rounded-lg border border-slate-200 bg-white`}>
            {activeTab === 'rfis' ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3 whitespace-nowrap">RFI #</th>
                      <th className="px-4 py-3">Subject &amp; Spec</th>
                      <th className="px-4 py-3">Assigned Sub / Party</th>
                      <th className="px-4 py-3 whitespace-nowrap">Due Date</th>
                      <th className="px-4 py-3 whitespace-nowrap">Status</th>
                      <th className="px-4 py-3 text-right print:hidden">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredRfis.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                          No RFIs match your filter. Click "+ New RFI" or "Import CSV" to add records.
                        </td>
                      </tr>
                    ) : (
                      filteredRfis.map((rfi) => (
                        <tr
                          key={rfi.id}
                          onClick={() => setSelectedRfiId(rfi.id)}
                          className={`cursor-pointer transition-colors ${
                            selectedRfiId === rfi.id ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap tabular-nums">
                            {rfi.rfiNumber}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{rfi.subject}</div>
                            <div className="text-xs text-slate-500">
                              {rfi.specSection || 'General Spec'} · Cost: {rfi.costImpact} · Sched: {rfi.scheduleImpact}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs font-medium text-slate-700">
                            {rfi.assignedTo || '—'}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                            {rfi.dueDate}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">{renderRfiStatus(rfi.status)}</td>
                          <td
                            className="px-4 py-3 text-right whitespace-nowrap print:hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRfi(rfi);
                                setRfiForm({ ...rfi });
                                setRfiModalOpen(true);
                              }}
                              className="mr-2 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              aria-label={`Edit ${rfi.rfiNumber}`}
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateRfis(state.rfis.filter((x) => x.id !== rfi.id));
                                if (selectedRfiId === rfi.id) setSelectedRfiId(null);
                              }}
                              className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                              aria-label={`Delete ${rfi.rfiNumber}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3 whitespace-nowrap">Submittal #</th>
                      <th className="px-4 py-3">Title &amp; Manufacturer</th>
                      <th className="px-4 py-3">CSI Division</th>
                      <th className="px-4 py-3 whitespace-nowrap">Due Date</th>
                      <th className="px-4 py-3 whitespace-nowrap">Status</th>
                      <th className="px-4 py-3 text-right print:hidden">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredSubmittals.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                          No submittals found. Click "+ New Submittal" or "Import CSV" to add records.
                        </td>
                      </tr>
                    ) : (
                      filteredSubmittals.map((sub) => (
                        <tr
                          key={sub.id}
                          onClick={() => setSelectedSubId(sub.id)}
                          className={`cursor-pointer transition-colors ${
                            selectedSubId === sub.id ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap tabular-nums">
                            {sub.submittalNumber}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{sub.title}</div>
                            <div className="text-xs text-slate-500">
                              {sub.manufacturer || 'Manufacturer TBD'} · By {sub.submittedBy || '—'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                            {sub.csiDivision}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                            {sub.dueDate}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${
                                sub.status === 'Approved'
                                  ? 'text-emerald-700'
                                  : sub.status === 'Approved as Noted'
                                  ? 'text-blue-700'
                                  : sub.status === 'Revise & Resubmit'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {sub.status}
                            </span>
                          </td>
                          <td
                            className="px-4 py-3 text-right whitespace-nowrap print:hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSub(sub);
                                setSubForm({ ...sub });
                                setSubModalOpen(true);
                              }}
                              className="mr-2 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              aria-label={`Edit ${sub.submittalNumber}`}
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateSubmittals(state.submittals.filter((x) => x.id !== sub.id));
                                if (selectedSubId === sub.id) setSelectedSubId(null);
                              }}
                              className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                              aria-label={`Delete ${sub.submittalNumber}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Inline Detail & Official Response Drawer */}
          {activeTab === 'rfis' && selectedRfi && (
            <aside className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <div className="font-mono text-xs font-bold text-amber-700">
                    {selectedRfi.rfiNumber} · {selectedRfi.specSection}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900">
                    {selectedRfi.subject}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRfiId(null)}
                  className="text-slate-400 hover:text-slate-900 print:hidden"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-800">
                <div className="mb-1 text-xs font-bold text-slate-500">Field Question</div>
                {selectedRfi.question}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Submitted By</span>
                  <div className="font-semibold text-slate-900">{selectedRfi.submittedBy}</div>
                </div>
                <div>
                  <span className="text-slate-500">Assigned To</span>
                  <div className="font-semibold text-slate-900">{selectedRfi.assignedTo || '—'}</div>
                </div>
                <div>
                  <span className="text-slate-500">Submitted</span>
                  <div className="font-mono font-semibold text-slate-900 tabular-nums">
                    {selectedRfi.submittedDate}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Due Date</span>
                  <div className="font-mono font-semibold text-slate-900 tabular-nums">
                    {selectedRfi.dueDate}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-amber-600" />
                  <span className="text-sm font-bold text-slate-900">Official Response &amp; Status</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600">Status</label>
                  <select
                    value={selectedRfi.status}
                    onChange={(e) =>
                      onUpdateRfis(
                        state.rfis.map((r) =>
                          r.id === selectedRfi.id ? { ...r, status: e.target.value as RfiStatus } : r
                        )
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold focus:border-amber-500 focus:outline-none"
                  >
                    <option value="Open">Open</option>
                    <option value="Pending Response">Pending Response</option>
                    <option value="Answered">Answered</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Official Engineer / Architect Response
                  </label>
                  <textarea
                    rows={4}
                    value={selectedRfi.officialResponse}
                    onChange={(e) =>
                      onUpdateRfis(
                        state.rfis.map((r) =>
                          r.id === selectedRfi.id
                            ? {
                                ...r,
                                officialResponse: e.target.value,
                                respondedDate:
                                  r.respondedDate || new Date().toISOString().slice(0, 10),
                              }
                            : r
                        )
                      )
                    }
                    placeholder="Type official response, drawing revision note, or field direction..."
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Responded By</label>
                    <input
                      type="text"
                      value={selectedRfi.respondedBy}
                      onChange={(e) =>
                        onUpdateRfis(
                          state.rfis.map((r) =>
                            r.id === selectedRfi.id ? { ...r, respondedBy: e.target.value } : r
                          )
                        )
                      }
                      placeholder="EOR / Architect"
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Response Date</label>
                    <input
                      type="date"
                      value={selectedRfi.respondedDate}
                      onChange={(e) =>
                        onUpdateRfis(
                          state.rfis.map((r) =>
                            r.id === selectedRfi.id ? { ...r, respondedDate: e.target.value } : r
                          )
                        )
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </aside>
          )}

          {activeTab === 'submittals' && selectedSub && (
            <aside className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <div className="font-mono text-xs font-bold text-amber-700">
                    {selectedSub.submittalNumber} · {selectedSub.csiDivision}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900">{selectedSub.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSubId(null)}
                  className="text-slate-400 hover:text-slate-900 print:hidden"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Manufacturer</span>
                  <div className="font-semibold text-slate-900">{selectedSub.manufacturer || '—'}</div>
                </div>
                <div>
                  <span className="text-slate-500">Submitted By</span>
                  <div className="font-semibold text-slate-900">{selectedSub.submittedBy || '—'}</div>
                </div>
                <div>
                  <span className="text-slate-500">Reviewer</span>
                  <div className="font-semibold text-slate-900">{selectedSub.reviewer || '—'}</div>
                </div>
                <div>
                  <span className="text-slate-500">Due Date</span>
                  <div className="font-mono font-semibold text-slate-900 tabular-nums">
                    {selectedSub.dueDate}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Review Action Status</label>
                  <select
                    value={selectedSub.status}
                    onChange={(e) =>
                      onUpdateSubmittals(
                        state.submittals.map((s) =>
                          s.id === selectedSub.id
                            ? { ...s, status: e.target.value as SubmittalStatus }
                            : s
                        )
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold focus:border-amber-500 focus:outline-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Approved as Noted">Approved as Noted</option>
                    <option value="Revise & Resubmit">Revise &amp; Resubmit</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600">Review Notes</label>
                  <textarea
                    rows={4}
                    value={selectedSub.reviewNotes}
                    onChange={(e) =>
                      onUpdateSubmittals(
                        state.submittals.map((s) =>
                          s.id === selectedSub.id ? { ...s, reviewNotes: e.target.value } : s
                        )
                      )
                    }
                    placeholder="Enter engineering review comments or conditions..."
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
            </aside>
          )}
        </div>
      </main>

      {/* Add/Edit RFI Modal */}
      {rfiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSaveRfi}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingRfi ? `Edit ${editingRfi.rfiNumber}` : 'Log New RFI'}
              </h3>
              <button type="button" onClick={() => setRfiModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">RFI # *</label>
                <input
                  required
                  type="text"
                  value={rfiForm.rfiNumber}
                  onChange={(e) => setRfiForm({ ...rfiForm, rfiNumber: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Spec Section</label>
                <input
                  type="text"
                  value={rfiForm.specSection}
                  onChange={(e) => setRfiForm({ ...rfiForm, specSection: e.target.value })}
                  placeholder="e.g., 03 30 00 · Cast-in-Place Concrete"
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Subject *</label>
              <input
                required
                type="text"
                value={rfiForm.subject}
                onChange={(e) => setRfiForm({ ...rfiForm, subject: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Question / Clarification Needed *</label>
              <textarea
                required
                rows={3}
                value={rfiForm.question}
                onChange={(e) => setRfiForm({ ...rfiForm, question: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Submitted By</label>
                <input
                  type="text"
                  value={rfiForm.submittedBy}
                  onChange={(e) => setRfiForm({ ...rfiForm, submittedBy: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Linked Subcontractor</label>
                <select
                  value={rfiForm.subcontractorId || ''}
                  onChange={(e) => {
                    const sub = state.subcontractors.find((s) => s.id === e.target.value);
                    setRfiForm({
                      ...rfiForm,
                      subcontractorId: e.target.value,
                      assignedTo: sub ? sub.companyName : rfiForm.assignedTo,
                    });
                  }}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                >
                  <option value="">— Custom / Consultant —</option>
                  {state.subcontractors.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.companyName} ({sub.trade})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Assigned To</label>
                <input
                  type="text"
                  value={rfiForm.assignedTo}
                  onChange={(e) => setRfiForm({ ...rfiForm, assignedTo: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Due Date</label>
                <input
                  type="date"
                  value={rfiForm.dueDate}
                  onChange={(e) => setRfiForm({ ...rfiForm, dueDate: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Cost Impact</label>
                <select
                  value={rfiForm.costImpact}
                  onChange={(e) =>
                    setRfiForm({ ...rfiForm, costImpact: e.target.value as RfiItem['costImpact'] })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                >
                  <option value="None">None</option>
                  <option value="TBD">TBD</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Schedule Impact</label>
                <select
                  value={rfiForm.scheduleImpact}
                  onChange={(e) =>
                    setRfiForm({
                      ...rfiForm,
                      scheduleImpact: e.target.value as RfiItem['scheduleImpact'],
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                >
                  <option value="None">None</option>
                  <option value="TBD">TBD</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setRfiModalOpen(false)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                {editingRfi ? 'Save RFI' : 'Create RFI'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add/Edit Submittal Modal */}
      {subModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSaveSubmittal}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingSub ? `Edit ${editingSub.submittalNumber}` : 'Log Material Submittal'}
              </h3>
              <button type="button" onClick={() => setSubModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Submittal # *</label>
                <input
                  required
                  type="text"
                  value={subForm.submittalNumber}
                  onChange={(e) => setSubForm({ ...subForm, submittalNumber: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">CSI Division</label>
                <input
                  type="text"
                  value={subForm.csiDivision}
                  onChange={(e) => setSubForm({ ...subForm, csiDivision: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Title / Material Package *</label>
              <input
                required
                type="text"
                value={subForm.title}
                onChange={(e) => setSubForm({ ...subForm, title: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Manufacturer / Vendor</label>
                <input
                  type="text"
                  value={subForm.manufacturer}
                  onChange={(e) => setSubForm({ ...subForm, manufacturer: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Submitted By</label>
                <input
                  type="text"
                  value={subForm.submittedBy}
                  onChange={(e) => setSubForm({ ...subForm, submittedBy: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Reviewer</label>
                <input
                  type="text"
                  value={subForm.reviewer}
                  onChange={(e) => setSubForm({ ...subForm, reviewer: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Due Date</label>
                <input
                  type="date"
                  value={subForm.dueDate}
                  onChange={(e) => setSubForm({ ...subForm, dueDate: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setSubModalOpen(false)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                {editingSub ? 'Save Submittal' : 'Create Submittal'}
              </button>
            </div>
          </form>
        </div>
      )}

      <SmartCsvModal
        open={csvOpen}
        title={activeTab === 'rfis' ? 'Import RFIs from CSV' : 'Import Submittals from CSV'}
        description="Upload a spreadsheet export to append or replace records."
        template={activeTab === 'rfis' ? RFI_TEMPLATE : SUBMITTAL_TEMPLATE}
        existingCount={activeTab === 'rfis' ? state.rfis.length : state.submittals.length}
        onClose={() => setCsvOpen(false)}
        onImport={handleCsvImport}
      />
    </div>
  );
};
