"use client";

import React, { useState } from "react";
import { ChevronUp, ChevronDown, Minus, ChevronsDown, ChevronsUp, Trophy, Medal, Crown } from "lucide-react";
import clsx from "clsx";

interface StudentData {
  id: string;
  student_id: string;
  full_name: string;
  preferred_name: string;
  avatar_url: string | null;
  current_xp: number;
  current_streak: number;
  rank: number;
  prevRank: number;
  group_id: string;
  current_level: number;
  isMe?: boolean;
}

export default function LeagueTable({ students }: { students: StudentData[] }) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Filter Logic
  let visibleStudents = students;
  if (!isExpanded && students.length > 0) {
    const myIndex = students.findIndex((s) => s.isMe);
    if (myIndex !== -1) {
      const start = Math.max(0, myIndex - 2);
      const end = Math.min(students.length, myIndex + 3);
      visibleStudents = students.slice(start, end);
      if (visibleStudents.length < 5 && students.length > 5) visibleStudents = students.slice(0, 5);
    } else {
      visibleStudents = students.slice(0, 5);
    }
  }

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy size={16} className="text-warning" />;
    if (rank === 2) return <Medal size={16} className="text-muted" />;
    if (rank === 3) return <Medal size={16} className="text-amber-600" />;
    return <span className="font-mono text-muted">#{rank}</span>;
  };

  const renderTrend = (student: StudentData) => {
    const trend = student.prevRank - student.rank;
    if (trend > 0) return <div className="flex items-center text-success text-xs font-bold"><ChevronUp size={14} /> {trend}</div>;
    if (trend < 0) return <div className="flex items-center text-danger text-xs font-bold"><ChevronDown size={14} /> {Math.abs(trend)}</div>;
    return <div className="flex items-center text-slate-600 text-xs"><Minus size={14} /></div>;
  };

  return (
    <div className="w-full flex flex-col gap-4">
      
      {/* --- DESKTOP VIEW (Table) --- */}
      <div className="hidden md:block bg-surface/50 border border-border rounded-2xl overflow-hidden backdrop-blur-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-muted text-xs uppercase tracking-wider border-b border-border">
                <th className="p-4 font-medium w-20 text-center">Rank</th>
                <th className="p-4 font-medium w-20 text-center">Trend</th>
                <th className="p-4 font-medium">Agent</th>
                <th className="p-4 font-medium text-center">Level</th>
                <th className="p-4 font-medium text-right">XP</th>
              </tr>
            </thead>
            <tbody>
              {visibleStudents.map((student) => (
                <tr 
                  key={student.id} 
                  className={clsx(
                      "border-b border-border/50 hover:bg-surface-light/40 transition-colors",
                      student.isMe && "bg-primary/10 hover:bg-primary/20"
                  )}
                >
                  <td className="p-4 text-center font-bold">{getRankIcon(student.rank)}</td>
                  <td className="p-4 flex justify-center">{renderTrend(student)}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                        <img src={student.avatar_url || ""} className="w-8 h-8 rounded-full bg-surface-light" alt="" />
                        <div>
                            <div className={clsx("text-sm font-bold", student.isMe ? "text-primary" : "text-foreground")}>
                                {student.preferred_name} {student.isMe && "(You)"}
                            </div>
                            <div className="text-[10px] text-muted">{student.group_id}</div>
                        </div>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                          <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-light text-xs font-bold text-muted border border-surface-light">
                          {student.current_level}
                      </div>
                  </td>
                  <td className="p-4 text-right font-mono font-bold text-foreground">{student.current_xp.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
      </div>

      {/* --- MOBILE VIEW (Cards) --- */}
      <div className="md:hidden space-y-3">
        {visibleStudents.map((student) => (
            <div 
                key={student.id}
                className={clsx(
                    "p-4 rounded-xl border flex items-center justify-between",
                    student.isMe 
                      ? "bg-cyan-900/20 border-primary/30 shadow-lg" 
                          : "bg-surface/50 border-border"
                  )}
            >
                <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center w-8">
                        {getRankIcon(student.rank)}
                        <div className="mt-1">{renderTrend(student)}</div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                        <img src={student.avatar_url || ""} className="w-10 h-10 rounded-full bg-surface-light border border-surface-light" alt="" />
                        <div>
                          <div className={clsx("text-sm font-bold", student.isMe ? "text-primary" : "text-foreground")}>
                                {student.preferred_name}
                            </div>
                            <div className="text-[10px] text-muted flex items-center gap-2">
                                <span>{student.group_id}</span>
                              <span className="w-1 h-1 rounded-full bg-surface-light" />
                                <span>Lvl {student.current_level}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="text-right">
                    <div className="text-sm font-bold text-foreground font-mono">{student.current_xp}</div>
                    <div className="text-[10px] text-muted uppercase">XP</div>
                </div>
            </div>
        ))}
      </div>

      {/* Toggle Button (Shared) */}
      {students.length > 5 && (
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full py-3 rounded-xl border border-border bg-surface/50 text-xs font-bold text-muted hover:text-foreground hover:border-surface-light transition-all flex items-center justify-center gap-2 uppercase tracking-wider"
          >
             {isExpanded ? <><ChevronsUp size={14} /> Collapse</> : <><ChevronsDown size={14} /> Show All Agents</>}
          </button>
      )}
    </div>
  );
}