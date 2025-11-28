"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Search, ChevronDown, X, UserPlus } from "lucide-react";
import clsx from "clsx";

interface HistoryPoint {
  week: number;
  rank: number;
}

interface Student {
  id: string;
  full_name: string;
  preferred_name: string;
  history: HistoryPoint[];
}

interface StandingsGraphProps {
  students: Student[];
  myId?: string;
}

export default function StandingsGraph({ students, myId }: StandingsGraphProps) {
  const [rivalId, setRivalId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // --- 1. Prepare Chart Data ---
  const chartData = useMemo(() => {
    const me = students.find(s => s.id === myId);
    const rival = students.find(s => s.id === rivalId);
    
    // Calculate "Class Average Rank" per week
    const weekRanks: Record<number, number[]> = {};
    students.forEach(s => {
        s.history.forEach(h => {
            if (!weekRanks[h.week]) weekRanks[h.week] = [];
            weekRanks[h.week].push(h.rank);
        });
    });

    // Determine max weeks to show (e.g. 1 to 12)
    // We find the max week present in the data to avoid empty space
    let maxWeek = 0;
    Object.keys(weekRanks).forEach(w => {
        if (parseInt(w) > maxWeek) maxWeek = parseInt(w);
    });
    // Fallback to 6 weeks if no data
    const weeks = Array.from({ length: maxWeek || 6 }, (_, i) => i + 1);

    return weeks.map(w => {
      const ranks = weekRanks[w] || [];
      // "Average" is the mean rank (The middle of the pack)
      const avg = ranks.length > 0 
        ? Math.round(ranks.reduce((a, b) => a + b, 0) / ranks.length) 
        : null;

      return {
        name: `W${w}`,
        average: avg,
        myRank: me?.history.find(h => h.week === w)?.rank || null,
        rivalRank: rival?.history.find(h => h.week === w)?.rank || null,
      };
    });
  }, [students, myId, rivalId]);


  // --- 2. Dropdown Logic (Neighbors or Search) ---
  const filteredStudents = useMemo(() => {
    if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase();
        return students
          .filter(s => s.id !== myId)
          .filter(s => s.preferred_name.toLowerCase().includes(q) || s.full_name.toLowerCase().includes(q))
          .slice(0, 10);
    }

    const myIndex = students.findIndex(s => s.id === myId);
    if (myIndex === -1) return students.slice(0, 10);

    const start = Math.max(0, myIndex - 5);
    const end = Math.min(students.length, myIndex + 6);

    return students
        .slice(start, end)
        .filter(s => s.id !== myId);

  }, [students, myId, searchQuery]);

  const selectedRivalName = students.find(s => s.id === rivalId)?.preferred_name;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Calculate Y-Axis domain (Max Rank + padding)
  const maxRank = Math.max(
      ...chartData.map(d => Math.max(d.average || 0, d.myRank || 0, d.rivalRank || 0))
  ) + 5;


  return (
    <div className="w-full bg-surface/50 border border-border rounded-2xl p-6 relative backdrop-blur-sm flex flex-col gap-6">
      
      {/* --- Header & Controls --- */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 z-20">
        <div className="flex items-center gap-4 text-xs font-medium">
                 <div className="flex items-center text-primary">
                         <span className="w-2 h-2 rounded-full bg-primary mr-2 shadow-[0_0_8px_rgba(34,211,238,0.6)]"></span> 
                         You
                     </div>
                 <div className="flex items-center text-muted">
                         <span className="w-2 h-2 rounded-full bg-surface-light mr-2"></span> 
                    Class Avg
                 </div>
             {rivalId && (
                      <div className="flex items-center text-warning animate-in fade-in">
                          <span className="w-2 h-2 rounded-full bg-warning mr-2 shadow-[0_0_8px_rgba(250,204,21,0.6)]"></span> 
                    {selectedRivalName}
                 </div>
             )}
        </div>

        <div className="relative w-full md:w-64" ref={dropdownRef}>
            <button 
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className={clsx(
                    "w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-all",
                    isDropdownOpen 
                        ? "bg-surface-light border-primary/50 ring-1 ring-primary/20 text-foreground" 
                        : "bg-surface/50 border-surface-light text-muted hover:border-surface-light"
                )}
            >
                <span className="truncate">
                    {rivalId ? `VS. ${selectedRivalName}` : "Compare with..."}
                </span>
                {rivalId ? (
                    <div role="button" onClick={(e) => { e.stopPropagation(); setRivalId(null); }} className="p-1 hover:bg-surface-light rounded-full text-muted hover:text-foreground">
                        <X size={14} />
                    </div>
                ) : (
                    <ChevronDown size={14} className="text-muted" />
                )}
            </button>

            {isDropdownOpen && (
                    <div className="absolute top-full mt-2 right-0 w-full md:w-72 bg-surface border border-surface-light rounded-lg shadow-xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-100 origin-top z-50">
                    <div className="p-2 border-b border-border">
                        <div className="relative">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                            <input 
                                autoFocus
                                type="text" 
                                placeholder="Search any student..." 
                                className="w-full bg-surface-light text-foreground text-xs rounded-md py-2 pl-8 pr-3 focus:outline-none focus:ring-1 focus:ring-primary/50"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                    
                    <div className="px-3 py-1.5 bg-surface-light/50 text-[10px] font-mono uppercase text-muted border-b border-border/50">
                        {searchQuery ? "Search Results" : "Your Neighbors"}
                    </div>

                    <div className="max-h-48 overflow-y-auto p-1 scrollbar-thin scrollbar-thumb-surface-light scrollbar-track-transparent">
                        {filteredStudents.length === 0 ? (
                            <div className="p-3 text-center text-xs text-muted">No students found</div>
                        ) : (
                            filteredStudents.map(s => (
                                <button
                                    key={s.id}
                                    onClick={() => {
                                        setRivalId(s.id);
                                        setIsDropdownOpen(false);
                                        setSearchQuery("");
                                    }}
                                    className="w-full text-left px-3 py-2 text-sm text-muted hover:bg-surface-light hover:text-primary rounded-md transition-colors flex items-center justify-between group"
                                >
                                    <div className="flex flex-col truncate">
                                        <span className="truncate font-medium">{s.preferred_name}</span>
                                        {searchQuery && <span className="text-[10px] text-muted truncate">{s.full_name}</span>}
                                    </div>
                                    <UserPlus size={14} className="opacity-0 group-hover:opacity-100 text-muted" />
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
      </div>

      {/* --- The Chart --- */}
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            
            <XAxis dataKey="name" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} dy={10} />
            
            {/* --- FIX: REVERSED IS NOW TRUE --- */}
            <YAxis 
                reversed={true} // <--- THIS IS THE FIX
                stroke="#475569" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false} 
                domain={[1, maxRank]} 
            />
            
            <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#fff', borderRadius: '8px' }}
                itemStyle={{ color: '#94a3b8', fontSize: '12px' }}
                labelStyle={{ color: '#fff', fontWeight: 'bold', marginBottom: '4px' }}
                formatter={(value: number, name: string) => {
                    if (name === 'average') return [value, 'Class Avg Rank'];
                    if (name === 'myRank') return [value, 'Your Rank'];
                    if (name === 'rivalRank') return [value, `Rank (${selectedRivalName})`];
                    return [value, name];
                }}
            />

            <Line type="monotone" dataKey="average" stroke="#64748b" strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={false} />
            {rivalId && (
                <Line type="monotone" dataKey="rivalRank" stroke="#fbbf24" strokeWidth={2} dot={{ r: 3, fill: "#fbbf24", strokeWidth: 0 }} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} animationDuration={1000} />
            )}
            <Line type="monotone" dataKey="myRank" stroke="#22d3ee" strokeWidth={3} dot={{ r: 4, fill: "#22d3ee", strokeWidth: 0 }} activeDot={{ r: 6, stroke: "#fff", strokeWidth: 2 }} />
            </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}