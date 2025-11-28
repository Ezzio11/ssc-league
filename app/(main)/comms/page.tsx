import React from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Bell, Check, Crosshair, Clock } from "lucide-react";
import clsx from "clsx";

export const revalidate = 0;

export default async function CommsPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  );

  const { data: { user } } = await supabase.auth.getUser();
  
  // Fetch Pings directed at ME
  const { data: pings } = await supabase
    .from("Ping")
    .select(`
      id, created_at, is_read,
      sender:Student!sender_id (full_name, avatar_url, current_level)
    `)
    .eq("receiver_id", user?.id) // Assumes you linked Auth ID to Student ID
    .order("created_at", { ascending: false });

  // Mark all as read (Simple "Inbox Zero" logic on visit)
  if (pings?.some(p => !p.is_read)) {
      await supabase
        .from("Ping")
        .update({ is_read: true })
        .eq("receiver_id", user?.id)
        .eq("is_read", false);
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4">
      
      {/* Header */}
      <div className="flex items-center gap-4 border-b border-slate-800 pb-6">
        <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/20 text-rose-400">
            <Bell size={24} />
        </div>
        <div>
            <h1 className="text-3xl font-bold text-white">Comms Uplink</h1>
            <p className="text-slate-400">Incoming transmission logs.</p>
        </div>
      </div>

      {/* Feed */}
      <div className="space-y-3">
        {pings?.length === 0 ? (
            <div className="p-12 text-center border border-slate-800 rounded-2xl bg-slate-900/50 text-slate-500">
                No incoming signals detected.
            </div>
        ) : (
            pings?.map((ping: any) => (
                <div 
                    key={ping.id} 
                    className={clsx(
                        "flex items-center gap-4 p-4 rounded-xl border transition-all",
                        !ping.is_read 
                            ? "bg-rose-900/10 border-rose-500/30 shadow-[0_0_15px_rgba(244,63,94,0.1)]" 
                            : "bg-slate-900/50 border-slate-800 opacity-75"
                    )}
                >
                    <div className="relative">
                        <img 
                            src={ping.sender.avatar_url} 
                            className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700"
                        />
                        <div className="absolute -bottom-1 -right-1 bg-rose-500 text-slate-950 text-[10px] font-bold px-1.5 py-0.5 rounded border border-slate-900">
                           LVL {ping.sender.current_level}
                        </div>
                    </div>

                    <div className="flex-1">
                        <div className="flex justify-between items-start">
                            <h4 className="text-slate-200 font-bold">
                                {ping.sender.full_name} <span className="text-slate-500 font-normal">targeted you.</span>
                            </h4>
                            <span className="text-xs text-slate-500 flex items-center gap-1">
                                <Clock size={12} />
                                {new Date(ping.created_at).toLocaleDateString()}
                            </span>
                        </div>
                        <p className="text-sm text-rose-400/80 flex items-center gap-2 mt-1">
                            <Crosshair size={14} />
                            Rivalry Ping Received
                        </p>
                    </div>
                </div>
            ))
        )}
      </div>
    </div>
  );
}