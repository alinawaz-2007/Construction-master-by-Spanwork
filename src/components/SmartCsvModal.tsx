import React, { useRef, useState } from 'react';
import { Upload, Download, FileSpreadsheet, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ParsedCsv, downloadTextFile, generateCsvText, parseCsvText } from '../utils/csv';

export interface CsvTemplateConfig {
  filename: string;
  headers: string[];
  sampleRows: (string | number)[][];
}

interface SmartCsvModalProps {
  open: boolean;
  title: string;
  description: string;
  template: CsvTemplateConfig;
  existingCount: number;
  onClose: () => void;
  onImport: (parsed: ParsedCsv, mode: 'append' | 'replace') => { importedCount: number; skippedCount: number; note?: string };
}

export const SmartCsvModal: React.FC<SmartCsvModalProps> = ({
  open,
  title,
  description,
  template,
  existingCount,
  onClose,
  onImport,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [parsed, setParsed] = useState<ParsedCsv | null>(null);
  const [mode, setMode] = useState<'append' | 'replace'>('append');
  const [error, setError] = useState<string>('');

  if (!open) return null;

  const handleDownloadTemplate = () => {
    const csvContent = generateCsvText(template.headers, template.sampleRows);
    downloadTextFile(template.filename, csvContent);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError('');
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseCsvText(text);
      if (result.headers.length === 0 || result.rows.length === 0) {
        setParsed(null);
        setError('CSV file has no data rows. Please check the headers and rows or download the sample template.');
        return;
      }
      setParsed(result);
    };
    reader.onerror = () => {
      setError('Unable to read the selected CSV file.');
    };
    reader.readAsText(file);
  };

  const handleConfirm = () => {
    if (!parsed || parsed.rows.length === 0) return;
    const outcome = onImport(parsed, mode);
    if (outcome.importedCount === 0) {
      setError('No valid rows matched the expected columns. Verify your column headers against the sample template.');
      return;
    }
    setParsed(null);
    setFileName('');
    setError('');
    onClose();
  };

  const handleResetAndClose = () => {
    setParsed(null);
    setFileName('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-lg border border-slate-300 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="csv-modal-title" className="text-lg font-bold text-slate-900">
              {title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">{description}</p>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close importer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Step 1: Template & File Picker */}
          <div className="flex flex-col gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-6 w-6 shrink-0 text-amber-600" />
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Expected Columns
                </div>
                <div className="text-xs font-mono text-slate-600">
                  {template.headers.join(', ')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-amber-600" />
              Download Sample CSV Template
            </button>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-slate-300 bg-white px-6 py-8 text-center transition-colors hover:border-amber-500 hover:bg-amber-50/30"
          >
            <Upload className="h-8 w-8 text-slate-500" />
            <div className="mt-2 text-sm font-semibold text-slate-900">
              {fileName ? `Selected: ${fileName}` : 'Click to select a .CSV file from your device'}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Supports quoted commas, UTF-8 text, and spreadsheet exports
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {parsed && parsed.rows.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="tabular-nums">
                    Parsed {parsed.rows.length} row{parsed.rows.length === 1 ? '' : 's'} across{' '}
                    {parsed.headers.length} columns
                  </span>
                </div>

                {/* Append vs Replace */}
                <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setMode('append')}
                    className={`min-h-[36px] rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      mode === 'append'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Append to Existing ({existingCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('replace')}
                    className={`min-h-[36px] rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      mode === 'replace'
                        ? 'bg-red-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Replace Current Data
                  </button>
                </div>
              </div>

              {/* Preview Table */}
              <div className="overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100 text-slate-700">
                      <th className="px-3 py-2 font-semibold">#</th>
                      {parsed.headers.map((header) => (
                        <th key={header} className="px-3 py-2 font-semibold whitespace-nowrap">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {parsed.rows.slice(0, 25).map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono text-slate-400 tabular-nums">{idx + 1}</td>
                        {parsed.headers.map((header) => (
                          <td
                            key={header}
                            className="max-w-[220px] truncate px-3 py-2 text-slate-800"
                            title={row[header]}
                          >
                            {row[header] || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parsed.rows.length > 25 && (
                  <div className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
                    Showing first 25 of {parsed.rows.length} rows.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={handleResetAndClose}
            className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!parsed || parsed.rows.length === 0}
            onClick={handleConfirm}
            className="min-h-[44px] rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {mode === 'replace' ? 'Replace & Import Rows' : 'Append & Import Rows'}
          </button>
        </div>
      </div>
    </div>
  );
};
