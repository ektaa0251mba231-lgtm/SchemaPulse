import React, { useRef, useState } from 'react';
import { FileSpreadsheet, Upload, AlertCircle, ArrowRight } from 'lucide-react';
import { SAMPLE_DATASETS, type SampleDatasetOption } from '../lib/sampleDatasets';

interface UploadDropzoneProps {
  onFileSelected: (file: File) => void;
  isParsing: boolean;
  parseError: string | null;
  compact?: boolean;
}

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({
  onFileSelected,
  isParsing,
  parseError,
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleSampleClick = (sample: SampleDatasetOption) => {
    const csvText = sample.buildCsv();
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const file = new File([blob], sample.fileName, { type: 'text/csv' });
    onFileSelected(file);
  };

  return (
    <div className={compact ? 'w-full' : 'mx-auto max-w-4xl py-10'}>
      {!compact && (
        <div className="mb-8">
          <p className="text-xs font-medium tracking-wide text-blue-600 mb-2">
            Browser Profiling · Automated ML Strategy
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 text-balance max-w-2xl">
            Profile tabular datasets and generate ranked ML architectures
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-2xl leading-relaxed">
            Upload a CSV or Excel workbook. Every column is profiled locally in your browser—types, missingness, quartiles, IQR outliers, duplicates, and Pearson correlations—before sending the statistical profile and 5 sample rows to Gemini for structured modeling strategy.
          </p>
        </div>
      )}

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-lg border border-dashed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
          compact ? 'p-5' : 'p-10'
        } ${
          isDragging
            ? 'border-blue-600 bg-blue-50/50'
            : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.tsv,.txt,.xlsx,.xls,.xlsm,.ods"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              {isParsing ? (
                <FileSpreadsheet className="h-5 w-5 animate-pulse text-blue-600" />
              ) : (
                <Upload className="h-5 w-5 text-slate-700" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {isParsing ? 'Parsing and profiling columns...' : 'Drop a CSV or Excel file here, or browse'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Supported formats: .csv, .tsv, .xlsx, .xls, .ods · Parsed strictly in-browser; only the profile and 5 sample rows are transmitted for analysis
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isParsing}
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            Choose File
          </button>
        </div>
      </div>

      {parseError && (
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
          <div>
            <p className="font-medium">Unable to parse dataset</p>
            <p className="mt-0.5 text-red-700">{parseError}</p>
          </div>
        </div>
      )}

      {!compact && (
        <div className="mt-8 border-t border-slate-200 pt-6">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Or evaluate immediately with a built-in benchmark dataset
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SAMPLE_DATASETS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                disabled={isParsing}
                onClick={() => handleSampleClick(sample)}
                className="group text-left rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-300 hover:bg-slate-50/70 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {sample.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 transition-colors shrink-0" />
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {sample.description}
                </p>
                <p className="mt-2 font-mono text-xs text-slate-400">
                  {sample.fileName}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
