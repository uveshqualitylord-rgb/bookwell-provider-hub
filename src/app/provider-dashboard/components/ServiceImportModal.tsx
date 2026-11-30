'use client';

import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Loader2, UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import Modal from '@/components/ui/Modal';
import { useStore } from '@/lib/mockStore';

export interface ImportRow {
  title: string;
  category: string;
  price: number;
  durationMin: number;
  description: string;
}

interface ParsedRow {
  line: number;
  values: ImportRow;
  errors: string[];
}

interface ServiceImportModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (rows: ImportRow[]) => void | Promise<void>;
}

const HEADERS = ['title', 'category', 'price', 'duration_min', 'description'];
const MAX_ROWS = 200;

function normKey(k: string): string {
  return k.toLowerCase().replace(/[^a-z]/g, '');
}

function pick(row: Record<string, unknown>, aliases: string[]): unknown {
  for (const key of Object.keys(row)) {
    if (aliases.includes(normKey(key))) return row[key];
  }
  return '';
}

export default function ServiceImportModal({ open, onClose, onImport }: ServiceImportModalProps) {
  const { categories } = useStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileError, setFileError] = useState('');
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setFileName('');
    setRows([]);
    setFileError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const validRows = rows.filter((r) => r.errors.length === 0);
  const invalidCount = rows.length - validRows.length;

  const downloadTemplate = (type: 'csv' | 'xlsx') => {
    const sample = [
      HEADERS,
      [
        'Deep Tissue Massage — 60 min',
        categories[0] ?? 'Massage & Spa',
        80,
        60,
        'A focused 60 minute session targeting muscle tension. Bring comfortable clothing.',
      ],
    ];
    const ws = XLSX.utils.aoa_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Services');
    XLSX.writeFile(wb, `services-template.${type}`, { bookType: type });
  };

  const handleFile = async (file: File) => {
    setFileError('');
    setRows([]);
    setFileName(file.name);
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['csv', 'xlsx'].includes(ext)) {
      setFileError('Unsupported file type. Please upload a .csv or .xlsx file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFileError('File is too large. Maximum size is 2 MB.');
      return;
    }
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheetName = wb.SheetNames[0];
      const sheet = sheetName ? wb.Sheets[sheetName] : undefined;
      if (!sheet) {
        setFileError('The file has no sheets to read.');
        return;
      }
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
      if (json.length === 0) {
        setFileError('No rows found. Make sure the first row has column headers.');
        return;
      }
      if (json.length > MAX_ROWS) {
        setFileError(`Too many rows. Import up to ${MAX_ROWS} services at a time.`);
        return;
      }
      const catMap = new Map(categories.map((c) => [c.toLowerCase(), c]));
      const parsed: ParsedRow[] = json.map((r, i) => {
        const errors: string[] = [];
        const title = String(pick(r, ['title', 'servicetitle', 'name']) ?? '').trim();
        const catRaw = String(pick(r, ['category']) ?? '').trim();
        const price = Number(pick(r, ['price', 'priceusd']));
        const durationMin = Number(pick(r, ['durationmin', 'duration', 'durationminutes']));
        const description = String(pick(r, ['description', 'whatisincluded', 'included']) ?? '').trim();
        const category = catMap.get(catRaw.toLowerCase()) ?? '';

        if (title.length < 8) errors.push('Title needs at least 8 characters');
        if (!category) errors.push(catRaw ? `Unknown category “${catRaw}”` : 'Category is required');
        if (!Number.isFinite(price) || price < 5 || price > 1000) errors.push('Price must be 5–1000');
        if (!Number.isFinite(durationMin) || durationMin < 15 || durationMin > 480) errors.push('Duration must be 15–480 min');
        if (description.length < 30) errors.push('Description needs at least 30 characters');
        if (description.length > 600) errors.push('Description is over 600 characters');

        return {
          line: i + 2,
          values: { title, category, price, durationMin, description },
          errors,
        };
      });
      setRows(parsed);
    } catch {
      setFileError('Could not read this file. Check that it is a valid CSV or Excel (.xlsx) file.');
    }
  };

  const submit = async () => {
    if (validRows.length === 0) return;
    setBusy(true);
    try {
      await onImport(validRows.map((r) => r.values));
      reset();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Import services from a file"
      description="Upload a CSV or Excel (.xlsx) file to add several services at once."
      widthClass="max-w-2xl"
      footer={
        <>
          <button
            onClick={close}
            disabled={busy}
            className="rounded-lg border border-input px-4 py-2 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || validRows.length === 0}
            className="flex min-w-[170px] items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Importing…
              </>
            ) : (
              `Import ${validRows.length} service${validRows.length === 1 ? '' : 's'}`
            )}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          <p className="font-semibold text-card-foreground">Required columns</p>
          <p className="mt-1">
            <span className="font-mono">title, category, price, duration_min, description</span>
          </p>
          <p className="mt-1">
            Categories must match one of: {categories.length ? categories.join(', ') : 'your platform categories'}.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadTemplate('csv')}
              className="flex items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              <Download size={13} /> CSV template
            </button>
            <button
              type="button"
              onClick={() => downloadTemplate('xlsx')}
              className="flex items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              <Download size={13} /> Excel template
            </button>
          </div>
        </div>

        <label
          htmlFor="svc-import-file"
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input bg-background px-4 py-8 text-center transition-colors hover:bg-muted/50"
        >
          <UploadCloud size={28} className="text-muted-foreground" />
          <span className="text-sm font-semibold text-card-foreground">
            {fileName ? fileName : 'Choose a .csv or .xlsx file'}
          </span>
          <span className="text-xs text-muted-foreground">Up to {MAX_ROWS} services, max 2 MB</span>
          <input
            id="svc-import-file"
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
        </label>

        {fileError && (
          <p className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
            <AlertCircle size={16} className="mt-0.5 shrink-0" /> {fileError}
          </p>
        )}

        {rows.length > 0 && (
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-3 text-sm">
              <span className="flex items-center gap-1.5 font-semibold text-card-foreground">
                <FileSpreadsheet size={15} /> {rows.length} row{rows.length === 1 ? '' : 's'} found
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <CheckCircle2 size={13} /> {validRows.length} ready
              </span>
              {invalidCount > 0 && (
                <span className="flex items-center gap-1 text-xs font-semibold text-destructive">
                  <AlertCircle size={13} /> {invalidCount} with errors (skipped)
                </span>
              )}
            </div>
            <ul className="max-h-64 space-y-1.5 overflow-y-auto rounded-xl border border-border bg-background p-2">
              {rows.map((r) => (
                <li
                  key={`row-${r.line}`}
                  className={`rounded-lg px-3 py-2 text-xs ${
                    r.errors.length ? 'bg-destructive/5' : 'bg-muted/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate font-semibold text-card-foreground">
                      Row {r.line}: {r.values.title || '(no title)'}
                    </span>
                    {r.errors.length === 0 && (
                      <span className="shrink-0 tabular text-muted-foreground">
                        {r.values.category} · ${r.values.price} · {r.values.durationMin} min
                      </span>
                    )}
                  </div>
                  {r.errors.length > 0 && (
                    <p className="mt-1 font-medium text-destructive">{r.errors.join(' · ')}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}
