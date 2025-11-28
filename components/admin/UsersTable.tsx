"use client";

import React, { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { Search, Edit2, Save, X, Shield, ShieldAlert, Key, Trash2, MoreVertical, Eye } from "lucide-react";
import { resetAgentPassword, updateAgentRole, terminateAgent, startImpersonation } from "@/app/actions/admin-actions";
import clsx from "clsx";

export default function UsersTable({ initialUsers }: { initialUsers: any[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null); // Track which ID is loading
  
  // Form State
  const [formData, setFormData] = useState({ full_name: "", group_id: "", current_xp: 0 });

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Filter Logic
  const filteredUsers = users.filter(u => 
    u.full_name.toLowerCase().includes(search.toLowerCase()) || 
    u.student_id.includes(search)
  );

  const startEdit = (user: any) => {
    setEditingId(user.id);
    setFormData({ full_name: user.full_name, group_id: user.group_id, current_xp: user.current_xp });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setActionLoading(editingId);
    
    const { error } = await supabase
        .from("Student")
        .update({
            full_name: formData.full_name,
            group_id: formData.group_id,
            current_xp: formData.current_xp
        })
        .eq("id", editingId);

    if (!error) {
        setUsers(users.map(u => u.id === editingId ? { ...u, ...formData } : u));
        setEditingId(null);
    } else {
        alert("Error saving");
    }
    setActionLoading(null);
  };

  // --- NEW ACTIONS ---
  
  const handlePasswordReset = async (user: any) => {
    if (!confirm(`Reset password for ${user.full_name}?`)) return;
    setActionLoading(user.id);
    
    const res = await resetAgentPassword(user.auth_id, user.student_id);
    alert(res.message); // Shows the new temp password
    setActionLoading(null);
  };

  const handleRoleToggle = async (user: any) => {
    const newRole = user.role === 'admin' ? 'student' : 'admin';
    if (!confirm(`Change clearance to ${newRole}?`)) return;
    
    setActionLoading(user.id);
    const res = await updateAgentRole(user.id, newRole);
    
    if (res.success) {
        setUsers(users.map(u => u.id === user.id ? { ...u, role: newRole } : u));
    }
    setActionLoading(null);
  };

  const handleTerminate = async (user: any) => {
    const confirmText = prompt(`Type "DELETE" to permanently delete ${user.full_name}`);
    if (confirmText !== "DELETE") return;

    setActionLoading(user.id);
    const res = await terminateAgent(user.auth_id, user.id);
    
    if (res.success) {
        setUsers(users.filter(u => u.id !== user.id));
    } else {
        alert(res.message);
    }
    setActionLoading(null);
  };

  const handleImpersonate = async (user: any) => {
    setActionLoading(user.id);
    try {
      const res = await startImpersonation(String(user.id));
      if (res?.success) {
        // Force hard redirect to dashboard
        window.location.href = "/dashboard";
      } else {
        alert(res?.message || 'Impersonation failed');
      }
    } catch (err) {
      alert('Impersonation failed');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-4">
      
      {/* Search Bar */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
                <input 
                        type="text" 
                        placeholder="Search Agents (Name or ID)..."
                        className="w-full bg-surface border border-border rounded-xl py-3 pl-10 text-sm focus:ring-2 focus:ring-primary outline-none transition-all"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                />
            </div>

      {/* The Table */}
      <div className="bg-surface/50 border border-border rounded-2xl overflow-hidden">
        <table className="w-full text-left text-sm">
            <thead className="bg-surface text-muted uppercase font-bold tracking-wider">
                <tr>
                    <th className="p-4">Identity</th>
                    <th className="p-4">Group</th>
                    <th className="p-4">Clearance</th>
                    <th className="p-4 text-right">XP</th>
                    <th className="p-4 text-right">Ops</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
                {filteredUsers.map((user) => {
                    const isEditing = editingId === user.id;
                    const isLoading = actionLoading === user.id;

                    return (
                        <tr key={user.id} className={clsx("hover:bg-surface-light/30 transition-colors", isLoading && "opacity-50")}>
                            
                            {/* Identity */}
                            <td className="p-4">
                                {isEditing ? (
                                    <input 
                                        className="bg-background border border-surface-light rounded p-2 w-full"
                                        value={formData.full_name}
                                        onChange={e => setFormData({...formData, full_name: e.target.value})}
                                    />
                                ) : (
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-surface-light flex items-center justify-center text-xs font-bold border border-surface-light">
                                            {user.full_name.charAt(0)}
                                        </div>
                                        <div>
                                            <div className="font-bold text-foreground">{user.full_name}</div>
                                            <div className="text-xs text-muted font-mono">{user.student_id}</div>
                                        </div>
                                    </div>
                                )}
                            </td>

                            {/* Group */}
                            <td className="p-4">
                                {isEditing ? (
                                    <input 
                                        className="bg-background border border-surface-light rounded p-2 w-20 text-center"
                                        value={formData.group_id}
                                        onChange={e => setFormData({...formData, group_id: e.target.value})}
                                    />
                                ) : (
                                    <span className="px-2 py-1 rounded bg-surface-light border border-surface-light text-xs font-mono">
                                        {user.group_id}
                                    </span>
                                )}
                            </td>

                            {/* Role (Click to Toggle) */}
                            <td className="p-4">
                                <button 
                                    onClick={() => handleRoleToggle(user)}
                                    className={clsx(
                                        "flex items-center gap-1 text-xs font-bold px-2 py-1 rounded border transition-all",
                                        user.role === 'admin' 
                                            ? "bg-danger/10 text-danger border-danger/20 hover:bg-danger/20" 
                                            : "bg-surface-light text-muted border-surface-light hover:text-foreground"
                                    )}
                                >
                                    {user.role === 'admin' ? <ShieldAlert size={12} /> : <Shield size={12} />}
                                    {user.role.toUpperCase()}
                                </button>
                            </td>

                            {/* XP */}
                            <td className="p-4 text-right">
                                    {isEditing ? (
                                        <input 
                                            type="number"
                                            className="bg-background border border-surface-light rounded p-2 w-24 text-right"
                                            value={formData.current_xp}
                                            onChange={e => setFormData({...formData, current_xp: parseInt(e.target.value)})}
                                        />
                                    ) : (
                                        <div className="font-mono font-bold text-warning">
                                            {user.current_xp.toLocaleString()}
                                        </div>
                                    )}
                            </td>

                            {/* Operations (Actions) */}
                            <td className="p-4 text-right">
                                <div className="flex justify-end gap-2">
                                    {isEditing ? (
                                        <>
                                            <button onClick={saveEdit} className="p-2 bg-success/10 text-success rounded hover:bg-success/20"><Save size={16} /></button>
                                            <button onClick={() => setEditingId(null)} className="p-2 bg-surface-light text-muted rounded hover:bg-surface-light/70"><X size={16} /></button>
                                        </>
                                    ) : (
                                        <>
                                            <button onClick={() => startEdit(user)} title="Edit Details" className="p-2 text-muted hover:text-primary hover:bg-primary/10 rounded"><Edit2 size={16} /></button>
                                            <button onClick={() => handleImpersonate(user)} title="View as Agent" className="p-2 text-muted hover:text-primary hover:bg-primary/10 rounded"><Eye size={16} /></button>
                                            <button onClick={() => handlePasswordReset(user)} title="Reset Password" className="p-2 text-muted hover:text-warning hover:bg-warning/10 rounded"><Key size={16} /></button>
                                            <button onClick={() => handleTerminate(user)} title="Terminate Agent" className="p-2 text-muted hover:text-danger hover:bg-danger/10 rounded"><Trash2 size={16} /></button>
                                        </>
                                    )}
                                </div>
                            </td>

                        </tr>
                    );
                })}
            </tbody>
        </table>
      </div>
    </div>
  );
}