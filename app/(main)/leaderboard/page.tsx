import React from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import StandingsGraph from "@/components/leaderboard/StandingsGraph";
import LeagueTable from "@/components/leaderboard/LeagueTable";
import SkeletonCard from "@/components/SkeletonCard";

// Force dynamic rendering so the leaderboard is always live
export const revalidate = 0;
export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  // 1. Initialize Supabase
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
     {
       cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: any) {
          cookiesToSet.forEach(({ name, value, options }: any) => {
            cookieStore.set(name, value, options);
          });
        },
       },
     }
  );

  // 2. AUTH & IMPERSONATION LOGIC
  const { data: { user } } = await supabase.auth.getUser();
  
  let myStudentId = null;

  if (user) {
      // A. Check for Impersonation Cookie
      const impersonateId = cookieStore.get("impersonate_id")?.value;

      if (impersonateId) {
          // Security Check: Are you actually an Admin?
          const { data: adminCheck } = await supabase
            .from("Admin")
            .select("id")
            .eq("auth_id", user.id)
            .single();

          if (adminCheck) {
              // YES: Use the Impersonated ID
              myStudentId = impersonateId;
          }
      }

      // B. Fallback: Use own Auth ID (Normal Student Login)
      if (!myStudentId) {
          const { data: myProfile } = await supabase
            .from("Student")
            .select("id")
            .eq("auth_id", user.id)
            .single();
          myStudentId = myProfile?.id;
      }
  }

  // 3. Fetch Students + Rank History
  const { data: students, error } = await supabase
    .from("Student")
    .select(`
      id, student_id, full_name, preferred_name, avatar_url, 
      current_xp, current_streak, group_id, current_level,
      WeeklyRankHistory ( week_number, rank )
    `)
    .order("current_xp", { ascending: false });

  if (error) {
    return <div className="p-10 text-red-400">Failed to load rankings.</div>;
  }

  // --- 4. DETERMINE COMPARISON WEEK ---
  let globalMaxWeek = 0;
  students.forEach((s: any) => {
      s.WeeklyRankHistory?.forEach((h: any) => {
          if (h.week_number > globalMaxWeek) globalMaxWeek = h.week_number;
      });
  });
  const comparisonWeek = globalMaxWeek > 1 ? globalMaxWeek - 1 : 1;


  // 5. Transform Data & Calculate Ranks
  let currentRank = 1; 

  const leaderboard = students.map((s: any, index: number) => {
    
    // Live Rank Logic (Handle Ties)
    if (index > 0 && s.current_xp < students[index - 1].current_xp) {
        currentRank = index + 1;
    }
    
    // Trend Logic
    const historyEntry = s.WeeklyRankHistory?.find((h: any) => h.week_number === comparisonWeek);
    const prevRank = historyEntry ? historyEntry.rank : currentRank;

    // Sort history for the graph
    const sortedHistory = s.WeeklyRankHistory 
        ? (s.WeeklyRankHistory as any[]).sort((a, b) => a.week_number - b.week_number) 
        : [];

    return {
      id: s.id,
      student_id: s.student_id,
      full_name: s.full_name,
      preferred_name: s.preferred_name || s.full_name.split(' ')[0],
      avatar_url: s.avatar_url,
      current_xp: s.current_xp,
      current_streak: s.current_streak,
      group_id: s.group_id || "G1",
      current_level: s.current_level,
      
      rank: currentRank,
      prevRank: prevRank,
      
      history: sortedHistory.map(h => ({ week: h.week_number, rank: h.rank })),
      
      // This is the key fix: It now compares against the IMPERSONATED ID
      isMe: s.id === myStudentId 
    };
  });

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">League Standings</h1>
            <p className="text-slate-400 mt-1">Season 1 • Week {globalMaxWeek}</p>
        </div>
      </div>

      {/* 1. Table Area */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Live Ranking</h2>
            <div className="flex items-center gap-4">
                <div className="text-xs text-slate-500 font-mono">
                    TREND: W{comparisonWeek} <span className="mx-1">→</span> W{globalMaxWeek}
                </div>
                <div className="text-xs text-emerald-500 font-mono bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">
                    REALTIME
                </div>
            </div>
        </div>
        {leaderboard && leaderboard.length > 0 ? (
          <LeagueTable students={leaderboard} />
        ) : (
          <div className="grid grid-cols-1 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}
      </div>

      {/* 2. Graph Area */}
      <div className="space-y-4">
         <h2 className="text-xl font-bold text-white">Performance History</h2>
         {globalMaxWeek > 0 ? (
             <StandingsGraph 
                students={leaderboard} 
                myId={myStudentId || undefined} // This now passes the Impersonated ID to the graph
             />
         ) : (
             <div className="p-6 border border-slate-800 rounded-xl bg-slate-900/50 text-slate-500 text-sm text-center">
                Not enough history data to generate graph.
             </div>
         )}
      </div>
    </div>
  );
}