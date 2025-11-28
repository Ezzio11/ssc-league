"use client";

import React, { useState, useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { Save, Plus, Trash2, CheckCircle, AlertCircle } from "lucide-react";
import clsx from "clsx";

export default function QuestionBuilderPage() {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Form State
  const [topics, setTopics] = useState<any[]>([]);
  const [selectedTopic, setSelectedTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [points, setPoints] = useState(10);
  const [questionText, setQuestionText] = useState("");
  
  // Options State (Default 4)
  const [options, setOptions] = useState([
    { text: "", is_correct: true, justification: "" },
    { text: "", is_correct: false, justification: "" },
    { text: "", is_correct: false, justification: "" },
    { text: "", is_correct: false, justification: "" },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch Topics on Load
  useEffect(() => {
    const load = async () => {
        const { data } = await supabase.from("Topic").select("id, name, week_number").order("week_number");
        if (data) setTopics(data);
    };
    load();
  }, []);

  // Handle Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopic) return alert("Select a topic!");
    setIsSubmitting(true);

    try {
        // 1. Insert Question
        const { data: qData, error: qError } = await supabase
            .from("Question")
            .insert({
                topic_id: parseInt(selectedTopic),
                text: questionText,
                points: points,
                difficulty: difficulty
            })
            .select()
            .single();

        if (qError) throw qError;

        // 2. Insert Options
        const formattedOptions = options.map(o => ({
            question_id: qData.id,
            text: o.text,
            is_correct: o.is_correct,
            justification: o.justification
        }));

        const { error: oError } = await supabase.from("QuestionOption").insert(formattedOptions);
        if (oError) throw oError;

        // Reset Form
        alert("Question Deployed Successfully.");
        setQuestionText("");
        setOptions(options.map(o => ({ ...o, text: "", justification: "" }))); // Keep structure, clear text

    } catch (err: any) {
        alert(`Error: ${err.message}`);
    } finally {
        setIsSubmitting(false);
    }
  };

  const updateOption = (index: number, field: string, value: any) => {
    const newOpts = [...options];
    // @ts-ignore
    newOpts[index][field] = value;
    setOptions(newOpts);
  };

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
                        <h1 className="text-3xl font-bold text-foreground">Question Constructor</h1>
                        <p className="text-muted">Add new intel to the database.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* 1. META DATA CARD */}
        <div className="p-6 bg-surface border border-border rounded-xl space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Topic</label>
                    <select 
                        className="w-full bg-background border border-surface-light rounded-lg p-3 text-foreground focus:ring-2 focus:ring-primary"
                        value={selectedTopic}
                        onChange={e => setSelectedTopic(e.target.value)}
                        required
                    >
                        <option value="">Select Mission...</option>
                        {topics.map(t => (
                            <option key={t.id} value={t.id}>W{t.week_number}: {t.name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Difficulty</label>
                    <select 
                        className="w-full bg-background border border-surface-light rounded-lg p-3 text-foreground"
                        value={difficulty}
                        onChange={e => setDifficulty(e.target.value)}
                    >
                        <option>Easy</option>
                        <option>Medium</option>
                        <option>Hard</option>
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">XP Value</label>
                    <input 
                        type="number" 
                        className="w-full bg-background border border-surface-light rounded-lg p-3 text-foreground"
                        value={points}
                        onChange={e => setPoints(parseInt(e.target.value))}
                    />
                </div>
            </div>

            <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Question Prompt</label>
                <textarea 
                    className="w-full bg-background border border-surface-light rounded-lg p-4 text-foreground h-32 focus:ring-2 focus:ring-primary font-mono text-sm"
                    placeholder="Enter the question text (Markdown / Code supported)..."
                    value={questionText}
                    onChange={e => setQuestionText(e.target.value)}
                    required
                />
            </div>
        </div>

        {/* 2. OPTIONS BUILDER */}
        <div className="space-y-4">
            <h3 className="text-slate-400 font-bold text-sm uppercase tracking-wider">Answer Matrix</h3>
            
            {options.map((opt, idx) => (
                <div key={idx} className={clsx(
                    "p-4 rounded-xl border transition-all",
                    opt.is_correct ? "bg-success/10 border-success/30" : "bg-surface border-border"
                )}>
                    <div className="flex items-start gap-4">
                        
                        {/* Radio for Correct Answer */}
                        <div className="pt-3">
                            <button
                                type="button"
                                onClick={() => {
                                    // Set this as correct, others as false
                                    const reset = options.map((o, i) => ({ ...o, is_correct: i === idx }));
                                    setOptions(reset);
                                }}
                                className={clsx(
                                    "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                                    opt.is_correct ? "border-success bg-success text-slate-900" : "border-slate-600 text-transparent hover:border-slate-400"
                                )}
                            >
                                <CheckCircle size={16} />
                            </button>
                        </div>

                        <div className="flex-1 space-y-3">
                            <input 
                                type="text"
                                placeholder={`Option ${idx + 1}`}
                                className="w-full bg-transparent border-b border-surface-light pb-2 text-foreground focus:border-primary focus:outline-none"
                                value={opt.text}
                                onChange={e => updateOption(idx, 'text', e.target.value)}
                                required
                            />
                            <input 
                                type="text"
                                placeholder="Justification (Why is this right/wrong?)"
                                className="w-full bg-background/50 rounded-lg px-3 py-2 text-xs text-muted focus:text-foreground focus:ring-1 focus:ring-slate-600"
                                value={opt.justification}
                                onChange={e => updateOption(idx, 'justification', e.target.value)}
                            />
                        </div>
                    </div>
                </div>
            ))}
        </div>

        {/* 3. ACTION BAR */}
        <div className="flex justify-end pt-6 border-t border-border">
            <button 
                type="submit" 
                disabled={isSubmitting}
                className="px-8 py-4 bg-primary-dim hover:bg-primary text-slate-950 font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-primary/20 transition-all disabled:opacity-50"
            >
                {isSubmitting ? "Uploading..." : <><Save size={20} /> Save to Database</>}
            </button>
        </div>

      </form>
    </div>
  );
}