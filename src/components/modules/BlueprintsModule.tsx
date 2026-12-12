import React, { useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  MapPin,
  Upload,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  HelpCircle,
} from 'lucide-react';
import {
  BlueprintPin,
  BlueprintSheet,
  ModuleId,
  PhotoAttachment,
  PinCategory,
  PinStatus,
  ProjectState,
} from '../../types/construction';
import { createId, resizeImageFileToDataUrl } from '../../utils/storage';
import { downloadTextFile, generateCsvText } from '../../utils/csv';
import { WorkspaceTopBar } from '../WorkspaceTopBar';
import { PrintHeader } from '../PrintHeader';
import { PhotoGallerySection } from '../PhotoGallerySection';

interface BlueprintsModuleProps {
  state: ProjectState;
  onUpdateBlueprints: (sheets: BlueprintSheet[], pins: BlueprintPin[]) => void;
  onBackToMenu: () => void;
  onSelectModule: (id: ModuleId) => void;
}

const PIN_STYLES: Record<
  PinCategory,
  { label: string; bg: string; border: string; text: string }
> = {
  punch: {
    label: 'Punch Item',
    bg: 'bg-red-600',
    border: 'border-white',
    text: 'text-red-700',
  },
  rfi: {
    label: 'RFI Query',
    bg: 'bg-blue-600',
    border: 'border-white',
    text: 'text-blue-700',
  },
  safety: {
    label: 'Safety Note',
    bg: 'bg-amber-500',
    border: 'border-slate-900',
    text: 'text-amber-700',
  },
};

