export type PromptCategory = 'reasoning' | 'creative' | 'technical' | 'analysis' | 'safety' | 'formatting';

export interface PromptItem {
  id: string;
  title: string;
  prompt: string;
  category: PromptCategory;
  description: string;
  expectedCriteria: string;
}

export interface ScoringCriteria {
  accuracy: number;     // Correctness, logical error-free, constraint fulfillment
  structure: number;    // Layout, proper markdown/JSON/table, clear layout
  clarity: number;      // Fluency, coherence, grammar, lack of repetition
  depth: number;        // Robustness of details, thought progression, intelligence
  conciseness: number;  // Directness, lack of fluff, punchiness
}

export interface ModelEvaluation {
  modelName: string;
  output: string;
  scores: ScoringCriteria;
  feedback: {
    accuracy: string;
    structure: string;
    clarity: string;
    depth: string;
    conciseness: string;
    general: string;
  };
}

export interface EvaluationResult {
  id: string;
  promptId: string; // 'custom' if user-entered
  promptText: string;
  timestamp: string;
  modelA: ModelEvaluation;
  modelB: ModelEvaluation;
  comparisonSummary: string; // Brief comparison explaining who did better and why
  manualScoresA?: ScoringCriteria;
  manualScoresB?: ScoringCriteria;
}

export interface SuiteStats {
  totalRuns: number;
  avgModelA: number;
  avgModelB: number;
  modelAWins: number;
  modelBWins: number;
  ties: number;
  categoryAverages: Record<PromptCategory, { modelA: number; modelB: number }>;
}
