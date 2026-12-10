import React, { useCallback, useRef, useState } from 'react';
import { Check, Copy, Download, RefreshCw, Upload } from 'lucide-react';
import { parseUploadedFile } from './lib/profiler';
import type {
  FullAnalysisExport,
  GeminiAnalysisReport,
  ParsedDatasetResult,
} from './types/analysis';
import { UploadDropzone } from './components/UploadDropzone';
import { ColumnProfileTable } from './components/ColumnProfileTable';
import { CorrelationSection } from './components/CorrelationSection';
import { GeminiReportSection } from './components/GeminiReportSection';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function App() {
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [parsedDataset, setParsedDataset] = useState<ParsedDatasetResult | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [geminiReport, setGeminiReport] = useState<GeminiAnalysisReport | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  const headerFileInputRef = useRef<HTMLInputElement | null>(null);
  const activeRequestIdRef = useRef(0);

  const runGeminiAnalysis = useCallback(async (dataset: ParsedDatasetResult) => {
    const requestId = ++activeRequestIdRef.current;
    setIsAnalyzing(true);
    setAnalysisError(null);
    setGeminiReport(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: dataset.profile,
          sampleRows: dataset.sampleRows,
        }),
      });

      const data = (await response.json()) as {
        analysis?: GeminiAnalysisReport;
        error?: string;
      };

      if (requestId !== activeRequestIdRef.current) return;

      if (!response.ok || !data.analysis) {
        throw new Error(data.error || `Server responded with status ${response.status}`);
      }

      setGeminiReport(data.analysis);
    } catch (err) {
      if (requestId !== activeRequestIdRef.current) return;
      const message =
        err instanceof Error ? err.message : 'Failed to analyze dataset with Gemini API.';
      setAnalysisError(message);
    } finally {
      if (requestId === activeRequestIdRef.current) {
        setIsAnalyzing(false);
      }
    }
  }, []);

  const handleFileSelected = useCallback(
    async (file: File, sheetName?: string) => {
      setIsParsing(true);
      setParseError(null);
      setCurrentFile(file);

      try {
        const result = await parseUploadedFile(file, sheetName);
        setParsedDataset(result);
        setIsParsing(false);
        await runGeminiAnalysis(result);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to parse the selected file.';
        setParseError(message);
        setIsParsing(false);
      }
    },
    [runGeminiAnalysis]
  );

  const handleSheetChange = (sheetName: string) => {
    if (!currentFile) return;
    void handleFileSelected(currentFile, sheetName);
  };

  const buildExportPayload = useCallback((): FullAnalysisExport | null => {
    if (!parsedDataset) return null;
    return {
      generatedAt: new Date().toISOString(),
      datasetProfile: parsedDataset.profile,
      sampleRows: parsedDataset.sampleRows,
      geminiAnalysis: geminiReport ?? {
        datasetSummary: {
          inferredDomain: 'Pending',
          executiveOverview: 'Gemini analysis not yet completed.',
          modelingReadiness: 'Pending',
        },
        dataQualityIssues: [],
        preprocessingSteps: [],
        analyticalObjectives: [],
        statisticalTechniques: [],
        businessApplications: [],
        expectedOutcomes: [],
        limitations: [],
      },
    };
  }, [parsedDataset, geminiReport]);

  const handleDownloadJson = () => {
    const payload = buildExportPayload();
    if (!payload) return;

    const baseName =
      parsedDataset?.profile.fileName.replace(/\.[^/.]+$/, '') || 'dataset';
    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${baseName}_analysis_report.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    const payload = buildExportPayload();
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const profile = parsedDataset?.profile ?? null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <input
        ref={headerFileInputRef}
        type="file"
        accept=".csv,.tsv,.txt,.xlsx,.xls,.xlsm,.ods"
        className="hidden"
        onChange={(e) => {
          const files = e.target.files;
          if (files && files.length > 0) {
            void handleFileSelected(files[0]);
          }
          e.target.value = '';
        }}
      />

      {/* Top Bar: Strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-line wordmark */}
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            SchemaPulse
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#profile"
              className={`transition-colors whitespace-nowrap shrink-0 ${
                profile ? 'hover:text-slate-900 hover:underline underline-offset-4' : 'text-slate-400 pointer-events-none'
              }`}
            >
              Profile
            </a>
            <a
              href="#correlations"
              className={`transition-colors whitespace-nowrap shrink-0 ${
                profile ? 'hover:text-slate-900 hover:underline underline-offset-4' : 'text-slate-400 pointer-events-none'
              }`}
            >
              Correlations
            </a>
            <a
              href="#quality-prep"
              className={`transition-colors whitespace-nowrap shrink-0 ${
                profile ? 'hover:text-slate-900 hover:underline underline-offset-4' : 'text-slate-400 pointer-events-none'
              }`}
            >
              Quality &amp; Prep
            </a>
            <a
              href="#ml-objectives"
              className={`transition-colors whitespace-nowrap shrink-0 ${
                profile ? 'hover:text-slate-900 hover:underline underline-offset-4' : 'text-slate-400 pointer-events-none'
              }`}
            >
              ML Objectives
            </a>
            <a
              href="#limitations"
              className={`transition-colors whitespace-nowrap shrink-0 ${
                profile ? 'hover:text-slate-900 hover:underline underline-offset-4' : 'text-slate-400 pointer-events-none'
              }`}
            >
              Limitations
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {profile ? (
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download JSON
              </button>
            ) : (
              <button
                type="button"
                onClick={() => headerFileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Dataset
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 mx-auto w-full max-w-[1320px] px-6 py-8">
        {!parsedDataset ? (
          <UploadDropzone
            onFileSelected={(file) => void handleFileSelected(file)}
            isParsing={isParsing}
            parseError={parseError}
          />
        ) : (
          <div className="space-y-12">
            {/* Workspace Control Strip & Dataset Metadata */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{parsedDataset.profile.fileFormat}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatBytes(parsedDataset.profile.fileSizeBytes)}</span>
                  {parsedDataset.profile.sheetName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Sheet: {parsedDataset.profile.sheetName}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {parsedDataset.profile.rowCount.toLocaleString()} rows
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {parsedDataset.profile.columnCount} columns
                  </span>
                </div>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                  {parsedDataset.profile.fileName}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {parsedDataset.profile.availableSheets.length > 1 && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                    <span>Sheet:</span>
                    <select
                      value={parsedDataset.profile.sheetName ?? ''}
                      onChange={(e) => handleSheetChange(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      {parsedDataset.profile.availableSheets.map((sheet) => (
                        <option key={sheet} value={sheet}>
                          {sheet}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <button
                  type="button"
                  onClick={() => headerFileInputRef.current?.click()}
                  disabled={isParsing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload New File
                </button>

                <button
                  type="button"
                  onClick={() => void runGeminiAnalysis(parsedDataset)}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                  Re-run Gemini Analysis
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyJson()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedJson ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied JSON
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy JSON
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download JSON
                </button>
              </div>
            </div>

            {parseError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {parseError}
              </div>
            )}

            {/* 4-Column Dataset Overview Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 rounded-lg border border-slate-200 bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500">Total Rows</p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-slate-900">
                  {parsedDataset.profile.rowCount.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {parsedDataset.profile.totalCells.toLocaleString()} total cells
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500">Profiled Columns</p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-slate-900">
                  {parsedDataset.profile.columnCount}
                </p>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {
                    parsedDataset.profile.columns.filter(
                      (c) => c.inferredType === 'numeric'
                    ).length
                  }{' '}
                  numeric ·{' '}
                  {
                    parsedDataset.profile.columns.filter(
                      (c) => c.inferredType === 'categorical'
                    ).length
                  }{' '}
                  categorical
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500">Missing Cells</p>
                <p
                  className={`mt-1 font-mono tabular-nums text-2xl font-semibold ${
                    parsedDataset.profile.overallMissingPct > 10
                      ? 'text-red-700'
                      : parsedDataset.profile.overallMissingPct > 0
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {parsedDataset.profile.overallMissingPct}%
                </p>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {parsedDataset.profile.totalMissingCells.toLocaleString()} null / blank cells
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500">Exact Duplicate Rows</p>
                <p
                  className={`mt-1 font-mono tabular-nums text-2xl font-semibold ${
                    parsedDataset.profile.duplicateRowCount > 0
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {parsedDataset.profile.duplicateRowCount.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {parsedDataset.profile.duplicateRowPct}% of dataset rows
                </p>
              </div>
            </div>

            {/* 5 Sample Rows Preview Table */}
            <section>
              <div className="mb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  Sample Rows Sent to Gemini ({parsedDataset.sampleRows.length} rows)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Transmitted alongside the full column statistical profile to ground domain inference and preprocessing advice.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                        <th className="py-2 pl-4 pr-2 font-mono text-slate-400 w-10">#</th>
                        {parsedDataset.headers.map((header) => (
                          <th
                            key={header}
                            className="py-2 px-3 font-mono whitespace-nowrap"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {parsedDataset.sampleRows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2 pl-4 pr-2 font-mono tabular-nums text-slate-400">
                            {idx + 1}
                          </td>
                          {parsedDataset.headers.map((header) => {
                            const val = row[header];
                            return (
                              <td
                                key={header}
                                className="py-2 px-3 font-mono text-slate-800 whitespace-nowrap max-w-[220px] truncate"
                                title={val === null ? 'null' : String(val)}
                              >
                                {val === null ? (
                                  <span className="text-slate-400 italic">null</span>
                                ) : (
                                  String(val)
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Browser Profile Sections */}
            <ColumnProfileTable
              columns={parsedDataset.profile.columns}
              rowCount={parsedDataset.profile.rowCount}
            />

            <CorrelationSection
              matrix={parsedDataset.profile.correlationMatrix}
              topPairs={parsedDataset.profile.topCorrelations}
            />

            {/* Gemini API Analysis Sections */}
            <GeminiReportSection
              report={geminiReport}
              isLoading={isAnalyzing}
              error={analysisError}
              onRetry={() => void runGeminiAnalysis(parsedDataset)}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-16">
        <div className="mx-auto flex max-w-[1320px] flex-col sm:flex-row items-center justify-between gap-2 px-6 py-4 text-xs text-slate-500">
          <span>SchemaPulse · In-browser statistical profiling &amp; ML strategy synthesis</span>
          {profile && (
            <button
              type="button"
              onClick={handleDownloadJson}
              className="font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-2"
            >
              Export complete report as JSON
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
