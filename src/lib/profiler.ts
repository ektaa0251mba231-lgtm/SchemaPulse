import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  ColumnInferredType,
  ColumnProfile,
  CorrelationMatrix,
  CorrelationPair,
  DatasetProfile,
  DatetimeStats,
  NumericStats,
  ParsedDatasetResult,
  TextStats,
  TopValueItem,
} from '../types/analysis';

const MISSING_TOKENS = new Set(['', 'na', 'n/a', 'null', 'nan', 'none', 'undefined']);

function isMissing(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return !Number.isFinite(val);
  if (val instanceof Date) return Number.isNaN(val.getTime());
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    return MISSING_TOKENS.has(trimmed);
  }
  return false;
}

function parseNumericValue(val: unknown): number | null {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val === 'boolean') return null;
  if (val instanceof Date) return null;
  if (typeof val !== 'string') return null;

  const trimmed = val.trim();
  if (!trimmed) return null;

  // Handle accounting negatives like ($1,234.50)
  let working = trimmed;
  let negative = false;
  if (working.startsWith('(') && working.endsWith(')')) {
    negative = true;
    working = working.slice(1, -1).trim();
  }

  // Strip currency symbols, commas, spaces, trailing %
  const cleaned = working.replace(/[$€£¥,\s]/g, '').replace(/%$/, '');
  if (!cleaned || !/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return negative ? -Math.abs(num) : num;
}

function parseBooleanValue(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const low = val.trim().toLowerCase();
    if (low === 'true' || low === 'yes') return true;
    if (low === 'false' || low === 'no') return false;
  }
  return null;
}

function parseDateValue(val: unknown): number | null {
  if (val instanceof Date) {
    const t = val.getTime();
    return Number.isNaN(t) ? null : t;
  }
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  // Avoid treating plain numbers (e.g. "2024", "105") as dates
  if (/^[+-]?\d+(\.\d+)?$/.test(trimmed)) return null;
  // Require date-like separators or month names
  if (!/[-/:\sT]/.test(trimmed)) return null;
  if (trimmed.length < 6 || trimmed.length > 40) return null;

  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  // Sanity bounds: year 1900 to 2150
  if (parsed < -2208988800000 || parsed > 5680281600000) return null;
  return parsed;
}

function formatSampleValue(val: unknown): string | number | boolean | null {
  if (isMissing(val)) return null;
  if (val instanceof Date) {
    return val.toISOString().split('T')[0];
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }
  const str = String(val).trim();
  return str.length > 140 ? `${str.slice(0, 137)}...` : str;
}

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * p;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function roundNum(value: number, decimals = 4): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function computeNumericStats(values: number[]): NumericStats {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const min = sorted[0];
  const max = sorted[n - 1];

  let sum = 0;
  let zerosCount = 0;
  let negativesCount = 0;
  for (let i = 0; i < n; i++) {
    const v = sorted[i];
    sum += v;
    if (v === 0) zerosCount++;
    if (v < 0) negativesCount++;
  }
  const mean = sum / n;
  const median = quantile(sorted, 0.5);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;

  let sqDiffSum = 0;
  for (let i = 0; i < n; i++) {
    const diff = sorted[i] - mean;
    sqDiffSum += diff * diff;
  }
  const variance = n > 1 ? sqDiffSum / (n - 1) : 0;
  const stdDev = Math.sqrt(variance);

  let skewness: number | null = null;
  if (n >= 3 && stdDev > 0) {
    let cubedSum = 0;
    for (let i = 0; i < n; i++) {
      cubedSum += Math.pow((sorted[i] - mean) / stdDev, 3);
    }
    skewness = roundNum((n / ((n - 1) * (n - 2))) * cubedSum, 3);
  }

  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const outliers: number[] = [];
  if (iqr > 0) {
    for (let i = 0; i < n; i++) {
      if (sorted[i] < lowerFence || sorted[i] > upperFence) {
        outliers.push(sorted[i]);
      }
    }
  }

  return {
    min: roundNum(min),
    max: roundNum(max),
    mean: roundNum(mean),
    median: roundNum(median),
    stdDev: roundNum(stdDev),
    variance: roundNum(variance),
    q1: roundNum(q1),
    q3: roundNum(q3),
    iqr: roundNum(iqr),
    skewness,
    zerosCount,
    negativesCount,
    outlierCount: outliers.length,
    outlierPct: roundNum((outliers.length / n) * 100, 2),
    lowerFence: roundNum(lowerFence),
    upperFence: roundNum(upperFence),
    sampleOutliers: outliers.slice(0, 5).map((v) => roundNum(v)),
  };
}

