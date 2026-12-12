import React, { useMemo, useState } from 'react';
import {
  Search,
  Phone,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Clock,
  Edit3,
  Trash2,
  X,
  FileQuestion,
  CheckSquare,
  ArrowRight,
} from 'lucide-react';
import {
  ModuleId,
  ProjectState,
  PunchItem,
  RfiItem,
  Subcontractor,
  SubcontractorStatus,
} from '../../types/construction';
import { createId, formatCurrency, getInsuranceStatus } from '../../utils/storage';
import { downloadTextFile, generateCsvText, getCsvField, ParsedCsv } from '../../utils/csv';
import { WorkspaceTopBar } from '../WorkspaceTopBar';
import { PrintHeader } from '../PrintHeader';
import { CsvTemplateConfig, SmartCsvModal } from '../SmartCsvModal';

interface SubcontractorsModuleProps {
  state: ProjectState;
  onUpdateSubcontractors: (subcontractors: Subcontractor[]) => void;
  onUpdatePunchItems: (punchItems: PunchItem[]) => void;
  onBackToMenu: () => void;
  onSelectModule: (id: ModuleId) => void;
}

const SUBCONTRACTOR_TEMPLATE: CsvTemplateConfig = {
  filename: 'subcontractors-directory-template.csv',
  headers: [
    'Company Name',
    'Trade',
    'Primary Contact',
    'Role',
    'Phone',
    'Email',
    'License Number',
    'Contract Value',
    'Insurance Carrier',
    'Policy Number',
    'Insurance Expiry',
    'Status',
  ],
  sampleRows: [
    [
      'Margalla Earthworks & Excavation',
      'Earthworks',
      'Faisal Javed',
      'Project Director',
      '+92 300 882 1190',
      'faisal@margallaearthworks.pk',
      'PEC-C3-55201',
      145000,
      'EFU General Insurance',
      'EFU-EW-44120',
      '2027-06-30',
      'Active',
    ],
  ],
};

