import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { DatasetProfile, GeminiAnalysisReport } from './src/types/analysis.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const responseSchema = {
  type: Type.OBJECT,
  required: [
    'datasetSummary',
    'dataQualityIssues',
    'preprocessingSteps',
    'analyticalObjectives',
    'statisticalTechniques',
    'businessApplications',
    'expectedOutcomes',
    'limitations',
  ],
  properties: {
    datasetSummary: {
      type: Type.OBJECT,
      required: ['inferredDomain', 'executiveOverview', 'modelingReadiness'],
      properties: {
        inferredDomain: {
          type: Type.STRING,
          description: 'Concise business or scientific domain inferred from column names and sample rows.',
        },
        executiveOverview: {
          type: Type.STRING,
          description: '2-3 sentence synthesis of dataset structure, scale, and analytical potential.',
        },
        modelingReadiness: {
          type: Type.STRING,
          description: 'Assessment of readiness for statistical analysis and machine learning given quality metrics.',
        },
      },
    },
    dataQualityIssues: {
      type: Type.ARRAY,
      description: 'Specific data quality issues observed in the dataset profile and sample rows.',
      items: {
        type: Type.OBJECT,
        required: ['column', 'severity', 'issueType', 'description', 'evidence', 'affectedScope'],
        properties: {
          column: { type: Type.STRING, description: 'Exact column name or "Dataset-wide".' },
          severity: { type: Type.STRING, description: 'Severity level: "high", "medium", or "low".' },
          issueType: { type: Type.STRING, description: 'Category such as Missingness, Outliers, Duplicates, Skewness, High Cardinality, Potential Leakage, or Type Mismatch.' },
          description: { type: Type.STRING, description: 'Clear explanation of the issue and its modeling impact.' },
          evidence: { type: Type.STRING, description: 'Exact quantitative evidence from the profile (counts, percentages, fences, skewness, etc.).' },
          affectedScope: { type: Type.STRING, description: 'Affected row count, percentage, or columns.' },
        },
      },
    },
    preprocessingSteps: {
      type: Type.ARRAY,
      description: 'Ordered data cleaning and feature engineering pipeline tailored to this dataset.',
      items: {
        type: Type.OBJECT,
        required: ['stepOrder', 'targetColumns', 'operation', 'technique', 'rationale', 'expectedImpact'],
        properties: {
          stepOrder: { type: Type.INTEGER },
          targetColumns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          operation: { type: Type.STRING, description: 'Short action name (e.g., Deduplication, Imputation, Winsorization, Target Encoding).' },
          technique: { type: Type.STRING, description: 'Concrete method and parameters recommended.' },
          rationale: { type: Type.STRING, description: 'Why this step is needed based on the column statistics.' },
          expectedImpact: { type: Type.STRING, description: 'Concrete benefit to downstream modeling or stability.' },
        },
      },
    },
    analyticalObjectives: {
      type: Type.ARRAY,
      description: '2 to 4 concrete analytical/ML objectives grounded in the dataset columns.',
      items: {
        type: Type.OBJECT,
        required: [
          'objectiveId',
          'objectiveTitle',
          'problemType',
          'businessQuestion',
          'targetVariable',
          'inputVariables',
          'evaluationMetrics',
          'rankedAlgorithms',
          'bestAlgorithmJustification',
        ],
        properties: {
          objectiveId: { type: Type.STRING },
          objectiveTitle: { type: Type.STRING },
          problemType: { type: Type.STRING, description: 'e.g., Binary Classification, Regression, Customer Segmentation, Anomaly Detection, Survival Analysis, Time-Series Forecasting.' },
          businessQuestion: { type: Type.STRING },
          targetVariable: { type: Type.STRING, description: 'Exact target column name, or explicit unsupervised objective target.' },
          inputVariables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          evaluationMetrics: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          rankedAlgorithms: {
            type: Type.ARRAY,
            description: '3 to 5 ranked ML algorithms from best (rank 1) to rank 3-5. Not restricted to any fixed list; choose the best algorithms across all ML/statistical modeling families.',
            items: {
              type: Type.OBJECT,
              required: [
                'rank',
                'algorithmName',
                'algorithmFamily',
                'whyItFits',
                'strengths',
                'tradeoffs',
                'keyHyperparameters',
              ],
              properties: {
                rank: { type: Type.INTEGER },
                algorithmName: { type: Type.STRING },
                algorithmFamily: { type: Type.STRING },
                whyItFits: { type: Type.STRING },
                strengths: { type: Type.STRING },
                tradeoffs: { type: Type.STRING },
                keyHyperparameters: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
            },
          },
          bestAlgorithmJustification: {
            type: Type.OBJECT,
            required: ['selectedAlgorithm', 'detailedJustification', 'comparisonAgainstAlternatives'],
            properties: {
              selectedAlgorithm: { type: Type.STRING },
              detailedJustification: { type: Type.STRING },
              comparisonAgainstAlternatives: { type: Type.STRING },
            },
          },
        },
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      description: 'Formal statistical tests and exploratory/inferential techniques suited to this dataset.',
      items: {
        type: Type.OBJECT,
        required: ['techniqueName', 'purpose', 'applicableColumns', 'assumptions', 'interpretationGuide'],
        properties: {
          techniqueName: { type: Type.STRING },
          purpose: { type: Type.STRING },
          applicableColumns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          assumptions: { type: Type.STRING },
          interpretationGuide: { type: Type.STRING },
        },
      },
    },
    businessApplications: {
      type: Type.ARRAY,
      description: 'Concrete operational and strategic business applications derived from the dataset.',
      items: {
        type: Type.OBJECT,
        required: ['applicationTitle', 'stakeholderTeam', 'workflowIntegration', 'decisionSupported', 'priority'],
        properties: {
          applicationTitle: { type: Type.STRING },
          stakeholderTeam: { type: Type.STRING },
          workflowIntegration: { type: Type.STRING },
          decisionSupported: { type: Type.STRING },
          priority: { type: Type.STRING, description: '"high", "medium", or "low"' },
        },
      },
    },
    expectedOutcomes: {
      type: Type.ARRAY,
      description: 'Expected measurable analytical and business outcomes.',
      items: {
        type: Type.OBJECT,
        required: ['outcomeTitle', 'measurableImpact', 'timeframe', 'confidenceLevel', 'dependencies'],
        properties: {
          outcomeTitle: { type: Type.STRING },
          measurableImpact: { type: Type.STRING },
          timeframe: { type: Type.STRING },
          confidenceLevel: { type: Type.STRING, description: '"high", "medium", or "low"' },
          dependencies: { type: Type.STRING },
        },
      },
    },
    limitations: {
      type: Type.ARRAY,
      description: 'Methodological, sample-size, bias, leakage, or data-coverage limitations and mitigations.',
      items: {
        type: Type.OBJECT,
        required: ['limitationTitle', 'category', 'description', 'mitigationStrategy'],
        properties: {
          limitationTitle: { type: Type.STRING },
          category: { type: Type.STRING },
          description: { type: Type.STRING },
          mitigationStrategy: { type: Type.STRING },
        },
      },
    },
  },
};

function sanitizeSeverity(value: string): 'high' | 'medium' | 'low' {
  const lower = (value || '').toLowerCase().trim();
  if (lower === 'high' || lower === 'critical') return 'high';
  if (lower === 'low') return 'low';
  return 'medium';
}

function normalizeReport(raw: GeminiAnalysisReport): GeminiAnalysisReport {
  return {
    ...raw,
    dataQualityIssues: (raw.dataQualityIssues || []).map((issue) => ({
      ...issue,
      severity: sanitizeSeverity(issue.severity),
    })),
    preprocessingSteps: [...(raw.preprocessingSteps || [])].sort(
      (a, b) => a.stepOrder - b.stepOrder
    ),
    analyticalObjectives: (raw.analyticalObjectives || []).map((obj) => ({
      ...obj,
      rankedAlgorithms: [...(obj.rankedAlgorithms || [])].sort(
        (a, b) => a.rank - b.rank
      ),
    })),
    businessApplications: (raw.businessApplications || []).map((app) => ({
      ...app,
      priority: sanitizeSeverity(app.priority),
    })),
    expectedOutcomes: (raw.expectedOutcomes || []).map((outcome) => ({
      ...outcome,
      confidenceLevel: sanitizeSeverity(outcome.confidenceLevel),
    })),
  };
}

function buildCompactProfileForPrompt(profile: DatasetProfile) {
  return {
    fileName: profile.fileName,
    fileFormat: profile.fileFormat,
    sheetName: profile.sheetName,
    rowCount: profile.rowCount,
    columnCount: profile.columnCount,
    overallMissingPct: profile.overallMissingPct,
    totalMissingCells: profile.totalMissingCells,
    duplicateRowCount: profile.duplicateRowCount,
    duplicateRowPct: profile.duplicateRowPct,
    columns: profile.columns.map((c) => ({
      name: c.name,
      inferredType: c.inferredType,
      nonNullCount: c.nonNullCount,
      missingCount: c.missingCount,
      missingPct: c.missingPct,
      uniqueCount: c.uniqueCount,
      uniquenessPct: c.uniquenessPct,
      sampleValues: c.sampleValues,
      topValues: c.topValues,
      numericStats: c.numericStats,
      datetimeStats: c.datetimeStats,
      textStats: c.textStats,
    })),
    topCorrelations: profile.topCorrelations,
  };
}

async function generateWithRetry(
  ai: GoogleGenAI,
  prompt: string,
  maxAttempts = 2
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a principal data scientist, applied statistician, and ML systems architect. ' +
            'Analyze the provided dataset profile and 5 sample rows strictly using the actual columns, statistics, distributions, outliers, duplicates, and correlations present. ' +
            'Return strictly valid JSON matching the schema. ' +
            'For each analytical objective, propose 3 to 5 ranked ML algorithms drawn from the full breadth of modern machine learning and statistical modeling (do NOT limit yourself to basic textbook lists; consider gradient boosting variants like CatBoost/LightGBM/XGBoost, tabular foundation models like TabPFN, regularized/GAM models, Bayesian methods, survival models, density/graph clustering, anomaly detectors, uplift/causal models, or specialized temporal architectures wherever appropriate for row count, feature types, and missingness). ' +
            'Justify the rank-1 algorithm specifically against the dataset statistics.',
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      });
      const text = response.text;
      if (!text) {
        throw new Error('Gemini returned an empty response body.');
      }
      return text;
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const isTransient =
        errMsg.includes('503') ||
        errMsg.includes('500') ||
        errMsg.includes('UNAVAILABLE') ||
        errMsg.includes('ECONNRESET');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 900 * attempt));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.',
        });
        return;
      }

      const { profile, sampleRows } = req.body as {
        profile?: DatasetProfile;
        sampleRows?: Record<string, unknown>[];
      };

      if (!profile || !Array.isArray(profile.columns) || profile.columns.length === 0) {
        res.status(400).json({
          error: 'Invalid request payload: a valid dataset profile with columns is required.',
        });
        return;
      }

      const compactProfile = buildCompactProfileForPrompt(profile);
      const boundedSamples = Array.isArray(sampleRows) ? sampleRows.slice(0, 5) : [];

      const prompt = [
        'Analyze this dataset profile and 5 sample rows and produce a comprehensive data science & ML strategy JSON report.',
        '',
        'Requirements:',
        '1. Identify all concrete data quality issues (missingness, IQR outliers, skewness, duplicate rows, identifier leakage risks, class/category imbalance, high cardinality, formatting issues) with exact numbers from the profile.',
        '2. Provide ordered preprocessing steps referencing exact column names.',
        '3. Formulate 2 to 4 distinct analytical objectives (supervised and/or unsupervised) with explicit targetVariable and inputVariables.',
        '4. For EACH analytical objective, provide 3 to 5 ranked ML algorithms (rank 1 = best, up to rank 5), NOT limited to a predefined list, plus a detailed bestAlgorithmJustification.',
        '5. Recommend formal statistical techniques tailored to these columns and distributions.',
        '6. Detail business applications, expected measurable outcomes, and honest limitations with mitigation strategies.',
        '',
        'DATASET_PROFILE_JSON:',
        JSON.stringify(compactProfile),
        '',
        'SAMPLE_ROWS_5:',
        JSON.stringify(boundedSamples),
      ].join('\n');

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const jsonText = await generateWithRetry(ai, prompt);
      const parsed = JSON.parse(jsonText) as GeminiAnalysisReport;
      const normalized = normalizeReport(parsed);

      res.json({ analysis: normalized });
    } catch (err: unknown) {
      console.error('Gemini /api/analyze error:', err);
      const rawMessage = err instanceof Error ? err.message : 'Unexpected server error.';
      let status = 500;
      let userMessage = rawMessage;

      if (rawMessage.includes('403') || rawMessage.includes('PERMISSION_DENIED')) {
        status = 403;
        userMessage =
          'Gemini API permission denied. Please verify your API key in Settings > Secrets.';
      } else if (rawMessage.includes('400') || rawMessage.includes('API_KEY_INVALID')) {
        status = 400;
        userMessage =
          'Gemini API rejected the request or API key. Check Settings > Secrets or dataset payload.';
      } else if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        status = 429;
        userMessage =
          'Gemini API quota limit reached (429). Please wait briefly and retry, or upgrade your API tier in Settings > Secrets.';
      }

      res.status(status).json({ error: userMessage });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SchemaPulse server listening on http://localhost:${PORT}`);
  });
}

startServer();
