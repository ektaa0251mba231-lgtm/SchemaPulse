import React, { useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import type { GeminiAnalysisReport } from '../types/analysis';

interface GeminiReportSectionProps {
  report: GeminiAnalysisReport | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

function severityTextClass(level: 'high' | 'medium' | 'low'): string {
  if (level === 'high') return 'text-red-700 font-semibold';
  if (level === 'medium') return 'text-amber-700 font-medium';
  return 'text-slate-600 font-medium';
}

function severityLabel(level: 'high' | 'medium' | 'low'): string {
  if (level === 'high') return 'High';
  if (level === 'medium') return 'Medium';
  return 'Low';
}

export const GeminiReportSection: React.FC<GeminiReportSectionProps> = ({
  report,
  isLoading,
  error,
  onRetry,
}) => {
  const [activeObjectiveIndex, setActiveObjectiveIndex] = useState(0);

  useEffect(() => {
    setActiveObjectiveIndex(0);
  }, [report]);

  if (isLoading) {
    return (
      <section id="quality-prep" className="space-y-8 scroll-mt-20">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Generating Gemini Analytical & ML Strategy
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Evaluating column distributions, missingness patterns, outliers, and correlations against the 5 sample rows...
              </p>
            </div>
            <div className="h-5 w-5 rounded-full border-2 border-blue-600 border-t-transparent animate-spin shrink-0" />
          </div>
          <div className="space-y-3 pt-2">
            <div className="h-10 rounded bg-slate-100 animate-pulse" />
            <div className="h-10 rounded bg-slate-100 animate-pulse" />
            <div className="h-10 rounded bg-slate-100 animate-pulse" />
            <div className="h-10 rounded bg-slate-100 animate-pulse w-3/4" />
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section id="quality-prep" className="scroll-mt-20">
        <div className="rounded-lg border border-red-200 bg-red-50 p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
              <div>
                <h2 className="text-base font-semibold text-red-900">
                  Gemini Analysis Failed
                </h2>
                <p className="mt-1 text-sm text-red-800">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Analysis
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!report) {
    return null;
  }

  const objectives = report.analyticalObjectives || [];
  const activeObjective = objectives[activeObjectiveIndex] ?? objectives[0] ?? null;

  return (
    <div className="space-y-12">
      {/* 03. Executive Assessment */}
      <section className="scroll-mt-20">
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-slate-900">
            03. Executive Assessment
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Domain context and overall modeling readiness synthesized from the dataset profile and sample records.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500">Inferred Domain</p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                {report.datasetSummary.inferredDomain}
              </p>
            </div>
            <div className="p-5 md:col-span-2">
              <p className="text-xs font-medium text-slate-500">Executive Overview</p>
              <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                {report.datasetSummary.executiveOverview}
              </p>
            </div>
          </div>
          <div className="p-5 bg-slate-50/50">
            <p className="text-xs font-medium text-slate-500">Modeling Readiness</p>
            <p className="mt-1 text-sm text-slate-800 leading-relaxed">
              {report.datasetSummary.modelingReadiness}
            </p>
          </div>
        </div>
      </section>

      {/* 04. Data Quality Issues & 05. Preprocessing Steps */}
      <section id="quality-prep" className="space-y-10 scroll-mt-20">
        <div>
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-slate-900">
              04. Data Quality Issues
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Specific anomalies, missingness patterns, leakage hazards, and structural defects detected across columns.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                    <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Column</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Severity</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Issue Type</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Affected Scope</th>
                    <th className="py-2.5 px-3">Evidence</th>
                    <th className="py-2.5 pl-3 pr-4">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.dataQualityIssues.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-sm text-slate-500">
                        No major data quality issues flagged.
                      </td>
                    </tr>
                  ) : (
                    report.dataQualityIssues.map((issue, idx) => (
                      <tr key={`${issue.column}-${idx}`} className="hover:bg-slate-50 align-top">
                        <td className="py-3 pl-4 pr-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                          {issue.column}
                        </td>
                        <td className={`py-3 px-3 whitespace-nowrap ${severityTextClass(issue.severity)}`}>
                          {severityLabel(issue.severity)}
                        </td>
                        <td className="py-3 px-3 text-slate-800 font-medium whitespace-nowrap">
                          {issue.issueType}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {issue.affectedScope}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-700 min-w-[200px]">
                          {issue.evidence}
                        </td>
                        <td className="py-3 pl-3 pr-4 text-slate-700 leading-relaxed min-w-[260px]">
                          {issue.description}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-slate-900">
              05. Recommended Preprocessing Pipeline
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Ordered cleaning, imputation, encoding, and transformation steps prior to model training.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                    <th className="py-2.5 pl-4 pr-3 text-right whitespace-nowrap w-12">Step</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Operation</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Target Columns</th>
                    <th className="py-2.5 px-3">Technique</th>
                    <th className="py-2.5 px-3">Rationale</th>
                    <th className="py-2.5 pl-3 pr-4">Expected Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.preprocessingSteps.map((step) => (
                    <tr key={step.stepOrder} className="hover:bg-slate-50 align-top">
                      <td className="py-3 pl-4 pr-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {String(step.stepOrder).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        {step.operation}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-700 min-w-[160px]">
                        {step.targetColumns.join(', ')}
                      </td>
                      <td className="py-3 px-3 text-slate-800 leading-relaxed min-w-[200px]">
                        {step.technique}
                      </td>
                      <td className="py-3 px-3 text-slate-600 leading-relaxed min-w-[220px]">
                        {step.rationale}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-slate-700 leading-relaxed min-w-[200px]">
                        {step.expectedImpact}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 06. Analytical Objectives & Ranked ML Algorithms */}
      <section id="ml-objectives" className="scroll-mt-20">
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-slate-900">
            06. Analytical Objectives & Ranked ML Algorithms
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Target and input variable specifications paired with 3 to 5 ranked algorithms per objective and justification for the top-ranked model.
          </p>
        </div>

        {objectives.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit max-w-full">
            {objectives.map((obj, idx) => (
              <button
                key={obj.objectiveId || idx}
                type="button"
                onClick={() => setActiveObjectiveIndex(idx)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 max-w-xs truncate ${
                  activeObjectiveIndex === idx
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}. {obj.objectiveTitle}
              </button>
            ))}
          </div>
        )}

        {activeObjective && (
          <div className="space-y-6">
            {/* Objective framing summary */}
            <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
              <div className="p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                  <span>{activeObjective.problemType}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Metrics: {activeObjective.evaluationMetrics.join(', ')}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {activeObjective.objectiveTitle}
                </h3>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  {activeObjective.businessQuestion}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                <div className="p-4">
                  <p className="text-xs font-medium text-slate-500">Target Variable</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-blue-700">
                    {activeObjective.targetVariable}
                  </p>
                </div>
                <div className="p-4 md:col-span-2">
                  <p className="text-xs font-medium text-slate-500">
                    Input Variables ({activeObjective.inputVariables.length})
                  </p>
                  <p className="mt-1 font-mono text-xs text-slate-800 leading-relaxed">
                    {activeObjective.inputVariables.join(' · ')}
                  </p>
                </div>
              </div>
            </div>

            {/* Ranked ML Algorithms Table */}
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                <h4 className="text-xs font-semibold text-slate-800">
                  Ranked ML Algorithms ({activeObjective.rankedAlgorithms.length} Candidates)
                </h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-medium">
                      <th className="py-2.5 pl-4 pr-3 text-right whitespace-nowrap w-14">Rank</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Algorithm</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Family</th>
                      <th className="py-2.5 px-3">Why It Fits This Dataset</th>
                      <th className="py-2.5 px-3">Strengths</th>
                      <th className="py-2.5 px-3">Trade-offs</th>
                      <th className="py-2.5 pl-3 pr-4">Key Hyperparameters</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {activeObjective.rankedAlgorithms.map((algo) => {
                      const isBest = algo.rank === 1;
                      return (
                        <tr
                          key={`${algo.rank}-${algo.algorithmName}`}
                          className={`align-top transition-colors ${
                            isBest ? 'bg-blue-50/40 hover:bg-blue-50/60' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3 pl-4 pr-3 text-right font-mono tabular-nums whitespace-nowrap">
                            <span
                              className={
                                isBest
                                  ? 'font-semibold text-blue-700'
                                  : 'text-slate-600 font-medium'
                              }
                            >
                              #{algo.rank}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                            {algo.algorithmName}
                            {isBest && (
                              <span className="block text-[11px] font-medium text-blue-700 mt-0.5">
                                Recommended Best
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                            {algo.algorithmFamily}
                          </td>
                          <td className="py-3 px-3 text-slate-800 leading-relaxed min-w-[220px]">
                            {algo.whyItFits}
                          </td>
                          <td className="py-3 px-3 text-slate-700 leading-relaxed min-w-[180px]">
                            {algo.strengths}
                          </td>
                          <td className="py-3 px-3 text-slate-600 leading-relaxed min-w-[180px]">
                            {algo.tradeoffs}
                          </td>
                          <td className="py-3 pl-3 pr-4 font-mono text-slate-700 min-w-[170px]">
                            {algo.keyHyperparameters.join(', ')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Best Algorithm Justification */}
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h4 className="text-sm font-semibold text-slate-900">
                  Selection Justification: {activeObjective.bestAlgorithmJustification.selectedAlgorithm}
                </h4>
                <span className="text-xs font-medium text-blue-700">Rank #1 Model Rationale</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">
                    Why It Outperforms on This Dataset
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    {activeObjective.bestAlgorithmJustification.detailedJustification}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">
                    Comparison Against Alternatives
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    {activeObjective.bestAlgorithmJustification.comparisonAgainstAlternatives}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 07. Statistical Techniques */}
      <section className="scroll-mt-20">
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-slate-900">
            07. Statistical Techniques
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Inferential tests, hypothesis checks, and diagnostic methods matched to the column types and distributions.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                  <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Technique</th>
                  <th className="py-2.5 px-3">Purpose</th>
                  <th className="py-2.5 px-3">Applicable Columns</th>
                  <th className="py-2.5 px-3">Key Assumptions</th>
                  <th className="py-2.5 pl-3 pr-4">Interpretation Guide</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {report.statisticalTechniques.map((tech, idx) => (
                  <tr key={`${tech.techniqueName}-${idx}`} className="hover:bg-slate-50 align-top">
                    <td className="py-3 pl-4 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                      {tech.techniqueName}
                    </td>
                    <td className="py-3 px-3 text-slate-700 leading-relaxed min-w-[200px]">
                      {tech.purpose}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 min-w-[160px]">
                      {tech.applicableColumns.join(', ')}
                    </td>
                    <td className="py-3 px-3 text-slate-600 leading-relaxed min-w-[200px]">
                      {tech.assumptions}
                    </td>
                    <td className="py-3 pl-3 pr-4 text-slate-700 leading-relaxed min-w-[220px]">
                      {tech.interpretationGuide}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 08. Business Applications & Expected Outcomes */}
      <section id="outcomes" className="space-y-10 scroll-mt-20">
        <div>
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-slate-900">
              08. Business Applications
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Operational deployment pathways, stakeholder ownership, and decisions enabled by the models.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                    <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Application</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Priority</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Stakeholder Team</th>
                    <th className="py-2.5 px-3">Workflow Integration</th>
                    <th className="py-2.5 pl-3 pr-4">Decision Supported</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.businessApplications.map((app, idx) => (
                    <tr key={`${app.applicationTitle}-${idx}`} className="hover:bg-slate-50 align-top">
                      <td className="py-3 pl-4 pr-3 font-semibold text-slate-900 min-w-[180px]">
                        {app.applicationTitle}
                      </td>
                      <td className={`py-3 px-3 whitespace-nowrap ${severityTextClass(app.priority)}`}>
                        {severityLabel(app.priority)}
                      </td>
                      <td className="py-3 px-3 text-slate-800 whitespace-nowrap">
                        {app.stakeholderTeam}
                      </td>
                      <td className="py-3 px-3 text-slate-700 leading-relaxed min-w-[220px]">
                        {app.workflowIntegration}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-slate-700 leading-relaxed min-w-[220px]">
                        {app.decisionSupported}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-slate-900">
              09. Expected Outcomes
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Measurable operational and analytical gains contingent on preprocessing and deployment dependencies.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                    <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Outcome</th>
                    <th className="py-2.5 px-3">Measurable Impact</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Timeframe</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Confidence</th>
                    <th className="py-2.5 pl-3 pr-4">Key Dependencies</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.expectedOutcomes.map((outcome, idx) => (
                    <tr key={`${outcome.outcomeTitle}-${idx}`} className="hover:bg-slate-50 align-top">
                      <td className="py-3 pl-4 pr-3 font-semibold text-slate-900 min-w-[180px]">
                        {outcome.outcomeTitle}
                      </td>
                      <td className="py-3 px-3 text-slate-800 leading-relaxed min-w-[220px]">
                        {outcome.measurableImpact}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {outcome.timeframe}
                      </td>
                      <td
                        className={`py-3 px-3 whitespace-nowrap ${
                          outcome.confidenceLevel === 'high'
                            ? 'text-emerald-700 font-semibold'
                            : outcome.confidenceLevel === 'medium'
                            ? 'text-amber-700 font-medium'
                            : 'text-slate-600 font-medium'
                        }`}
                      >
                        {severityLabel(outcome.confidenceLevel)}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-slate-600 leading-relaxed min-w-[220px]">
                        {outcome.dependencies}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Limitations & Mitigations */}
      <section id="limitations" className="scroll-mt-20">
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-slate-900">
            10. Limitations & Mitigation Strategies
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Methodological constraints, sampling risks, and data coverage blind spots to address before production rollout.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium">
                  <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Limitation</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Category</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 pl-3 pr-4">Mitigation Strategy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {report.limitations.map((lim, idx) => (
                  <tr key={`${lim.limitationTitle}-${idx}`} className="hover:bg-slate-50 align-top">
                    <td className="py-3 pl-4 pr-3 font-semibold text-slate-900 min-w-[180px]">
                      {lim.limitationTitle}
                    </td>
                    <td className="py-3 px-3 text-slate-700 font-medium whitespace-nowrap">
                      {lim.category}
                    </td>
                    <td className="py-3 px-3 text-slate-700 leading-relaxed min-w-[240px]">
                      {lim.description}
                    </td>
                    <td className="py-3 pl-3 pr-4 text-slate-700 leading-relaxed min-w-[240px]">
                      {lim.mitigationStrategy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
