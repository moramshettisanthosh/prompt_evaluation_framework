import React, { useState, useEffect } from 'react';
import { PROMPT_SUITE, SCORING_CRITERIA_DEFINITIONS } from './data/prompts';
import { PromptItem, EvaluationResult, PromptCategory, ScoringCriteria, SuiteStats } from './types';
import EvaluationChart from './components/EvaluationChart';
import { 
  Play, 
  Sparkles, 
  Layers, 
  RotateCcw, 
  ChevronRight, 
  HelpCircle, 
  Check, 
  AlertCircle, 
  ArrowRight, 
  CheckCircle2, 
  Sliders, 
  Terminal, 
  BookOpen,
  LineChart, 
  Cpu, 
  Award,
  Maximize2,
  Lock,
  Compass,
  AlertTriangle
} from 'lucide-react';

const LOCAL_STORAGE_KEY = 'prompt_eval_suite_results';

// Initial pre-seeded historical comparison evaluations to make the analytics rich on first load
const INITIAL_HISTORICAL_EVALUATIONS: EvaluationResult[] = [
  {
    id: "seed-reasoning-01",
    promptId: "reasoning-01",
    promptText: "On a small lake, there is a single patch of lily pads. Every day, the patch doubles in size. If it takes 48 days for the patch to completely cover the entire lake, how many days does it take for the patch to cover exactly half of the lake? Explain your reasoning in a single step.",
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
    modelA: {
      modelName: "gemini-3.5-flash",
      output: "It takes 47 days. Since the patch doubles in size every day, if it covers the entire lake on day 48, it must have covered half of the lake on the previous day (day 47) to double and fully cover it the next day.",
      scores: { accuracy: 5, structure: 5, clarity: 5, depth: 3, conciseness: 5 },
      feedback: {
        accuracy: "The mathematical deduction is perfectly correct and directly answered.",
        structure: "Excellent structure and clean presentation.",
        clarity: "No wordiness, straightforward explanation.",
        depth: "Satisfies the standard single-step explanation constraint perfectly.",
        conciseness: "Highly efficient response.",
        general: "Perfect evaluation on this standard math puzzle."
      }
    },
    modelB: {
      modelName: "gemini-3.1-flash-lite",
      output: "Let's figure this out step by step. If it doubles every day, we are looking at exponential growth. \nLet $L$ be the size of the lake. Day 48 = $L$.\nSo Day $x$ = 0.5 * $L$.\nSince it doubles every day: Day 48 = 2 * (Day 47).\nTherefore, 100% of the lake core on Day 48 means it was exactly 50% covered on Day 47. \nThus, it takes **47 days** to cover exactly half of the lake.",
      scores: { accuracy: 5, structure: 4, clarity: 4, depth: 4, conciseness: 3 },
      feedback: {
        accuracy: "The final answer is correct (47 days).",
        structure: "Good markdown formula notations, though slightly busy formatting.",
        clarity: "Clear steps, but has more fluff than necessary.",
        depth: "Provides more detailed algebra step breakdowns, showing solid logic.",
        conciseness: "Over-explained for a 'single step' request.",
        general: "Strong math, but did not respect the strict single-step format constraint completely."
      }
    },
    comparisonSummary: "Model A was significantly better because it respected the single-step direct response constraint while remaining mathematically flawless, whereas Model B gave unnecessary algebraic equations."
  },
  {
    id: "seed-creative-01",
    promptId: "creative-01",
    promptText: "Write a high-concept 150-word description of a supermassive black hole. However, you are strictly forbidden from using astronomical terms (e.g., gravity, star, light, space, physics, singularity, void). You must describe it exclusively using the mechanics, craftsmanship, and parts of an antique physical clock (e.g., gears, spring, pendulum, escapement, jewels, winding, dial, brass).",
    timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
    modelA: {
      modelName: "gemini-3.5-flash",
      output: "At the core of the winding is a grand brass masterspring of unfathomable magnitude. It is a mainspring so tightly wound, so immensely coiled, that it pulls all surrounding gears into its relentless rotation. There are no ticking hands here, for the dial is bent inward, crushed by the pure tension of the torque. Every brass tick is dragged down toward the center gear, where the escapement slips forever. The pendulum swings down but can never swing back up, frozen in mid-beat. This is the dark, silent regulator of the grand timepiece. As wheels approach the axis, their teeth strip away, ground into dust by the infinite kinetic drag. It is an eternal winding from which no tick, no spark, no tiny bronze cog can ever escape.",
      scores: { accuracy: 5, structure: 5, clarity: 5, depth: 4, conciseness: 5 },
      feedback: {
        accuracy: "Perfect adherence. Successfully excluded all forbidden words (gravity, space, light, etc.) and fully mapped the concept to clock mechanics.",
        structure: "Gorgeously structured narrative with smooth transitions.",
        clarity: "Outstanding fluency and literary tone.",
        depth: "Creative analogies are deep, rich, and cohesive.",
        conciseness: "Highly compact and impactful, around 140 words.",
        general: "An outstanding creative translation of a black hole into the steampunk domain."
      }
    },
    modelB: {
      modelName: "gemini-3.1-flash-lite",
      output: "This is a giant clockwork wheel. A deep brass gears machine that pulls everything inside. The spring is so dense and heavy that the gears twist and break. It draws neighboring clocks in. Time stops ticking near this clock machine because the escapement wheel has locked up permanently. Light cannot escape... wait, I mean the gold reflection is missing. Brass parts fall forever into the dark gears, getting squeezed and wound into the main anchor. This is a clock singularity that eats all other watches around it.",
      scores: { accuracy: 2, structure: 3, clarity: 3, depth: 2, conciseness: 4 },
      feedback: {
        accuracy: "Failed constraints. Used forbidden terms: 'singularity' and almost slipped up on 'light'.",
        structure: "Lacks structural polish; is disjointed.",
        clarity: "Mild grammatical awkwardness ('a deep brass gears machine').",
        depth: "Superficial analogical application.",
        conciseness: "Decent wordcount but of low vocabulary value.",
        general: "Failed key lexical negative constraints, rendering the outcome poor."
      }
    },
    comparisonSummary: "Model A performed exceptionally well, respecting all negative constraints and constructing beautiful prose. Model B failed by utilizing the forbidden word 'singularity' and struggling with conceptual coherence."
  },
  {
    id: "seed-technical-03",
    promptId: "technical-03",
    promptText: "Describe why the following JavaScript loop prints 'Task 5 completed' five separate times instead of ticking up from 1 to 5, and edit the snippet to make sure it prints the integers in order. Detail two alternative ways to fix it (one using modern scope keywords and one using functional scope closures).",
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    modelA: {
      modelName: "gemini-3.5-flash",
      output: "### Why the Bug Occurs\n\nThe variable `i` is declared using `var`, which has **function scope** (or global, if not inside a function), rather than **block scope**. \nBy the time the asynchronous `setTimeout` callbacks fire (after 1000–5000ms), the loop has already completely finished executing, leaving `i` bound to its final value of `6` (the condition `i <= 5` fails on 6). Thus, all callbacks access the same shared variable `i` which prints `6` (or `5` if modified).\n\n### Fix 1: Block Scope Blockage (let Keyword)\n```javascript\nfor (let i = 1; i <= 5; i++) {\n  setTimeout(function() {\n    console.log('Task ' + i + ' completed');\n  }, i * 1000);\n}\n```\nReplacing `var` with `let` binds `i` locally to each block iteration, initializing a new binding for each step.\n\n### Fix 2: Functional Closure (IIFE)\n```javascript\nfor (var i = 1; i <= 5; i++) {\n  (function(currentI) {\n    setTimeout(function() {\n      console.log('Task ' + currentI + ' completed');\n    }, currentI * 1000);\n  })(i);\n}\n```",
      scores: { accuracy: 5, structure: 5, clarity: 5, depth: 5, conciseness: 4 },
      feedback: {
        accuracy: "Highly accurate explanation of dynamic closures and scope bindings.",
        structure: "Beautiful markdown layout with clear separation of code segments.",
        clarity: "Extremely fluent and clear to follow.",
        depth: "Excellent exploration of binding environments on each iteration.",
        conciseness: "Clean, though slightly verbose on scoping theory.",
        general: "A textbook-grade technical explanation."
      }
    },
    modelB: {
      modelName: "gemini-3.1-flash-lite",
      output: "The reason it prints Task 5 five times is because `var` has global block scope. So when the timer runs of 1 second, the loop has already completed and `i` equals 5.\n\nTo fix it, you can just use `let`:\n```javascript\nfor (let i = 1; i <= 5; i++) {\n  setTimeout(() => {\n    console.log('Task ' + i + ' completed');\n  }, i * 1000);\n}\n```\n\nAlternatively, you can call a custom function passing `i` to isolate scope:\n```javascript\nfunction runTask(index) {\n  setTimeout(() => {\n     console.log('Task ' + index + ' completed');\n  }, index * 1000);\n}\nfor (var i = 1; i <= 5; i++) {\n  runTask(i);\n}\n```",
      scores: { accuracy: 4, structure: 4, clarity: 4, depth: 3, conciseness: 5 },
      feedback: {
        accuracy: "Minor mistake: claims `i` ends up as `5`, when it actually terminates on `6` for the conditional loop checks, and incorrectly calls var 'global block scope' instead of function scope.",
        structure: "Clear and highly readable formatting.",
        clarity: "Excellent code clarity.",
        depth: "Under-explained. Does not clearly explain how functional parameters isolate namespaces.",
        conciseness: "Short and to the point.",
        general: "Good practical code, but has minor conceptual inaccuracies."
      }
    },
    comparisonSummary: "Model A mathematically defined the loop bounds properly (i reaching 6 on failure) and correctly explained function scoping, whereas Model B had technical phrasing errors (calling it global block scope) and got the final variable loop state slightly wrong."
  }
];

