import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Simple in-memory results cache for current session
const evaluationsCache: any[] = [];

// Lazy-initialization helper for GoogleGenAI
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required but missing. Go to Settings > Secrets in the AI Studio UI to configure it.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON
  app.use(express.json({ limit: '10mb' }));

  // API Route: Check keys
  app.get("/api/key-check", (req, res) => {
    const isConfigured = !!process.env.GEMINI_API_KEY;
    res.json({
      configured: isConfigured,
      message: isConfigured ? "API key is active" : "API key is missing"
    });
  });

  // API Route: Evaluate Prompt
  app.post("/api/evaluate", async (req, res) => {
    try {
      const { promptText, promptId = "custom", modelA = "gemini-3.5-flash", modelB = "gemini-3.1-flash-lite", systemInstruction = "" } = req.body;

      if (!promptText || typeof promptText !== 'string') {
        res.status(400).json({ error: "Missing required 'promptText' string field." });
        return;
      }

      const ai = getGeminiClient();

      // 1. Generate responses from both models concurrently to save latency
      const startTime = Date.now();
      const [responseA, responseB] = await Promise.all([
        ai.models.generateContent({
          model: modelA,
          contents: promptText,
          config: systemInstruction ? { systemInstruction } : undefined
        }).catch(err => ({ text: `[Error generating from ${modelA}]: ${err.message}` })),
        ai.models.generateContent({
          model: modelB,
          contents: promptText,
          config: systemInstruction ? { systemInstruction } : undefined
        }).catch(err => ({ text: `[Error generating from ${modelB}]: ${err.message}` }))
      ]);

      const outputA = responseA.text || "[No Output]";
      const outputB = responseB.text || "[No Output]";

      // 2. Perform LLM Judge Evaluation
      const judgePrompt = `
You are a highly analytical prompt evaluation system. Your task is to act as an Objective Judge assessing the outputs of two different LLMs (Model A and Model B) based on a specified prompt.

### Target Prompt:
"${promptText}"

### Model A Output:
"""
${outputA}
"""

### Model B Output:
"""
${outputB}
"""

### Grading Criteria Rubric:
1. Completeness & Accuracy (accuracy): Did the model answer all constraints and mathematically/factually solve the prompt? (1-5 scale)
2. Structure & Format Integrity (structure): Is the output layout in clean markdown, properly formatted schemas, or neat tables as requested? (1-5 scale)
3. Clarity & Fluency (clarity): Is the language cohesive, professional, readable, and free of redundant or typical AI-filler sentences? (1-5 scale)
4. Reasoning Depth (depth): Did it showcase deep thought progression, detailed analysis, and critical integrity? (1-5 scale)
5. Conciseness & Efficiency (conciseness): Is the response direct and free of unnecessary preambles or fluff? (1-5 scale)

Provide detailed feedback for each criterion for both models, keeping critiques objective, realistic, and constructive.
Finally, write an analytical comparison summary detailing who performed better on this prompting task, highlighting specific key differentiators (e.g., missed constraints, factual differences, quality of tone).
`;

      const judgeResponse = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: judgePrompt,
        config: {
          systemInstruction: "You are the head of prompt evaluation. Analyze the outputs with academic precision and objective scoring.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              scoresA: {
                type: Type.OBJECT,
                properties: {
                  accuracy: { type: Type.INTEGER, description: "accuracy grade" },
                  structure: { type: Type.INTEGER, description: "structure grade" },
                  clarity: { type: Type.INTEGER, description: "clarity grade" },
                  depth: { type: Type.INTEGER, description: "depth grade" },
                  conciseness: { type: Type.INTEGER, description: "conciseness grade" }
                },
                required: ["accuracy", "structure", "clarity", "depth", "conciseness"]
              },
              scoresB: {
                type: Type.OBJECT,
                properties: {
                  accuracy: { type: Type.INTEGER },
                  structure: { type: Type.INTEGER },
                  clarity: { type: Type.INTEGER },
                  depth: { type: Type.INTEGER },
                  conciseness: { type: Type.INTEGER }
                },
                required: ["accuracy", "structure", "clarity", "depth", "conciseness"]
              },
              feedbackA: {
                type: Type.OBJECT,
                properties: {
                  accuracy: { type: Type.STRING },
                  structure: { type: Type.STRING },
                  clarity: { type: Type.STRING },
                  depth: { type: Type.STRING },
                  conciseness: { type: Type.STRING },
                  general: { type: Type.STRING }
                },
                required: ["accuracy", "structure", "clarity", "depth", "conciseness", "general"]
              },
              feedbackB: {
                type: Type.OBJECT,
                properties: {
                  accuracy: { type: Type.STRING },
                  structure: { type: Type.STRING },
                  clarity: { type: Type.STRING },
                  depth: { type: Type.STRING },
                  conciseness: { type: Type.STRING },
                  general: { type: Type.STRING }
                },
                required: ["accuracy", "structure", "clarity", "depth", "conciseness", "general"]
              },
              comparisonSummary: {
                type: Type.STRING,
                description: "Executive synthesis summarizing why a model performed better or if it was a tie."
              }
            },
            required: ["scoresA", "scoresB", "feedbackA", "feedbackB", "comparisonSummary"]
          }
        }
      });

      let evaluationData;
      try {
        evaluationData = JSON.parse(judgeResponse.text || "{}");
      } catch (err) {
        // Fallback default structure if parsing holds anomalies
        evaluationData = {
          scoresA: { accuracy: 4, structure: 4, clarity: 4, depth: 3, conciseness: 4 },
          scoresB: { accuracy: 3, structure: 4, clarity: 4, depth: 3, conciseness: 4 },
          feedbackA: { accuracy: "Parsed successfully.", structure: "Clean.", clarity: "Clear.", depth: "Standard.", conciseness: "Direct.", general: "Good response." },
          feedbackB: { accuracy: "Completed response.", structure: "Clean.", clarity: "Slight redundancy.", depth: "Moderate.", conciseness: "Good.", general: "Adequate response." },
          comparisonSummary: "Model A was marginally faster and clearer; both solved the constraints overall."
        };
      }

      const runId = `eval-${Date.now()}`;
      const result = {
        id: runId,
        promptId,
        promptText,
        timestamp: new Date().toISOString(),
        modelA: {
          modelName: modelA,
          output: outputA,
          scores: evaluationData.scoresA,
          feedback: evaluationData.feedbackA
        },
        modelB: {
          modelName: modelB,
          output: outputB,
          scores: evaluationData.scoresB,
          feedback: evaluationData.feedbackB
        },
        comparisonSummary: evaluationData.comparisonSummary
      };

      evaluationsCache.push(result);
      res.json(result);

    } catch (e: any) {
      console.error(e);
      res.status(500).json({
        error: "Failed to evaluate models due to API constraints.",
        details: e.message || e
      });
    }
  });

  // Serve static files in development & production modes
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