export const SubcontractorsModule: React.FC<SubcontractorsModuleProps> = ({
  state,
  onUpdateSubcontractors,
  onUpdatePunchItems,
  onBackToMenu,
  onSelectModule,
}) => {
  const [search, setSearch] = useState('');
  const [tradeFilter, setTradeFilter] = useState('ALL');
  const [insuranceFilter, setInsuranceFilter] = useState<'ALL' | 'Valid' | 'Expiring Soon' | 'Expired'>('ALL');
  const [selectedSubId, setSelectedSubId] = useState<string | null>(
    state.subcontractors[0]?.id ?? null
  );
  const [csvOpen, setCsvOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subcontractor | null>(null);
  const [form, setForm] = useState<Omit<Subcontractor, 'id'>>({
    companyName: '',
    trade: 'Structural Concrete',
    licenseNumber: '',
    contractValue: 0,
    status: 'Active',
    primaryContact: '',
    contactRole: 'Project Engineer',
    phone: '',
    email: '',
    address: '',
    insuranceCarrier: '',
    policyNumber: '',
    insuranceExpiry: '2027-06-30',
    coverageAmount: 1000000,
    notes: '',
  });

  const trades = useMemo(() => {
    const set = new Set<string>();
    state.subcontractors.forEach((s) => set.add(s.trade));
    return Array.from(set);
  }, [state.subcontractors]);

  const filteredSubs = useMemo(() => {
    return state.subcontractors.filter((sub) => {
      const ins = getInsuranceStatus(sub.insuranceExpiry);
      const matchesSearch =
        !search.trim() ||
        `${sub.companyName} ${sub.trade} ${sub.primaryContact} ${sub.email} ${sub.licenseNumber}`
          .toLowerCase()
          .includes(search.toLowerCase());
      const matchesTrade = tradeFilter === 'ALL' || sub.trade === tradeFilter;
      const matchesIns = insuranceFilter === 'ALL' || ins.status === insuranceFilter;
      return matchesSearch && matchesTrade && matchesIns;
    });
  }, [state.subcontractors, search, tradeFilter, insuranceFilter]);

  const selectedSub = state.subcontractors.find((s) => s.id === selectedSubId) ?? null;

  const getAssociatedRfis = (sub: Subcontractor): RfiItem[] => {
    const compLower = sub.companyName.toLowerCase();
    const contactLower = sub.primaryContact.toLowerCase();
    return state.rfis.filter(
      (r) =>
        r.subcontractorId === sub.id ||
        r.assignedTo.toLowerCase().includes(compLower) ||
        (contactLower && r.submittedBy.toLowerCase().includes(contactLower))
    );
  };

  const getAssociatedPunch = (sub: Subcontractor): PunchItem[] => {
    const compLower = sub.companyName.toLowerCase();
    const contactLower = sub.primaryContact.toLowerCase();
    return state.punchItems.filter(
      (p) =>
        p.subcontractorId === sub.id ||
        p.assignee.toLowerCase().includes(compLower) ||
        (contactLower && p.assignee.toLowerCase().includes(contactLower))
    );
  };

  const openAddModal = () => {
    setEditingSub(null);
    setForm({
      companyName: '',
      trade: 'Structural Concrete',
      licenseNumber: '',
      contractValue: 0,
      status: 'Active',
      primaryContact: '',
      contactRole: 'Project Engineer',
      phone: '',
      email: '',
      address: '',
      insuranceCarrier: '',
      policyNumber: '',
      insuranceExpiry: '2027-06-30',
      coverageAmount: 1000000,
      notes: '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSub) {
      onUpdateSubcontractors(
        state.subcontractors.map((s) =>
          s.id === editingSub.id ? { ...editingSub, ...form } : s
        )
      );
    } else {
      const created: Subcontractor = { id: createId('sub'), ...form };
      onUpdateSubcontractors([created, ...state.subcontractors]);
      setSelectedSubId(created.id);
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const headers = [
      'Company Name',
      'Trade',
      'Status',
      'License Number',
      'Contract Value',
      'Primary Contact',
      'Role',
      'Phone',
      'Email',
      'Insurance Carrier',
      'Policy Number',
      'Insurance Expiry',
      'Insurance Status',
      'Linked RFIs',
      'Open Punch Items',
    ];
    const rows = state.subcontractors.map((s) => {
      const ins = getInsuranceStatus(s.insuranceExpiry);
      const rfisCount = getAssociatedRfis(s).length;
      const openPunchCount = getAssociatedPunch(s).filter((p) => p.status !== 'Closed').length;
      return [
        s.companyName,
        s.trade,
        s.status,
        s.licenseNumber,
        s.contractValue,
        s.primaryContact,
        s.contactRole,
        s.phone,
        s.email,
        s.insuranceCarrier,
        s.policyNumber,
        s.insuranceExpiry,
        ins.status,
        rfisCount,
        openPunchCount,
      ];
    });
    downloadTextFile(
      `${state.project.projectCode}-subcontractors.csv`,
      generateCsvText(headers, rows)
    );
  };

  const handleCsvImport = (parsed: ParsedCsv, mode: 'append' | 'replace') => {
    const imported: Subcontractor[] = [];
    parsed.rows.forEach((row) => {
      const companyName = getCsvField(row, ['Company Name', 'Company', 'Subcontractor']);
      if (!companyName) return;
      const statusRaw = getCsvField(row, ['Status']);
      const status: SubcontractorStatus =
        statusRaw === 'Onboarding' || statusRaw === 'On Hold' || statusRaw === 'Completed'
          ? statusRaw
          : 'Active';
      const val = Number(getCsvField(row, ['Contract Value', 'Value']).replace(/[^0-9.-]/g, '')) || 0;
      imported.push({
        id: createId('sub'),
        companyName,
        trade: getCsvField(row, ['Trade', 'Trade Category', 'Category']) || 'General Trade',
        licenseNumber: getCsvField(row, ['License Number', 'License #', 'License']),
        contractValue: val,
        status,
        primaryContact: getCsvField(row, ['Primary Contact', 'Contact Name', 'Contact']),
        contactRole: getCsvField(row, ['Role', 'Contact Role']) || 'Representative',
        phone: getCsvField(row, ['Phone', 'Telephone']),
        email: getCsvField(row, ['Email']),
        address: getCsvField(row, ['Address']),
        insuranceCarrier: getCsvField(row, ['Insurance Carrier', 'Carrier']),
        policyNumber: getCsvField(row, ['Policy Number', 'Policy #']),
        insuranceExpiry: getCsvField(row, ['Insurance Expiry', 'Expiry Date', 'COI Expiry']) || '2027-01-01',
        coverageAmount: 1000000,
        notes: getCsvField(row, ['Notes']),
      });
    });

    onUpdateSubcontractors(
      mode === 'replace' ? imported : [...imported, ...state.subcontractors]
    );
    return { importedCount: imported.length, skippedCount: parsed.rows.length - imported.length };
  };

  const renderInsuranceBadge = (expiryDate: string) => {
    const ins = getInsuranceStatus(expiryDate);
    if (ins.status === 'Expired') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
          <ShieldAlert className="h-3.5 w-3.5" />
          Expired ({expiryDate})
        </span>
      );
    }
    if (ins.status === 'Expiring Soon') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
          <Clock className="h-3.5 w-3.5" />
          Expiring in {ins.daysRemaining}d
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
        <ShieldCheck className="h-3.5 w-3.5" />
        Valid · {expiryDate}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <WorkspaceTopBar
        activeModule="subcontractors"
        projectName={state.project.projectName}
        onBackToMenu={onBackToMenu}
        onSelectModule={onSelectModule}
        addLabel="Add Subcontractor"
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
          reportTitle="Subcontractor Directory & Insurance Compliance"
          subtitle={`${state.subcontractors.length} Registered Trades · Linked RFI & Punch Item Associations`}
        />

        {/* Filter Bar */}
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between print:hidden">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, contact, license..."
                className="min-h-[40px] w-64 rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <select
              value={tradeFilter}
              onChange={(e) => setTradeFilter(e.target.value)}
              className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800"
            >
              <option value="ALL">All Trade Categories</option>
              {trades.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
            {(['ALL', 'Valid', 'Expiring Soon', 'Expired'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setInsuranceFilter(st)}
                className={`min-h-[34px] rounded px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  insuranceFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All COIs' : `COI: ${st}`}
              </button>
            ))}
          </div>
        </div>

        {/* Directory Table + Association Drawer */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          <div className={`${selectedSub ? 'lg:col-span-7' : 'lg:col-span-12'} overflow-hidden rounded-lg border border-slate-200 bg-white`}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">Company &amp; Trade</th>
                    <th className="px-4 py-3">Primary Contact</th>
                    <th className="px-4 py-3 whitespace-nowrap">Insurance Expiry</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">RFIs / Punch</th>
                    <th className="px-4 py-3 text-right print:hidden">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredSubs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                        No subcontractors match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredSubs.map((sub) => {
                      const linkedRfis = getAssociatedRfis(sub);
                      const linkedPunch = getAssociatedPunch(sub);
                      const openPunch = linkedPunch.filter((p) => p.status !== 'Closed').length;
                      return (
                        <tr
                          key={sub.id}
                          onClick={() => setSelectedSubId(sub.id)}
                          className={`cursor-pointer transition-colors ${
                            selectedSubId === sub.id ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{sub.companyName}</div>
                            <div className="text-xs text-slate-500">
                              {sub.trade} · {sub.status} · {formatCurrency(sub.contractValue)}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="font-semibold text-slate-900">{sub.primaryContact}</div>
                            <div className="text-slate-500">{sub.phone}</div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {renderInsuranceBadge(sub.insuranceExpiry)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs font-bold text-slate-800 whitespace-nowrap tabular-nums">
                            {linkedRfis.length} RFIs · {openPunch} Open Punch
                          </td>
                          <td
                            className="px-4 py-3 text-right whitespace-nowrap print:hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSub(sub);
                                setForm({ ...sub });
                                setModalOpen(true);
                              }}
                              className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateSubcontractors(
                                  state.subcontractors.filter((x) => x.id !== sub.id)
                                );
                                if (selectedSubId === sub.id) setSelectedSubId(null);
                              }}
                              className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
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

          {/* Right Drawer: Subcontractor Details, Insurance & RFI/Punch Associations */}
          {selectedSub && (
            <aside className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <div className="text-xs font-bold text-amber-700">
                    {selectedSub.trade} · {selectedSub.licenseNumber || 'No License #'}
                  </div>
                  <h3 className="mt-1 text-lg font-extrabold text-slate-900">
                    {selectedSub.companyName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSubId(null)}
                  className="text-slate-400 hover:text-slate-900 print:hidden"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Contact & Contract Info */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <span className="text-slate-500">Primary Contact</span>
                  <div className="mt-0.5 font-bold text-slate-900">{selectedSub.primaryContact}</div>
                  <div className="text-slate-500">{selectedSub.contactRole}</div>
                </div>
                <div>
                  <span className="text-slate-500">Contract Value</span>
                  <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {formatCurrency(selectedSub.contractValue)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-slate-700">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-mono">{selectedSub.phone || '—'}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-700">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  <span className="truncate">{selectedSub.email || '—'}</span>
                </div>
              </div>

              {/* Insurance Compliance Block */}
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Insurance &amp; COI Tracking
                  </span>
                  {renderInsuranceBadge(selectedSub.insuranceExpiry)}
                </div>
                <div className="text-xs text-slate-600">
                  Carrier: <span className="font-semibold text-slate-900">{selectedSub.insuranceCarrier || '—'}</span> · Policy:{' '}
                  <span className="font-mono font-semibold text-slate-900">{selectedSub.policyNumber || '—'}</span>
                </div>
                <div className="text-xs text-slate-600 tabular-nums">
                  Coverage Limit: <span className="font-mono font-semibold">{formatCurrency(selectedSub.coverageAmount)}</span>
                </div>
                {selectedSub.notes && (
                  <p className="pt-1 text-xs text-slate-600">{selectedSub.notes}</p>
                )}
              </div>

              {/* Associated RFIs */}
              <div className="border-t border-slate-200 pt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <FileQuestion className="h-4 w-4 text-blue-600" />
                    Associated RFIs ({getAssociatedRfis(selectedSub).length})
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectModule('rfis')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline print:hidden"
                  >
                    Open RFIs <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                {getAssociatedRfis(selectedSub).length === 0 ? (
                  <p className="text-xs text-slate-500">No RFIs currently associated with this trade.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
                    {getAssociatedRfis(selectedSub).map((rfi) => (
                      <li key={rfi.id} className="p-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-slate-900">{rfi.rfiNumber}</span>
                          <span
                            className={`font-semibold ${
                              rfi.status === 'Answered' || rfi.status === 'Closed'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {rfi.status}
                          </span>
                        </div>
                        <div className="mt-0.5 font-medium text-slate-800">{rfi.subject}</div>
                        <div className="text-slate-500 tabular-nums">Due: {rfi.dueDate}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Associated Punch Items */}
              <div className="border-t border-slate-200 pt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <CheckSquare className="h-4 w-4 text-red-600" />
                    Associated Punch Items ({getAssociatedPunch(selectedSub).length})
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectModule('qualitySafety')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline print:hidden"
                  >
                    Open Punch List <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                {getAssociatedPunch(selectedSub).length === 0 ? (
                  <p className="text-xs text-slate-500">No punch items assigned to this subcontractor.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
                    {getAssociatedPunch(selectedSub).map((p) => (
                      <li key={p.id} className="p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-slate-900">
                            {p.itemNumber} · {p.priority}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePunchItems(
                                state.punchItems.map((item) =>
                                  item.id === p.id
                                    ? {
                                        ...item,
                                        status: item.status === 'Closed' ? 'Open' : 'Closed',
                                      }
                                    : item
                                )
                              )
                            }
                            className={`rounded border px-2 py-0.5 text-[11px] font-bold print:hidden ${
                              p.status === 'Closed'
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : 'border-red-300 bg-red-50 text-red-800'
                            }`}
                          >
                            {p.status}
                          </button>
                        </div>
                        <div className="font-semibold text-slate-900">{p.location}</div>
                        <div className="text-slate-600">{p.description}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          )}
        </div>
      </main>

      {/* Add/Edit Subcontractor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingSub ? `Edit ${editingSub.companyName}` : 'Add Subcontractor'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Company Name *</label>
                <input
                  required
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Trade Category *</label>
                <input
                  required
                  type="text"
                  value={form.trade}
                  onChange={(e) => setForm({ ...form, trade: e.target.value })}
                  placeholder="e.g., Structural Concrete, Electrical, MEP / HVAC"
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">License / Reg #</label>
                <input
                  type="text"
                  value={form.licenseNumber}
                  onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Contract Value ($)</label>
                <input
                  type="number"
                  value={form.contractValue}
                  onChange={(e) => setForm({ ...form, contractValue: Number(e.target.value) || 0 })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Primary Contact Name *</label>
                <input
                  required
                  type="text"
                  value={form.primaryContact}
                  onChange={(e) => setForm({ ...form, primaryContact: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Contact Role</label>
                <input
                  type="text"
                  value={form.contactRole}
                  onChange={(e) => setForm({ ...form, contactRole: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Insurance Carrier</label>
                <input
                  type="text"
                  value={form.insuranceCarrier}
                  onChange={(e) => setForm({ ...form, insuranceCarrier: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Policy Number</label>
                <input
                  type="text"
                  value={form.policyNumber}
                  onChange={(e) => setForm({ ...form, policyNumber: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Insurance Expiration Date *</label>
                <input
                  required
                  type="date"
                  value={form.insuranceExpiry}
                  onChange={(e) => setForm({ ...form, insuranceExpiry: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as SubcontractorStatus })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="Active">Active</option>
                  <option value="Onboarding">Onboarding</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Compliance / Scope Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                {editingSub ? 'Save Subcontractor' : 'Add Subcontractor'}
              </button>
            </div>
          </form>
        </div>
      )}

      <SmartCsvModal
        open={csvOpen}
        title="Import Subcontractors Directory (.CSV)"
        description="Import trade contractors, contacts, and COI expiration dates."
        template={SUBCONTRACTOR_TEMPLATE}
        existingCount={state.subcontractors.length}
        onClose={() => setCsvOpen(false)}
        onImport={handleCsvImport}
      />
    </div>
  );
};
