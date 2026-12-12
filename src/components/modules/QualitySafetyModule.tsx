import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Trash2,
  X,
  Camera,
  ShieldCheck,
  AlertTriangle,
  Users,
  Search,
} from 'lucide-react';
import {
  ModuleId,
  PhotoAttachment,
  ProjectState,
  PunchItem,
  PunchPriority,
  PunchStatus,
  SafetyRecord,
  SafetyRecordType,
  SafetyResult,
  ToolboxTalk,
} from '../../types/construction';
import { computeProjectKpis, createId } from '../../utils/storage';
import { downloadTextFile, generateCsvText, getCsvField, ParsedCsv } from '../../utils/csv';
import { WorkspaceTopBar } from '../WorkspaceTopBar';
import { PrintHeader } from '../PrintHeader';
import { CsvTemplateConfig, SmartCsvModal } from '../SmartCsvModal';
import { PhotoGallerySection } from '../PhotoGallerySection';

interface QualitySafetyModuleProps {
  state: ProjectState;
  onUpdateQualitySafety: (
    punchItems: PunchItem[],
    toolboxTalks: ToolboxTalk[],
    safetyRecords: SafetyRecord[]
  ) => void;
  onBackToMenu: () => void;
  onSelectModule: (id: ModuleId) => void;
}

const PUNCH_TEMPLATE: CsvTemplateConfig = {
  filename: 'punch-list-template.csv',
  headers: [
    'Location/Room',
    'Trade',
    'Description',
    'Priority',
    'Assignee',
    'Due Date',
    'Status',
  ],
  sampleRows: [
    [
      'RM 102 · Banking Hall',
      'Finishes & Drywall',
      'Sand and repaint corner bead joint above north window.',
      'Medium',
      'Safa Interior Finishes',
      '2026-12-22',
      'Open',
    ],
    [
      'Level 2 · Stair A',
      'Structural Concrete',
      'Grout anchor bolt pockets on stair landing.',
      'High',
      'Potohar Structural Builders',
      '2026-12-19',
      'Open',
    ],
  ],
};

const NEXT_PUNCH_STATUS: Record<PunchStatus, PunchStatus> = {
  Open: 'In Progress',
  'In Progress': 'Ready for Inspection',
  'Ready for Inspection': 'Closed',
  Closed: 'Open',
};

