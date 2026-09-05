import { useState, useEffect } from "react";
import { Menu, Sparkles } from "lucide-react";
import Sidebar, { SidebarTab } from "./components/Sidebar";
import MainContent from "./components/MainContent";
import ProjectBuilder from "./components/ProjectBuilder";
import SupportChatbot from "./components/SupportChatbot";
import MarketingPage from "./components/MarketingPage";
import AdminPanel from "./components/AdminPanel";
import GlobalToast, { triggerToast } from "./components/GlobalToast";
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
  const [userEmail, setUserEmail] = useState("");

  // Subscription plan states
  const [plan, setPlanState] = useState<UserPlan>('free');
  const [usesUsedToday, setUsesUsedToday] = useState<number>(() => {
    return Number(localStorage.getItem("siteai_uses_used_today") || "0");
  });
  const [googleMapsKey, setGoogleMapsKey] = useState<string>(() => {
    const saved = localStorage.getItem("siteai_google_maps_key");
    if (saved && (saved.includes("AIzaSyBjDYrOz") || saved.includes("AIzaSyD0yuGU"))) {
      localStorage.removeItem("siteai_google_maps_key");
      return "";
    }
    return saved || "";
  });
  const [placesApiKey, setPlacesApiKey] = useState<string>(() => {
    const saved = localStorage.getItem("siteai_places_api_key");
    if (saved && (saved.includes("AIzaSyBjDYrOz") || saved.includes("AIzaSyCTjVc21"))) {
      localStorage.removeItem("siteai_places_api_key");
      return "";
    }
    return saved || "";
  });

  // Verify server-side session on mount
  const checkAuth = async () => {
    try {
      const storedToken = localStorage.getItem("corvane_auth_token");
      if (!storedToken) {
        setIsLoggedIn(false);
        setUserEmail("");
        setIsAuthChecking(false);
        return;
      }
      const headers: Record<string, string> = {
        "Authorization": `Bearer ${storedToken}`
      };
      const res = await fetch("/api/auth/verify", { headers });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          setIsLoggedIn(true);
          setUserEmail(data.user.email);
          setPlanState(mapPlan(data.user.plan || "free"));
          if (data.usesUsedToday !== undefined) {
            setUsesUsedToday(data.usesUsedToday);
          }
          return;
        }
      }

      // Token invalid or session expired - clear invalid token
      localStorage.removeItem("corvane_auth_token");
      setIsLoggedIn(false);
      setUserEmail("");
    } catch (err) {
      console.error("Failed to verify server session:", err);
      localStorage.removeItem("corvane_auth_token");
      setIsLoggedIn(false);
      setUserEmail("");
    } finally {
      setIsAuthChecking(false);
    }
  };

  useEffect(() => {
    checkAuth();
    fetch("/api/config/maps-key")
      .then((res) => res.json())
      .then((cfg) => {
        if (cfg.googleMapsKey) {
          setGoogleMapsKey(cfg.googleMapsKey);
        }
        if (cfg.placesApiKey) {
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
          const canonical = mapPlan(data.user.plan);
          setPlanState(canonical);
          triggerToast(`Plan updated to ${canonical.toUpperCase()} successfully!`);
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        triggerToast(errData.error || "Failed to update subscription plan on server.");
      }
    } catch (err) {
      console.error("Error updating subscription plan:", err);
      triggerToast("Network error updating subscription plan.");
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
    setUserEmail("");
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
      triggerToast(`⚡ Limit Reached! You have used ${usesUsedToday}/${maxUses} daily credits on your ${plan.charAt(0).toUpperCase() + plan.slice(1)} plan. Upgrade in Settings to unlock more.`);
      return false;
    }
    const updated = usesUsedToday + amount;
    setUsesUsedToday(updated);
    localStorage.setItem("siteai_uses_used_today", String(updated));
    return true;
  };

  // Load projects from localStorage on startup or user change (NO placeholders)
  useEffect(() => {
    const key = `siteai_projects_${userEmail}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        const parsed: Project[] = JSON.parse(saved);
        // Clean out any legacy placeholder/seed projects
        const realProjects = parsed.filter(p => p.id !== 'proj-seed' && !p.id.startsWith('placeholder-'));
        setProjects(realProjects);
        if (realProjects.length !== parsed.length) {
          localStorage.setItem(key, JSON.stringify(realProjects));
        }
      } catch (err) {
        console.error("Failed to parse saved projects:", err);
        setProjects([]);
      }
    } else {
      setProjects([]);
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
          setInitialPrompt(promptText);
        }} 
      />
    );
  }

  return (
    <div id="app-root" className="flex flex-col md:flex-row h-screen w-full bg-white text-slate-800 font-sans antialiased overflow-hidden selection:bg-indigo-600 selection:text-white relative">
      {/* Global Toast Notification System */}
      <GlobalToast />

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
