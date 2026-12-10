export type ColumnInferredType =
  | 'numeric'
  | 'categorical'
  | 'boolean'
  | 'datetime'
  | 'text'
  | 'identifier';

export interface TopValueItem {
  value: string;
  count: number;
  pct: number;
}

export interface NumericStats {
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
  variance: number;
  q1: number;
  q3: number;
  iqr: number;
  skewness: number | null;
  zerosCount: number;
  negativesCount: number;
  outlierCount: number;
  outlierPct: number;
  lowerFence: number;
  upperFence: number;
  sampleOutliers: number[];
}

export interface DatetimeStats {
  minDate: string;
  maxDate: string;
  spanDays: number;
}

export interface TextStats {
  minLength: number;
  maxLength: number;
  avgLength: number;
}

export interface ColumnProfile {
  name: string;
  index: number;
  inferredType: ColumnInferredType;
  nonNullCount: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  uniquenessPct: number;
  sampleValues: string[];
  topValues: TopValueItem[];
  numericStats: NumericStats | null;
  datetimeStats: DatetimeStats | null;
  textStats: TextStats | null;
}

export interface CorrelationPair {
  columnA: string;
  columnB: string;
  pearsonR: number;
  sampleSize: number;
  strength: 'very_strong' | 'strong' | 'moderate' | 'weak';
  direction: 'positive' | 'negative';
}

export interface CorrelationMatrix {
  columns: string[];
  values: (number | null)[][];
}

export interface DatasetProfile {
  fileName: string;
  fileSizeBytes: number;
  fileFormat: string;
  sheetName: string | null;
  availableSheets: string[];
  rowCount: number;
  columnCount: number;
  totalCells: number;
  totalMissingCells: number;
  overallMissingPct: number;
  duplicateRowCount: number;
  duplicateRowPct: number;
  columns: ColumnProfile[];
  correlationMatrix: CorrelationMatrix;
  topCorrelations: CorrelationPair[];
}

export interface ParsedDatasetResult {
  profile: DatasetProfile;
  sampleRows: Record<string, string | number | boolean | null>[];
  headers: string[];
}

export interface DataQualityIssue {
  column: string;
  severity: 'high' | 'medium' | 'low';
  issueType: string;
  description: string;
  evidence: string;
  affectedScope: string;
}

export interface PreprocessingStep {
  stepOrder: number;
  targetColumns: string[];
  operation: string;
  technique: string;
  rationale: string;
  expectedImpact: string;
}

export interface RankedAlgorithm {
  rank: number;
  algorithmName: string;
  algorithmFamily: string;
  whyItFits: string;
  strengths: string;
  tradeoffs: string;
  keyHyperparameters: string[];
}

export interface AnalyticalObjective {
  objectiveId: string;
  objectiveTitle: string;
  problemType: string;
  businessQuestion: string;
  targetVariable: string;
  inputVariables: string[];
  evaluationMetrics: string[];
  rankedAlgorithms: RankedAlgorithm[];
  bestAlgorithmJustification: {
    selectedAlgorithm: string;
    detailedJustification: string;
    comparisonAgainstAlternatives: string;
  };
}

export interface StatisticalTechnique {
  techniqueName: string;
  purpose: string;
  applicableColumns: string[];
  assumptions: string;
  interpretationGuide: string;
}

export interface BusinessApplication {
  applicationTitle: string;
  stakeholderTeam: string;
  workflowIntegration: string;
  decisionSupported: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ExpectedOutcome {
  outcomeTitle: string;
  measurableImpact: string;
  timeframe: string;
  confidenceLevel: 'high' | 'medium' | 'low';
  dependencies: string;
}

export interface AnalysisLimitation {
  limitationTitle: string;
  category: string;
  description: string;
  mitigationStrategy: string;
}

export interface GeminiAnalysisReport {
  datasetSummary: {
    inferredDomain: string;
    executiveOverview: string;
    modelingReadiness: string;
  };
  dataQualityIssues: DataQualityIssue[];
  preprocessingSteps: PreprocessingStep[];
  analyticalObjectives: AnalyticalObjective[];
  statisticalTechniques: StatisticalTechnique[];
  businessApplications: BusinessApplication[];
  expectedOutcomes: ExpectedOutcome[];
  limitations: AnalysisLimitation[];
}

export interface FullAnalysisExport {
  generatedAt: string;
  datasetProfile: DatasetProfile;
  sampleRows: Record<string, string | number | boolean | null>[];
  geminiAnalysis: GeminiAnalysisReport;
}
