"use client";

import React, { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";
import { Parser } from "json2csv";

export default function ExportButton() {
  const [loading, setLoading] = useState(false);
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const handleExport = async () => {
    setLoading(true);
    try {
      // 1. Fetch All Student Data
      const { data } = await supabase
        .from("Student")
        .select("student_id, full_name, group_id, current_xp, current_level, current_streak")
        .order("current_xp", { ascending: false });

      if (!data) return;

      // 2. Convert to CSV
      const parser = new Parser();
      const csv = parser.parse(data);

      // 3. Trigger Download
      const blob = new Blob([csv], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `SSC2_League_Report_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      
    } catch (err) {
      console.error(err);
      alert("Export failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button 
      onClick={handleExport}
      disabled={loading}
      className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg transition-all disabled:opacity-50"
    >
      {loading ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
      Export Grades
    </button>
  );
}