export const QualitySafetyModule: React.FC<QualitySafetyModuleProps> = ({
  state,
  onUpdateQualitySafety,
  onBackToMenu,
  onSelectModule,
}) => {
  const [activeTab, setActiveTab] = useState<'punch' | 'safety'>('punch');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [csvOpen, setCsvOpen] = useState(false);

  // Selected punch item for photo markup / inspection drawer
  const [selectedPunchId, setSelectedPunchId] = useState<string | null>(null);
  const selectedPunch = state.punchItems.find((p) => p.id === selectedPunchId) ?? null;

  // Punch Modal
  const [punchModalOpen, setPunchModalOpen] = useState(false);
  const [editingPunch, setEditingPunch] = useState<PunchItem | null>(null);
  const [punchForm, setPunchForm] = useState<Omit<PunchItem, 'id'>>({
    itemNumber: '',
    location: '',
    trade: '',
    description: '',
    priority: 'Medium',
    assignee: '',
    subcontractorId: '',
    dueDate: '2026-12-22',
    status: 'Open',
    photos: [],
  });

  // Safety Modals (Toolbox Talk & Inspection/Incident)
  const [talkModalOpen, setTalkModalOpen] = useState(false);
  const [talkForm, setTalkForm] = useState<Omit<ToolboxTalk, 'id'>>({
    date: new Date().toISOString().slice(0, 10),
    topic: '',
    presenter: state.project.superintendent,
    attendeesCount: 25,
    tradesPresent: 'All Active Trades',
    notes: '',
  });

  const [safetyModalOpen, setSafetyModalOpen] = useState(false);
  const [safetyForm, setSafetyForm] = useState<Omit<SafetyRecord, 'id'>>({
    date: new Date().toISOString().slice(0, 10),
    type: 'Routine Inspection',
    area: '',
    inspector: state.project.superintendent,
    result: 'Pass',
    findings: '',
    status: 'Resolved',
  });

  const kpis = computeProjectKpis(state);

  const filteredPunch = state.punchItems.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      `${p.itemNumber} ${p.location} ${p.trade} ${p.description} ${p.assignee}`
        .toLowerCase()
        .includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openAddPunch = () => {
    setEditingPunch(null);
    setPunchForm({
      itemNumber: `PL-${state.punchItems.length + 101}`,
      location: '',
      trade: state.subcontractors[0]?.trade ?? 'General',
      description: '',
      priority: 'Medium',
      assignee: state.subcontractors[0]?.companyName ?? '',
      subcontractorId: state.subcontractors[0]?.id ?? '',
      dueDate: '2026-12-22',
      status: 'Open',
      photos: [],
    });
    setPunchModalOpen(true);
  };

  const handleSavePunch = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPunch) {
      onUpdateQualitySafety(
        state.punchItems.map((p) =>
          p.id === editingPunch.id ? { ...editingPunch, ...punchForm } : p
        ),
        state.toolboxTalks,
        state.safetyRecords
      );
    } else {
      const created: PunchItem = { id: createId('p'), ...punchForm };
      onUpdateQualitySafety(
        [created, ...state.punchItems],
        state.toolboxTalks,
        state.safetyRecords
      );
      setSelectedPunchId(created.id);
    }
    setPunchModalOpen(false);
  };

  const handleOneClickStatusToggle = (item: PunchItem) => {
    const nextStatus = NEXT_PUNCH_STATUS[item.status];
    onUpdateQualitySafety(
      state.punchItems.map((p) => (p.id === item.id ? { ...p, status: nextStatus } : p)),
      state.toolboxTalks,
      state.safetyRecords
    );
  };

  const handleUpdatePunchPhotos = (punchId: string, photos: PhotoAttachment[]) => {
    onUpdateQualitySafety(
      state.punchItems.map((p) => (p.id === punchId ? { ...p, photos } : p)),
      state.toolboxTalks,
      state.safetyRecords
    );
  };

  const handleSaveTalk = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateQualitySafety(
      state.punchItems,
      [{ id: createId('tbt'), ...talkForm }, ...state.toolboxTalks],
      state.safetyRecords
    );
    setTalkModalOpen(false);
  };

  const handleSaveSafetyRecord = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateQualitySafety(
      state.punchItems,
      state.toolboxTalks,
      [{ id: createId('saf'), ...safetyForm }, ...state.safetyRecords]
    );
    setSafetyModalOpen(false);
  };

  const handleExportCsv = () => {
    if (activeTab === 'punch') {
      const headers = [
        'Item #',
        'Location/Room',
        'Trade',
        'Description',
        'Priority',
        'Assignee',
        'Due Date',
        'Status',
        'Photos Attached',
      ];
      const rows = state.punchItems.map((p) => [
        p.itemNumber,
        p.location,
        p.trade,
        p.description,
        p.priority,
        p.assignee,
        p.dueDate,
        p.status,
        p.photos.length,
      ]);
      downloadTextFile(`${state.project.projectCode}-punch-list.csv`, generateCsvText(headers, rows));
    } else {
      const headers = ['Date', 'Category', 'Topic / Type', 'Location / Trades', 'Presenter / Inspector', 'Result / Attendees', 'Notes / Findings', 'Status'];
      const rows: (string | number)[][] = [
        ...state.safetyRecords.map((r) => [
          r.date,
          'Safety Inspection/Incident',
          r.type,
          r.area,
          r.inspector,
          r.result,
          r.findings,
          r.status,
        ]),
        ...state.toolboxTalks.map((t) => [
          t.date,
          'Toolbox Talk',
          t.topic,
          t.tradesPresent,
          t.presenter,
          `${t.attendeesCount} attendees`,
          t.notes,
          'Completed',
        ]),
      ];
      downloadTextFile(`${state.project.projectCode}-safety-log.csv`, generateCsvText(headers, rows));
    }
  };

  const handleCsvImport = (parsed: ParsedCsv, mode: 'append' | 'replace') => {
    const imported: PunchItem[] = [];
    parsed.rows.forEach((row, idx) => {
      const description = getCsvField(row, ['Description', 'Issue', 'Snag', 'Item']);
      const location = getCsvField(row, ['Location/Room', 'Location', 'Room']);
      if (!description && !location) return;
      const assignee = getCsvField(row, ['Assignee', 'Subcontractor', 'Assigned To']);
      const matchedSub = state.subcontractors.find(
        (s) => s.companyName.toLowerCase() === assignee.toLowerCase()
      );
      const priorityRaw = getCsvField(row, ['Priority']);
      const priority: PunchPriority =
        priorityRaw === 'Low' || priorityRaw === 'High' || priorityRaw === 'Critical'
          ? priorityRaw
          : 'Medium';
      const statusRaw = getCsvField(row, ['Status']);
      const status: PunchStatus =
        statusRaw === 'In Progress' ||
        statusRaw === 'Ready for Inspection' ||
        statusRaw === 'Closed'
          ? statusRaw
          : 'Open';

      imported.push({
        id: createId('p'),
        itemNumber:
          getCsvField(row, ['Item #', 'Number']) ||
          `PL-${state.punchItems.length + idx + 101}`,
        location: location || 'General Site',
        trade: getCsvField(row, ['Trade', 'Discipline']) || 'General',
        description: description || location,
        priority,
        assignee: assignee || 'TBD',
        subcontractorId: matchedSub?.id,
        dueDate: getCsvField(row, ['Due Date']) || '2026-12-24',
        status,
        photos: [],
      });
    });

    onUpdateQualitySafety(
      mode === 'replace' ? imported : [...imported, ...state.punchItems],
      state.toolboxTalks,
      state.safetyRecords
    );
    return { importedCount: imported.length, skippedCount: parsed.rows.length - imported.length };
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <WorkspaceTopBar
        activeModule="qualitySafety"
        projectName={state.project.projectName}
        onBackToMenu={onBackToMenu}
        onSelectModule={onSelectModule}
        addLabel={activeTab === 'punch' ? 'Add Punch Item' : 'Log Safety Inspection'}
        onAdd={() => (activeTab === 'punch' ? openAddPunch() : setSafetyModalOpen(true))}
        importLabel={activeTab === 'punch' ? 'Import Punch CSV' : undefined}
        onImport={activeTab === 'punch' ? () => setCsvOpen(true) : undefined}
        exportLabel="Export CSV"
        onExport={handleExportCsv}
        onPrint={() => window.print()}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-5">
        <PrintHeader
          project={state.project}
          reportTitle={
            activeTab === 'punch'
              ? 'Quality Control Punch List Report'
              : 'Site Safety Inspections & Toolbox Talks'
          }
          subtitle={`Open Punch Items: ${kpis.openPunchCount} · Safety Score: ${kpis.safetyScore}/100`}
        />

        {/* Tab & Filter Bar */}
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between print:hidden">
          <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 self-start">
            <button
              type="button"
              onClick={() => setActiveTab('punch')}
              className={`min-h-[38px] rounded px-4 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                activeTab === 'punch'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Punch List ({state.punchItems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('safety')}
              className={`min-h-[38px] rounded px-4 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                activeTab === 'safety'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Site Safety &amp; Toolbox Talks ({state.safetyRecords.length + state.toolboxTalks.length})
            </button>
          </div>

          {activeTab === 'punch' ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search room, trade, assignee..."
                  className="min-h-[40px] w-60 rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[40px] rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800"
              >
                <option value="ALL">All Statuses</option>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Ready for Inspection">Ready for Inspection</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTalkModalOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Users className="h-4 w-4 text-amber-600" />
                Log Toolbox Talk
              </button>
              <button
                type="button"
                onClick={() => setSafetyModalOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <ShieldCheck className="h-4 w-4 text-amber-400" />
                Log Inspection / Incident
              </button>
            </div>
          )}
        </div>

        {/* Punch List View */}
        {activeTab === 'punch' ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            <div className={`${selectedPunch ? 'lg:col-span-7' : 'lg:col-span-12'} overflow-hidden rounded-lg border border-slate-200 bg-white`}>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3 whitespace-nowrap">Item #</th>
                      <th className="px-4 py-3">Location &amp; Snag Description</th>
                      <th className="px-4 py-3">Trade / Assignee</th>
                      <th className="px-4 py-3 whitespace-nowrap">Priority</th>
                      <th className="px-4 py-3 whitespace-nowrap">Status (Tap to Cycle)</th>
                      <th className="px-4 py-3 text-right print:hidden">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredPunch.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                          No punch items match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredPunch.map((item) => (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedPunchId(item.id)}
                          className={`cursor-pointer transition-colors ${
                            selectedPunchId === item.id ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                            <div>{item.itemNumber}</div>
                            {item.photos.length > 0 && (
                              <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-normal text-amber-700">
                                <Camera className="h-3 w-3" /> {item.photos.length}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{item.location}</div>
                            <div className="text-xs text-slate-600">{item.description}</div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="font-semibold text-slate-800">{item.trade}</div>
                            <div className="text-slate-500">{item.assignee} · Due {item.dueDate}</div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`text-xs font-bold ${
                                item.priority === 'Critical' || item.priority === 'High'
                                  ? 'text-red-700'
                                  : item.priority === 'Medium'
                                  ? 'text-amber-700'
                                  : 'text-slate-600'
                              }`}
                            >
                              {item.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleOneClickStatusToggle(item)}
                              title="Click to advance status"
                              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-bold transition-colors ${
                                item.status === 'Closed'
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                  : item.status === 'Ready for Inspection'
                                  ? 'border-blue-300 bg-blue-50 text-blue-800'
                                  : item.status === 'In Progress'
                                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                                  : 'border-red-300 bg-red-50 text-red-800'
                              }`}
                            >
                              {item.status === 'Closed' && <CheckCircle2 className="h-3.5 w-3.5" />}
                              {item.status}
                            </button>
                          </td>
                          <td
                            className="px-4 py-3 text-right whitespace-nowrap print:hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPunch(item);
                                setPunchForm({ ...item });
                                setPunchModalOpen(true);
                              }}
                              className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateQualitySafety(
                                  state.punchItems.filter((p) => p.id !== item.id),
                                  state.toolboxTalks,
                                  state.safetyRecords
                                );
                                if (selectedPunchId === item.id) setSelectedPunchId(null);
                              }}
                              className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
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
            </div>

            {/* Right Drawer: Punch Item Photo & Markup Studio */}
            {selectedPunch && (
              <aside className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <div className="font-mono text-xs font-bold text-amber-700">
                      {selectedPunch.itemNumber} · {selectedPunch.priority} Priority
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {selectedPunch.location}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPunchId(null)}
                    className="text-slate-400 hover:text-slate-900 print:hidden"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="text-sm text-slate-700">{selectedPunch.description}</p>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500">Trade</span>
                    <div className="font-semibold text-slate-900">{selectedPunch.trade}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Assignee</span>
                    <div className="font-semibold text-slate-900">{selectedPunch.assignee}</div>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <PhotoGallerySection
                    photos={selectedPunch.photos}
                    compact
                    title="Snag Photos & Defect Markup"
                    onChange={(nextPhotos) => handleUpdatePunchPhotos(selectedPunch.id, nextPhotos)}
                  />
                </div>
              </aside>
            )}
          </div>
        ) : (
          /* Site Safety & Toolbox Talks View */
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Safety Inspections & Incidents */}
            <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Safety Inspections &amp; Incidents
                  </h3>
                  <p className="text-xs text-slate-500">
                    Live Safety Score: <span className="font-mono font-bold text-slate-900">{kpis.safetyScore}/100</span>
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-200">
                {state.safetyRecords.map((rec) => (
                  <div key={rec.id} className="p-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {rec.date}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-800">{rec.type}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-bold ${
                            rec.result === 'Pass'
                              ? 'text-emerald-700'
                              : rec.result === 'Critical'
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {rec.result}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900">{rec.area}</div>
                      <p className="text-xs leading-relaxed text-slate-600">{rec.findings}</p>
                      <div className="text-[11px] text-slate-500">Inspector: {rec.inspector}</div>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0 print:hidden">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQualitySafety(
                            state.punchItems,
                            state.toolboxTalks,
                            state.safetyRecords.map((r) =>
                              r.id === rec.id
                                ? { ...r, status: r.status === 'Open' ? 'Resolved' : 'Open' }
                                : r
                            )
                          )
                        }
                        className={`min-h-[34px] rounded border px-2.5 py-1 text-xs font-bold ${
                          rec.status === 'Resolved'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-red-300 bg-red-50 text-red-800'
                        }`}
                      >
                        {rec.status}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQualitySafety(
                            state.punchItems,
                            state.toolboxTalks,
                            state.safetyRecords.filter((r) => r.id !== rec.id)
                          )
                        }
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Toolbox Talks */}
            <section className="lg:col-span-5 rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                <h3 className="text-base font-bold text-slate-900">
                  Toolbox Talks ({state.toolboxTalks.length})
                </h3>
                <p className="text-xs text-slate-500">Daily crew briefings &amp; attendance</p>
              </div>
              <div className="divide-y divide-slate-200">
                {state.toolboxTalks.map((talk) => (
                  <div key={talk.id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-amber-700 tabular-nums">
                        {talk.date} · {talk.attendeesCount} attendees
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQualitySafety(
                            state.punchItems,
                            state.toolboxTalks.filter((t) => t.id !== talk.id),
                            state.safetyRecords
                          )
                        }
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-700 print:hidden"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{talk.topic}</div>
                    <div className="text-xs text-slate-600">{talk.notes}</div>
                    <div className="text-[11px] text-slate-500">
                      Presenter: {talk.presenter} · Trades: {talk.tradesPresent}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Add/Edit Punch Modal */}
      {punchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSavePunch}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingPunch ? `Edit ${editingPunch.itemNumber}` : 'Add Punch List Item'}
              </h3>
              <button type="button" onClick={() => setPunchModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Item # *</label>
                <input
                  required
                  type="text"
                  value={punchForm.itemNumber}
                  onChange={(e) => setPunchForm({ ...punchForm, itemNumber: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Location / Room *</label>
                <input
                  required
                  type="text"
                  value={punchForm.location}
                  onChange={(e) => setPunchForm({ ...punchForm, location: e.target.value })}
                  placeholder="e.g., RM 101 · Retail Anchor A"
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Snag Description *</label>
              <textarea
                required
                rows={3}
                value={punchForm.description}
                onChange={(e) => setPunchForm({ ...punchForm, description: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Linked Subcontractor</label>
                <select
                  value={punchForm.subcontractorId || ''}
                  onChange={(e) => {
                    const sub = state.subcontractors.find((s) => s.id === e.target.value);
                    setPunchForm({
                      ...punchForm,
                      subcontractorId: e.target.value,
                      assignee: sub ? sub.companyName : punchForm.assignee,
                      trade: sub ? sub.trade : punchForm.trade,
                    });
                  }}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">— Select Subcontractor —</option>
                  {state.subcontractors.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.companyName} ({sub.trade})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Trade</label>
                <input
                  type="text"
                  value={punchForm.trade}
                  onChange={(e) => setPunchForm({ ...punchForm, trade: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Priority</label>
                <select
                  value={punchForm.priority}
                  onChange={(e) =>
                    setPunchForm({ ...punchForm, priority: e.target.value as PunchPriority })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Due Date</label>
                <input
                  type="date"
                  value={punchForm.dueDate}
                  onChange={(e) => setPunchForm({ ...punchForm, dueDate: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <PhotoGallerySection
                photos={punchForm.photos}
                compact
                title="Attach & Mark Up Defect Photo"
                onChange={(nextPhotos) => setPunchForm({ ...punchForm, photos: nextPhotos })}
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setPunchModalOpen(false)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Save Punch Item
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toolbox Talk Modal */}
      {talkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSaveTalk}
            className="w-full max-w-lg rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Log Toolbox Talk</h3>
              <button type="button" onClick={() => setTalkModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Topic *</label>
              <input
                required
                type="text"
                value={talkForm.topic}
                onChange={(e) => setTalkForm({ ...talkForm, topic: e.target.value })}
                placeholder="e.g., Scaffolding Tagging & Tie-Off Compliance"
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Date</label>
                <input
                  type="date"
                  value={talkForm.date}
                  onChange={(e) => setTalkForm({ ...talkForm, date: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Presenter</label>
                <input
                  required
                  type="text"
                  value={talkForm.presenter}
                  onChange={(e) => setTalkForm({ ...talkForm, presenter: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Attendees</label>
                <input
                  type="number"
                  min={1}
                  value={talkForm.attendeesCount}
                  onChange={(e) =>
                    setTalkForm({ ...talkForm, attendeesCount: Math.max(1, Number(e.target.value)) })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Trades Present</label>
              <input
                type="text"
                value={talkForm.tradesPresent}
                onChange={(e) => setTalkForm({ ...talkForm, tradesPresent: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Key Notes</label>
              <textarea
                rows={3}
                value={talkForm.notes}
                onChange={(e) => setTalkForm({ ...talkForm, notes: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setTalkModalOpen(false)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Save Toolbox Talk
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Safety Inspection / Incident Modal */}
      {safetyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSaveSafetyRecord}
            className="w-full max-w-lg rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                <h3 className="text-lg font-bold text-slate-900">Log Safety Inspection / Incident</h3>
              </div>
              <button type="button" onClick={() => setSafetyModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Record Type</label>
                <select
                  value={safetyForm.type}
                  onChange={(e) =>
                    setSafetyForm({ ...safetyForm, type: e.target.value as SafetyRecordType })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="Routine Inspection">Routine Inspection</option>
                  <option value="Hazard Observation">Hazard Observation</option>
                  <option value="Near Miss">Near Miss</option>
                  <option value="Incident">Incident</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Date</label>
                <input
                  type="date"
                  value={safetyForm.date}
                  onChange={(e) => setSafetyForm({ ...safetyForm, date: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Site Area / Zone *</label>
              <input
                required
                type="text"
                value={safetyForm.area}
                onChange={(e) => setSafetyForm({ ...safetyForm, area: e.target.value })}
                placeholder="e.g., Level 2 East Slab Edge"
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Inspector</label>
                <input
                  type="text"
                  value={safetyForm.inspector}
                  onChange={(e) => setSafetyForm({ ...safetyForm, inspector: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Result</label>
                <select
                  value={safetyForm.result}
                  onChange={(e) =>
                    setSafetyForm({ ...safetyForm, result: e.target.value as SafetyResult })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="Pass">Pass</option>
                  <option value="Action Required">Action Required</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={safetyForm.status}
                  onChange={(e) =>
                    setSafetyForm({
                      ...safetyForm,
                      status: e.target.value as SafetyRecord['status'],
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="Open">Open</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Findings &amp; Corrective Action *</label>
              <textarea
                required
                rows={3}
                value={safetyForm.findings}
                onChange={(e) => setSafetyForm({ ...safetyForm, findings: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setSafetyModalOpen(false)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Save Safety Record
              </button>
            </div>
          </form>
        </div>
      )}

      <SmartCsvModal
        open={csvOpen}
        title="Import Punch List Items (.CSV)"
        description="Import field snag items with Room, Trade, Priority, Assignee, and Due Date."
        template={PUNCH_TEMPLATE}
        existingCount={state.punchItems.length}
        onClose={() => setCsvOpen(false)}
        onImport={handleCsvImport}
      />
    </div>
  );
};
