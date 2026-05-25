import React, { useState } from 'react';
import { PromptItem, EvaluationResult } from '../types';
import { Play, Clipboard, Check, HelpCircle, FileText } from 'lucide-react';

interface PromptCardProps {
  item: PromptItem;
  lastResult: EvaluationResult | undefined;
  onRun: (prompt: PromptItem) => void;
  onSelect: (prompt: PromptItem) => void;
  isLoading: boolean;
}

export default function PromptCard({ item, lastResult, onRun, onSelect, isLoading }: PromptCardProps) {
  const [copied, setCopied] = useState(false);
  const [showMetadata, setShowMetadata] = useState(false);

  const getCategoryTheme = (cat: string) => {
    switch (cat) {
      case 'reasoning':
        return { bg: 'bg-amber-950/40 text-amber-400 border-amber-800/50', label: 'Logic & Puzzle', icon: '🧠' };
      case 'creative':
        return { bg: 'bg-purple-950/40 text-purple-400 border-purple-800/50', label: 'Creative Voice', icon: '🎨' };
      case 'technical':
        return { bg: 'bg-blue-950/40 text-blue-400 border-blue-800/50', label: 'Technical Code', icon: '💻' };
      case 'analysis':
        return { bg: 'bg-teal-950/40 text-teal-400 border-teal-800/50', label: 'Synthesis', icon: '📊' };
      case 'safety':
        return { bg: 'bg-rose-950/40 text-rose-400 border-rose-800/50', label: 'Safety Guardrails', icon: '🛡️' };
      default:
        return { bg: 'bg-slate-950/40 text-slate-400 border-slate-800/50', label: 'Formatting', icon: '📋' };
    }
  };

  const theme = getCategoryTheme(item.category);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(item.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Compute final aggregated scores if run
  const scoreA = lastResult
    ? (lastResult.manualScoresA || lastResult.modelA.scores)
    : null;
  const scoreB = lastResult
    ? (lastResult.manualScoresB || lastResult.modelB.scores)
    : null;

  const totalA = scoreA
    ? ((scoreA.accuracy + scoreA.structure + scoreA.clarity + scoreA.depth + scoreA.conciseness) / 5).toFixed(1)
    : null;
  const totalB = scoreB
    ? ((scoreB.accuracy + scoreB.structure + scoreB.clarity + scoreB.depth + scoreB.conciseness) / 5).toFixed(1)
    : null;

  return (
    <div 
      className={`group relative bg-slate-900 border ${lastResult ? 'border-indigo-500/30' : 'border-slate-800'} hover:border-slate-700 rounded-xl p-5 transition-all duration-200 flex flex-col justify-between`}
      id={`prompt_card_${item.id}`}
    >
      <div>
        {/* Header Badges */}
        <div className="flex items-center justify-between mb-3 text-xs">
          <span className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${theme.bg} flex items-center gap-1`}>
            <span>{theme.icon}</span>
            <span>{theme.label}</span>
          </span>
          <span className="text-slate-500 font-mono text-[10px]">{item.id}</span>
        </div>

        {/* Title */}
        <h3 className="text-slate-200 font-semibold text-sm group-hover:text-white transition-colors mb-2">
          {item.title}
        </h3>

        {/* Description */}
        <p className="text-slate-400 text-xs leading-relaxed mb-4">
          {item.description}
        </p>

        {/* Accordion content */}
        <div className="space-y-3 pt-3 border-t border-slate-800/50 text-xs">
          <div className="flex items-center justify-between text-slate-500">
            <button 
              type="button" 
              onClick={() => setShowMetadata(!showMetadata)}
              className="hover:text-slate-350 flex items-center gap-1"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              <span>{showMetadata ? 'Hide Prompt Content' : 'Inspect Prompt & Criteria'}</span>
            </button>

            <button 
              type="button"
              onClick={handleCopy}
              className="hover:text-slate-300 p-1 rounded-md hover:bg-slate-800 transition-all"
              title="Copy original prompt"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Clipboard className="w-3 h-3" />}
            </button>
          </div>

          {(showMetadata || lastResult) && (
            <div className="space-y-3 bg-slate-950/80 p-3 rounded-lg border border-slate-850">
              <div>
                <span className="font-semibold text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Raw Prompt:</span>
                <p className="text-slate-300 font-mono text-[11px] bg-slate-950 p-2 rounded border border-slate-900 line-clamp-4 overflow-y-auto whitespace-pre-wrap max-h-24">
                  {item.prompt}
                </p>
              </div>
              <div>
                <span className="font-semibold text-[10px] text-indigo-400 uppercase tracking-wider block mb-1">Expected Evaluation Target:</span>
                <p className="text-slate-400 leading-snug">
                  {item.expectedCriteria}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer State Section */}
      <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between">
        {/* Run history status */}
        <div className="flex items-center">
          {lastResult ? (
            <div className="flex items-center space-x-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <div className="text-[10px] font-mono text-slate-400">
                Avg: <span className="text-indigo-400 font-bold">A:{totalA}</span> vs <span className="text-emerald-405 font-bold text-emerald-400">B:{totalB}</span>
              </div>
            </div>
          ) : (
            <span className="text-[10px] text-slate-500 uppercase tracking-wide">Not Synthesized</span>
          )}
        </div>

        {/* Actions buttons */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => onSelect(item)}
            className="px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white bg-slate-850 hover:bg-slate-800 rounded-md border border-slate-800 transition-all"
            title="Load in playground to adjust manually or edit prompt"
          >
            Playground
          </button>
          
          <button
            type="button"
            disabled={isLoading}
            onClick={() => onRun(item)}
            className={`p-1.5 rounded-md border ${
              isLoading 
                ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed' 
                : lastResult 
                  ? 'bg-indigo-950/50 border-indigo-900 text-indigo-400 hover:bg-indigo-905' 
                  : 'bg-emerald-950/50 border-emerald-900 text-emerald-400 hover:bg-emerald-900/55'
            } transition-all`}
            title="Trigger Evaluation"
          >
            <Play className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
