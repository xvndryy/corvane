import { useState, useEffect } from "react";
import { Menu, Sparkles } from "lucide-react";
import Sidebar, { SidebarTab } from "./components/Sidebar";
import MainContent from "./components/MainContent";
import ProjectBuilder from "./components/ProjectBuilder";
import SupportChatbot from "./components/SupportChatbot";
import MarketingPage from "./components/MarketingPage";
import AdminPanel from "./components/AdminPanel";
import { Project } from "./types";

export default function App() {
  const [isAdminMode] = useState(() => {
    return window.location.pathname === "/admin";
  });
  const [activeTab, setActiveTab] = useState<SidebarTab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem("siteai_logged_in") === "true";
  });
  const [initialPrompt, setInitialPrompt] = useState("");
  const [userEmail, setUserEmail] = useState(() => {
    return localStorage.getItem("siteai_user_email") || "guest@example.com";
  });

  // Subscription plan states
  const [plan, setPlan] = useState<'rookie' | 'core' | 'plus' | 'ultimate'>(() => {
    return (localStorage.getItem("siteai_plan") as any) || 'plus';
  });
  const [usesUsedToday, setUsesUsedToday] = useState<number>(() => {
    return Number(localStorage.getItem("siteai_uses_used_today") || "0");
  });
  const [googleMapsKey, setGoogleMapsKey] = useState<string>(() => {
    return localStorage.getItem("siteai_google_maps_key") || process.env.GOOGLE_MAPS_PLATFORM_KEY || "";
  });

  // Payment receiving method states
  const [receivingMethod, setReceivingMethod] = useState<{
    type: 'stripe' | 'bank' | 'paypal';
    details: string;
  }>(() => {
    const saved = localStorage.getItem("siteai_receiving_method");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        // use default fallback
      }
    }
    return { type: 'stripe', details: 'connect.stripe.com/express/acct_1Nv8Ym9sJ' };
  });

  const handleUpdateReceivingMethod = (method: { type: 'stripe' | 'bank' | 'paypal'; details: string }) => {
    setReceivingMethod(method);
    localStorage.setItem("siteai_receiving_method", JSON.stringify(method));
  };

  const planLimits = {
    rookie: 3,
    core: 15,
    plus: 50,
    ultimate: 150
  };

  const maxUses = planLimits[plan] || 50;

  const incrementUses = (amount: number = 1): boolean => {
    if (usesUsedToday + amount > maxUses) {
      alert(`Limit Reached! You have used ${usesUsedToday}/${maxUses} daily credits on your ${plan.charAt(0).toUpperCase() + plan.slice(1)} plan. Please upgrade your subscription in Settings to unlock more.`);
      return false;
    }
    const updated = usesUsedToday + amount;
    setUsesUsedToday(updated);
    localStorage.setItem("siteai_uses_used_today", String(updated));
    return true;
  };

  // Load projects from localStorage on startup or user change
  useEffect(() => {
    const key = `siteai_projects_${userEmail}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        setProjects(JSON.parse(saved));
      } catch (err) {
        console.error("Failed to parse saved projects:", err);
      }
    } else {
      // Seed a beautiful high-fidelity startup project so the dashboard looks stunning out of the box!
      const initialProject: Project = {
        id: "proj-seed",
        name: "Chronos AI",
        description: "AI-powered calendar optimizer and cognitive focus scheduler for design-forward remote teams.",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: "draft",
        colors: {
          primary: "#4F46E5",
          secondary: "#F5F3FF",
          background: "#FAFAFC",
          text: "#1E1B4B",
          accent: "#10B981"
        },
        fonts: {
          heading: "Outfit",
          body: "Inter"
        },
        sections: [
          {
            id: "hero-1",
            type: "hero",
            title: "Reclaim your focus with autonomous time planning",
            subtitle: "CHRONOS AI",
            description: "Meet Chronos — the calm, automated scheduling intelligence that designs your workday around your cognitive peaks, keeping distracting noise at bay.",
            layoutType: "split",
            primaryButton: { label: "Start Free Trial", url: "#signup" },
            secondaryButton: { label: "Watch Demo", url: "#demo" }
          },
          {
            id: "features-1",
            type: "features",
            title: "Built to defend your undivided attention",
            subtitle: "PRODUCTIVITY REIMAGINED",
            layoutType: "grid",
            items: [
              { id: "feat-1", title: "Cognitive Load Mapping", description: "Automatically detects your periods of peak focus and reserves them for deep, uninterrupted creative blocks.", iconName: "BrainCircuit" },
              { id: "feat-2", title: "Unified Calm Inbox", description: "Sifts, batches, and delivers notifications in discrete intervals so you stay in flow without constant interruptions.", iconName: "Inbox" },
              { id: "feat-3", title: "Autonomous Rescheduling", description: "If a meeting runs over or plans shift, your calendar intelligently restructures itself in seconds.", iconName: "Calendar" }
            ]
          },
          {
            id: "testimonials-1",
            type: "testimonials",
            title: "Lauded by high-performing teams",
            subtitle: "TESTIMONIALS",
            layoutType: "centered",
            items: [
              { id: "test-1", title: "A complete life changer", quote: "Chronos freed up 15 hours of meeting fatigue every single week. Our engineering team can finally stay in the zone.", name: "Marcus Thorne", role: "VPE, Linear Flow" },
              { id: "test-2", title: "Incredibly intuitive and peaceful", quote: "The scheduling system is magically accurate. I open my dashboard and it already knows when I will be ready to write.", name: "Sophia Martinez", role: "Lead Author" }
            ]
          }
        ]
      };
      setProjects([initialProject]);
      localStorage.setItem(key, JSON.stringify([initialProject]));
    }
  }, [userEmail]);

  // Sync projects with localStorage on state update
  const saveProjects = (updatedProjects: Project[]) => {
    setProjects(updatedProjects);
    localStorage.setItem(`siteai_projects_${userEmail}`, JSON.stringify(updatedProjects));
  };

  const handleAddProject = (newProj: Project) => {
    const updated = [newProj, ...projects];
    saveProjects(updated);
  };

  const handleDeleteProject = (id: string) => {
    const filtered = projects.filter(p => p.id !== id);
    saveProjects(filtered);
    if (selectedProject?.id === id) {
      setSelectedProject(null);
    }
  };

  const handleUpdateProject = (updated: Project) => {
    const index = projects.findIndex(p => p.id === updated.id);
    if (index !== -1) {
      const copy = [...projects];
      copy[index] = updated;
      saveProjects(copy);
      setSelectedProject(updated);
    }
  };

  if (isAdminMode) {
    return <AdminPanel />;
  }

  if (!isLoggedIn) {
    return (
      <MarketingPage 
        onLogin={(email) => {
          setIsLoggedIn(true);
          localStorage.setItem("siteai_logged_in", "true");
          if (email) {
            setUserEmail(email);
            localStorage.setItem("siteai_user_email", email);
          }
        }} 
        onSearchToGenerate={(promptText) => {
          setIsLoggedIn(true);
          localStorage.setItem("siteai_logged_in", "true");
          setInitialPrompt(promptText);
          setActiveTab('dashboard');
        }} 
      />
    );
  }

  return (
    <div id="app-root" className="flex flex-col md:flex-row min-h-screen bg-white text-slate-800 font-sans antialiased overflow-x-hidden selection:bg-indigo-600 selection:text-white">
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between px-4 py-2.5 bg-white border-b border-slate-100 sticky top-0 z-40 w-full shrink-0">
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="p-1.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-600 hover:text-slate-800 transition-all active:scale-95 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-500 flex items-center justify-center text-white">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-base text-slate-800 tracking-tight">Corvane</span>
        </div>
        <div className="w-8 h-8" /> {/* spacer for center alignment */}
      </div>

      {/* Visual Sidebar */}
      <Sidebar 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activeTab={activeTab} 
        onTabChange={(tab) => {
          setActiveTab(tab);
          // Auto-exit project builder if tab switches
          setSelectedProject(null);
        }}
        userEmail={userEmail}
        plan={plan}
        usesUsedToday={usesUsedToday}
        maxUses={maxUses}
        onLogout={() => {
          setIsLoggedIn(false);
          localStorage.setItem("siteai_logged_in", "false");
          setSelectedProject(null);
        }}
      />

      {/* Main workspace container */}
      <MainContent 
        activeTab={activeTab}
        onSelectProject={(proj) => setSelectedProject(proj)}
        projects={projects}
        onDeleteProject={handleDeleteProject}
        onAddProject={handleAddProject}
        plan={plan}
        setPlan={(p) => {
          setPlan(p);
          localStorage.setItem("siteai_plan", p);
        }}
        usesUsedToday={usesUsedToday}
        maxUses={maxUses}
        incrementUses={incrementUses}
        googleMapsKey={googleMapsKey}
        setGoogleMapsKey={(k) => {
          setGoogleMapsKey(k);
          localStorage.setItem("siteai_google_maps_key", k);
        }}
        initialPrompt={initialPrompt}
        clearInitialPrompt={() => setInitialPrompt("")}
        receivingMethod={receivingMethod}
        setReceivingMethod={handleUpdateReceivingMethod}
      />

      {/* Full-screen website builder visualizer if a project is active */}
      {selectedProject && (
        <ProjectBuilder 
          project={selectedProject}
          onBack={() => setSelectedProject(null)}
          onUpdateProject={handleUpdateProject}
          plan={plan}
        />
      )}

      {/* Support Chatbot Orientation AI */}
      <SupportChatbot 
        onNavigate={(tab) => {
          setActiveTab(tab);
          setSelectedProject(null);
        }}
        activeTab={activeTab}
      />
    </div>
  );
}
