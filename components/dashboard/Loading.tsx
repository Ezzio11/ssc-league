import React from "react";
import SkeletonCard from "@/components/SkeletonCard"; // Ensure the file is in components/

export default function DashboardLoading() {
  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-8 animate-pulse">
      
      {/* 1. Header Skeleton */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-3">
          {/* Welcome Text */}
          <div className="h-8 w-64 bg-surface-light rounded-lg" />
          {/* System Status */}
          <div className="h-4 w-32 bg-surface-light/50 rounded-lg" />
        </div>
        {/* Level Badge Box */}
        <div className="h-14 w-40 bg-surface-light/50 rounded-xl border border-border" />
      </div>

      {/* 2. Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Rank Card Placeholder */}
           <div className="h-48 w-full bg-surface/50 border border-border rounded-2xl relative overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-r from-transparent via-surface-light/10 to-transparent animate-shimmer" />
          </div>

          {/* Stats Grid - USING YOUR COMPONENT */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
             <SkeletonCard />
             <SkeletonCard />
             <SkeletonCard />
             <SkeletonCard />
          </div>

          {/* Rivals Widget Placeholder */}
           <div className="h-64 w-full bg-surface/50 border border-border rounded-2xl space-y-4 p-6">
             <div className="h-4 w-32 bg-surface-light rounded mb-6" />
             <div className="space-y-3">
               <div className="h-12 w-full bg-surface-light/50 rounded-xl" />
               <div className="h-12 w-full bg-surface-light/50 rounded-xl" />
               <div className="h-12 w-full bg-surface-light/50 rounded-xl" />
             </div>
          </div>

          {/* Activity Feed Placeholder */}
           <div className="h-64 w-full bg-surface/50 border border-border rounded-2xl p-6">
             <div className="h-4 w-40 bg-surface-light rounded mb-6" />
             <div className="space-y-4">
               <div className="h-10 w-full bg-surface-light/30 rounded-lg" />
               <div className="h-10 w-full bg-surface-light/30 rounded-lg" />
               <div className="h-10 w-full bg-surface-light/30 rounded-lg" />
             </div>
          </div>

        </div>

        {/* RIGHT COLUMN (1/3) */}
        <div className="lg:col-span-1 space-y-6">
            {/* Next Objective Placeholder */}
            <div className="h-[500px] w-full bg-surface/50 border border-border rounded-2xl p-6 flex flex-col">
              <div className="h-4 w-32 bg-surface-light rounded mb-8" />
                
                <div className="flex-1 space-y-4">
                <div className="h-10 w-20 bg-surface-light rounded" />
                <div className="h-6 w-48 bg-surface-light rounded" />
                <div className="h-24 w-full bg-surface-light/30 rounded-xl border border-border" />
                </div>

                <div className="h-12 w-full bg-slate-800 rounded-xl mt-auto" />
            </div>
        </div>

      </div>
    </div>
  );
}