"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers"; // Needed for cookies

// Initialize SUPER ADMIN Client (Bypasses RLS)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

export async function resetAgentPassword(authId: string, studentId: string) {
  try {
    // 1. Reset Password in Supabase Auth
    const tempPassword = `agent-${studentId}-reset`;
    
    const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(
      authId,
      { password: tempPassword }
    );

    if (authError) throw authError;

    return { success: true, message: `Password reset to: ${tempPassword}` };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function updateAgentRole(studentDbId: string, newRole: 'student' | 'admin') {
  try {
    const { error } = await supabaseAdmin
      .from("Student")
      .update({ role: newRole })
      .eq("id", studentDbId);

    if (error) throw error;
    
    revalidatePath("/admin/users"); // Refresh the table
    return { success: true, message: `clearance updated to ${newRole.toUpperCase()}` };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function terminateAgent(authId: string, studentDbId: string) {
  try {
    // 1. Delete from Auth (Prevents Login)
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(authId);
    if (authError) throw authError;

    // 2. Delete from Public Table (Clears Data)
    const { error: dbError } = await supabaseAdmin
      .from("Student")
      .delete()
      .eq("id", studentDbId);
    if (dbError) throw dbError;

    revalidatePath("/admin/users");
    return { success: true, message: "Agent terminated from system." };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

// --- NEW: BULK XP ---
export async function awardBulkXP(group: string, amount: number, reason: string, adminAuthId: string) {
  try {
    const { error } = await supabaseAdmin.rpc('bulk_award_xp', {
        target_group: group,
        xp_amount: amount,
        reason: reason,
        admin_auth_id: adminAuthId
    });

    if (error) throw error;
    
    revalidatePath("/admin");
    revalidatePath("/dashboard");
    return { success: true, message: `Awarded ${amount} XP to ${group}` };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

// --- NEW: IMPERSONATION ---
export async function startImpersonation(studentId: string) {
  const cookieStore = await cookies();
  try {
    // Ensure the cookie value is a string (avoid passing numbers/objects)
    const value = typeof studentId === "string" ? studentId : String(studentId);
    
    // Use setAll method (setAll is the only method Supabase SSR requires)
    // Don't use httpOnly since we read this cookie client-side during navigation
    try {
      (cookieStore as any).setAll([{
        name: 'impersonate_id',
        value,
        options: { path: '/', secure: false }
      }]);
    } catch (e) {
      // Fallback to direct set method
      cookieStore.set('impersonate_id', value, { path: '/', secure: false });
    }
    
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err?.message || "failed to set impersonation cookie" };
  }
}

export async function stopImpersonation() {
  const cookieStore = await cookies();
  try {
    cookieStore.delete("impersonate_id");
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err?.message || "failed to delete impersonation cookie" };
  }
}