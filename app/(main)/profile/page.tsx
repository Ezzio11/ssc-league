import React from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Mail, Calendar, Award, Zap, Hash, Shield, Target, Percent, Activity } from "lucide-react";
import ActivityHeatmap from "@/components/profile/ActivityHeatmap";
import Badge from "@/components/profile/Badge";
import ActivityFeed from "@/components/profile/ActivityFeed";
import RulesCard from "@/components/profile/RulesCard";
import SkeletonCard from "@/components/SkeletonCard";

export const revalidate = 0;
export const dynamic = "force-dynamic";

// LEVEL DEFINITIONS
const LEVEL_RANGES = [
  { level: 1, min: 0, max: 50 },
  { level: 2, min: 50, max: 100 },
  { level: 3, min: 100, max: 150 },
  { level: 4, min: 150, max: 200 },
  { level: 5, min: 200, max: 500 }, 
  { level: 6, min: 500, max: 1000 },
];

export default async function ProfilePage() {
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
      },
    }
  );

  // 2. AUTH & IMPERSONATION LOGIC
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <div className="text-red-400 p-10">Access Denied. Please Login.</div>;

  // --- GOD MODE CHECK ---
  const impersonateId = cookieStore.get("impersonate_id")?.value;
  
  let targetId = user.id; // Default: Use logged-in Auth ID
  let lookupByAuthId = true; // Default: Look up by Auth ID column

  if (impersonateId) {
      // Security Check: Are you actually an Admin?
      const { data: adminCheck } = await supabase
        .from("Admin")
        .select("id")
        .eq("auth_id", user.id)
        .single();

      if (adminCheck) {
          // YES: Use the Impersonated Student ID directly
          targetId = impersonateId; 
          lookupByAuthId = false; // We are searching by the primary 'id', not 'auth_id'
      }
  }
  // ----------------------

  // 3. Fetch Student Profile (Using the logic above)
  let studentQuery = supabase.from("Student").select("*, WeeklyRankHistory(rank)");
  
  if (lookupByAuthId) {
      studentQuery = studentQuery.eq("auth_id", targetId);
  } else {
      studentQuery = studentQuery.eq("id", targetId);
  }

  const { data: student, error } = await studentQuery.single();

  if (error || !student) {
      // Helpful error for debugging
      return (
        <div className="p-10 text-center">
            <div className="text-yellow-400 text-xl font-bold mb-2">Dossier Not Found</div>
            <div className="text-slate-500 text-sm">
                {lookupByAuthId ? `No profile linked to Auth ID: ${targetId}` : `No student found with ID: ${targetId}`}
            </div>
        </div>
      );
  }

  // 4. Fetch Related Data (Parallel Fetch)
  // Note: We use student.id here, which is correct regardless of how we found the student above
  const [
    { data: transactions },
    { data: quizAnswers },
    { data: rankHistory },
    { data: attendanceRecords }
  ] = await Promise.all([
    // A. Manual XP Awards
    supabase.from("XPTransaction").select("*").eq("student_id", student.id),
    
    // B. Quiz Completions
    supabase.from("StudentAnswer")
      .select("id, attempted_at, Question(points, Topic(name))")
      .eq("student_id", student.id)
      .eq("is_correct", true),

    // C. Rank History
    supabase.from("WeeklyRankHistory").select("rank").eq("student_id", student.id),

    // D. Attendance
    supabase.from("AttendanceRecord").select("status").eq("student_id", student.id)
  ]);

  // --- DATA PROCESSING (Same as before) ---

  // 1. Unified Activity Feed
  const unifiedLog = [
    ...(transactions || []).map((t: any) => ({
      id: t.id,
      type: t.action_type, 
      desc: t.description,
      xp: t.amount,
      date: new Date(t.created_at)
    })),
    ...(quizAnswers || []).map((q: any) => ({
      id: q.id,
      type: 'QUIZ_WIN',
      desc: `Mission: ${q.Question?.Topic?.name || 'Unknown'}`,
      xp: q.Question?.points || 0,
      date: new Date(q.attempted_at)
    }))
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  // 2. Level Progress
  const currentXP = student.current_xp || 0;
  const currentLevel = student.current_level || 1;
  const levelDef = LEVEL_RANGES.find(l => l.level === currentLevel) || LEVEL_RANGES[0];
  const nextLevelDef = LEVEL_RANGES.find(l => l.level === (levelDef.level + 1)) || { min: 1000 };

  const xpInLevel = currentXP - levelDef.min;
  const xpNeededForLevel = nextLevelDef.min - levelDef.min;
  const progressPercent = Math.min(100, Math.max(0, (xpInLevel / xpNeededForLevel) * 100));

  // 3. Stats Calculations
  const totalSessions = attendanceRecords?.length || 0;
  const presentCount = attendanceRecords?.filter((a: any) => ['PRESENT', 'TARDY'].includes(a.status)).length || 0;
  const attendanceRate = totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 0;
  
  const bestRank = rankHistory && rankHistory.length > 0 
    ? Math.min(...rankHistory.map((h: any) => h.rank)) 
    : 0;

  // 4. Badges Logic
  const badges = {
      streak: (student.current_streak || 0) >= 3,
      scholar: (student.current_xp || 0) > 200,
      dedicated: presentCount >= 5,
      rankOne: bestRank === 1
  };

  const displayName = student.preferred_name || student.full_name.split(' ')[0];
  const joinDate = new Date(student.createdAt || new Date()).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Agent Dossier</h1>
            <p className="text-slate-400 mt-1">Identity, stats, and performance metrics.</p>
        </div>
        
        {/* GOD MODE INDICATOR */}
        {impersonateId && (
            <div className="px-3 py-1 bg-amber-500/10 border border-amber-500/50 text-amber-500 text-xs font-bold rounded uppercase tracking-wider animate-pulse">
                Viewing as Impersonator
            </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COL: Identity Card */}
        <div className="space-y-6">
            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/50 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 to-transparent opacity-50" />
                
                <div className="relative flex flex-col items-center text-center z-10">
                    <div className="w-32 h-32 rounded-full p-1 border-2 border-slate-700 bg-slate-900 mb-4 shadow-xl">
                        <img 
                            src={student.avatar_url || `https://api.dicebear.com/9.x/avataaars/svg?seed=${displayName}`} 
                            alt="Avatar" 
                            className="w-full h-full rounded-full object-cover" 
                        />
                    </div>
                    <h2 className="text-2xl font-bold text-white">{displayName}</h2>
                    <p className="text-slate-500 text-xs uppercase tracking-widest mt-1 mb-6 border-b border-slate-800 pb-4 w-full text-center">{student.full_name}</p>
                    
                    {/* XP Progress Bar */}
                    <div className="w-full mb-6">
                        <div className="flex justify-between text-[10px] uppercase font-bold text-slate-400 mb-1">
                            <span>Lvl {levelDef.level}</span>
                            <span className="text-cyan-400">{Math.round(progressPercent)}%</span>
                            <span>Lvl {levelDef.level + 1}</span>
                        </div>
                        <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700/50 relative">
                            <div 
                                style={{ width: `${progressPercent}%` }} 
                                className="h-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)] transition-all duration-1000" 
                            />
                        </div>
                        <div className="text-center text-[10px] text-slate-500 mt-1 font-mono">
                            {xpInLevel} / {xpNeededForLevel} XP to rank up
                        </div>
                    </div>

                    {/* 2x2 STAT GRID */}
                    <div className="grid grid-cols-2 gap-3 w-full">
                        {student ? (
                          <>
                            <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50 text-center">
                                <div className="text-[10px] text-slate-500 uppercase font-mono mb-1">Level</div>
                                <div className="text-xl font-bold text-cyan-400">{levelDef.level}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50 text-center">
                                <div className="text-[10px] text-slate-500 uppercase font-mono mb-1">Streak</div>
                                <div className="text-xl font-bold text-yellow-400 flex items-center justify-center gap-1">
                                    <Zap size={14} fill="currentColor" /> {student.current_streak || 0}
                                </div>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50 text-center">
                                <div className="text-[10px] text-slate-500 uppercase font-mono mb-1">Attendance</div>
                                <div className={`text-xl font-bold flex items-center justify-center gap-1 ${attendanceRate >= 80 ? "text-emerald-400" : "text-rose-400"}`}>
                                    <Percent size={14} /> {attendanceRate}%
                                </div>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50 text-center">
                                <div className="text-[10px] text-slate-500 uppercase font-mono mb-1">Best Rank</div>
                                <div className="text-xl font-bold text-purple-400 flex items-center justify-center gap-1">
                                    <Target size={14} /> {bestRank > 0 ? `#${bestRank}` : "-"}
                                </div>
                            </div>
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
                </div>

                {/* Details List */}
                <div className="mt-8 space-y-3 relative z-10">
                    <div className="flex items-center text-xs text-slate-300 py-2 border-t border-slate-800/50">
                        <Mail size={14} className="mr-3 text-slate-500" />
                        <span className="truncate opacity-80" title={student.email || ""}>{student.email || "No email linked"}</span>
                    </div>
                    <div className="flex items-center text-xs text-slate-300 py-2 border-t border-slate-800/50">
                        <Hash size={14} className="mr-3 text-slate-500" />
                        <span className="opacity-80 font-mono">{student.student_id}</span>
                    </div>
                    <div className="flex items-center text-xs text-slate-300 py-2 border-t border-slate-800/50">
                        <Shield size={14} className="mr-3 text-slate-500" />
                        <span className="opacity-80">Group: <span className="text-cyan-400 font-bold">{student.group_id || "G1"}</span></span>
                    </div>
                    <div className="flex items-center text-xs text-slate-300 py-2 border-t border-slate-800/50">
                        <Calendar size={14} className="mr-3 text-slate-500" />
                        <span className="opacity-80">Joined {joinDate}</span>
                    </div>
                </div>
            </div>
        </div>

        {/* RIGHT COL: Analytics & Activity */}
        <div className="lg:col-span-2 space-y-6">
            
            {/* 1. LISTS ROW: Feed + Rules (Side by Side) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ActivityFeed activities={unifiedLog.slice(0, 5)} />
                <RulesCard />
            </div>

            {/* 2. HEATMAP ROW (Full Width) */}
            <div className="w-full">
                <ActivityHeatmap logs={unifiedLog.map(log => ({ date: log.date, amount: log.xp }))} />
            </div>

            {/* 3. Badges Grid */}
            <div>
                <h3 className="text-xl font-bold text-white mb-4 flex items-center">
                    <Award className="mr-2 text-yellow-400" size={20} />
                    Achievements
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Badge icon={Zap} name="Streak Master" description="Maintain a 3-week streak" unlocked={badges.streak} color="text-yellow-400" />
                    <Badge icon={Activity} name="High Flyer" description="Earn over 200 XP" unlocked={badges.scholar} color="text-cyan-400" />
                    <Badge icon={Calendar} name="Dedicated" description={`Attend 5 sessions (${presentCount} so far)`} unlocked={badges.dedicated} color="text-emerald-400" />
                    <Badge icon={Award} name="Top of the Class" description="Reach Rank #1 on Leaderboard" unlocked={badges.rankOne} color="text-purple-400" />
                </div>
            </div>

        </div>

      </div>
    </div>
  );
}