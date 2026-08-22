import React, { useState } from "react";
import { Leaf, Code2, AlertCircle, RefreshCw, Feather, Target, Loader2, History, Copy, Check } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AnalysisResult {
  severity: string;
  effort: string;
  claritySummary: string;
  pathToClarity: string[];
  refactoredCode?: string;
}

interface HistoryEntry {
  id: string;
  title: string;
  description: string;
  codeSnippet: string;
  result: AnalysisResult;
  timestamp: string;
}

export default function App() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem("lojong_debt_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!result?.refactoredCode) return;
    try {
      await navigator.clipboard.writeText(result.refactoredCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy code to clipboard:", err);
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description) return;

    setIsAnalyzing(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze-debt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title, description, codeSnippet }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to analyze");

      setResult(data);

      const newEntry: HistoryEntry = {
        id: Date.now().toString(),
        title,
        description,
        codeSnippet,
        result: data,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setHistory((prev) => {
        const filtered = prev.filter((item) => item.result.claritySummary !== data.claritySummary);
        const updated = [newEntry, ...filtered].slice(0, 3);
        try {
          localStorage.setItem("lojong_debt_history", JSON.stringify(updated));
        } catch (e) {
          console.error("Failed to write to localStorage:", e);
        }
        return updated;
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const loadHistoryEntry = (entry: HistoryEntry) => {
    setTitle(entry.title);
    setDescription(entry.description);
    setCodeSnippet(entry.codeSnippet || "");
    setResult(entry.result);
    setError(null);
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem("lojong_debt_history");
    } catch (e) {
      console.error("Failed to clear localStorage:", e);
    }
  };

  const getSeverityStyle = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "critical":
        return "text-rose-500 border-rose-500/30 bg-rose-500/10";
      case "high":
        return "text-amber-500 border-amber-500/30 bg-amber-500/10";
      case "medium":
        return "text-slate-400 border-white/10 bg-slate-500/10";
      default:
        return "text-emerald-400 border-emerald-400/30 bg-emerald-500/10";
    }
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-8 lg:px-12 flex flex-col items-center">
      {/* Header */}
      <header className="w-full max-w-7xl animate-fade-in mb-8 flex flex-col items-center gap-3">
        <div className="flex items-center gap-3">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="w-10 h-10 bg-indigo-500 rounded-md flex items-center justify-center shrink-0"
          >
            <Leaf className="w-6 h-6 text-white" strokeWidth={2} />
          </motion.div>
          <h1 className="text-2xl font-semibold tracking-tight text-white flex items-center gap-2">
            DEBT_SOLVER <span className="text-indigo-400 font-mono text-xs mt-1">v2.4.0</span>
          </h1>
        </div>
        <p className="px-3 py-1 bg-white/5 border border-white/10 rounded text-xs font-mono text-slate-400">
          path: ~/projects/core-engine/services/api-gateway
        </p>
      </header>

      {/* Main Layout using Golden Ratio structure + History Sidebar */}
      <main className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-[280px_1fr_1.1fr] gap-6 items-start">
        
        {/* Left Column: Solvency History (Sidebar) */}
        <motion.section
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-[#1A1D23] border border-white/10 rounded-xl p-5 flex flex-col h-fit lg:sticky lg:top-6 order-2 lg:order-1"
        >
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5">
            <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-400" />
              Recent Fixes
            </h3>
            {history.length > 0 && (
              <button
                onClick={clearHistory}
                className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold uppercase font-mono tracking-wider transition-colors"
              >
                Clear
              </button>
            )}
          </div>
          
          <div className="space-y-3">
            {history.length === 0 ? (
              <div className="py-8 text-center space-y-2 px-2">
                <p className="text-sm text-slate-400 font-medium">No recent fixes.</p>
                <p className="text-xs text-slate-500 leading-relaxed">Your last 3 analyzed issues will appear here so you can easily jump back to them!</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {history.map((entry) => {
                  const isActive = result?.claritySummary === entry.result.claritySummary;
                  return (
                    <button
                      key={entry.id}
                      onClick={() => loadHistoryEntry(entry)}
                      className={`w-full text-left p-3 rounded-lg border transition-all duration-200 relative group flex flex-col gap-1.5 ${
                        isActive
                          ? "bg-indigo-950/20 border-indigo-500/40"
                          : "bg-white/[0.02] border-white/5 hover:bg-white/[0.05] hover:border-white/10"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <span className="text-sm font-semibold text-slate-200 line-clamp-1 group-hover:text-indigo-400 transition-colors">
                          {entry.title}
                        </span>
                        <span className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold ${getSeverityStyle(entry.result.severity)}`}>
                          {entry.result.severity}
                        </span>
                      </div>
                      
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {entry.result.claritySummary}
                      </p>
                      
                      <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2 pt-2 border-t border-white/5 font-sans font-medium">
                        <span>⏱️ {entry.result.effort}</span>
                        <span>{entry.timestamp}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.section>

        {/* Center Column: The Form */}
        <motion.section 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-[#1A1D23] border border-white/10 rounded-xl p-6 sm:p-8 flex-1 flex flex-col order-1 lg:order-2"
        >
          <h2 className="text-base font-semibold flex items-center gap-2 mb-6 text-white">
            <span className="text-xl">✨</span>
            Let's fix some code!
          </h2>
          <form onSubmit={handleAnalyze} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm text-slate-300 font-medium inline-flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-400" /> What's the issue called?
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., The giant User file"
                className="w-full glass-input rounded-lg px-4 py-3 text-sm text-[#E2E8F0] placeholder-slate-500/70 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-300 font-medium inline-flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-indigo-400" /> What's making it messy?
              </label>
              <textarea
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell me what's confusing, broken, or slowing you down..."
                rows={4}
                className="w-full glass-input rounded-lg px-4 py-3 text-sm text-[#E2E8F0] placeholder-slate-500/70 resize-none outline-none focus:border-indigo-500 leading-relaxed"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-300 font-medium inline-flex items-center gap-2">
                <Code2 className="w-4 h-4 text-indigo-400" /> Paste the code (Optional)
              </label>
              <textarea
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                placeholder="Paste the messy code here so I can take a look..."
                rows={6}
                className="w-full glass-input rounded-lg px-4 py-3 text-[13px] font-mono text-[#E2E8F0] placeholder-slate-500/70 resize-y outline-none focus:border-indigo-500 leading-relaxed"
              />
            </div>

            <button
              type="submit"
              disabled={isAnalyzing || !title || !description}
              className="w-full bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 disabled:hover:bg-indigo-500 text-white rounded-lg text-sm font-bold py-3 flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98]"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin opacity-70" />
                  Thinking...
                </>
              ) : (
                <>
                  <Feather className="w-4 h-4" />
                  Analyze & Fix
                </>
              )}
            </button>

            {error && (
              <div className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/20 px-4 py-3 rounded mt-4 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>{error}</p>
              </div>
            )}
          </form>
        </motion.section>

        {/* Right Column: The Clarity Result */}
        <div className="order-3 lg:order-3">
          <AnimatePresence mode="popLayout">
            {result ? (
              <motion.section
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-indigo-600 rounded-xl p-6 sm:p-8 shadow-lg shadow-indigo-900/20 relative overflow-hidden h-fit"
              >
                <div className="mb-5 space-y-3 bg-white/5 border border-white/10 rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      💡 Here's what I think!
                    </h2>
                  </div>
                  <p className="text-[15px] text-indigo-50 leading-relaxed font-medium">
                    {result.claritySummary}
                  </p>
                </div>

                <div className="flex gap-3 mb-8 flex-wrap">
                  <div className={`px-3 py-1.5 rounded-md border text-xs font-sans font-bold flex items-center gap-1.5 ${getSeverityStyle(result.severity)}`}>
                    🛡️ Priority: {result.severity}
                  </div>
                  <div className="px-3 py-1.5 bg-white/10 border border-indigo-400/50 text-indigo-50 rounded-md text-xs font-sans font-bold flex items-center gap-1.5">
                    ⏱️ Effort: {result.effort}
                  </div>
                </div>

                <div className="mb-8">
                  <h3 className="text-sm text-white font-bold mb-4 flex items-center gap-2">
                    🎯 Step-by-step Plan
                  </h3>
                  <div className="space-y-3">
                    {result.pathToClarity.map((step, idx) => (
                      <motion.div 
                        key={idx}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 + idx * 0.1 }}
                        className="flex items-start gap-3"
                      >
                        <div className="w-2 h-2 shrink-0 rounded-full bg-indigo-300 mt-1.5 flex items-center justify-center">
                        </div>
                        <p className="text-indigo-50 text-sm leading-relaxed">{step}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {result.refactoredCode && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                    className="bg-[#1A1D23] border border-white/10 p-5 rounded-xl max-h-[300px] overflow-y-auto mt-4"
                  >
                    <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2">
                      <h3 className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-2">
                        <RefreshCw className="w-3 h-3" /> Refactored Code
                      </h3>
                      <button
                        onClick={handleCopy}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold uppercase font-mono tracking-wider transition-colors inline-flex items-center gap-1.5 p-1 px-2 rounded hover:bg-white/5 active:scale-95 cursor-pointer"
                        title="Copy code to clipboard"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="overflow-x-auto text-[13px] font-mono text-slate-300">
                      <pre className="whitespace-pre-wrap">{result.refactoredCode}</pre>
                    </div>
                  </motion.div>
                )}
              </motion.section>
            ) : (
              <motion.section
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center bg-[#1A1D23] border border-white/10 rounded-xl min-h-[400px] p-8 h-fit"
              >
                <div className="text-center space-y-5 max-w-sm">
                  <div className="w-16 h-16 mx-auto rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-3xl">
                    👋
                  </div>
                  <h3 className="text-lg font-bold text-slate-200">Ready to clean up!</h3>
                  <p className="text-slate-400 font-sans text-sm leading-relaxed">
                    Got some messy code? Paste it in or describe the issue, and we'll figure out a step-by-step plan to make it better.
                  </p>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
