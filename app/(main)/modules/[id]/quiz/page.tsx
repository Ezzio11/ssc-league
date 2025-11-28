"use client";

import { useEffect, useState, use } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle, Trophy, Loader2, Zap, Target, AlertCircle, Terminal, XCircle, HelpCircle } from "lucide-react";
import clsx from "clsx";
import PythonCodeBlock from "@/components/PythonCodeBlock";
import PythonPlayground from "@/components/PythonPlayground";
import ReportButton from "@/components/ReportButton";

// --- TYPES ---
type Option = { 
  id: string; 
  text: string; 
  is_correct: boolean;
  justification?: string; // Feedback text
};
type Question = { id: string; text: string; points: number; QuestionOption: Option[] };

export default function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const router = useRouter();
  
  // State
  const [studentDbId, setStudentDbId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [quizState, setQuizState] = useState<"loading" | "active" | "finished">("loading");
  
  // Feedback & Submission State
  const [showFeedback, setShowFeedback] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. Initialization
  useEffect(() => {
    const initPage = async () => {
      // A. Get User
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }

      // B. Get Student Profile
      const { data: studentData } = await supabase
        .from("Student")
        .select("id")
        .eq("auth_id", user.id)
        .single();

      if (studentData) setStudentDbId(studentData.id);

      // C. Fetch Questions
      const { data: quizData } = await supabase
        .from("Question")
        .select(`
          id, text, points,
          QuestionOption (id, text, is_correct, justification)
        `)
        .eq("topic_id", id);

      if (quizData) {
        const typedQuestions = quizData as unknown as Question[];
        setQuestions(typedQuestions);
        setTotalPoints(typedQuestions.reduce((acc, curr) => acc + curr.points, 0));
        setQuizState("active");
      }
    };

    initPage();
  }, [id, supabase, router]);

  // 2. Handle "Confirm" (Locks Answer & Shows Feedback)
  const handleSubmit = async () => {
    if (!selectedOption || !studentDbId || showFeedback) return;
    setIsSubmitting(true);

    const currentQ = questions[currentQIndex];
    const chosenOption = currentQ.QuestionOption.find(o => o.id === selectedOption);
    const isCorrect = chosenOption?.is_correct || false;

    if (isCorrect) {
      setScore((prev) => prev + currentQ.points);
    }

    // Save to DB
    await supabase.from("StudentAnswer").upsert({
        student_id: studentDbId,
        question_id: currentQ.id,
        selected_option_id: selectedOption,
        is_correct: isCorrect,
        attempted_at: new Date().toISOString()
    }, { onConflict: 'student_id, question_id' });

    setIsSubmitting(false);
    setShowFeedback(true); // Enable Feedback Mode
  };

  // 3. Handle "Next" (Moves to next question)
  const handleNext = () => {
    setShowFeedback(false);
    setSelectedOption(null);

    if (currentQIndex < questions.length - 1) {
      setCurrentQIndex(prev => prev + 1);
    } else {
      setQuizState("finished");
    }
  };

  // --- RENDER: Loading ---
  if (quizState === "loading") {
    return (
      <div className="flex h-[50vh] items-center justify-center text-cyan-500">
        <Loader2 className="animate-spin w-10 h-10" />
      </div>
    );
  }

  // --- RENDER: Finished ---
  if (quizState === "finished") {
    return (
      <div className="max-w-2xl mx-auto mt-8 p-8 rounded-2xl bg-slate-900/50 border border-slate-800 text-center animate-in zoom-in-95">
        <div className="flex justify-center mb-6">
            <div className="p-4 rounded-full bg-gradient-to-b from-cyan-500/20 to-blue-500/20 border border-cyan-500/50">
                <Trophy className="w-16 h-16 text-cyan-400" />
            </div>
        </div>
        <h2 className="text-3xl font-bold text-white mb-2">Mission Complete</h2>
        <p className="text-slate-400 mb-8">XP Rewards have been deposited.</p>
        
        <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800">
                <div className="text-slate-500 text-xs uppercase tracking-wider mb-1">Accuracy</div>
                <div className="text-2xl font-bold text-emerald-400">{Math.round((score / totalPoints) * 100)}%</div>
            </div>
            <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800">
                <div className="text-slate-500 text-xs uppercase tracking-wider mb-1">XP Earned</div>
                <div className="text-2xl font-bold text-cyan-400">+{score}</div>
            </div>
        </div>

        <button 
            onClick={() => router.push("/modules")}
            className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-all border border-slate-700 font-bold"
        >
            Return to Base
        </button>
      </div>
    );
  }

  const currentQ = questions[currentQIndex];
  const progressPercent = ((currentQIndex) / questions.length) * 100;

  // Heuristic: Does this question need code tools?
  const isCodeQuestion = currentQ.text.includes("(") || 
                         currentQ.text.includes("=") || 
                         currentQ.text.includes("def ") ||
                         currentQ.text.includes("print");

  // --- RENDER: Active Quiz ---
  return (
    <div className="w-full max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4">
      
      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <span className="px-3 py-1 rounded bg-cyan-500/10 text-cyan-400 text-xs font-mono border border-cyan-500/20">
                    M-{id}
                </span>
                Active Mission
            </h1>
        </div>
        <div className="hidden md:flex items-center gap-2 text-slate-400 text-sm">
            <AlertCircle size={16} />
            <span>MCQ Protocol</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COL (2/3): Question Area */}
        <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 md:p-8 relative overflow-hidden backdrop-blur-sm">
                
                {/* Progress Bar */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-slate-800">
                    <div className="h-full bg-cyan-500 transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
                </div>

                {/* Question Content */}
                <div className="mt-4 mb-8">
                    <div className="flex justify-between items-start mb-4">
                        <span className="text-slate-500 text-sm font-mono">QUERY_ID_{currentQIndex + 1}</span>
                        <span className="text-cyan-400 text-sm font-bold">{currentQ.points} XP</span>
                    </div>
                    
                    {/* Render Text or Code Block */}
                    {isCodeQuestion ? (
                       <div className="mb-6">
                         <div className="text-slate-400 mb-2 text-sm uppercase tracking-wider font-bold">Analyze Syntax:</div>
                         <PythonCodeBlock code={currentQ.text} />
                       </div>
                    ) : (
                       <h2 className="text-xl md:text-2xl font-medium text-white mb-8 leading-relaxed">
                           {currentQ.text}
                       </h2>
                    )}

                    {/* --- PLAYGROUND INTEGRATION --- */}
                    {isCodeQuestion && (
                        <div className="mt-8 pt-6 border-t border-slate-800/50">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-2">
                                    <Terminal size={12} /> Live Verification
                                </span>
                                <span className="text-[10px] text-slate-500">Pyodide Environment</span>
                            </div>
                            <PythonPlayground initialCode="# Use this space to test the code above..." />
                        </div>
                    )}
                </div>

                {/* Options List (With Feedback Logic) */}
                <div className="space-y-3">
                    {currentQ.QuestionOption.map((opt) => {
                        // Dynamic Styling for Feedback Mode
                        let borderClass = "border-slate-800 hover:border-slate-600";
                        let bgClass = "bg-slate-950/30";
                        let textClass = "text-slate-300";
                        let Icon = null;

                        if (showFeedback) {
                            if (opt.is_correct) {
                                borderClass = "border-emerald-500/50";
                                bgClass = "bg-emerald-500/10";
                                textClass = "text-emerald-100";
                                Icon = <CheckCircle className="text-emerald-400" size={20} />;
                            } else if (selectedOption === opt.id && !opt.is_correct) {
                                borderClass = "border-rose-500/50";
                                bgClass = "bg-rose-500/10";
                                textClass = "text-rose-100";
                                Icon = <XCircle className="text-rose-400" size={20} />;
                            } else {
                                bgClass = "opacity-50"; // Dim unselected/irrelevant options
                            }
                        } else if (selectedOption === opt.id) {
                            borderClass = "border-cyan-500";
                            bgClass = "bg-cyan-500/10";
                            textClass = "text-white";
                            Icon = <CheckCircle className="text-cyan-500" size={20} />;
                        }

                        return (
                            <div key={opt.id} className={`rounded-xl border transition-all duration-300 overflow-hidden ${borderClass} ${bgClass}`}>
                                <button
                                    onClick={() => !showFeedback && setSelectedOption(opt.id)}
                                    disabled={showFeedback || isSubmitting}
                                    className="w-full text-left p-4 flex justify-between items-center"
                                >
                                    <span className={`font-medium ${textClass}`}>{opt.text}</span>
                                    {Icon}
                                </button>
                                
                                {/* Justification Panel (Slides down on feedback) */}
                                {showFeedback && opt.justification && (
                                    <div className={clsx(
                                        "px-4 pb-4 text-sm animate-in slide-in-from-top-2",
                                        opt.is_correct ? "text-emerald-400/80" : "text-slate-400"
                                    )}>
                                        <div className="h-px w-full bg-current opacity-10 mb-2" />
                                        <p className="flex gap-2">
                                            <HelpCircle size={14} className="mt-0.5 shrink-0" />
                                            {opt.justification}
                                        </p>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Action Buttons */}
                <div className="mt-8 flex justify-between items-center border-t border-slate-800 pt-4">
                    <ReportButton questionId={currentQ.id} studentId={studentDbId!} />
                    
                    {/* Confirm/Next button on the right */}
                    <div className="flex justify-end">
                        {!showFeedback ? (
                            <button 
                                onClick={handleSubmit}
                                disabled={!selectedOption || isSubmitting}
                                className={clsx(
                                    "px-8 py-3 rounded-xl font-bold flex items-center transition-all",
                                    !selectedOption || isSubmitting 
                                        ? "bg-slate-800 text-slate-500 cursor-not-allowed" 
                                        : "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40"
                                )}
                            >
                                {isSubmitting ? "Verifying..." : <>CONFIRM ENTRY <ArrowRight className="ml-2 w-4 h-4" /></>}
                            </button>
                        ) : (
                            <button 
                                onClick={handleNext}
                                className="px-8 py-3 rounded-xl font-bold flex items-center transition-all bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 animate-in fade-in"
                            >
                                {currentQIndex < questions.length - 1 ? "NEXT INTEL" : "FINISH MISSION"} <ArrowRight className="ml-2 w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>

        {/* RIGHT COL (1/3): Stats Panel */}
        <div className="space-y-6">
            
            {/* Session Stats */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6">
                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-4">Session Stats</h3>
                
                <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-950/50 rounded-lg border border-slate-800/50">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-yellow-500/10 rounded-lg text-yellow-500"><Zap size={18} /></div>
                            <div>
                                <div className="text-xs text-slate-500">Current Score</div>
                                <div className="text-lg font-bold text-white">{score} XP</div>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-slate-950/50 rounded-lg border border-slate-800/50">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500"><Target size={18} /></div>
                            <div>
                                <div className="text-xs text-slate-500">Remaining</div>
                                <div className="text-lg font-bold text-white">{questions.length - currentQIndex} Qs</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Question Map */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 hidden lg:block">
                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-4">Question Map</h3>
                <div className="grid grid-cols-5 gap-2">
                    {questions.map((_, idx) => (
                        <div 
                            key={idx}
                            className={clsx(
                                "h-10 rounded-lg flex items-center justify-center text-xs font-bold border transition-all",
                                idx < currentQIndex 
                                    ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" 
                                    : idx === currentQIndex 
                                        ? "bg-cyan-500/20 border-cyan-500 text-cyan-400 animate-pulse" 
                                        : "bg-slate-950 border-slate-800 text-slate-600"
                            )}
                        >
                            {idx + 1}
                        </div>
                    ))}
                </div>
            </div>

        </div>
      </div>
    </div>
  );
}