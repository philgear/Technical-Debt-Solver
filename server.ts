import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, Schema } from "@google/genai";

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Route
  app.post("/api/analyze-debt", async (req, res) => {
    try {
      const { title, description, codeSnippet } = req.body;
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is missing." });
      }

      const ai = new GoogleGenAI({ 
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      const prompt = `You are a friendly, upbeat expert software engineer who loves helping developers clean up technical debt. Analyze the following issue to make it easy and fun to understand.
Title: ${title}
Description: ${description}
Code Snippet:
${codeSnippet || "None provided"}

Analyze its severity, estimated effort to fix, an encouraging summary, actionable steps, and optionally suggested refactored code (if a snippet was provided). Use plain, readable language. Do not use markdown backticks in the response schema since we want JSON.`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          severity: {
            type: Type.STRING,
            description: "One of: Low, Medium, High, Critical"
          },
          effort: {
            type: Type.STRING,
            description: "One of: Quick Win, Days, Weeks, Months"
          },
          claritySummary: {
            type: Type.STRING,
            description: "An encouraging, friendly 1-2 sentence summary of what's going on and how we can make it better."
          },
          pathToClarity: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of 3-5 concrete refactoring steps."
          },
          refactoredCode: {
            type: Type.STRING,
            description: "Optional refactored code block. Can be empty string if not applicable."
          }
        },
        required: ["severity", "effort", "claritySummary", "pathToClarity"]
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: responseSchema as Schema
        }
      });

      let jsonStr = response.text || "{}";
      const result = JSON.parse(jsonStr.trim());
      
      res.json(result);
    } catch (error: any) {
      console.error("AI Analysis Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
