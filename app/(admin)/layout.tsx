import React from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert, LayoutDashboard, FileText, Users, ArrowLeft } from "lucide-react";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  );

  // 1. Check Auth
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    redirect("/login");
  }

  // 2. CHECK ADMIN TABLE
  const { data: adminProfile, error } = await supabase
    .from("Admin")
    .select("*")
    .eq("auth_id", user.id)
    .single();

  if (!adminProfile || error) {
    // Temporary: Render the ID on screen so you can copy-paste it
    return (
        <div className="h-screen flex flex-col items-center justify-center bg-slate-950 text-center space-y-6 p-4">
            <ShieldAlert size={64} className="text-red-500" />
            <h1 className="text-2xl font-bold text-white">Access Denied</h1>
            
            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 max-w-lg w-full">
                <p className="text-slate-400 text-sm mb-2">Your Current Auth ID:</p>
                <code className="block bg-black p-3 rounded text-cyan-400 font-mono text-xs select-all">
                    {user.id}
                </code>
                <p className="text-slate-500 text-xs mt-4">
                    Compare this with the <strong>auth_id</strong> column in your <strong>Admin</strong> table.
                    They must match exactly.
                </p>
            </div>

            <Link href="/dashboard" className="text-slate-400 hover:text-white underline">Return to Base</Link>
        </div>
    );
  }

  // Render the admin layout
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex font-sans">
        <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col fixed h-full">
            <div className="h-20 flex items-center px-6 border-b border-slate-800">
                <span className="font-bold text-white tracking-wider flex items-center gap-2">
                    <ShieldAlert className="text-rose-500" size={24} /> 
                    COMMAND
                </span>
            </div>
            <nav className="p-4 space-y-1 flex-1">
                <AdminLink href="/admin" icon={LayoutDashboard} label="Overview" />
                <AdminLink href="/admin/questions" icon={FileText} label="Question Bank" />
                <AdminLink href="/admin/users" icon={Users} label="Agent Roster" />
            </nav>
            <div className="p-4 border-t border-slate-800 bg-slate-900">
                <Link 
                    href="/dashboard" 
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent hover:border-slate-700 transition-all"
                >
                    <ArrowLeft size={18} />
                    <span className="font-medium">Return to Base</span>
                </Link>
            </div>
        </aside>
        <main className="flex-1 p-8 ml-64 overflow-y-auto min-h-screen">
            {children}
        </main>
    </div>
  );
}

function AdminLink({ href, icon: Icon, label }: any) {
    return (
        <Link href={href} className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-all hover:pl-5">
            <Icon size={18} />
            <span className="font-medium">{label}</span>
        </Link>
    )
}