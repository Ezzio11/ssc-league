"use client";
import React, { useState } from "react";
import { Users, Zap, Send, Loader2 } from "lucide-react";
import { awardBulkXP } from "@/app/actions/admin-actions";
import { createBrowserClient } from "@supabase/ssr";

export default function BulkXPWidget() {
  const [group, setGroup] = useState("ALL");
  const [amount, setAmount] = useState(10);
  const [reason, setReason] = useState("Mission Bonus");
  const [loading, setLoading] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const handleSend = async () => {
    if (!confirm(`Award ${amount} XP to ${group}?`)) return;
    setLoading(true);
    
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
        const res = await awardBulkXP(group, amount, reason, user.id);
        alert(res.message);
    }
    setLoading(false);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
        <h3 className="text-white font-bold flex items-center gap-2 mb-4">
            <Zap className="text-yellow-400" size={20} /> Bulk XP Award
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <select value={group} onChange={e => setGroup(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-sm">
                <option value="ALL">All Agents</option>
                <option value="G1">Group G1</option>
                <option value="G2">Group G2</option>
                {/* Add more groups as needed */}
            </select>
            <input type="number" value={amount} onChange={e => setAmount(parseInt(e.target.value))} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-sm" placeholder="XP" />
            <input type="text" value={reason} onChange={e => setReason(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-sm" placeholder="Reason" />
            
            <button onClick={handleSend} disabled={loading} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg flex items-center justify-center gap-2 transition-colors">
                {loading ? <Loader2 className="animate-spin" /> : <Send size={16} />} Award
            </button>
        </div>
    </div>
  );
}