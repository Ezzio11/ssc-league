import React from "react";
import Link from "next/link"; // <--- 1. Import Link
import { CheckCircle, Lock, FileText, Download, Terminal, Play } from "lucide-react";
import clsx from "clsx";

interface Resource {
  title: string;
  type: "slides" | "exercise";
  url: string;
}

interface ModuleProps {
  missionId: number;
  title: string;
  description: string;
  status: "completed" | "active" | "locked";
  resources: Resource[];
  isLast?: boolean;
}

export default function ModuleNode({ missionId, title, description, status, resources, isLast }: ModuleProps) {
  return (
    <div className="relative flex gap-6 group">
      
      {/* 1. LEFT RAIL (No changes here) */}
      <div className="flex flex-col items-center">
        <div className={clsx(
            "w-12 h-12 rounded-xl flex items-center justify-center border-2 z-10 transition-all duration-300",
            status === "completed" && "bg-surface border-success text-success shadow-[0_0_15px_rgba(52,211,153,0.3)]",
            status === "active" && "bg-surface border-primary text-primary shadow-[0_0_20px_rgba(34,211,238,0.5)] scale-110",
            status === "locked" && "bg-surface border-surface-light text-slate-600"
        )}>
            {status === "completed" && <CheckCircle size={20} />}
            {status === "active" && <Terminal size={20} className="animate-pulse" />}
            {status === "locked" && <Lock size={18} />}
        </div>
        
        {!isLast && (
            <div className={clsx(
                "w-0.5 flex-1 my-2",
                status === "completed" ? "bg-success/30" : "bg-surface-light"
            )} />
        )}
      </div>

      {/* 2. RIGHT CARD */}
            <div className={clsx(
                    "flex-1 mb-10 p-6 rounded-2xl border transition-all duration-300 relative overflow-hidden",
                    status === "active" 
                        ? "bg-surface/80 border-primary/50 backdrop-blur-sm ring-1 ring-primary/20" 
                        : "bg-surface/30 border-border hover:border-surface-light",
                    status === "locked" && "opacity-50 grayscale"
            )}>
        
        {/* Active Background Glow */}
            {status === "active" && (
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent animate-pulse pointer-events-none" />
        )}

        <div className="relative z-10">
            <div className="flex justify-between items-start mb-3">
                <span className={clsx(
                    "text-[10px] font-mono uppercase tracking-widest px-2 py-1 rounded border",
                    status === "active" ? "text-primary border-primary/30 bg-primary/10" : "text-muted border-surface-light"
                )}>
                    Mission {missionId.toString().padStart(2, '0')}
                </span>
            </div>

            <h3 className={clsx("text-xl font-bold mb-2", status === "locked" ? "text-muted" : "text-foreground")}>
                {title}
            </h3>
            <p className="text-muted text-sm leading-relaxed max-w-2xl mb-6">
                {description}
            </p>

            {/* RESOURCE GRID (No changes) */}
            {status !== "locked" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {resources.map((res, idx) => (
                        <a 
                          key={idx} 
                          href={res.url}
                          className="flex items-center p-3 rounded-lg bg-background/50 border border-border hover:border-primary/40 hover:bg-primary/5 transition-all group/btn"
                        >
                            <div className={clsx(
                                "p-2 rounded-md mr-3", 
                                res.type === 'slides' ? "bg-blue-500/10 text-blue-400" : "bg-orange-500/10 text-orange-400"
                            )}>
                                {res.type === 'slides' ? <FileText size={16} /> : <Terminal size={16} />}
                            </div>
                            <div>
                                <div className="text-xs font-bold text-slate-300 group-hover/btn:text-foreground">{res.title}</div>
                                <div className="text-[10px] text-muted uppercase tracking-wider">{res.type === 'slides' ? "Lecture Intel" : "Combat Drill"}</div>
                            </div>
                            <Download size={14} className="ml-auto text-slate-600 group-hover/btn:text-primary" />
                        </a>
                    ))}
                </div>
            )}
            
            {/* --- 2. UPDATE: LINK TO QUIZ PAGE --- */}
            {status === "active" && (
                 <Link href={`/modules/${missionId}/quiz`} className="block mt-6 w-full"> 
                            <button className="w-full py-3 rounded-xl bg-primary-dim hover:bg-primary text-slate-950 font-bold text-sm flex items-center justify-center transition-all shadow-[0_0_20px_rgba(34,211,238,0.3)] hover:shadow-[0_0_30px_rgba(34,211,238,0.5)]">
                        <Play size={16} className="mr-2 fill-current" />
                        ENGAGE MISSION
                     </button>
                 </Link>
            )}
        </div>
      </div>
    </div>
  );
}