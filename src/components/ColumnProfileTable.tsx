import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search, ArrowUpDown } from 'lucide-react';
import type { ColumnInferredType, ColumnProfile } from '../types/analysis';

interface ColumnProfileTableProps {
  columns: ColumnProfile[];
  rowCount: number;
}

type TypeFilter = 'all' | ColumnInferredType;
type SortKey = 'index' | 'name' | 'inferredType' | 'missingPct' | 'uniqueCount' | 'outlierCount';

function formatNumber(val: number | undefined | null): string {
  if (val === undefined || val === null || !Number.isFinite(val)) return '—';
  if (Math.abs(val) >= 10000 || (Math.abs(val) > 0 && Math.abs(val) < 0.001)) {
    return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return val.toLocaleString(undefined, { maximumFractionDigits: 3 });
}

const TYPE_LABELS: Record<ColumnInferredType, string> = {
  numeric: 'Numeric',
  categorical: 'Categorical',
  boolean: 'Boolean',
  datetime: 'Datetime',
  text: 'Free Text',
  identifier: 'Identifier',
};

export const ColumnProfileTable: React.FC<ColumnProfileTableProps> = ({
  columns,
  rowCount,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('index');
  const [sortAsc, setSortAsc] = useState(true);
  const [expandedCols, setExpandedCols] = useState<Set<string>>(new Set());

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { all: columns.length };
    for (const c of columns) {
      counts[c.inferredType] = (counts[c.inferredType] || 0) + 1;
    }
    return counts;
  }, [columns]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = columns.filter((col) => {
      if (typeFilter !== 'all' && col.inferredType !== typeFilter) return false;
      if (q && !col.name.toLowerCase().includes(q)) return false;
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'index') cmp = a.index - b.index;
      else if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'inferredType') cmp = a.inferredType.localeCompare(b.inferredType);
      else if (sortKey === 'missingPct') cmp = a.missingPct - b.missingPct;
      else if (sortKey === 'uniqueCount') cmp = a.uniqueCount - b.uniqueCount;
      else if (sortKey === 'outlierCount') {
        const oa = a.numericStats?.outlierCount ?? -1;
        const ob = b.numericStats?.outlierCount ?? -1;
        cmp = oa - ob;
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [columns, searchQuery, typeFilter, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(key === 'index' || key === 'name' || key === 'inferredType');
    }
  };

  const toggleExpand = (colName: string) => {
    setExpandedCols((prev) => {
      const next = new Set(prev);
      if (next.has(colName)) next.delete(colName);
      else next.add(colName);
      return next;
    });
  };

  const filterCandidates: { key: TypeFilter; label: string }[] = [
    { key: 'all', label: `All (${typeCounts.all || 0})` },
    { key: 'numeric', label: `Numeric (${typeCounts.numeric || 0})` },
    { key: 'categorical', label: `Categorical (${typeCounts.categorical || 0})` },
    { key: 'datetime', label: `Datetime (${typeCounts.datetime || 0})` },
    { key: 'boolean', label: `Boolean (${typeCounts.boolean || 0})` },
    { key: 'identifier', label: `Identifier (${typeCounts.identifier || 0})` },
    { key: 'text', label: `Text (${typeCounts.text || 0})` },
  ];
  const filterButtons = filterCandidates.filter(
    (item) => item.key === 'all' || (typeCounts[item.key] || 0) > 0
  );

  return (
    <section id="profile" className="scroll-mt-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            01. Column Statistical Profile
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Inferred schema, missingness, cardinality, central tendency, dispersion, and Tukey 1.5×IQR outliers across {rowCount.toLocaleString()} rows. Click any row to inspect quartiles and top values.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter columns..."
              aria-label="Filter columns by name"
              className="w-48 sm:w-56 rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit max-w-full overflow-x-auto">
        {filterButtons.map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => setTypeFilter(btn.key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              typeFilter === btn.key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                <th className="py-2.5 pl-4 pr-2 w-8" aria-label="Expand row" />
                <th className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Column
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => handleSort('inferredType')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Type
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('missingPct')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Missing
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('uniqueCount')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Unique
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Mean / Median</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Std Dev</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Min / Max</th>
                <th className="py-2.5 pl-3 pr-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('outlierCount')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    IQR Outliers
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-sm text-slate-500">
                    No columns match your current filter.
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((col) => {
                  const isExpanded = expandedCols.has(col.name);
                  const ns = col.numericStats;
                  const ds = col.datetimeStats;
                  const missingHigh = col.missingPct >= 20;
                  const missingMod = col.missingPct > 0 && col.missingPct < 20;
                  const hasOutliers = ns !== null && ns.outlierCount > 0;

                  return (
                    <React.Fragment key={col.name}>
                      <tr
                        onClick={() => toggleExpand(col.name)}
                        className="cursor-pointer hover:bg-slate-50 transition-colors"
                      >
                        <td className="py-2.5 pl-4 pr-2 text-slate-400">
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5 text-slate-600" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                          {col.name}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          {TYPE_LABELS[col.inferredType]}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                            missingHigh
                              ? 'text-red-700 font-medium'
                              : missingMod
                              ? 'text-amber-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {col.missingCount.toLocaleString()} ({col.missingPct}%)
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {col.uniqueCount.toLocaleString()} ({col.uniquenessPct}%)
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {ns
                            ? `${formatNumber(ns.mean)} / ${formatNumber(ns.median)}`
                            : ds
                            ? `${ds.spanDays}d span`
                            : col.topValues[0]
                            ? `Mode: ${col.topValues[0].value.slice(0, 18)}`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {ns ? formatNumber(ns.stdDev) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {ns
                            ? `${formatNumber(ns.min)} – ${formatNumber(ns.max)}`
                            : ds
                            ? `${ds.minDate} – ${ds.maxDate}`
                            : col.textStats
                            ? `${col.textStats.minLength}–${col.textStats.maxLength} chars`
                            : '—'}
                        </td>
                        <td
                          className={`py-2.5 pl-3 pr-4 text-right font-mono tabular-nums whitespace-nowrap ${
                            hasOutliers ? 'text-amber-700 font-medium' : 'text-slate-500'
                          }`}
                        >
                          {ns
                            ? `${ns.outlierCount.toLocaleString()} (${ns.outlierPct}%)`
                            : '—'}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={9} className="px-6 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
                              {ns ? (
                                <div>
                                  <p className="font-semibold text-slate-800 mb-2">
                                    Distribution & Outlier Fences
                                  </p>
                                  <dl className="grid grid-cols-2 gap-y-1.5 gap-x-4 font-mono tabular-nums text-slate-600">
                                    <dt className="text-slate-500">Q1 (25th):</dt>
                                    <dd className="text-right text-slate-900">{formatNumber(ns.q1)}</dd>
                                    <dt className="text-slate-500">Q3 (75th):</dt>
                                    <dd className="text-right text-slate-900">{formatNumber(ns.q3)}</dd>
                                    <dt className="text-slate-500">IQR:</dt>
                                    <dd className="text-right text-slate-900">{formatNumber(ns.iqr)}</dd>
                                    <dt className="text-slate-500">Skewness:</dt>
                                    <dd className="text-right text-slate-900">
                                      {ns.skewness !== null ? ns.skewness : '—'}
                                    </dd>
                                    <dt className="text-slate-500">Zeros / Negatives:</dt>
                                    <dd className="text-right text-slate-900">
                                      {ns.zerosCount} / {ns.negativesCount}
                                    </dd>
                                    <dt className="text-slate-500">Tukey Fences:</dt>
                                    <dd className="text-right text-slate-900">
                                      [{formatNumber(ns.lowerFence)}, {formatNumber(ns.upperFence)}]
                                    </dd>
                                  </dl>
                                  {ns.sampleOutliers.length > 0 && (
                                    <p className="mt-2 text-amber-800 font-mono tabular-nums">
                                      Sample outliers: {ns.sampleOutliers.join(', ')}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <div>
                                  <p className="font-semibold text-slate-800 mb-2">
                                    Schema & Length Metrics
                                  </p>
                                  <dl className="grid grid-cols-2 gap-y-1.5 gap-x-4 font-mono tabular-nums text-slate-600">
                                    <dt className="text-slate-500">Non-null count:</dt>
                                    <dd className="text-right text-slate-900">
                                      {col.nonNullCount.toLocaleString()}
                                    </dd>
                                    <dt className="text-slate-500">Uniqueness:</dt>
                                    <dd className="text-right text-slate-900">{col.uniquenessPct}%</dd>
                                    {col.textStats && (
                                      <>
                                        <dt className="text-slate-500">Avg length:</dt>
                                        <dd className="text-right text-slate-900">
                                          {col.textStats.avgLength} chars
                                        </dd>
                                        <dt className="text-slate-500">Length range:</dt>
                                        <dd className="text-right text-slate-900">
                                          {col.textStats.minLength}–{col.textStats.maxLength}
                                        </dd>
                                      </>
                                    )}
                                    {ds && (
                                      <>
                                        <dt className="text-slate-500">Earliest:</dt>
                                        <dd className="text-right text-slate-900">{ds.minDate}</dd>
                                        <dt className="text-slate-500">Latest:</dt>
                                        <dd className="text-right text-slate-900">{ds.maxDate}</dd>
                                      </>
                                    )}
                                  </dl>
                                </div>
                              )}

                              <div>
                                <p className="font-semibold text-slate-800 mb-2">
                                  Top Frequent Values
                                </p>
                                {col.topValues.length === 0 ? (
                                  <p className="text-slate-500">No non-null values.</p>
                                ) : (
                                  <ul className="space-y-1.5">
                                    {col.topValues.map((tv) => (
                                      <li
                                        key={tv.value}
                                        className="flex items-center justify-between gap-3 text-slate-700"
                                      >
                                        <span className="truncate font-mono text-slate-800">
                                          {tv.value}
                                        </span>
                                        <span className="font-mono tabular-nums text-slate-500 shrink-0">
                                          {tv.count.toLocaleString()} ({tv.pct}%)
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>

                              <div>
                                <p className="font-semibold text-slate-800 mb-2">
                                  Representative Samples
                                </p>
                                <p className="font-mono text-slate-600 leading-relaxed break-words">
                                  {col.sampleValues.length > 0
                                    ? col.sampleValues.join(' · ')
                                    : 'No sample values available'}
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