function deduplicateHeaders(rawHeaders: unknown[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((h, idx) => {
    const base =
      h === null || h === undefined || String(h).trim() === ''
        ? `Column_${idx + 1}`
        : String(h).trim();
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

function inferColumnType(
  colName: string,
  nonNullValues: unknown[],
  totalRows: number
): {
  type: ColumnInferredType;
  numericValues: number[];
  dateTimestamps: number[];
} {
  if (nonNullValues.length === 0) {
    return { type: 'categorical', numericValues: [], dateTimestamps: [] };
  }

  const n = nonNullValues.length;
  const numericValues: number[] = [];
  let boolMatches = 0;
  const dateTimestamps: number[] = [];

  for (let i = 0; i < n; i++) {
    const v = nonNullValues[i];
    if (parseBooleanValue(v) !== null) boolMatches++;
    const num = parseNumericValue(v);
    if (num !== null) numericValues.push(num);
    const dt = parseDateValue(v);
    if (dt !== null) dateTimestamps.push(dt);
  }

  if (boolMatches / n >= 0.9) {
    return { type: 'boolean', numericValues: [], dateTimestamps: [] };
  }

  if (numericValues.length / n >= 0.85) {
    // Check if column is clearly an ID despite numeric formatting? Keep numeric if computable,
    // except if strictly monotonic integer IDs named *_id / id / key
    const lowerName = colName.toLowerCase();
    const distinctCount = new Set(numericValues).size;
    const looksLikeIdName =
      lowerName === 'id' ||
      lowerName.endsWith('_id') ||
      lowerName.endsWith('id') && lowerName.length <= 12 ||
      lowerName.includes('zip') ||
      lowerName.includes('postal');
    if (looksLikeIdName && distinctCount === n && totalRows >= 15 && !lowerName.includes('price') && !lowerName.includes('amount')) {
      return { type: 'identifier', numericValues, dateTimestamps: [] };
    }
    return { type: 'numeric', numericValues, dateTimestamps: [] };
  }

  if (dateTimestamps.length / n >= 0.85) {
    return { type: 'datetime', numericValues: [], dateTimestamps };
  }

  // String-based classification: identifier vs text vs categorical
  const strValues = nonNullValues.map((v) => String(v).trim());
  const uniqueStrings = new Set(strValues);
  const uniquenessRatio = uniqueStrings.size / n;
  const avgLength =
    strValues.reduce((acc, s) => acc + s.length, 0) / strValues.length;
  const hasWhitespaceRatio =
    strValues.filter((s) => /\s/.test(s)).length / strValues.length;

  const lowerName = colName.toLowerCase();
  const idNameHint =
    lowerName === 'id' ||
    lowerName.endsWith('_id') ||
    lowerName.includes('uuid') ||
    lowerName.includes('email') ||
    lowerName.includes('code') ||
    lowerName.includes('sku');

  if (
    (uniquenessRatio >= 0.95 && totalRows >= 15 && hasWhitespaceRatio < 0.25 && avgLength <= 48) ||
    (idNameHint && uniquenessRatio >= 0.85 && totalRows >= 10)
  ) {
    return { type: 'identifier', numericValues: [], dateTimestamps: [] };
  }

  if (avgLength > 45 || (uniquenessRatio > 0.7 && hasWhitespaceRatio > 0.5)) {
    return { type: 'text', numericValues: [], dateTimestamps: [] };
  }

  return { type: 'categorical', numericValues: [], dateTimestamps: [] };
}

function pearsonCorrelation(
  colA: (number | null)[],
  colB: (number | null)[]
): { r: number | null; n: number } {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < colA.length; i++) {
    const a = colA[i];
    const b = colB[i];
    if (a !== null && b !== null) {
      xs.push(a);
      ys.push(b);
    }
  }
  const n = xs.length;
  if (n < 3) return { r: null, n };

  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return { r: null, n };
  return { r: roundNum(num / denom, 4), n };
}

function classifyCorrelationStrength(
  absR: number
): 'very_strong' | 'strong' | 'moderate' | 'weak' {
  if (absR >= 0.8) return 'very_strong';
  if (absR >= 0.6) return 'strong';
  if (absR >= 0.35) return 'moderate';
  return 'weak';
}

export function profileMatrix(
  rawMatrix: unknown[][],
  meta: {
    fileName: string;
    fileSizeBytes: number;
    fileFormat: string;
    sheetName: string | null;
    availableSheets: string[];
  }
): ParsedDatasetResult {
  // Trim completely empty rows
  const nonEmptyRows = rawMatrix.filter(
    (row) => Array.isArray(row) && row.some((cell) => !isMissing(cell))
  );

  if (nonEmptyRows.length < 2) {
    throw new Error(
      'The file must contain a header row and at least one non-empty data row.'
    );
  }

  const headerRow = nonEmptyRows[0];
  const dataRows = nonEmptyRows.slice(1);

  // Determine active column count across header and rows
  const maxCols = Math.max(
    headerRow.length,
    ...dataRows.slice(0, 100).map((r) => r.length)
  );
  const paddedHeader = Array.from({ length: maxCols }, (_, i) => headerRow[i] ?? null);
  const headers = deduplicateHeaders(paddedHeader);

  const rowCount = dataRows.length;
  const columnCount = headers.length;

  // Compute exact duplicate rows
  const rowSignatures = new Set<string>();
  let duplicateRowCount = 0;
  for (let r = 0; r < rowCount; r++) {
    const row = dataRows[r];
    const sigParts: string[] = [];
    for (let c = 0; c < columnCount; c++) {
      const val = row[c];
      if (isMissing(val)) {
        sigParts.push('__MISSING__');
      } else if (val instanceof Date) {
        sigParts.push(val.toISOString());
      } else {
        sigParts.push(String(val).trim());
      }
    }
    const sig = sigParts.join('\u001F');
    if (rowSignatures.has(sig)) {
      duplicateRowCount++;
    } else {
      rowSignatures.add(sig);
    }
  }

  let totalMissingCells = 0;
  const columns: ColumnProfile[] = [];
  const numericColumnVectors = new Map<string, (number | null)[]>();

  for (let c = 0; c < columnCount; c++) {
    const colName = headers[c];
    const nonNullValues: unknown[] = [];
    let missingCount = 0;
    const freqMap = new Map<string, number>();

    for (let r = 0; r < rowCount; r++) {
      const cell = dataRows[r][c];
      if (isMissing(cell)) {
        missingCount++;
      } else {
        nonNullValues.push(cell);
        const key =
          cell instanceof Date
            ? cell.toISOString().split('T')[0]
            : String(cell).trim();
        freqMap.set(key, (freqMap.get(key) ?? 0) + 1);
      }
    }

    totalMissingCells += missingCount;
    const nonNullCount = nonNullValues.length;
    const uniqueCount = freqMap.size;
    const missingPct = roundNum((missingCount / rowCount) * 100, 2);
    const uniquenessPct =
      nonNullCount > 0 ? roundNum((uniqueCount / nonNullCount) * 100, 2) : 0;

    const topValues: TopValueItem[] = Array.from(freqMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([value, count]) => ({
        value: value.length > 60 ? `${value.slice(0, 57)}...` : value,
        count,
        pct: nonNullCount > 0 ? roundNum((count / nonNullCount) * 100, 2) : 0,
      }));

    const sampleValues: string[] = [];
    const seenSamples = new Set<string>();
    for (let i = 0; i < nonNullValues.length && sampleValues.length < 5; i++) {
      const formatted = formatSampleValue(nonNullValues[i]);
      if (formatted !== null) {
        const s = String(formatted);
        if (!seenSamples.has(s)) {
          seenSamples.add(s);
          sampleValues.push(s);
        }
      }
    }

    const { type } = inferColumnType(colName, nonNullValues, rowCount);

    let numericStats: NumericStats | null = null;
    let datetimeStats: DatetimeStats | null = null;
    let textStats: TextStats | null = null;

    if (type === 'numeric') {
      const parsedNums: number[] = [];
      const alignedVector: (number | null)[] = new Array(rowCount).fill(null);
      for (let r = 0; r < rowCount; r++) {
        const cell = dataRows[r][c];
        if (!isMissing(cell)) {
          const parsed = parseNumericValue(cell);
          if (parsed !== null) {
            parsedNums.push(parsed);
            alignedVector[r] = parsed;
          }
        }
      }
      if (parsedNums.length > 0) {
        numericStats = computeNumericStats(parsedNums);
        numericColumnVectors.set(colName, alignedVector);
      }
    } else if (type === 'datetime') {
      const timestamps: number[] = [];
      for (let i = 0; i < nonNullValues.length; i++) {
        const ts = parseDateValue(nonNullValues[i]);
        if (ts !== null) timestamps.push(ts);
      }
      if (timestamps.length > 0) {
        const minTs = Math.min(...timestamps);
        const maxTs = Math.max(...timestamps);
        datetimeStats = {
          minDate: new Date(minTs).toISOString().split('T')[0],
          maxDate: new Date(maxTs).toISOString().split('T')[0],
          spanDays: Math.round((maxTs - minTs) / (1000 * 60 * 60 * 24)),
        };
      }
    } else if (type === 'text' || type === 'categorical' || type === 'identifier') {
      if (nonNullValues.length > 0) {
        let minLen = Infinity;
        let maxLen = 0;
        let totalLen = 0;
        for (let i = 0; i < nonNullValues.length; i++) {
          const len = String(nonNullValues[i]).trim().length;
          if (len < minLen) minLen = len;
          if (len > maxLen) maxLen = len;
          totalLen += len;
        }
        textStats = {
          minLength: minLen === Infinity ? 0 : minLen,
          maxLength: maxLen,
          avgLength: roundNum(totalLen / nonNullValues.length, 1),
        };
      }
    }

    columns.push({
      name: colName,
      index: c,
      inferredType: type,
      nonNullCount,
      missingCount,
      missingPct,
      uniqueCount,
      uniquenessPct,
      sampleValues,
      topValues,
      numericStats,
      datetimeStats,
      textStats,
    });
  }

  // Compute correlations across up to 18 numeric columns (prioritized by variance/non-null)
  const numericCols = columns
    .filter((col) => col.inferredType === 'numeric' && col.numericStats && col.numericStats.stdDev > 0)
    .slice(0, 18)
    .map((col) => col.name);

  const matrixValues: (number | null)[][] = Array.from(
    { length: numericCols.length },
    () => Array(numericCols.length).fill(null)
  );
  const correlationPairs: CorrelationPair[] = [];

  for (let i = 0; i < numericCols.length; i++) {
    matrixValues[i][i] = 1;
    const vecA = numericColumnVectors.get(numericCols[i])!;
    for (let j = i + 1; j < numericCols.length; j++) {
      const vecB = numericColumnVectors.get(numericCols[j])!;
      const { r, n } = pearsonCorrelation(vecA, vecB);
      matrixValues[i][j] = r;
      matrixValues[j][i] = r;
      if (r !== null && Math.abs(r) >= 0.25) {
        correlationPairs.push({
          columnA: numericCols[i],
          columnB: numericCols[j],
          pearsonR: r,
          sampleSize: n,
          strength: classifyCorrelationStrength(Math.abs(r)),
          direction: r >= 0 ? 'positive' : 'negative',
        });
      }
    }
  }

  correlationPairs.sort((a, b) => Math.abs(b.pearsonR) - Math.abs(a.pearsonR));

  const correlationMatrix: CorrelationMatrix = {
    columns: numericCols,
    values: matrixValues,
  };

  // Extract 5 sample rows
  const sampleRows: Record<string, string | number | boolean | null>[] = dataRows
    .slice(0, 5)
    .map((row) => {
      const record: Record<string, string | number | boolean | null> = {};
      for (let c = 0; c < columnCount; c++) {
        record[headers[c]] = formatSampleValue(row[c]);
      }
      return record;
    });

  const totalCells = rowCount * columnCount;

  const profile: DatasetProfile = {
    fileName: meta.fileName,
    fileSizeBytes: meta.fileSizeBytes,
    fileFormat: meta.fileFormat,
    sheetName: meta.sheetName,
    availableSheets: meta.availableSheets,
    rowCount,
    columnCount,
    totalCells,
    totalMissingCells,
    overallMissingPct: totalCells > 0 ? roundNum((totalMissingCells / totalCells) * 100, 2) : 0,
    duplicateRowCount,
    duplicateRowPct: rowCount > 0 ? roundNum((duplicateRowCount / rowCount) * 100, 2) : 0,
    columns,
    correlationMatrix,
    topCorrelations: correlationPairs.slice(0, 25),
  };

  return {
    profile,
    sampleRows,
    headers,
  };
}

export async function parseUploadedFile(
  file: File,
  requestedSheet?: string
): Promise<ParsedDatasetResult> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.csv') || lowerName.endsWith('.tsv') || lowerName.endsWith('.txt')) {
    const text = await file.text();
    const parsed = Papa.parse<unknown[]>(text, {
      header: false,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });

    if (parsed.errors && parsed.errors.length > 0 && (!parsed.data || parsed.data.length < 2)) {
      throw new Error(`CSV parsing failed: ${parsed.errors[0].message}`);
    }

    return profileMatrix(parsed.data, {
      fileName: file.name,
      fileSizeBytes: file.size,
      fileFormat: lowerName.endsWith('.tsv') ? 'TSV' : 'CSV',
      sheetName: null,
      availableSheets: [],
    });
  }

  if (
    lowerName.endsWith('.xlsx') ||
    lowerName.endsWith('.xls') ||
    lowerName.endsWith('.xlsm') ||
    lowerName.endsWith('.ods')
  ) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('The Excel workbook contains no readable sheets.');
    }

    const activeSheetName =
      requestedSheet && workbook.SheetNames.includes(requestedSheet)
        ? requestedSheet
        : workbook.SheetNames[0];

    const worksheet = workbook.Sheets[activeSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      raw: true,
      defval: null,
    });

    return profileMatrix(matrix, {
      fileName: file.name,
      fileSizeBytes: file.size,
      fileFormat: lowerName.split('.').pop()?.toUpperCase() || 'EXCEL',
      sheetName: activeSheetName,
      availableSheets: workbook.SheetNames,
    });
  }

  throw new Error(
    'Unsupported file format. Please upload a .csv, .tsv, .xlsx, .xls, or .ods file.'
  );
}
