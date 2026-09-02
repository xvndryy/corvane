import { useState, useEffect } from "react";
import { Menu, Sparkles } from "lucide-react";
import Sidebar, { SidebarTab } from "./components/Sidebar";
import MainContent from "./components/MainContent";
import ProjectBuilder from "./components/ProjectBuilder";
import SupportChatbot from "./components/SupportChatbot";
import MarketingPage from "./components/MarketingPage";
import AdminPanel from "./components/AdminPanel";
import GlobalToast from "./components/GlobalToast";
import { SettingsSubTab } from "./components/SettingsPage";
import { Project } from "./types";

export type UserPlan = 'free' | 'starter' | 'pro' | 'agency';

export function mapPlan(rawPlan: string): UserPlan {
  const p = (rawPlan || "").toLowerCase().trim();
  if (p === 'free' || p === 'rookie') return 'free';
  if (p === 'starter' || p === 'core') return 'starter';
  if (p === 'pro' || p === 'plus') return 'pro';
  if (p === 'agency' || p === 'ultimate') return 'agency';
  return 'pro'; // default fallback
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(() => 
    window.location.pathname + window.location.search + window.location.hash
  );

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname + window.location.search + window.location.hash);
    };

    window.addEventListener("popstate", handleLocationChange);
    window.addEventListener("hashchange", handleLocationChange);

    // Short interval poll to catch pushState calls that don't trigger popstate
    const interval = setInterval(handleLocationChange, 300);

    return () => {
      window.removeEventListener("popstate", handleLocationChange);
      window.removeEventListener("hashchange", handleLocationChange);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    localStorage.removeItem("corvane_dark_mode");
  }, []);

  const cleanPath = window.location.pathname.toLowerCase().replace(/\/$/, "");
  const hash = window.location.hash.toLowerCase();
  const search = window.location.search.toLowerCase();

  const isAdminMode = 
    cleanPath === "/admin" || 
    cleanPath.startsWith("/admin") ||
    hash === "#admin" || 
    hash === "#/admin" || 
    search.includes("admin=true") || 
    search.includes("admin=1");
  const [activeTab, setActiveTab] = useState<SidebarTab>('dashboard');
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>('account');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [initialPrompt, setInitialPrompt] = useState("");
  const [userEmail, setUserEmail] = useState("guest@example.com");

  // Subscription plan states
  const [plan, setPlanState] = useState<UserPlan>('pro');
  const [usesUsedToday, setUsesUsedToday] = useState<number>(() => {
    return Number(localStorage.getItem("siteai_uses_used_today") || "0");
  });
  const [googleMapsKey, setGoogleMapsKey] = useState<string>(() => {
    const saved = localStorage.getItem("siteai_google_maps_key");
    if (!saved || saved === "AIzaSyBjDYrOzrtMeohPtoPthiBxIzKwgpohBHY") {
      return "AIzaSyD0yuGUq80UPcRrDZ4eMyY6rKn1Ui4jtx0";
    }
    return saved;
  });
  const [placesApiKey, setPlacesApiKey] = useState<string>(() => {
    const saved = localStorage.getItem("siteai_places_api_key");
    if (!saved || saved === "AIzaSyBjDYrOzrtMeohPtoPthiBxIzKwgpohBHY") {
      return "AIzaSyCTjVc21UrJU3bJPUmq-s9j7bJ5oHkKyoc";
    }
    return saved;
  });

  const [appToast, setAppToast] = useState<string | null>(null);
  const showAppToast = (msg: string) => {
    setAppToast(msg);
    setTimeout(() => setAppToast(null), 4500);
  };

  // Verify server-side session on mount
  const checkAuth = async () => {
    try {
      let storedToken = localStorage.getItem("corvane_auth_token");
      let headers: Record<string, string> = {};
      if (storedToken) {
        headers["Authorization"] = `Bearer ${storedToken}`;
      }
      let res = await fetch("/api/auth/me", { headers });

      if (!res.ok) {
        // Auto-login default guest account to obtain valid session token
        const loginRes = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "guest@example.com", password: "password123" })
        });
        if (loginRes.ok) {
          const loginData = await loginRes.json();
          if (loginData.token) {
            localStorage.setItem("corvane_auth_token", loginData.token);
            storedToken = loginData.token;
            headers["Authorization"] = `Bearer ${storedToken}`;
            res = await fetch("/api/auth/me", { headers });
          }
        }
      }

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          setIsLoggedIn(true);
          setUserEmail(data.user.email);
          setPlanState(mapPlan(data.user.plan || "pro"));
          if (data.usesUsedToday !== undefined) {
            setUsesUsedToday(data.usesUsedToday);
          }
        }
      } else {
        // Default to logged in guest user if server is running
        setIsLoggedIn(true);
      }
    } catch (err) {
      console.error("Failed to verify server session:", err);
      setIsLoggedIn(true);
    } finally {
      setIsAuthChecking(false);
    }
  };

  useEffect(() => {
    checkAuth();
    fetch("/api/config")
      .then((res) => res.json())
      .then((cfg) => {
        if (cfg.googleMapsKey && (!localStorage.getItem("siteai_google_maps_key") || localStorage.getItem("siteai_google_maps_key") === "AIzaSyBjDYrOzrtMeohPtoPthiBxIzKwgpohBHY")) {
          setGoogleMapsKey(cfg.googleMapsKey);
        }
        if (cfg.placesApiKey && (!localStorage.getItem("siteai_places_api_key") || localStorage.getItem("siteai_places_api_key") === "AIzaSyBjDYrOzrtMeohPtoPthiBxIzKwgpohBHY")) {
          setPlacesApiKey(cfg.placesApiKey);
        }
      })
      .catch(() => {});
  }, []);

  const handlePlanChange = async (newPlan: UserPlan) => {
    try {
      const storedToken = localStorage.getItem("corvane_auth_token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (storedToken) {
        headers["Authorization"] = `Bearer ${storedToken}`;
      }
      const res = await fetch("/api/auth/update-plan", {
        method: "POST",
        headers,
        body: JSON.stringify({ plan: newPlan })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user?.plan) {
          setPlanState(mapPlan(data.user.plan));
          showAppToast(`Plan updated to ${newPlan.toUpperCase()} successfully!`);
        }
      } else {
        const errData = await res.json();
        showAppToast(errData.error || "Failed to update subscription plan on server.");
      }
    } catch (err) {
      console.error("Error updating subscription plan:", err);
    }
  };

  const handleLogout = async () => {
    try {
      const storedToken = localStorage.getItem("corvane_auth_token");
      const headers: Record<string, string> = {};
      if (storedToken) {
        headers["Authorization"] = `Bearer ${storedToken}`;
      }
      await fetch("/api/auth/logout", { method: "POST", headers });
    } catch (err) {
      console.error("Logout error:", err);
    }
    localStorage.removeItem("corvane_auth_token");
    setIsLoggedIn(false);
    setUserEmail("guest@example.com");
    setSelectedProject(null);
  };

  // Payment receiving method states
  const [receivingMethod, setReceivingMethod] = useState<{
    type: 'bank' | 'paypal';
    details: string;
  }>(() => {
    const saved = localStorage.getItem("siteai_receiving_method");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.type === 'stripe') {
          return { type: 'bank', details: 'Bank: Chase Bank • ACCT: 9812-4829-12 • Routing: 121000248' };
        }
        return parsed;
      } catch (err) {
        // use default fallback
      }
    }
    return { type: 'bank', details: 'Bank: Chase Bank • ACCT: 9812-4829-12 • Routing: 121000248' };
  });

  const handleUpdateReceivingMethod = (method: { type: 'bank' | 'paypal'; details: string }) => {
    setReceivingMethod(method);
    localStorage.setItem("siteai_receiving_method", JSON.stringify(method));
  };

  const planLimits = {
    free: 10,
    starter: 50,
    pro: 200,
    agency: 600
  };

  const maxUses = planLimits[plan] || 50;

  const incrementUses = (amount: number = 1): boolean => {
    if (usesUsedToday + amount > maxUses) {
      showAppToast(`⚡ Limit Reached! You have used ${usesUsedToday}/${maxUses} daily credits on your ${plan.charAt(0).toUpperCase() + plan.slice(1)} plan. Upgrade in Settings to unlock more.`);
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

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-xs font-semibold text-slate-400">Verifying session security...</span>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <MarketingPage 
        onLogin={(email, token) => {
          if (token) {
            localStorage.setItem("corvane_auth_token", token);
          }
          setIsLoggedIn(true);
          if (email) {
            setUserEmail(email);
          }
          setActiveTab('dashboard');
          checkAuth();
        }} 
        onSearchToGenerate={(promptText) => {
          setIsLoggedIn(true);
          setInitialPrompt(promptText);
          setActiveTab('dashboard');
          checkAuth();
        }} 
      />
    );
  }

  return (
    <div id="app-root" className="flex flex-col md:flex-row min-h-screen bg-white text-slate-800 font-sans antialiased overflow-x-hidden selection:bg-indigo-600 selection:text-white relative">
      {/* Global Toast Notification System */}
      <GlobalToast />

      {/* Legacy Toast Notification fallback */}
      {appToast && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900/95 backdrop-blur-md text-white border border-slate-700/80 px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-semibold animate-in slide-in-from-top-4 duration-300 flex items-center gap-2 max-w-md">
          <span>{appToast}</span>
        </div>
      )}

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
        settingsSubTab={settingsSubTab}
        onSettingsSubTabChange={(st) => setSettingsSubTab(st)}
        userEmail={userEmail}
        plan={plan}
        usesUsedToday={usesUsedToday}
        maxUses={maxUses}
        onLogout={handleLogout}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      {/* Main workspace container */}
      <MainContent 
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
        }}
        settingsSubTab={settingsSubTab}
        onSettingsSubTabChange={(st) => setSettingsSubTab(st)}
        userEmail={userEmail}
        onSelectProject={(proj) => {
          setSelectedProject(proj);
          if (proj) setActiveTab('builder');
        }}
        selectedProject={selectedProject}
        projects={projects}
        onDeleteProject={handleDeleteProject}
        onAddProject={handleAddProject}
        plan={plan}
        setPlan={(p) => {
          handlePlanChange(p);
        }}
        usesUsedToday={usesUsedToday}
        maxUses={maxUses}
        incrementUses={incrementUses}
        googleMapsKey={googleMapsKey}
        setGoogleMapsKey={(k) => {
          setGoogleMapsKey(k);
          localStorage.setItem("siteai_google_maps_key", k);
        }}
        placesApiKey={placesApiKey}
        setPlacesApiKey={(k) => {
          setPlacesApiKey(k);
          localStorage.setItem("siteai_places_api_key", k);
        }}
        initialPrompt={initialPrompt}
        clearInitialPrompt={() => setInitialPrompt("")}
        receivingMethod={receivingMethod}
        setReceivingMethod={handleUpdateReceivingMethod}
      />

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
