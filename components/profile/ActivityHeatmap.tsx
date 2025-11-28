"use client";

import React, { useMemo } from "react";
import { Zap } from "lucide-react";

interface ActivityLog {
  date: Date;
  amount: number;
}

interface ActivityHeatmapProps {
  logs: ActivityLog[];
}

export default function ActivityHeatmap({ logs }: ActivityHeatmapProps) {
  
  // 1. Process Logs into a Map: "YYYY-MM-DD" -> Total XP
  const activityMap = useMemo(() => {
    const map = new Map<string, number>();
    logs.forEach(log => {
      // Normalize log dates to Local Date String to match our grid
      const dateKey = log.date.toLocaleDateString("en-CA"); // "YYYY-MM-DD"
      const current = map.get(dateKey) || 0;
      map.set(dateKey, current + log.amount);
    });
    return map;
  }, [logs]);

  // 2. Generate Last 365 Days (Robust "Noon" Logic)
  const days = useMemo(() => {
    const daysArray = [];
    const today = new Date();
    
    // Set anchor to NOON to avoid Daylight Savings glitches at midnight
    today.setHours(12, 0, 0, 0);

    // Loop 365 days backwards
    for (let i = 364; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      
      // Use local date string (stable) instead of ISO/UTC
      const dateString = d.toLocaleDateString("en-CA"); 
      
      const xp = activityMap.get(dateString) || 0;
      
      // Determine Level
      let level = 0;
      if (xp > 0) level = 1;
      if (xp > 20) level = 2;
      if (xp > 50) level = 3;
      if (xp > 100) level = 4;

      daysArray.push({ date: dateString, level, xp });
    }
    return daysArray;
  }, [activityMap]);
  
  // Color mapping
  const getColor = (level: number) => {
    switch (level) {
      case 1: return "bg-primary/50";
      case 2: return "bg-primary";
      case 3: return "bg-primary shadow-[0_0_5px_#22d3ee]";
      case 4: return "bg-warning shadow-[0_0_10px_#fbbf24] z-10"; 
      default: return "bg-surface-light/50";
    }
  };

  return (
    <div className="p-6 bg-surface/50 border border-border rounded-2xl backdrop-blur-sm w-full overflow-hidden">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-foreground font-bold flex items-center gap-2">
            <Zap size={16} className="text-primary" /> 
            Activity Log (XP)
        </h3>
      </div>
  
      <div className="flex flex-wrap gap-[3px] justify-center sm:justify-start">
          {days.map((day) => (
             <div 
                key={day.date}
                title={`${day.date}: ${day.xp} XP`}
                className={`w-3 h-3 rounded-sm transition-all duration-300 hover:scale-125 ${getColor(day.level)}`}
             />
          ))}
      </div>
    </div>
  );
}