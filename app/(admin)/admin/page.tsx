import React from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Users, Target, Zap, Shield, Activity } from "lucide-react";
import ExportButton from "@/components/admin/ExportButton";
import BulkXPWidget from "@/components/admin/BulkXPWidget";
import AuditLog from "@/components/admin/AuditLog";
import SkeletonCard from "@/components/SkeletonCard";

export const revalidate = 0; // Always fresh data for admins

export default async function AdminDashboard() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  );

  // --- FETCH LIVE STATS ---
  // 1. Total Students
  const { count: totalStudents } = await supabase
    .from("Student")
    .select("*", { count: "exact", head: true });

  // 2. Total XP (Sum of all students)
  // Note: Supabase doesn't have a simple .sum() without RPC, so we fetch and reduce
  const { data: xpData } = await supabase.from("Student").select("current_xp");
  const totalXP = xpData?.reduce((acc, curr) => acc + curr.current_xp, 0) || 0;
  const avgXP = totalStudents ? Math.round(totalXP / totalStudents) : 0;

  // 3. Total Submissions
  const { count: totalAnswers } = await supabase
    .from("StudentAnswer")
    .select("*", { count: "exact", head: true });

  return (
    <div className="max-w-6xl mx-auto animate-in fade-in">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 border-b border-border pb-8">
        <div>
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Shield size={32} className="text-danger" />
                Command Overview
            </h1>
            <p className="text-muted mt-1">System Status: <span className="text-success font-mono">OPERATIONAL</span></p>
        </div>
        
        {/* THE EXPORT BUTTON */}
        <div>
            <ExportButton />
        </div>
      </div>

      {/* STATS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        
        {totalStudents !== null ? (
          <>
            <StatCard 
              label="Active Agents"
              value={totalStudents || 0}
              icon={Users}
              color="text-primary"
              bg="bg-primary/10"
              border="border-primary/20"
            />
            
            <StatCard 
              label="Average XP"
              value={avgXP.toLocaleString()}
              icon={Zap}
              color="text-warning"
              bg="bg-warning/10"
              border="border-warning/20"
            />

            <StatCard 
              label="Total Submissions"
              value={totalAnswers || 0}
              icon={Activity}
              color="text-success"
              bg="bg-success/10"
              border="border-success/20"
            />
          </>
        ) : (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        )}

      </div>

      {/* ADMIN TOOLS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
        <BulkXPWidget />
        <AuditLog />
      </div>

      {/* Quick Actions / Recent Logs (Placeholder for now) */}
      <div className="bg-surface/50 border border-border rounded-2xl p-8 text-center">
        <div className="max-w-md mx-auto">
            <Target size={48} className="text-muted mx-auto mb-4" />
            <h3 className="text-xl font-bold text-foreground mb-2">System Ready</h3>
            <p className="text-muted text-sm">
                All metrics are nominal. Proceed to <strong>Question Bank</strong> to add new missions or <strong>Agents</strong> to manage users.
            </p>
        </div>
      </div>

    </div>
  );
}

// Simple Stat Component for Admin
function StatCard({ label, value, icon: Icon, color, bg, border }: any) {
  return (
    <div className={`p-6 rounded-2xl border ${bg} ${border} backdrop-blur-sm`}>
      <div className="flex items-center justify-between mb-4">
        <span className="text-muted text-xs font-bold uppercase tracking-wider">{label}</span>
        <Icon size={20} className={color} />
      </div>
      <div className="text-4xl font-black text-foreground tracking-tight">
        {value}
      </div>
    </div>
  )
}