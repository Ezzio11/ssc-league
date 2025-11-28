import React from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import UsersTable from "@/components/admin/UsersTable";
import { Users } from "lucide-react";
import SkeletonCard from "@/components/SkeletonCard";

export const revalidate = 0;

export default async function AdminUsersPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  );

  // Fetch all students
  const { data: students } = await supabase
    .from("Student")
    .select("*")
    .order("student_id", { ascending: true });

  return (
    <div className="max-w-6xl mx-auto animate-in fade-in">
      
      <div className="flex items-center justify-between mb-8">
        <div>
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Users className="text-primary" /> Agent Roster
            </h1>
            <p className="text-muted">Manage personnel records and clearance levels.</p>
        </div>
          <div className="px-4 py-2 bg-surface border border-border rounded-lg text-xs font-mono text-muted">
            Total Agents: <span className="text-foreground font-bold">{students?.length || 0}</span>
        </div>
      </div>

      {/* The Table Component */}
      {students && students.length > 0 ? (
        <UsersTable initialUsers={students || []} />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

    </div>
  );
}