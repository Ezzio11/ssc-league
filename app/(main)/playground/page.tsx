import React from "react";
import PythonPlayground from "@/components/PythonPlayground";
import { Terminal, Cpu, Save } from "lucide-react";

export const metadata = {
  title: "Training Ground | SSC2 League",
  description: "Execute Python code in a secure sandbox environment.",
};

export default function PlaygroundPage() {
  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                <Cpu className="text-cyan-400" />
                Training Ground
            </h1>
            <p className="text-slate-400 mt-1">
                Secure sandbox environment for algorithm testing and syntax drills.
            </p>
        </div>
        
        <div className="flex items-center gap-3">
             <div className="px-3 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold font-mono flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                KERNEL_READY
             </div>
        </div>
      </div>

      {/* The Playground */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Editor Area */}
        <div className="lg:col-span-3">
             <PythonPlayground initialCode={`# Welcome to the SSC2 Training Ground
# Write your Python code below and click "Run"

def mission_report(agent_name):
    return f"Agent {agent_name} is ready for deployment."

print(mission_report("Ezz"))
`} />
        </div>

        {/* Optional: Quick Reference / Cheat Sheet (Future Feature) */}
        {/* You can add a sidebar here later with common Python syntax snippets */}
      
      </div>
    </div>
  );
}