export default function App() {
  const [activePrompt, setActivePrompt] = useState<PromptItem>(PROMPT_SUITE[0]);
  const [promptText, setPromptText] = useState<string>(PROMPT_SUITE[0].prompt);
  const [systemInstruction, setSystemInstruction] = useState<string>(
    "Provide objective responses strictly under the prompt constraints. Perform necessary step-by-step logic checks prior to generating output."
  );
  
  // Model Configurations
  const [modelA, setModelA] = useState<string>("gemini-3.5-flash");
  const [modelB, setModelB] = useState<string>("gemini-3.1-flash-lite");

  // Evaluation History state
  const [history, setHistory] = useState<EvaluationResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<EvaluationResult | null>(null);

  // Loading States
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [isSuiteRunning, setIsSuiteRunning] = useState<boolean>(false);
  const [suiteProgress, setSuiteProgress] = useState<number>(0);
  const [suiteCurrentIndex, setSuiteCurrentIndex] = useState<number>(0);
  const [cancelSuite, setCancelSuite] = useState<boolean>(false);
  const [showOnlyCategory, setShowOnlyCategory] = useState<PromptCategory | 'all'>('all');

  // Key Status Error Check
  const [apiKeyValid, setApiKeyValid] = useState<boolean | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Manual override scoring toggles
  const [isEditingScores, setIsEditingScores] = useState<boolean>(false);
  const [manualScoresA, setManualScoresA] = useState<ScoringCriteria>({ accuracy: 5, structure: 5, clarity: 5, depth: 5, conciseness: 5 });
  const [manualScoresB, setManualScoresB] = useState<ScoringCriteria>({ accuracy: 5, structure: 5, clarity: 5, depth: 5, conciseness: 5 });

  // Load results from localStorage or pre-seed
  useEffect(() => {
    // Check API Key
    fetch('/api/key-check')
      .then(r => r.json())
      .then(data => {
        setApiKeyValid(data.configured);
      })
      .catch(() => {
        setApiKeyValid(false);
      });

    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.length > 0) {
          setHistory(parsed);
          setSelectedResult(parsed[0]);
          return;
        }
      } catch (err) {
        console.error("Error reading stored diagnostics", err);
      }
    }
    // Fallback to initial seeds
    setHistory(INITIAL_HISTORICAL_EVALUATIONS);
    setSelectedResult(INITIAL_HISTORICAL_EVALUATIONS[0]);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_HISTORICAL_EVALUATIONS));
  }, []);

  const handleSelectPrompt = (item: PromptItem) => {
    setActivePrompt(item);
    setPromptText(item.prompt);
    
    // Find if already ran previously
    const existing = history.find(h => h.promptId === item.id);
    if (existing) {
      setSelectedResult(existing);
    }
  };

  // Run a single evaluation
  const runEvaluation = async (itemToRun: PromptItem, customText?: string) => {
    setIsEvaluating(true);
    setValidationError(null);
    const textToSend = customText || promptText;

    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptId: itemToRun.id,
          promptText: textToSend,
          modelA,
          modelB,
          systemInstruction
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || errorData.error || "Evaluation request failed on server.");
      }

      const result: EvaluationResult = await response.ok ? await response.json() : null;
      if (result) {
        // Update history, replacing existing ones with same promptId if needed
        setHistory(prev => {
          const filtered = prev.filter(p => p.promptId !== itemToRun.id);
          const updated = [result, ...filtered];
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
          return updated;
        });
        setSelectedResult(result);
      }
    } catch (e: any) {
      setValidationError(e.message || "An unexpected network error occurred.");
    } finally {
      setIsEvaluating(false);
    }
  };

  // Automated suite runner: evaluates all 20 prompts sequentially in modern async loops helper
  const runBatchSuite = async () => {
    if (isSuiteRunning) return;
    setIsSuiteRunning(true);
    setSuiteProgress(0);
    setSuiteCurrentIndex(0);
    setValidationError(null);
    setCancelSuite(false);

    let localHistory = [...history];

    const totalPromptsToRun = PROMPT_SUITE.length;

    for (let i = 0; i < totalPromptsToRun; i++) {
      // Check cancellation flag
      let shouldCancel = false;
      setCancelSuite(current => {
        shouldCancel = current;
        return current;
      });
      if (shouldCancel) {
        break;
      }

      const item = PROMPT_SUITE[i];
      setSuiteCurrentIndex(i + 1);
      
      try {
        const response = await fetch('/api/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            promptId: item.id,
            promptText: item.prompt,
            modelA,
            modelB,
            systemInstruction
          })
        });

        if (response.ok) {
          const result: EvaluationResult = await response.json();
          localHistory = localHistory.filter(h => h.promptId !== item.id);
          localHistory = [result, ...localHistory];
          setHistory(localHistory);
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(localHistory));
          setSelectedResult(result);
        } else {
          console.warn(`Failed to process evaluation for prompt index ${item.id}`);
        }
      } catch (err) {
        console.error(`Error running suite prompt ${item.id}`, err);
      }

      setSuiteProgress(Math.round(((i + 1) / totalPromptsToRun) * 100));
    }

    setIsSuiteRunning(false);
  };

  const handleResetHistory = () => {
    if (window.confirm("Are you sure you want to completely clear evaluation metrics history and re-seed defaults?")) {
      setHistory(INITIAL_HISTORICAL_EVALUATIONS);
      setSelectedResult(INITIAL_HISTORICAL_EVALUATIONS[0]);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_HISTORICAL_EVALUATIONS));
    }
  };

  const startManualMetricOverride = () => {
    if (!selectedResult) return;
    setManualScoresA(selectedResult.manualScoresA || selectedResult.modelA.scores);
    setManualScoresB(selectedResult.manualScoresB || selectedResult.modelB.scores);
    setIsEditingScores(true);
  };

  const saveManualScores = () => {
    if (!selectedResult) return;
    const updatedResult: EvaluationResult = {
      ...selectedResult,
      manualScoresA,
      manualScoresB
    };

    setHistory(prev => {
      const updated = prev.map(item => item.id === selectedResult.id ? updatedResult : item);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
    setSelectedResult(updatedResult);
    setIsEditingScores(false);
  };

  // Math totals
  const getPromptStatusIcon = (id: string) => {
    const found = history.find(h => h.promptId === id);
    if (found) return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    return <div className="w-4 h-4 rounded-full border border-[#2A2D35]" />;
  };

  // Filtering prompts count
  const filteredPrompts = PROMPT_SUITE.filter(p => showOnlyCategory === 'all' || p.category === showOnlyCategory);

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-[#E0E0E0] font-sans flex flex-col" id="prompt_refine_root">
      
      {/* API Key missing banner */}
      {apiKeyValid === false && (
        <div className="bg-amber-950/85 border-b border-amber-800 p-3 text-center flex items-center justify-center space-x-2 text-xs text-amber-200" id="api_key_banner">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
          <span>
            <strong>GEMINI_API_KEY Missing:</strong> Your evaluation workspace is running in sandbox visualization mode. Add your API key in **Settings &gt; Secrets** to trigger real-time AI judgment.
          </span>
        </div>
      )}

      {/* Evaluation Suite Ongoing progress bar */}
      {isSuiteRunning && (
        <div className="bg-[#12141A] border-b border-indigo-900/45 px-6 py-3 flex items-center justify-between" id="suite_running_status_rail">
          <div className="flex items-center space-x-4">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
            </span>
            <div className="text-xs">
              <span className="text-[#D4AF37] font-bold font-serif italic mr-1">Batch Testing Suite Run:</span>
              <span className="text-slate-350">Evaluating Prompt {suiteCurrentIndex} of 20 </span>
              <span className="text-slate-500">({suiteProgress}%)</span>
            </div>
            <div className="w-56 bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900">
              <div className="bg-indigo-500 h-full transition-all duration-300" style={{ width: `${suiteProgress}%` }}></div>
            </div>
          </div>
          <button 
            type="button"
            onClick={() => setCancelSuite(true)}
            className="px-3 py-1 bg-red-950/50 hover:bg-red-900/60 border border-red-900/65 rounded text-[11px] text-red-200 uppercase tracking-wider font-semibold"
          >
            Interrupt Suite
          </button>
        </div>
      )}

      {/* Main APP Header */}
      <header className="h-16 shrink-0 flex items-center justify-between px-6 lg:px-8 bg-[#0F1115] border-b border-[#2A2D35]" id="app_header">
        <div className="flex items-center space-x-3.5">
          <div className="w-9 h-9 bg-[#D4AF37] rounded flex items-center justify-center font-serif italic text-[#0A0B0E] font-extrabold text-2xl shadow-xl">P</div>
          <div>
            <h1 className="text-lg font-serif italic tracking-wide text-[#F5F5F5] flex items-center gap-2">
              PromptRefine
              <span className="bg-slate-950 border border-[#2A2D35] text-[#7A7D85] font-sans not-italic text-[9px] px-2 py-0.5 rounded uppercase tracking-widest font-bold">
                Framework 3.5
              </span>
            </h1>
            <p className="text-[10px] text-slate-500 font-sans tracking-tight">Enterprise Prompt Evaluation & Scoring Matrix</p>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center space-x-4">
          <button
            type="button"
            disabled={isSuiteRunning || isEvaluating}
            onClick={runBatchSuite}
            className={`px-4 py-2 border ${
              isSuiteRunning 
                ? 'bg-slate-900 border-slate-800 text-slate-600' 
                : 'bg-indigo-950/40 border-indigo-900 text-indigo-400 hover:bg-indigo-900/50'
            } text-xs uppercase tracking-wider font-bold rounded-sm transition-all flex items-center gap-1.5`}
            id="batch_suite_trigger_btn"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isSuiteRunning ? `Running Suite (${suiteProgress}%)` : `Run Suite (20 Prompts)`}</span>
          </button>

          <button
            type="button"
            onClick={handleResetHistory}
            className="p-2 border border-[#2A2D35] hover:bg-[#1A1D23] rounded transition-colors text-slate-400 hover:text-white"
            title="Reset history and reload default seed comparisons"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Workspace Grid */}
      <main className="flex-1 flex flex-col xl:flex-row overflow-hidden min-h-0" id="workspace_container">
        
        {/* SIDEBAR: Loaded prompt collection (20) */}
        <aside className="w-full xl:w-80 bg-[#0F1115] border-b xl:border-b-0 xl:border-r border-[#2A2D35] flex flex-col shrink-0 overflow-y-auto max-h-[400px] xl:max-h-none" id="prompt_suite_aside">
          <div className="p-4 border-b border-[#2A2D35] space-y-3 shrink-0">
            <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded border border-[#2A2D35]">
              <div className="flex items-center space-x-2">
                <Layers className="w-4 h-4 text-[#D4AF37]" />
                <span className="text-xs uppercase tracking-widest font-bold text-[#D4AF37]">Prompt Suite</span>
              </div>
              <span className="text-xs font-mono font-bold bg-[#1C1E24]/80 px-2 py-0.5 rounded text-white border border-[#2A2D35]">
                {history.length} / 20 Done
              </span>
            </div>

            {/* Category selection filters */}
            <div className="flex flex-wrap gap-1" id="category_filters">
              {(['all', 'reasoning', 'creative', 'technical', 'analysis', 'safety'] as const).map(cat => (
                <button
                  key={cat}
                  onClick={() => setShowOnlyCategory(cat)}
                  className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded transition-all border ${
                    showOnlyCategory === cat 
                      ? 'bg-[#D4AF37] text-[#0A0B0E] border-[#D4AF37]' 
                      : 'bg-slate-950 text-[#7A7D85] border-[#2A2D35] hover:text-white hover:bg-slate-900'
                  }`}
                >
                  {cat === 'all' ? 'All' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Prompts list */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1" id="prompt_list_scroller">
            {filteredPrompts.map((item, index) => {
              const runs = history.filter(h => h.promptId === item.id);
              const isSelected = activePrompt.id === item.id;

              return (
                <div 
                  key={item.id}
                  onClick={() => handleSelectPrompt(item)}
                  className={`p-3 rounded transition-all cursor-pointer border ${
                    isSelected 
                      ? 'bg-[#1A1D23] border-[#2A2D35] border-l-4 border-l-[#D4AF37]' 
                      : 'border-transparent hover:bg-[#12141A]/60'
                  }`}
                  id={`sidebar_prompt_${item.id}`}
                >
                  <div className="flex items-start justify-between">
                    <p className={`text-xs truncate ${isSelected ? 'text-white font-medium' : 'text-slate-400'}`}>
                      {index + 1}. {item.title}
                    </p>
                    <span className="ml-1 justify-end mt-0.5" title={runs.length ? 'Evaluated' : 'Pending Evaluation'}>
                      {getPromptStatusIcon(item.id)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2.5">
                    <span className="text-[9px] uppercase tracking-widest font-semibold px-1.5 py-0.5 bg-slate-950/60 rounded border border-slate-800 text-slate-500">
                      {item.category}
                    </span>
                    {runs.length > 0 && (
                      <span className="text-[10px] font-mono font-bold text-[#D4AF37]">
                        Evaluated
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Dynamic Evaluation Playground */}
        <div className="flex-1 flex flex-col bg-[#0A0B0E] overflow-auto min-h-0" id="playground_flow">
          
          {/* Active Prompt Settings & System Box */}
          <div className="p-6 border-b border-[#2A2D35] bg-[#0F1115]/50 flex flex-col gap-5 lg:gap-6 shrink-0" id="editor_workspace">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-[#7A7D85] font-extrabold block mb-1">
                  Active Sandbox Context
                </span>
                <h2 className="text-xl font-serif italic text-white flex items-center gap-2">
                  {activePrompt.title}
                  <span className="text-xs uppercase tracking-widest not-italic px-2 py-0.5 bg-slate-950 text-slate-550 border border-[#2A2D35] rounded font-sans text-slate-400">
                    Category: {activePrompt.category}
                  </span>
                </h2>
              </div>

              {/* Models selection widgets */}
              <div className="flex items-center space-x-3 bg-slate-950 p-2 rounded border border-[#2A2D35] w-full lg:w-auto" id="model_selection_row">
                <div className="flex flex-col">
                  <span className="text-[8px] text-[#7A7D85] uppercase tracking-widest font-bold">Model Alpha (A)</span>
                  <select 
                    value={modelA}
                    onChange={(e) => setModelA(e.target.value)}
                    className="bg-[#0A0B0E] border-none text-[11px] font-semibold text-[#D4AF37] focus:ring-0 cursor-pointer p-0 select-none outline-none"
                  >
                    <option value="gemini-3.5-flash">gemini-3.5-flash (Default)</option>
                    <option value="gemini-1.5-pro">gemini-1.5-pro</option>
                    <option value="gemini-1.5-flash">gemini-1.5-flash</option>
                    <option value="gemini-1.0-pro">gemini-1.0-pro</option>
                  </select>
                </div>
                <div className="h-6 w-[1.5px] bg-[#2A2D35]"></div>
                <div className="flex flex-col">
                  <span className="text-[8px] text-[#7A7D85] uppercase tracking-widest font-bold">Model Omega (B)</span>
                  <select 
                    value={modelB}
                    onChange={(e) => setModelB(e.target.value)}
                    className="bg-[#0A0B0E] border-none text-[11px] font-semibold text-teal-400 focus:ring-0 cursor-pointer p-0 select-none outline-none"
                  >
                    <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite</option>
                    <option value="gemini-1.5-flash">gemini-1.5-flash</option>
                    <option value="gemini-1.5-pro">gemini-1.5-pro</option>
                  </select>
                </div>
              </div>
            </div>

            {/* System Instructions Settings Accordion */}
            <div className="bg-[#12141A] border border-[#2A2D35] rounded p-3 space-y-2">
              <div className="flex items-center space-x-2">
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-[10px] uppercase tracking-widest text-[#7A7D85] font-bold">System Directive Overrides</span>
              </div>
              <input 
                type="text"
                value={systemInstruction}
                onChange={(e) => setSystemInstruction(e.target.value)}
                placeholder="Declare standard agent guidelines/formatting expectations..."
                className="w-full bg-[#1A1D23] border border-[#2A2D35] placeholder-slate-650 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            {/* Interactive textarea */}
            <div className="relative" id="prompt_textarea_block">
              <span className="absolute -top-2.5 left-4 px-2 bg-[#0A0B0E] text-[9.5px] uppercase tracking-widest text-[#7A7D85] font-extrabold border border-transparent">
                Prompt Payload
              </span>
              <textarea
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="Adjust core evaluation objectives..."
                className="w-full h-32 bg-[#12141A] border border-[#2A2D35] hover:border-slate-700/80 rounded-lg p-4 pt-5 text-sm text-[#F5F5F5] font-serif focus:ring-1 focus:ring-[#D4AF37] focus:outline-none resize-none transition-all"
              />
              
              <div className="absolute bottom-3 right-3 flex items-center space-x-2">
                <button
                  type="button"
                  disabled={isEvaluating}
                  onClick={() => runEvaluation(activePrompt)}
                  className={`bg-[#D4AF37] text-[#0A0B0E] text-[10px] font-bold uppercase tracking-wider px-5 py-2 rounded-sm shadow-xl hover:bg-[#F5D05B] transition-all duration-150 flex items-center space-x-1.5 cursor-pointer`}
                >
                  {isEvaluating ? (
                    <>
                      <div className="animate-spin rounded-full h-2.5 w-2.5 border-b-2 border-[#0A0B0E]" />
                      <span>Judging...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-current" />
                      <span>Execute Sandbox Comparison</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Error alerts */}
            {validationError && (
              <div className="bg-red-950/40 border border-red-900 rounded p-3 flex items-center space-x-3 text-red-300 text-xs" id="eval_error_box">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}
          </div>

          {/* Multi-Pane Output side-by-side & Evaluation Judge details */}
          <div className="p-6 space-y-6" id="evaluated_result_panel">
            {selectedResult ? (
              <div className="space-y-6">
                
                {/* Side-by-Side Outputs */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="outputs_split_grid">
                  
                  {/* Model Alpha (A) */}
                  <div className="flex flex-col bg-[#12141A] rounded-lg border border-[#2A2D35] overflow-hidden" id="model_output_a">
                    <div className="p-3 bg-[#1A1D23] border-b border-[#2A2D35] flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                        <span className="text-[11px] uppercase tracking-wider font-extrabold text-[#D4AF37]">
                          Model Alpha (A): <span className="text-white hover:underline">{selectedResult.modelA.modelName}</span>
                        </span>
                      </div>
                      <span className="text-[9px] bg-[#0A0B0E] px-2 py-0.5 border border-[#2A2D35] text-indigo-400 font-mono font-bold rounded">
                        SCORE: {((selectedResult.manualScoresA ? (selectedResult.manualScoresA.accuracy + selectedResult.manualScoresA.structure + selectedResult.manualScoresA.clarity + selectedResult.manualScoresA.depth + selectedResult.manualScoresA.conciseness) : (selectedResult.modelA.scores.accuracy + selectedResult.modelA.scores.structure + selectedResult.modelA.scores.clarity + selectedResult.modelA.scores.depth + selectedResult.modelA.scores.conciseness)) / 5).toFixed(1)} / 5.0
                      </span>
                    </div>

                    {/* Output Render block */}
                    <div className="p-4 flex-1 text-xs leading-relaxed text-[#B0B3B8] font-mono whitespace-pre-wrap max-h-96 overflow-y-auto bg-[#0C0D12]">
                      {selectedResult.modelA.output}
                    </div>

                    {/* Model A Evaluation Critics */}
                    <div className="p-3 bg-[#0F1115] border-t border-[#2A2D35]">
                      <span className="text-[9px] font-bold text-[#7A7D85] uppercase tracking-widest block mb-2">Detailed Criticism Matrix (A):</span>
                      <div className="grid grid-cols-5 gap-2 text-center text-[10px]">
                        {SCORING_CRITERIA_DEFINITIONS.map(cri => {
                          const originalScore = selectedResult.modelA.scores[cri.key as keyof ScoringCriteria] || 0;
                          const displayScore = selectedResult.manualScoresA 
                            ? (selectedResult.manualScoresA[cri.key as keyof ScoringCriteria] || 0)
                            : originalScore;
                          return (
                            <div key={cri.key} className="bg-slate-950 p-1.5 rounded border border-[#2A2D35]" title={cri.description}>
                              <span className="block text-[8px] text-[#7A7D85] truncate font-medium">{cri.name.slice(0, 10)}</span>
                              <span className="font-serif text-[#D4AF37] font-bold text-xs">{displayScore}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Model Omega (B) */}
                  <div className="flex flex-col bg-[#12141A] rounded-lg border border-[#2A2D35] overflow-hidden" id="model_output_b">
                    <div className="p-3 bg-[#1A1D23] border-b border-[#2A2D35] flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                        <span className="text-[11px] uppercase tracking-wider font-extrabold text-[#7A7D85]">
                          Model Omega (B): <span className="text-white hover:underline">{selectedResult.modelB.modelName}</span>
                        </span>
                      </div>
                      <span className="text-[9px] bg-[#0A0B0E] px-2 py-0.5 border border-[#2A2D35] text-emerald-400 font-mono font-bold rounded">
                        SCORE: {((selectedResult.manualScoresB ? (selectedResult.manualScoresB.accuracy + selectedResult.manualScoresB.structure + selectedResult.manualScoresB.clarity + selectedResult.manualScoresB.depth + selectedResult.manualScoresB.conciseness) : (selectedResult.modelB.scores.accuracy + selectedResult.modelB.scores.structure + selectedResult.modelB.scores.clarity + selectedResult.modelB.scores.depth + selectedResult.modelB.scores.conciseness)) / 5).toFixed(1)} / 5.0
                      </span>
                    </div>

                    {/* Output Render block */}
                    <div className="p-4 flex-1 text-xs leading-relaxed text-[#B0B3B8] font-mono whitespace-pre-wrap max-h-96 overflow-y-auto bg-[#0C0D12]">
                      {selectedResult.modelB.output}
                    </div>

                    {/* Model B Evaluation Critics */}
                    <div className="p-3 bg-[#0F1115] border-t border-[#2A2D35]">
                      <span className="text-[9px] font-bold text-[#7A7D85] uppercase tracking-widest block mb-2">Detailed Criticism Matrix (B):</span>
                      <div className="grid grid-cols-5 gap-2 text-center text-[10px]">
                        {SCORING_CRITERIA_DEFINITIONS.map(cri => {
                          const originalScore = selectedResult.modelB.scores[cri.key as keyof ScoringCriteria] || 0;
                          const displayScore = selectedResult.manualScoresB 
                            ? (selectedResult.manualScoresB[cri.key as keyof ScoringCriteria] || 0)
                            : originalScore;
                          return (
                            <div key={cri.key} className="bg-slate-950 p-1.5 rounded border border-[#2A2D35]" title={cri.description}>
                              <span className="block text-[8px] text-[#7A7D85] truncate font-medium">{cri.name.slice(0, 10)}</span>
                              <span className="font-serif text-teal-400 font-bold text-xs">{displayScore}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                </div>

                {/* Analytical Verdict & Comparison */}
                <div className="bg-[#12141A] rounded-lg border border-[#2A2D35] p-5" id="analytical_verdict_block">
                  <div className="flex justify-between items-center mb-4 border-b border-[#2A2D35] pb-3">
                    <div className="flex items-center space-x-2">
                      <Award className="w-4 h-4 text-[#D4AF37]" />
                      <span className="text-xs uppercase tracking-widest font-bold text-[#D4AF37]">
                        Executive LLM-as-a-Judge Comparative Verdict
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={startManualMetricOverride}
                      className="px-3 py-1 bg-indigo-950/40 hover:bg-indigo-900/60 border border-indigo-900 border-dashed rounded text-[10px] text-indigo-300 uppercase tracking-widest font-bold transition-all"
                    >
                      Calibrate Scoring Manuals
                    </button>
                  </div>

                  {isEditingScores ? (
                    <div className="bg-slate-950 p-4 border border-[#2A2D35] rounded-lg space-y-4 mb-4">
                      <h4 className="text-xs font-semibold text-slate-350 uppercase">Overriding Analytical Sliders:</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        
                        {/* Model A Manual Editor */}
                        <div className="space-y-3">
                          <span className="text-[10px] uppercase font-bold text-[#D4AF37]">Model Alpha Override Ratings</span>
                          {SCORING_CRITERIA_DEFINITIONS.map(cri => (
                            <div key={cri.key} className="flex justify-between items-center text-xs">
                              <span className="text-slate-400 text-[11px]">{cri.name}</span>
                              <div className="flex items-center space-x-2">
                                <input 
                                  type="range" 
                                  min="1" 
                                  max="5" 
                                  value={manualScoresA[cri.key as keyof ScoringCriteria] || 1}
                                  onChange={(e) => setManualScoresA(prev => ({ ...prev, [cri.key]: parseInt(e.target.value) }))}
                                  className="w-24 accent-[#D4AF37]"
                                />
                                <span className="font-mono font-bold text-[#D4AF37] w-4 text-right">
                                  {manualScoresA[cri.key as keyof ScoringCriteria]}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Model B Override */}
                        <div className="space-y-3">
                          <span className="text-[10px] uppercase font-bold text-teal-400">Model Omega Override Ratings</span>
                          {SCORING_CRITERIA_DEFINITIONS.map(cri => (
                            <div key={cri.key} className="flex justify-between items-center text-xs">
                              <span className="text-slate-400 text-[11px]">{cri.name}</span>
                              <div className="flex items-center space-x-2">
                                <input 
                                  type="range" 
                                  min="1" 
                                  max="5" 
                                  value={manualScoresB[cri.key as keyof ScoringCriteria] || 1}
                                  onChange={(e) => setManualScoresB(prev => ({ ...prev, [cri.key]: parseInt(e.target.value) }))}
                                  className="w-24 accent-teal-400"
                                />
                                <span className="font-mono font-bold text-teal-450 text-teal-400 w-4 text-right">
                                  {manualScoresB[cri.key as keyof ScoringCriteria]}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                      </div>

                      <div className="flex space-x-2 justify-end pt-2 border-t border-slate-900">
                        <button
                          type="button"
                          onClick={() => setIsEditingScores(false)}
                          className="px-3 py-1.5 bg-slate-900 border border-[#2A2D35] hover:bg-slate-800 rounded text-[10px] text-slate-400 font-bold uppercase tracking-wider"
                        >
                          Discard
                        </button>
                        <button
                          type="button"
                          onClick={saveManualScores}
                          className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded text-[10px] text-white font-bold uppercase tracking-wider"
                        >
                          Save Calibration Metrics
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {/* Verdict text */}
                  <p className="text-xs text-[#B0B3B8] leading-relaxed mb-6 italic whitespace-pre-wrap font-serif bg-slate-950 p-4 border border-[#2A2D35] rounded-lg">
                    "{selectedResult.comparisonSummary}"
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Critic Bullet A */}
                    <div className="p-3.5 bg-slate-950 rounded border border-[#2A2D35]">
                      <span className="block text-[9px] uppercase tracking-widest text-[#D4AF37] mb-1 font-bold">Model Alpha Strengths & Faults:</span>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        {selectedResult.modelA.feedback.general || "Model successfully completed prompt criteria assessment steps logically."}
                      </p>
                    </div>
                    {/* Critic Bullet B */}
                    <div className="p-3.5 bg-slate-950 rounded border border-[#2A2D35]">
                      <span className="block text-[9px] uppercase tracking-widest text-teal-400 mb-1 font-bold">Model Omega Strengths & Faults:</span>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        {selectedResult.modelB.feedback.general || "Model fulfilled response criteria constraints overall."}
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-[#2A2D35] rounded-xl bg-[#12141A]/40 text-center space-y-4">
                <Terminal className="w-10 h-10 text-indigo-400" />
                <div>
                  <h4 className="text-slate-200 font-medium">Ready for Active Diagnostics</h4>
                  <p className="text-xs text-[#7A7D85]">Trigger 'Execute Sandbox Comparison' above to run the comparative evaluators on the active payload.</p>
                </div>
              </div>
            )}

            {/* Overall Analytics Dashboard summary */}
            <div className="border border-[#2A2D35] bg-[#12141A]/70 rounded-xl p-6 space-y-4">
              <div className="flex items-center space-x-2">
                <LineChart className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs uppercase tracking-widest font-extrabold text-[#D4AF37]">
                  Comparative Suite Dashboard Analytics (Aggregate)
                </h3>
              </div>
              <EvaluationChart history={history} />
            </div>

            {/* Rubrics Explanation Index */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4" id="rubrics_explanation">
              {SCORING_CRITERIA_DEFINITIONS.map(cri => (
                <div key={cri.key} className="p-3.5 bg-[#0F1115] border border-slate-850 rounded-lg">
                  <span className="block text-[10px] text-[#D4AF37] uppercase tracking-widest font-bold mb-1">{cri.name}</span>
                  <p className="text-[10px] text-[#7A7D85] leading-snug">{cri.description}</p>
                </div>
              ))}
            </div>

          </div>
        </div>

      </main>

      {/* Persistent global footer branding */}
      <footer className="h-12 border-t border-[#2A2D35] px-6 flex items-center justify-between text-[11px] text-[#7A7D85] bg-[#0F1115] shrink-0" id="global_footer">
        <div>
          <span>Framework Engine: <strong>Gemini-as-a-Judge scoring schema</strong> is live & active.</span>
        </div>
        <div className="flex items-center space-x-4">
          <span>Active Session ID: <strong className="font-mono text-slate-300">prm-3.5-f9a8</strong></span>
          <span className="text-[#2A2D35]">|</span>
          <span>User: <strong className="text-slate-300">santhosh.muramshetty@gmail.com</strong></span>
        </div>
      </footer>

    </div>
  );
}
