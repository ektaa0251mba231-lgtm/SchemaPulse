import React, { useState } from 'react';
import type { CorrelationMatrix, CorrelationPair } from '../types/analysis';

interface CorrelationSectionProps {
  matrix: CorrelationMatrix;
  topPairs: CorrelationPair[];
}

function getCellBackground(r: number | null): string {
  if (r === null) return 'bg-slate-50 text-slate-400';
  const abs = Math.abs(r);
  if (r === 1) return 'bg-slate-100 text-slate-500';
  if (r > 0) {
    if (abs >= 0.7) return 'bg-blue-100 text-blue-950 font-medium';
    if (abs >= 0.4) return 'bg-blue-50 text-blue-900';
    return 'bg-white text-slate-600';
  } else {
    if (abs >= 0.7) return 'bg-red-100 text-red-950 font-medium';
    if (abs >= 0.4) return 'bg-red-50 text-red-900';
    return 'bg-white text-slate-600';
  }
}

const STRENGTH_LABEL: Record<CorrelationPair['strength'], string> = {
  very_strong: 'Very Strong',
  strong: 'Strong',
  moderate: 'Moderate',
  weak: 'Weak',
};

export const CorrelationSection: React.FC<CorrelationSectionProps> = ({
  matrix,
  topPairs,
}) => {
  const [viewMode, setViewMode] = useState<'pairs' | 'matrix'>(
    topPairs.length > 0 ? 'pairs' : 'matrix'
  );

  const hasNumericPairs = matrix.columns.length >= 2;

  return (
    <section id="correlations" className="scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            02. Pairwise Numeric Correlations
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Pearson correlation coefficients (r) computed across pairwise-complete observations for numeric columns.
          </p>
        </div>

        {hasNumericPairs && (
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('pairs')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'pairs'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Notable Pairs ({topPairs.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'matrix'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Matrix ({matrix.columns.length}×{matrix.columns.length})
            </button>
          </div>
        )}
      </div>

      {!hasNumericPairs ? (
        <div className="rounded-lg border border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
          Fewer than two non-constant numeric columns were detected, so pairwise Pearson correlations cannot be computed.
        </div>
      ) : viewMode === 'pairs' ? (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          {topPairs.length === 0 ? (
            <div className="px-6 py-8 text-center text-sm text-slate-500">
              No numeric column pairs exhibited |r| ≥ 0.25. Switch to the full Matrix view to inspect weak linear relationships.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                    <th className="py-2.5 pl-4 pr-3">Column A</th>
                    <th className="py-2.5 px-3">Column B</th>
                    <th className="py-2.5 px-3 text-right">Pearson r</th>
                    <th className="py-2.5 px-3">Direction</th>
                    <th className="py-2.5 px-3">Strength</th>
                    <th className="py-2.5 pl-3 pr-4 text-right">Pairwise n</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {topPairs.map((pair) => (
                    <tr
                      key={`${pair.columnA}-${pair.columnB}`}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-2.5 pl-4 pr-3 font-medium text-slate-900 whitespace-nowrap">
                        {pair.columnA}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                        {pair.columnB}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          pair.pearsonR >= 0 ? 'text-blue-700' : 'text-red-700'
                        }`}
                      >
                        {pair.pearsonR > 0 ? `+${pair.pearsonR.toFixed(3)}` : pair.pearsonR.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 capitalize whitespace-nowrap">
                        {pair.direction}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {STRENGTH_LABEL[pair.strength]}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {pair.sampleSize.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-medium">
                  <th className="py-2.5 pl-4 pr-3 text-left sticky left-0 bg-slate-50 z-10 min-w-[140px]">
                    Feature
                  </th>
                  {matrix.columns.map((col) => (
                    <th
                      key={col}
                      className="py-2.5 px-2.5 text-right font-mono font-medium whitespace-nowrap max-w-[110px] truncate"
                      title={col}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {matrix.columns.map((rowCol, rIdx) => (
                  <tr key={rowCol} className="hover:bg-slate-50/50">
                    <td className="py-2 pl-4 pr-3 font-medium text-slate-900 sticky left-0 bg-white z-10 whitespace-nowrap border-r border-slate-200">
                      {rowCol}
                    </td>
                    {matrix.values[rIdx].map((val, cIdx) => (
                      <td
                        key={`${rowCol}-${matrix.columns[cIdx]}`}
                        className={`py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap border-l border-slate-100 ${getCellBackground(
                          val
                        )}`}
                      >
                        {val === null ? '—' : val.toFixed(2)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