export const BlueprintsModule: React.FC<BlueprintsModuleProps> = ({
  state,
  onUpdateBlueprints,
  onBackToMenu,
  onSelectModule,
}) => {
  const sheets = state.blueprints;
  const pins = state.blueprintPins;

  const [activeSheetId, setActiveSheetId] = useState<string>(sheets[0]?.id ?? '');
  const activeSheet = sheets.find((s) => s.id === activeSheetId) ?? sheets[0] ?? null;

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const didDragRef = useRef<boolean>(false);

  const [dropPinMode, setDropPinMode] = useState<boolean>(true);
  const [categoryFilter, setCategoryFilter] = useState<'all' | PinCategory>('all');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  // New pin modal state
  const [draftCoords, setDraftCoords] = useState<{ xPercent: number; yPercent: number } | null>(null);
  const [pinForm, setPinForm] = useState<{
    category: PinCategory;
    title: string;
    description: string;
    assignee: string;
    dueDate: string;
    status: PinStatus;
    photos: PhotoAttachment[];
  }>({
    category: 'punch',
    title: '',
    description: '',
    assignee: '',
    dueDate: '2026-12-20',
    status: 'Open',
    photos: [],
  });

  // Upload blueprint modal
  const [uploadOpen, setUploadOpen] = useState<boolean>(false);
  const [uploadForm, setUploadForm] = useState<{
    sheetNumber: string;
    title: string;
    revision: string;
    discipline: BlueprintSheet['discipline'];
    imageType: 'svg-markup' | 'image-dataurl';
    source: string;
    fileName: string;
  }>({
    sheetNumber: '',
    title: '',
    revision: 'Rev 01',
    discipline: 'Architectural',
    imageType: 'image-dataurl',
    source: '',
    fileName: '',
  });
  const [uploadError, setUploadError] = useState<string>('');
  const drawingFileRef = useRef<HTMLInputElement>(null);

  const sheetPins = pins.filter(
    (p) =>
      activeSheet &&
      p.sheetId === activeSheet.id &&
      (categoryFilter === 'all' || p.category === categoryFilter)
  );
  const selectedPin = pins.find((p) => p.id === selectedPinId) ?? null;

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setZoom((z) => Math.min(3.5, Math.max(0.5, Number((z + delta).toFixed(2)))));
  };

  const handlePointerDownCanvas = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore if clicking an existing pin button
    if ((e.target as HTMLElement).closest('[data-pin-marker="true"]')) return;
    setIsPanning(true);
    didDragRef.current = false;
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMoveCanvas = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !panStartRef.current) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      didDragRef.current = true;
      setPan({
        x: panStartRef.current.origX + dx,
        y: panStartRef.current.origY + dy,
      });
    }
  };

  const handlePointerUpCanvas = () => {
    setIsPanning(false);
    panStartRef.current = null;
  };

  const handleClickPlanSurface = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if (!dropPinMode || !activeSheet) return;
    if ((e.target as HTMLElement).closest('[data-pin-marker="true"]')) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = Math.min(98, Math.max(2, Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(2))));
    const yPercent = Math.min(98, Math.max(2, Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(2))));

    setDraftCoords({ xPercent, yPercent });
    setPinForm({
      category: 'punch',
      title: '',
      description: '',
      assignee: state.subcontractors[0]?.companyName ?? '',
      dueDate: '2026-12-20',
      status: 'Open',
      photos: [],
    });
  };

  const handleCreatePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSheet || !draftCoords) return;
    const newPin: BlueprintPin = {
      id: createId('pin'),
      sheetId: activeSheet.id,
      xPercent: draftCoords.xPercent,
      yPercent: draftCoords.yPercent,
      category: pinForm.category,
      title: pinForm.title.trim(),
      description: pinForm.description.trim(),
      assignee: pinForm.assignee.trim(),
      dueDate: pinForm.dueDate,
      status: pinForm.status,
      photos: pinForm.photos,
    };
    onUpdateBlueprints(sheets, [newPin, ...pins]);
    setDraftCoords(null);
    setSelectedPinId(newPin.id);
  };

  const handleUpdateSelectedPin = (patch: Partial<BlueprintPin>) => {
    if (!selectedPin) return;
    onUpdateBlueprints(
      sheets,
      pins.map((p) => (p.id === selectedPin.id ? { ...p, ...patch } : p))
    );
  };

  const handleDeletePin = (pinId: string) => {
    onUpdateBlueprints(
      sheets,
      pins.filter((p) => p.id !== pinId)
    );
    if (selectedPinId === pinId) setSelectedPinId(null);
  };

  const handleDrawingFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError('');
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (lower.endsWith('.svg')) {
      const text = await file.text();
      if (!text.includes('<svg')) {
        setUploadError('Invalid SVG file.');
        return;
      }
      setUploadForm((prev) => ({
        ...prev,
        imageType: 'svg-markup',
        source: text,
        fileName: file.name,
        title: prev.title || file.name.replace(/\.[^.]+$/, ''),
      }));
    } else if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
      try {
        const dataUrl = await resizeImageFileToDataUrl(file, 1800);
        setUploadForm((prev) => ({
          ...prev,
          imageType: 'image-dataurl',
          source: dataUrl,
          fileName: file.name,
          title: prev.title || file.name.replace(/\.[^.]+$/, ''),
        }));
      } catch {
        setUploadError('Unable to process the selected drawing image.');
      }
    } else {
      setUploadError('Please upload a .PNG, .JPG, or .SVG floor plan file.');
    }
  };

  const handleSaveSheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.source) {
      setUploadError('Please choose a drawing file (.png, .jpg, or .svg).');
      return;
    }
    const newSheet: BlueprintSheet = {
      id: createId('bp'),
      sheetNumber: uploadForm.sheetNumber.trim() || `A-${sheets.length + 101}`,
      title: uploadForm.title.trim() || 'Uploaded Drawing Sheet',
      revision: uploadForm.revision.trim() || 'Rev 01',
      discipline: uploadForm.discipline,
      uploadedAt: new Date().toISOString().slice(0, 10),
      imageType: uploadForm.imageType,
      source: uploadForm.source,
    };
    onUpdateBlueprints([...sheets, newSheet], pins);
    setActiveSheetId(newSheet.id);
    setUploadOpen(false);
    setUploadForm({
      sheetNumber: '',
      title: '',
      revision: 'Rev 01',
      discipline: 'Architectural',
      imageType: 'image-dataurl',
      source: '',
      fileName: '',
    });
    handleResetView();
  };

  const handleDeleteSheet = (sheetId: string) => {
    const remainingSheets = sheets.filter((s) => s.id !== sheetId);
    const remainingPins = pins.filter((p) => p.sheetId !== sheetId);
    onUpdateBlueprints(remainingSheets, remainingPins);
    if (activeSheetId === sheetId) {
      setActiveSheetId(remainingSheets[0]?.id ?? '');
    }
    setSelectedPinId(null);
  };

  const handleExportPinsCsv = () => {
    const headers = [
      'Sheet Number',
      'Pin Category',
      'Title',
      'Description',
      'Assignee',
      'Due Date',
      'Status',
      'X %',
      'Y %',
      'Photo Count',
    ];
    const rows = pins.map((p) => {
      const sh = sheets.find((s) => s.id === p.sheetId);
      return [
        sh?.sheetNumber ?? p.sheetId,
        PIN_STYLES[p.category].label,
        p.title,
        p.description,
        p.assignee,
        p.dueDate,
        p.status,
        p.xPercent,
        p.yPercent,
        p.photos.length,
      ];
    });
    downloadTextFile(
      `${state.project.projectCode || 'project'}-blueprint-pins.csv`,
      generateCsvText(headers, rows)
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <WorkspaceTopBar
        activeModule="blueprints"
        projectName={state.project.projectName}
        onBackToMenu={onBackToMenu}
        onSelectModule={onSelectModule}
        addLabel="Upload Blueprint"
        onAdd={() => setUploadOpen(true)}
        importLabel="Import Drawing"
        onImport={() => setUploadOpen(true)}
        exportLabel="Export Pins CSV"
        onExport={handleExportPinsCsv}
        onPrint={() => window.print()}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-5">
        <PrintHeader
          project={state.project}
          reportTitle="2D Blueprints & Field Markup Log"
          subtitle={
            activeSheet
              ? `Sheet ${activeSheet.sheetNumber} · ${activeSheet.title} (${activeSheet.revision})`
              : 'All Sheets'
          }
        />

        {/* Sheet Selector + Controls Bar */}
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            {sheets.map((sheet) => (
              <button
                key={sheet.id}
                type="button"
                onClick={() => {
                  setActiveSheetId(sheet.id);
                  setSelectedPinId(null);
                  handleResetView();
                }}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-md border px-3.5 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeSheet?.id === sheet.id
                    ? 'border-amber-500 bg-amber-50 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="font-mono font-bold text-amber-700">{sheet.sheetNumber}</span>
                <span>{sheet.title}</span>
                <span className="text-xs text-slate-500">({sheet.revision})</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter */}
            <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
              {(
                [
                  { id: 'all', label: 'All Pins' },
                  { id: 'punch', label: 'Punch (Red)' },
                  { id: 'rfi', label: 'RFI (Blue)' },
                  { id: 'safety', label: 'Safety (Yellow)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`min-h-[34px] rounded px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    categoryFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDropPinMode((v) => !v)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                dropPinMode
                  ? 'bg-amber-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <MapPin className="h-4 w-4" />
              {dropPinMode ? 'Click Plan to Drop Pin: ON' : 'Pan Only Mode'}
            </button>
          </div>
        </div>

        {/* Viewer + Inspector Split */}
        {!activeSheet ? (
          <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
            <p className="text-sm text-slate-600">No blueprint sheets uploaded yet.</p>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
            >
              <Upload className="h-4 w-4" />
              Upload First 2D Blueprint
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            {/* Left: Interactive 2D Plan Viewport */}
            <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-white overflow-hidden">
              {/* Sheet Meta + Zoom Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="font-mono font-bold text-slate-900">{activeSheet.sheetNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-800">{activeSheet.discipline}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeSheet.revision}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{sheetPins.length} pins shown</span>
                </div>

                <div className="flex items-center gap-1.5 print:hidden">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(2))))}
                    className="flex h-9 w-9 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="min-w-[54px] text-center font-mono text-xs font-bold text-slate-800 tabular-nums">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.2).toFixed(2))))}
                    className="flex h-9 w-9 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetView}
                    className="inline-flex h-9 items-center gap-1 rounded border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Reset
                  </button>
                  {sheets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteSheet(activeSheet.id)}
                      className="inline-flex h-9 items-center gap-1 rounded border border-slate-200 bg-white px-2.5 text-xs text-red-600 hover:border-red-300 hover:bg-red-50"
                      title="Delete current drawing sheet"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Pan & Zoom Canvas */}
              <div
                onWheel={handleWheel}
                onPointerDown={handlePointerDownCanvas}
                onPointerMove={handlePointerMoveCanvas}
                onPointerUp={handlePointerUpCanvas}
                onPointerLeave={handlePointerUpCanvas}
                className={`relative h-[560px] w-full overflow-hidden bg-slate-100 select-none ${
                  isPanning ? 'cursor-grabbing' : dropPinMode ? 'cursor-crosshair' : 'cursor-grab'
                }`}
              >
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    transformOrigin: 'center center',
                    transition: isPanning ? 'none' : 'transform 120ms ease-out',
                  }}
                >
                  <div
                    onClick={handleClickPlanSurface}
                    className="relative inline-block max-w-full shadow-sm"
                  >
                    {activeSheet.imageType === 'svg-markup' ? (
                      <div
                        className="w-[820px] max-w-none bg-white pointer-events-none"
                        dangerouslySetInnerHTML={{ __html: activeSheet.source }}
                      />
                    ) : (
                      <img
                        src={activeSheet.source}
                        alt={activeSheet.title}
                        className="max-h-[520px] w-auto max-w-none bg-white pointer-events-none"
                        referrerPolicy="no-referrer"
                        draggable={false}
                      />
                    )}

                    {/* Interactive Pin Markers */}
                    {sheetPins.map((pin, index) => {
                      const style = PIN_STYLES[pin.category];
                      const isSelected = pin.id === selectedPinId;
                      return (
                        <button
                          key={pin.id}
                          data-pin-marker="true"
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setSelectedPinId(pin.id);
                          }}
                          style={{
                            left: `${pin.xPercent}%`,
                            top: `${pin.yPercent}%`,
                          }}
                          title={`${style.label}: ${pin.title}`}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-mono font-bold text-white shadow-md transition-transform hover:scale-110 ${
                            style.bg
                          } ${style.border} ${
                            isSelected ? 'ring-4 ring-slate-900/35 scale-125 z-20' : 'z-10'
                          }`}
                        >
                          {index + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600 print:hidden">
                <span>
                  Drag background to pan · Scroll wheel or +/- to zoom · Click anywhere on plan to drop a pin
                </span>
                <div className="flex items-center gap-4 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-full bg-red-600" /> Punch Item
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-full bg-blue-600" /> RFI
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-full bg-amber-500" /> Safety Note
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Pin Inspector & Sheet Pin List */}
            <div className="lg:col-span-4 space-y-4">
              {selectedPin ? (
                <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <div className={`text-xs font-bold ${PIN_STYLES[selectedPin.category].text}`}>
                        {PIN_STYLES[selectedPin.category].label} · Pin ({selectedPin.xPercent}%, {selectedPin.yPercent}%)
                      </div>
                      <h3 className="mt-1 text-base font-bold text-slate-900">
                        {selectedPin.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPinId(null)}
                      className="text-slate-400 hover:text-slate-900 print:hidden"
                      aria-label="Close pin inspector"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700">
                    {selectedPin.description || 'No description provided.'}
                  </p>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500">Assignee</span>
                      <div className="mt-0.5 font-semibold text-slate-900">
                        {selectedPin.assignee || 'Unassigned'}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Due Date</span>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {selectedPin.dueDate || '—'}
                      </div>
                    </div>
                  </div>

                  <div className="print:hidden">
                    <label className="block text-xs font-semibold text-slate-600">Status</label>
                    <div className="mt-1.5 flex gap-1.5">
                      {(['Open', 'In Review', 'Resolved'] as PinStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleUpdateSelectedPin({ status: st })}
                          className={`min-h-[36px] flex-1 rounded border px-2 py-1 text-xs font-semibold transition-colors ${
                            selectedPin.status === st
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Photo Attachment & Canvas Markup inside Blueprint Pin */}
                  <div className="border-t border-slate-200 pt-4">
                    <PhotoGallerySection
                      photos={selectedPin.photos}
                      compact
                      title="Pin Photos & Defect Markup"
                      onChange={(nextPhotos) => handleUpdateSelectedPin({ photos: nextPhotos })}
                    />
                  </div>

                  <div className="flex justify-end border-t border-slate-200 pt-3 print:hidden">
                    <button
                      type="button"
                      onClick={() => handleDeletePin(selectedPin.id)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Pin
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">
                  Select any pin on the 2D plan to inspect details, update status, or attach &amp; mark up defect photos.
                </div>
              )}

              {/* Sheet Pins List */}
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-slate-900">
                  Pins on {activeSheet.sheetNumber} ({sheetPins.length})
                </h3>
                {sheetPins.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No pins match this filter. Click anywhere on the drawing to drop a new pin.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {sheetPins.map((pin, idx) => (
                      <li key={pin.id} className="py-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedPinId(pin.id)}
                          className={`flex w-full items-start justify-between gap-2 rounded p-1.5 text-left transition-colors ${
                            selectedPinId === pin.id ? 'bg-amber-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-mono font-bold text-white ${
                                PIN_STYLES[pin.category].bg
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-slate-900">
                                {pin.title}
                              </div>
                              <div className="text-xs text-slate-500">
                                {PIN_STYLES[pin.category].label} · {pin.status}
                                {pin.photos.length > 0 ? ` · ${pin.photos.length} photo${pin.photos.length > 1 ? 's' : ''}` : ''}
                              </div>
                            </div>
                          </div>
                          {pin.status === 'Resolved' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          ) : pin.category === 'safety' ? (
                            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                          ) : pin.category === 'rfi' ? (
                            <HelpCircle className="h-4 w-4 shrink-0 text-blue-600" />
                          ) : (
                            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Drop Pin Modal */}
      {draftCoords && activeSheet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreatePin}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Add Pin on {activeSheet.sheetNumber}
                </h3>
                <p className="font-mono text-xs text-slate-500 tabular-nums">
                  Coordinates: {draftCoords.xPercent}%, {draftCoords.yPercent}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDraftCoords(null)}
                className="text-slate-400 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Pin Type</label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(['punch', 'rfi', 'safety'] as PinCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPinForm({ ...pinForm, category: cat })}
                    className={`min-h-[42px] rounded-md border px-3 py-2 text-xs font-bold transition-colors ${
                      pinForm.category === cat
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {PIN_STYLES[cat].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Title *</label>
              <input
                required
                type="text"
                value={pinForm.title}
                onChange={(e) => setPinForm({ ...pinForm, title: e.target.value })}
                placeholder="e.g., Honeycombing at Lift Core Header"
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Description</label>
              <textarea
                rows={3}
                value={pinForm.description}
                onChange={(e) => setPinForm({ ...pinForm, description: e.target.value })}
                placeholder="Field observation or remedial instruction..."
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Assignee / Trade</label>
                <input
                  type="text"
                  value={pinForm.assignee}
                  onChange={(e) => setPinForm({ ...pinForm, assignee: e.target.value })}
                  placeholder="Subcontractor or engineer"
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Due Date</label>
                <input
                  type="date"
                  value={pinForm.dueDate}
                  onChange={(e) => setPinForm({ ...pinForm, dueDate: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <PhotoGallerySection
                photos={pinForm.photos}
                compact
                title="Attach & Mark Up Field Photo"
                onChange={(nextPhotos) => setPinForm({ ...pinForm, photos: nextPhotos })}
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setDraftCoords(null)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Drop Pin on Plan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Upload Drawing Modal */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveSheet}
            className="w-full max-w-lg rounded-lg border border-slate-300 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Import 2D Blueprint Sheet</h3>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="text-slate-400 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div
              onClick={() => drawingFileRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center hover:border-amber-500"
            >
              <Upload className="h-7 w-7 text-amber-600" />
              <div className="mt-2 text-sm font-semibold text-slate-900">
                {uploadForm.fileName ? `Selected: ${uploadForm.fileName}` : 'Choose .PNG, .JPG, or .SVG Blueprint'}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                2D floor plans, site layouts, or MEP schematics
              </div>
              <input
                ref={drawingFileRef}
                type="file"
                accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
                onChange={handleDrawingFileSelect}
                className="hidden"
              />
            </div>

            {uploadError && (
              <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {uploadError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Sheet Number *</label>
                <input
                  required
                  type="text"
                  value={uploadForm.sheetNumber}
                  onChange={(e) => setUploadForm({ ...uploadForm, sheetNumber: e.target.value })}
                  placeholder="e.g., A-201"
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Revision</label>
                <input
                  type="text"
                  value={uploadForm.revision}
                  onChange={(e) => setUploadForm({ ...uploadForm, revision: e.target.value })}
                  placeholder="Rev 01"
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Sheet Title *</label>
              <input
                required
                type="text"
                value={uploadForm.title}
                onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                placeholder="e.g., Level 2 Partition & Door Schedule"
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Discipline</label>
              <select
                value={uploadForm.discipline}
                onChange={(e) =>
                  setUploadForm({
                    ...uploadForm,
                    discipline: e.target.value as BlueprintSheet['discipline'],
                  })
                }
                className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              >
                <option value="Architectural">Architectural</option>
                <option value="Structural">Structural</option>
                <option value="MEP">MEP</option>
                <option value="Civil">Civil</option>
                <option value="Site Plan">Site Plan</option>
              </select>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Add Drawing Sheet
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
