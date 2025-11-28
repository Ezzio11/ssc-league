import React from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import Link from "next/link";
import { 
  Trophy, Target, Zap, Activity, 
  ArrowUpRight, Calendar, CheckCircle2, Terminal, Crown 
} from "lucide-react";
import clsx from "clsx";
import RivalsWidget from "@/components/dashboard/RivalsWidget";
import WelcomeScreen from "@/components/WelcomeScreen";
import SkeletonCard from "@/components/SkeletonCard";

export const revalidate = 0;
export const dynamic = "force-dynamic";

interface Topic {
  id: string | number;
  name: string;
  week_number: number;
  description: string;
  Question: { id: string }[];
}

export default async function DashboardPage() {
  // 1. Setup Supabase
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
      } as any,
    }
  );

  // --- AUTH LOGIC START (SECURE VERSION) ---
  let user: any;
  try {
    const resp = await supabase.auth.getUser();
    user = resp?.data?.user;
  } catch (e) {
    return <div className="p-8 text-red-400">Access Denied.</div>;
  }
  if (!user) return <div className="p-8 text-red-400">Access Denied.</div>;

  // 1. Check for Impersonation Cookie
  const impersonateId = cookieStore.get("impersonate_id")?.value;
  
  let targetId = user.id; // Default: Use the logged-in user's Auth ID
  let isImpersonating = false;
  let lookupByAuthId = true; // Default: Look up student by Auth ID

  // 2. SECURITY CHECK: Only honor the cookie if the user is an ADMIN
  if (impersonateId) {
      const { data: adminCheck } = await supabase
        .from("Admin")
        .select("id")
        .eq("auth_id", user.id)
        .single();

      if (adminCheck) {
          // User IS an admin -> Allow impersonation
          targetId = impersonateId; 
          isImpersonating = true;
          lookupByAuthId = false; // We have the direct Student ID now
      }
  }
  // --- AUTH LOGIC END ---

  // 3. Fetch Student Profile
  let studentQuery = supabase.from("Student").select("*, WeeklyRankHistory(week_number, rank)");
  
  if (lookupByAuthId) {
      studentQuery = studentQuery.eq("auth_id", targetId);
  } else {
      studentQuery = studentQuery.eq("id", targetId);
  }
  
  const { data: student } = await studentQuery.single();

  if (!student) return <div className="p-8 text-yellow-400">Profile initializing...</div>;

  // 3. CALCULATE RANKS (Standard Competition Ranking)
  
  // Helper to get rank for any XP value
  const getRankForXp = async (xp: number) => {
    const { count } = await supabase
      .from("Student")
      .select("id", { count: "exact", head: true })
      .gt("current_xp", xp);
    return (count || 0) + 1;
  };

  // A. Get My Rank
  const currentRank = await getRankForXp(student.current_xp);
  
  // B. Get Direct Rivals (1 Above, 1 Below)
  // Fetching history for them too so we can calc their trends
  const { data: rivalsAbove } = await supabase
    .from("Student")
    .select("id, full_name, preferred_name, current_xp, avatar_url, WeeklyRankHistory(week_number, rank)")
    .gt("current_xp", student.current_xp)
    .order("current_xp", { ascending: true }) // Closest higher score
    .limit(1);

  const { data: rivalsBelow } = await supabase
    .from("Student")
    .select("id, full_name, preferred_name, current_xp, avatar_url, WeeklyRankHistory(week_number, rank)")
    .lt("current_xp", student.current_xp)
    .order("current_xp", { ascending: false }) // Closest lower score
    .limit(1);

  // C. Determine Comparison Week (Max Week - 1)
  // Collect all history entries from me and my rivals to find the latest "Week"
  const allHistory = [
      ...(student.WeeklyRankHistory || []),
      ...(rivalsAbove?.[0]?.WeeklyRankHistory || []),
      ...(rivalsBelow?.[0]?.WeeklyRankHistory || [])
  ];
  
  let globalMaxWeek = 0;
  allHistory.forEach((h: any) => {
      if (h.week_number > globalMaxWeek) globalMaxWeek = h.week_number;
  });
  
  // Compare against the previous week (e.g. if Max is 6, compare to 5)
  const comparisonWeek = globalMaxWeek > 1 ? globalMaxWeek - 1 : 1;


  // D. Build the Rivals List with Ranks AND Trends
  const formattedRivals = [];

  // Helper to format a single rival entry
  const formatRival = async (p: any, isMe: boolean, liveRank: number) => {
      // Find history for the comparison week
      const histEntry = p.WeeklyRankHistory?.find((h: any) => h.week_number === comparisonWeek);
      // If history exists, use it. If not, assume they were at the same rank (Trend 0)
      const prevRank = histEntry ? histEntry.rank : liveRank;
      
      return {
          id: p.id,
          rank: liveRank,
          name: p.preferred_name || p.full_name,
          xp: p.current_xp,
          avatar_url: p.avatar_url,
          trend: prevRank - liveRank, // Positive means they moved UP (Rank decreased, e.g. 50 -> 40)
          isMe: isMe
      };
  };

  // 1. Rival Above
  if (rivalsAbove && rivalsAbove.length > 0) {
      const rival = rivalsAbove[0];
      const rivalRank = await getRankForXp(rival.current_xp);
      formattedRivals.push(await formatRival(rival, false, rivalRank));
  }

  // 2. Me
  formattedRivals.push(await formatRival(student, true, currentRank));

  // 3. Rival Below
  if (rivalsBelow && rivalsBelow.length > 0) {
      const rival = rivalsBelow[0];
      const rivalRank = await getRankForXp(rival.current_xp);
      formattedRivals.push(await formatRival(rival, false, rivalRank));
  }

  // 4. Calculate Stats
  const { data: allAnswers } = await supabase
    .from("StudentAnswer")
    .select("is_correct, question_id")
    .eq("student_id", student.id);

  const totalAnswers = allAnswers?.length || 0;
  const correctAnswers = allAnswers?.filter((a: any) => a.is_correct).length || 0;
  const accuracy = totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0;

  // 5. Determine Next Mission
  const { data: rawTopics } = await supabase
    .from("Topic")
    .select("id, name, week_number, description, Question(id)")
    .order("week_number", { ascending: true });

  const topics = rawTopics as unknown as Topic[];
  const solvedIds = allAnswers?.filter((a: any) => a.is_correct).map((a: any) => a.question_id) || [];

  let nextMission: Topic | null = null;
  let completedModulesCount = 0;

  topics?.forEach((topic) => {
     const qCount = topic.Question?.length || 0;
     const solvedCount = topic.Question?.filter((q) => solvedIds.includes(q.id)).length || 0;
     
     const isComplete = qCount > 0 && solvedCount === qCount;
     if (isComplete) completedModulesCount++;
     
     if (!isComplete && !nextMission) {
        nextMission = topic;
     }
  });

  // 6. Fetch Recent Activity
  const { data: recentActivity } = await supabase
    .from("StudentAnswer")
    .select(`
      is_correct, 
      attempted_at, 
      Question ( text, points, Topic (name) )
    `)
    .eq("student_id", student.id)
    .order("attempted_at", { ascending: false })
    .limit(3);
  
  const { count: totalStudents } = await supabase.from("Student").select("id", { count: "exact", head: true });
  const topPercent = totalStudents ? Math.round((currentRank / totalStudents) * 100) : 100;

  // Name helper for Welcome Screen
  const firstName = student.preferred_name?.split(" ")[0] || student.full_name.split(" ")[0];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-8 animate-in fade-in slide-in-from-bottom-4">
      
      <WelcomeScreen name={firstName.toUpperCase()} />

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-800 pb-8">
        <div className="flex items-center gap-5">
            <div className="relative">
                <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-br from-cyan-500 to-blue-600 shadow-[0_0_20px_rgba(6,182,212,0.4)] animate-pulse-slow">
                    <img 
                        src={student.avatar_url || `https://api.dicebear.com/9.x/avataaars/svg?seed=${student.full_name}`} 
                        alt="Profile" 
                        className="w-full h-full rounded-full bg-slate-900 object-cover border-2 border-slate-900"
                    />
                </div>
                <div className="absolute -bottom-2 -right-2 bg-slate-900 rounded-lg border border-slate-700 p-1 shadow-xl">
                     <div className="w-6 h-6 rounded bg-emerald-500/20 flex items-center justify-center text-emerald-400 text-[10px] font-bold border border-emerald-500/50">
                        {student.current_level || 1}
                     </div>
                </div>
            </div>

            <div>
                <h1 className="text-3xl font-bold text-white">
                    <span className="text-cyan-400">{student.preferred_name || student.full_name}</span>
                </h1>
                <div className="flex items-center gap-3 mt-2">
                    <div className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20 text-[10px] font-mono text-cyan-400 uppercase tracking-wider">
                        Operative
                    </div>
                    <p className="text-slate-400 text-sm flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"/> Online
                    </p>
                </div>
            </div>
        </div>

        <div className="flex items-center gap-4 bg-slate-900/50 p-4 rounded-2xl border border-slate-800/60 backdrop-blur-sm">
             <div className="text-right">
                <div className="text-xs text-slate-500 uppercase tracking-widest font-bold">Global Rank</div>
                <div className="text-2xl font-black text-white">#{currentRank}</div>
                <div className="text-[10px] text-slate-400 mt-1">Top {topPercent}%</div>
             </div>
             <div className="p-3 bg-yellow-500/10 rounded-xl border border-yellow-500/20 text-yellow-500">
                 <Trophy size={24} />
             </div>
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
             {student ? (
               <>
                 <StatsCard 
                    label="Total XP" 
                    value={student.current_xp?.toLocaleString() || "0"} 
                    icon={<Zap size={18} className="text-yellow-400" />} 
                 />
                 <StatsCard 
                    label="Missions" 
                    value={`${completedModulesCount}/${topics?.length || 12}`} 
                    icon={<CheckCircle2 size={18} className="text-cyan-400" />} 
                 />
                 <StatsCard 
                    label="Accuracy" 
                    value={`${accuracy}%`} 
                    icon={<Target size={18} className="text-red-400" />} 
                 />
                 <StatsCard 
                    label="Streak" 
                    value={`${student.current_streak || 0} Days`} 
                    icon={<Activity size={18} className="text-emerald-400" />} 
                 />
               </>
             ) : (
               <>
                 <SkeletonCard />
                 <SkeletonCard />
                 <SkeletonCard />
                 <SkeletonCard />
               </>
             )}
          </div>

          {/* Rivalry Watch */}
          <RivalsWidget 
              rivals={formattedRivals} 
              myId={student.id}
          />

          {/* Activity Feed */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6">
             <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-6 flex items-center gap-2">
                <Terminal size={14} /> Recent Activity
             </h3>
             <div className="space-y-4">
                {recentActivity ? (
                  recentActivity && recentActivity.length > 0 ? (
                      recentActivity.map((act: any, idx: number) => (
                          <div key={idx} className="flex items-start gap-4 p-3 rounded-lg hover:bg-slate-800/50 transition-colors border border-transparent hover:border-slate-800">
                              <div className={clsx(
                                  "mt-1 h-2 w-2 rounded-full shadow-[0_0_8px_currentColor]",
                                  act.is_correct ? "bg-emerald-500 text-emerald-500" : "bg-red-500 text-red-500"
                              )} />
                              <div>
                                  <div className="text-sm text-slate-200 font-medium">
                                      {act.is_correct ? "Completed challenge" : "Attempted challenge"} in <span className="text-cyan-400">{act.Question?.Topic?.name}</span>
                                  </div>
                                  <div className="text-xs text-slate-500 mt-1">
                                      {act.is_correct ? `+${act.Question?.points} XP • ` : ""} 
                                      {new Date(act.attempted_at).toLocaleDateString()}
                                  </div>
                              </div>
                          </div>
                      ))
                  ) : (
                      <div className="text-sm text-slate-500 italic">No recent activity logs found.</div>
                  )
                ) : (
                  <SkeletonCard />
                )}
             </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-1 space-y-6">
            <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 h-fit sticky top-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10" />
                
                <div className="relative z-10 flex flex-col h-full">
                    <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-6 flex items-center gap-2">
                        <Calendar size={14} /> Next Objective
                    </h3>

                    {nextMission ? (
                        <>
                            <div className="flex-1 mb-6">
                                <div className="text-4xl font-bold text-white mb-2">M-{(nextMission as Topic).week_number.toString().padStart(2, '0')}</div>
                                <div className="text-lg text-cyan-400 font-medium mb-4 leading-snug">
                                    {(nextMission as Topic).name}
                                </div>
                                <div className="p-3 bg-cyan-950/30 border border-cyan-500/20 rounded-lg mb-6">
                                    <p className="text-xs text-cyan-200/70 leading-relaxed">
                                        {(nextMission as Topic).description || "Priority execution required."}
                                    </p>
                                </div>
                            </div>

                            <Link href={`/modules/${(nextMission as Topic).id}/quiz`} className="mt-auto">
                                <button className="w-full py-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(34,211,238,0.3)] hover:shadow-[0_0_30px_rgba(34,211,238,0.5)]">
                                    ENGAGE MISSION <ArrowUpRight size={18} />
                                </button>
                            </Link>
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-center py-10">
                            <CheckCircle2 size={48} className="text-emerald-500 mb-4" />
                            <h3 className="text-white font-bold">All Missions Complete</h3>
                            <p className="text-slate-400 text-sm mt-2">Outstanding work, Agent.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>

      </div>
    </div>
  );
}

// --- Simple Stats Card ---
function StatsCard({ label, value, icon }: { label: string, value: string, icon: React.ReactNode }) {
    return (
        <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl flex flex-col justify-between hover:border-slate-700 transition-colors h-24">
            <div className="mb-2">{icon}</div>
            <div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-0.5">{label}</div>
                <div className="text-lg font-bold text-white truncate">{value}</div>
            </div>
        </div>
    )
}