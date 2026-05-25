import React from 'react';
import { EvaluationResult, PromptCategory } from '../types';

interface EvaluationChartProps {
  history: EvaluationResult[];
}

export default function EvaluationChart({ history }: EvaluationChartProps) {
  // Aggregate data
  const metrics = ['accuracy', 'structure', 'clarity', 'depth', 'conciseness'] as const;
  
  const getAverage = (model: 'modelA' | 'modelB') => {
    if (history.length === 0) return { accuracy: 0, structure: 0, clarity: 0, depth: 0, conciseness: 0 };
    const sums = { accuracy: 0, structure: 0, clarity: 0, depth: 0, conciseness: 0 };
    
    history.forEach(item => {
      // Prioritize manual scores if they exist
      const scores = model === 'modelA' 
        ? (item.manualScoresA || item.modelA.scores) 
        : (item.manualScoresB || item.modelB.scores);
      
      metrics.forEach(m => {
        sums[m] += scores[m] || 0;
      });
    });
    
    const count = history.length;
    return {
      accuracy: parseFloat((sums.accuracy / count).toFixed(2)),
      structure: parseFloat((sums.structure / count).toFixed(2)),
      clarity: parseFloat((sums.clarity / count).toFixed(2)),
      depth: parseFloat((sums.depth / count).toFixed(2)),
      conciseness: parseFloat((sums.conciseness / count).toFixed(2)),
    };
  };

  const avgA = getAverage('modelA');
  const avgB = getAverage('modelB');

  // Calculate Win Rates
  let winsA = 0;
  let winsB = 0;
  let ties = 0;

  history.forEach(item => {
    const scoresA = item.manualScoresA || item.modelA.scores;
    const scoresB = item.manualScoresB || item.modelB.scores;
    
    const sumA = scoresA.accuracy + scoresA.structure + scoresA.clarity + scoresA.depth + scoresA.conciseness;
    const sumB = scoresB.accuracy + scoresB.structure + scoresB.clarity + scoresB.depth + scoresB.conciseness;
    
    if (sumA > sumB) winsA++;
    else if (sumB > sumA) winsB++;
    else ties++;
  });

  const totalRuns = history.length;
  const pctA = totalRuns ? Math.round((winsA / totalRuns) * 100) : 0;
  const pctB = totalRuns ? Math.round((winsB / totalRuns) * 100) : 0;
  const pctT = totalRuns ? Math.round((ties / totalRuns) * 100) : 0;

  // Metric Descriptions
  const metricLabels: Record<string, string> = {
    accuracy: "Accuracy & Completeness",
    structure: "Structure & Formatting",
    clarity: "Clarity & Fluency",
    depth: "Reasoning Depth",
    conciseness: "Conciseness & Efficiency"
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="eval_charts_container">
      {/* Overview stats */}
      <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between" id="win_ratio_panel">
        <div>
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Win/Loss Distribution</h4>
          <p className="text-sm text-slate-500 mb-6">Aggregate evaluation wins based on cumulative scoring (1-5 rubrics).</p>
          
          {totalRuns === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-slate-800 rounded-lg bg-slate-950">
              <span className="text-xs text-slate-500">Run a prompt or the suite to gather win stats</span>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Giant Win Percentages */}
              <div className="flex border border-slate-800 rounded-lg overflow-hidden h-8 bg-slate-950">
                {winsA > 0 && (
                  <div 
                    style={{ width: `${pctA}%` }} 
                    className="bg-indigo-600 hover:bg-indigo-500 transition-all duration-300 flex items-center justify-center text-[10px] font-bold text-white"
                    title={`Model A Win: ${winsA}`}
                  >
                    A: {pctA}%
                  </div>
                )}
                {ties > 0 && (
                  <div 
                    style={{ width: `${pctT}%` }} 
                    className="bg-slate-700 hover:bg-slate-600 transition-all duration-300 flex items-center justify-center text-[10px] font-bold text-white"
                    title={`Tie: ${ties}`}
                  >
                    Tie: {pctT}%
                  </div>
                )}
                {winsB > 0 && (
                  <div 
                    style={{ width: `${pctB}%` }} 
                    className="bg-emerald-600 hover:bg-emerald-500 transition-all duration-300 flex items-center justify-center text-[10px] font-bold text-white"
                    title={`Model B Win: ${winsB}`}
                  >
                    B: {pctB}%
                  </div>
                )}
              </div>

              {/* Legend with details */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full"></span>
                    <span className="text-xs text-slate-300 font-medium">Model A Wins</span>
                  </div>
                  <span className="text-xs font-semibold text-slate-200">{winsA} <span className="text-slate-500">({pctA}%)</span></span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 bg-slate-700 rounded-full"></span>
                    <span className="text-xs text-slate-300 font-medium">Ties</span>
                  </div>
                  <span className="text-xs font-semibold text-slate-200">{ties} <span className="text-slate-500">({pctT}%)</span></span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 bg-emerald-600 rounded-full"></span>
                    <span className="text-xs text-slate-300 font-medium">Model B Wins</span>
                  </div>
                  <span className="text-xs font-semibold text-slate-200">{winsB} <span className="text-slate-500">({pctB}%)</span></span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-8 border-t border-slate-800 pt-4 text-[11px] text-slate-500">
          Model A: <span className="text-indigo-400 font-semibold">gemini-3.5-flash</span> <br />
          Model B: <span className="text-emerald-400 font-semibold">gemini-3.1-flash-lite</span>
        </div>
      </div>

      {/* Axis Rating Breakdown */}
      <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-6" id="rating_axes_panel">
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Comparative Rubric Scores</h4>
        <p className="text-sm text-slate-500 mb-6">Average rating across five key dimensions (1.00 to 5.00 limit).</p>

        {totalRuns === 0 ? (
          <div className="flex flex-col items-center justify-center h-56 border-2 border-dashed border-slate-800 rounded-lg bg-slate-950">
            <span className="text-xs text-slate-500">No scorecards found. Run evaluations for real-time diagnostics.</span>
          </div>
        ) : (
          <div className="space-y-5">
            {metrics.map(metric => {
              const scoreA = avgA[metric];
              const scoreB = avgB[metric];
              const maxScore = 5;
              const barAPercent = (scoreA / maxScore) * 100;
              const barBPercent = (scoreB / maxScore) * 100;

              return (
                <div key={metric} className="space-y-2">
                  <div className="flex justify-between items-end">
                    <label className="text-xs font-semibold text-slate-300">{metricLabels[metric]}</label>
                    <div className="flex space-x-4 text-xs font-bold font-mono">
                      <span className="text-indigo-400">A: {scoreA.toFixed(2)}</span>
                      <span className="text-slate-600">|</span>
                      <span className="text-emerald-400">B: {scoreB.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="space-y-1 bg-slate-950 border border-slate-800 p-2 rounded-lg">
                    {/* Model A Bar */}
                    <div className="flex items-center space-x-2">
                      <div className="w-4 text-[8px] font-bold text-slate-500 uppercase">A</div>
                      <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          style={{ width: `${barAPercent}%` }}
                          className="h-full bg-gradient-to-r from-indigo-700 to-indigo-500 rounded-full transition-all duration-500"
                        ></div>
                      </div>
                    </div>
                    {/* Model B Bar */}
                    <div className="flex items-center space-x-2">
                      <div className="w-4 text-[8px] font-bold text-slate-500 uppercase">B</div>
                      <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          style={{ width: `${barBPercent}%` }}
                          className="h-full bg-gradient-to-r from-emerald-700 to-emerald-500 rounded-full transition-all duration-500"
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
