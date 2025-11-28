import React from "react";
import { Github, Linkedin, Mail, Code, Database, Cpu, Layers, ArrowLeft } from "lucide-react"; // <--- Added ArrowLeft
import Link from "next/link";

export default function AboutPage() {
  const creators = [
    {
      name: "T.A. Ahmed Tawfik",
      role: "Project Supervisor & Lead Instructor",
      description: "The visionary behind the SSC2 League curriculum. Orchestrating the mission roadmap and ensuring all students are ready for the data science field.",
      image: "https://media.licdn.com/dms/image/v2/D5603AQH95B_WwHbj3A/profile-displayphoto-shrink_200_200/B56ZTC4FjeGoAY-/0/1738436273176?e=2147483647&v=beta&t=8etFI9HIduTsS9ZQLfMDM-HovVMPQpsG4sEaZZ13efg",
      links: {
        linkedin: "https://www.linkedin.com/in/ahmed-m-tawfeek",
        email: "mailto:ahmed.tawfeek2019@feps.edu.eg"
      }
    },
    {
      name: "Ezz Eldin Ahmed",
      role: "Lead Engineer & Developer",
      description: "Full-stack architect responsible for the platform's core systems, database triggers, and gamification logic. Turning raw data into a competitive experience.",
      image: "https://i.ibb.co/DD68DVnD/ezz.jpg",
      links: {
        linkedin: "https://www.linkedin.com/in/ezzeldinahmed/",
        email: "mailto:ezzeldinahmad96@gmail.com",
        github: "https://github.com/Ezzio11"
      }
    }
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-16 animate-in fade-in slide-in-from-bottom-4 duration-700 relative">

      {/* 1. HEADER SECTION */}
      <div className="text-center space-y-6 max-w-3xl mx-auto pt-10">
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight">
          System <span className="text-cyan-400">Architects</span>
        </h1>
        <div className="h-1 w-24 bg-gradient-to-r from-cyan-500 to-blue-600 mx-auto rounded-full" />
        <p className="text-lg text-slate-400 leading-relaxed">
          <strong className="text-white">SSC2 League</strong> is a collaborative initiative between <span className="text-cyan-400">T.A. Ahmed Tawfik</span> and Senior Student <span className="text-cyan-400">Ezz Eldin Ahmed</span>. 
          Designed to gamify the learning experience and push the boundaries of traditional academic tracking.
        </p>
      </div>

      {/* 2. CREATOR CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {creators.map((creator, idx) => (
          <div 
            key={idx} 
            className="group relative p-8 rounded-3xl bg-slate-900/50 border border-slate-800 hover:border-cyan-500/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(34,211,238,0.1)] overflow-hidden"
          >
            {/* Background Glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 blur-[50px] rounded-full group-hover:bg-cyan-500/20 transition-all" />

            <div className="relative z-10 flex flex-col items-center text-center">
                {/* Avatar */}
                <div className="w-32 h-32 rounded-full p-1 bg-gradient-to-br from-slate-700 to-slate-800 mb-6 group-hover:from-cyan-500 group-hover:to-blue-500 transition-all duration-500">
                    <img 
                        src={creator.image} 
                        alt={creator.name} 
                        className="w-full h-full rounded-full object-cover bg-slate-950 border-4 border-slate-950"
                    />
                </div>

                {/* Info */}
                <h2 className="text-2xl font-bold text-white mb-1">{creator.name}</h2>
                <div className="inline-block px-3 py-1 rounded-full bg-slate-800 text-cyan-400 text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
                    {creator.role}
                </div>
                <p className="text-slate-400 text-sm leading-relaxed mb-8">
                    {creator.description}
                </p>

                {/* Links */}
                <div className="flex items-center gap-4">
                    {creator.links.linkedin && (
                        <a href={creator.links.linkedin} target="_blank" className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:bg-blue-600 hover:text-white transition-all">
                            <Linkedin size={20} />
                        </a>
                    )}
                    {creator.links.github && (
                        <a href={creator.links.github} target="_blank" className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white transition-all">
                            <Github size={20} />
                        </a>
                    )}
                    <a href={creator.links.email} className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:bg-emerald-500 hover:text-white transition-all">
                        <Mail size={20} />
                    </a>
                </div>
            </div>
          </div>
        ))}
      </div>

      {/* 3. TECH STACK */}
      <div className="border-t border-slate-800 pt-12">
        <h3 className="text-center text-slate-500 text-xs font-bold uppercase tracking-widest mb-8">
            Platform Powered By
        </h3>
        
        <div className="flex flex-wrap justify-center gap-4 md:gap-8">
            <TechBadge icon={Code} label="Next.js 16" />
            <TechBadge icon={Database} label="Supabase" />
            <TechBadge icon={Layers} label="Tailwind CSS" />
            <TechBadge icon={Cpu} label="TypeScript" />
        </div>
      </div>

    </div>
  );
}

function TechBadge({ icon: Icon, label }: { icon: any, label: string }) {
    return (
        <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:border-cyan-500/50 hover:text-white transition-colors cursor-default">
            <Icon size={18} className="text-cyan-500" />
            <span className="font-bold text-sm">{label}</span>
        </div>
    )
}