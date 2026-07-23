import React, { useState, useEffect } from "react";
import { 
  Lock, 
  ShieldAlert, 
  Users, 
  Award, 
  TrendingUp, 
  Check, 
  Search, 
  RefreshCw, 
  Sliders, 
  ArrowLeft,
  Zap,
  RotateCcw,
  Edit2
} from "lucide-react";

interface Account {
  username: string;
  email: string;
  plan: string;
  usageCount: number;
  maxUses: number;
  remainingUses: number;
  createdAt: string;
}

export default function AdminPanel() {
  const [adminKey, setAdminKey] = useState(() => {
    return sessionStorage.getItem("corvane_admin_key") || "";
  });
  const [inputKey, setInputKey] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState("");

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPlan, setFilterPlan] = useState("all");
  const [updatingUser, setUpdatingUser] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // State for editing remaining uses modal/popover
  const [editingUsesAccount, setEditingUsesAccount] = useState<Account | null>(null);
  const [customRemainingInput, setCustomRemainingInput] = useState<string>("");

  // Validate stored key against server on mount if key exists
  useEffect(() => {
    if (adminKey) {
      verifyAndLoadAccounts(adminKey);
    }
  }, [adminKey]);

  // Handle Escape key listener for modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && editingUsesAccount) {
        setEditingUsesAccount(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingUsesAccount]);

  const verifyAndLoadAccounts = async (key: string) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${key}`
        },
        body: JSON.stringify({ adminKey: key })
      });
      const data = await response.json();
      if (!response.ok) {
        setIsAuthenticated(false);
        sessionStorage.removeItem("corvane_admin_key");
        throw new Error(data.error || "Invalid administrative key or access locked.");
      }
      setIsAuthenticated(true);
      setAccounts(data.accounts || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An error occurred while authenticating administrative session.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthenticate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const key = inputKey.trim();

    if (!key) {
      setAuthError("Please enter your SECRET_ADMIN_KEY master secret.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminKey: key })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Access Denied: Invalid admin key.");
      }
      sessionStorage.setItem("corvane_admin_key", key);
      setAdminKey(key);
      setIsAuthenticated(true);
      await fetchAccounts(key);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Access Denied: Master key verification failed.";
      setAuthError(msg);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async (key: string) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${key}`
        },
        body: JSON.stringify({ adminKey: key })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to load account list.");
      }
      setAccounts(data.accounts || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An error occurred while loading administrative records.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUser = async (email: string, updates: { plan?: string; usageCount?: number; remainingUses?: number }) => {
    setUpdatingUser(email);
    try {
      const response = await fetch("/api/admin/update-user", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminKey}`
        },
        body: JSON.stringify({
          adminKey,
          email,
          ...updates
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update user account.");
      }
      
      // Update local state
      setAccounts(prev => prev.map(acc => {
        if (acc.email.toLowerCase() === email.toLowerCase()) {
          const newPlan = updates.plan || acc.plan;
          const newUsageCount = data.user?.usageCount !== undefined ? data.user.usageCount : acc.usageCount;
          const newMaxUses = data.user?.maxUses || acc.maxUses;
          return {
            ...acc,
            plan: newPlan,
            usageCount: newUsageCount,
            maxUses: newMaxUses,
            remainingUses: Math.max(0, newMaxUses - newUsageCount)
          };
        }
        return acc;
      }));

      showToast(`Updated account ${email} successfully.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not update user.";
      showToast(msg);
    } finally {
      setUpdatingUser(null);
      setEditingUsesAccount(null);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleExitAdmin = () => {
    sessionStorage.removeItem("corvane_admin_key");
    window.history.pushState({}, "", "/");
    window.dispatchEvent(new Event("popstate"));
  };

  // Filter & Search logic
  const filteredAccounts = accounts.filter(acc => {
    const matchesSearch = acc.email.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          acc.username.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlan = filterPlan === "all" || acc.plan.toLowerCase() === filterPlan.toLowerCase();
    return matchesSearch && matchesPlan;
  });

  // Plan Statistics
  const stats = {
    total: accounts.length,
    rookie: accounts.filter(a => a.plan === "rookie").length,
    core: accounts.filter(a => a.plan === "core").length,
    plus: accounts.filter(a => a.plan === "plus" || a.plan === "pro").length,
    ultimate: accounts.filter(a => a.plan === "ultimate" || a.plan === "enterprise").length,
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4 font-sans">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-10 h-10 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center mb-3">
              <Lock className="w-4 h-4 text-slate-600" />
            </div>
            <h1 className="font-semibold text-lg text-slate-800 tracking-tight">Admin Access</h1>
            <p className="text-xs text-slate-500 font-normal mt-1 leading-relaxed">
              Enter your master secret key to manage accounts and usage limits.
            </p>
          </div>

          {authError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs font-medium flex gap-2 items-center leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAuthenticate} className="flex flex-col gap-3">
            <div>
              <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
                Secret Admin Key
              </label>
              <input
                type="password"
                required
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="Enter key..."
                className="w-full bg-slate-50 border border-slate-200 focus:border-slate-400 focus:outline-none rounded-lg px-3.5 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 font-mono tracking-widest text-center"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white font-medium text-xs py-2.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              {loading ? "Authenticating..." : "Unlock Panel"}
            </button>

            <button
              type="button"
              onClick={handleExitAdmin}
              className="w-full text-center text-[11px] font-medium text-slate-400 hover:text-slate-600 mt-1 transition-colors cursor-pointer"
            >
              ← Return to Main Application
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-12">
      
      {/* Toast Alert Banner */}
      {toastMessage && (
        <div className="fixed top-5 right-5 bg-slate-900 border border-slate-800 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 animate-in slide-in-from-top-5 duration-300 z-50">
          <div className="w-4 h-4 bg-emerald-500/20 rounded-full flex items-center justify-center">
            <Check className="w-2.5 h-2.5 text-emerald-400" />
          </div>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Admin SubHeader / Banner */}
      <header className="bg-white text-slate-800 border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-semibold text-sm sm:text-base tracking-tight text-slate-900">Admin Control</h1>
                <span className="bg-slate-100 border border-slate-200 text-slate-600 text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-md tracking-wider">
                  Live
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium">Manage Users, Plans & Remaining Uses</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchAccounts(adminKey)}
              disabled={loading}
              className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 transition-all cursor-pointer"
              title="Refresh Accounts List"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleExitAdmin}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-medium text-xs rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Exit Admin</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Statistical Summary Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block leading-none">Total Users</span>
              <span className="text-xl font-black font-display text-slate-900 mt-1 block leading-none">
                {loading ? "..." : stats.total}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block leading-none">Rookie (3/d)</span>
              <span className="text-xl font-black font-display text-blue-600 mt-1 block leading-none">
                {loading ? "..." : stats.rookie}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-indigo-500" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block leading-none">Core (15/d)</span>
              <span className="text-xl font-black font-display text-indigo-600 mt-1 block leading-none">
                {loading ? "..." : stats.core}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 bg-violet-50 border border-violet-100 rounded-xl flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-violet-500" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block leading-none">Plus (50/d)</span>
              <span className="text-xl font-black font-display text-violet-600 mt-1 block leading-none">
                {loading ? "..." : stats.plus}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm flex items-center gap-3.5 col-span-2 md:col-span-1">
            <div className="w-10 h-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block leading-none">Ultimate (150/d)</span>
              <span className="text-xl font-black font-display text-emerald-600 mt-1 block leading-none">
                {loading ? "..." : stats.ultimate}
              </span>
            </div>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by email or username..."
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none rounded-xl pl-10 pr-4 py-2.5 text-xs font-semibold placeholder:text-slate-400"
            />
          </div>

          <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl w-full sm:w-auto overflow-x-auto shrink-0 scrollbar-none">
            {["all", "rookie", "core", "plus", "ultimate"].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterPlan(tab)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
                  filterPlan === tab 
                    ? "bg-white text-indigo-600 shadow-sm font-extrabold" 
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Customer Accounts Container: Responsive Layout */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
          {error && (
            <div className="p-6 bg-rose-50 border-b border-rose-100 text-rose-700 text-xs font-bold leading-relaxed text-center">
              ⚠️ {error}
            </div>
          )}

          {/* Mobile Card-Based Stack (Small Viewports) */}
          <div className="block md:hidden divide-y divide-slate-150">
            {loading ? (
              <div className="py-12 text-center text-xs font-bold text-slate-400">
                <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                Loading accounts from server database...
              </div>
            ) : filteredAccounts.length === 0 ? (
              <div className="py-12 text-center text-xs font-bold text-slate-400">
                No user accounts found.
              </div>
            ) : (
              filteredAccounts.map((account) => {
                const planLower = account.plan?.toLowerCase() || "plus";
                return (
                  <div key={account.email} className="p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold uppercase tracking-wide border ${
                          planLower === "ultimate" || planLower === "enterprise"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : planLower === "plus" || planLower === "pro"
                            ? "bg-violet-50 border-violet-200 text-violet-700"
                            : planLower === "core"
                            ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                            : "bg-blue-50 border-blue-200 text-blue-700"
                        }`}>
                          {account.username ? account.username.substring(0, 2) : "US"}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-800">{account.username || "Client"}</span>
                          <span className="text-[10px] font-mono text-slate-500 truncate max-w-[150px]">{account.email}</span>
                        </div>
                      </div>

                      <select
                        value={account.plan}
                        disabled={updatingUser === account.email}
                        onChange={(e) => handleUpdateUser(account.email, { plan: e.target.value })}
                        className="bg-white border rounded-lg px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-slate-700"
                      >
                        <option value="rookie">ROOKIE (3/d)</option>
                        <option value="core">CORE (15/d)</option>
                        <option value="plus">PLUS (50/d)</option>
                        <option value="ultimate">ULTIMATE (150/d)</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 bg-slate-50 p-2 rounded-xl">
                      <span className="flex items-center gap-1">
                        <Zap className="w-3 h-3 text-amber-500 fill-amber-400" />
                        {account.usageCount || 0} / {account.maxUses} used
                      </span>
                      <span className="text-indigo-600 font-extrabold">
                        {account.remainingUses} remaining
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-slate-400 font-medium">
                        Joined: {account.createdAt ? new Date(account.createdAt).toLocaleDateString() : "N/A"}
                      </span>

                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleUpdateUser(account.email, { usageCount: 0 })}
                          disabled={updatingUser === account.email}
                          className="px-2 py-1 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border border-slate-200 text-[9px] font-bold rounded-md flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>Reset</span>
                        </button>
                        <button
                          onClick={() => {
                            setEditingUsesAccount(account);
                            setCustomRemainingInput(String(account.remainingUses));
                          }}
                          disabled={updatingUser === account.email}
                          className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[9px] font-bold rounded-md flex items-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                          <span>Edit</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table View (Large Viewports) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-[10px] text-slate-400 font-extrabold uppercase tracking-widest">
                  <th className="py-4 px-6">User Account</th>
                  <th className="py-4 px-6">Plan Tier</th>
                  <th className="py-4 px-6">Daily Usage & Remaining Uses</th>
                  <th className="py-4 px-6">Registered Date</th>
                  <th className="py-4 px-6 text-right">Edit Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-xs font-bold text-slate-400">
                      <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                      Loading accounts from server database...
                    </td>
                  </tr>
                ) : filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-xs font-bold text-slate-400">
                      No user accounts found.
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map((account) => {
                    const planLower = account.plan?.toLowerCase() || "plus";
                    return (
                      <tr key={account.email} className="hover:bg-slate-50/60 transition-colors">
                        
                        {/* User Identity */}
                        <td className="py-4.5 px-6">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold uppercase tracking-wide border shadow-sm ${
                              planLower === "ultimate" || planLower === "enterprise"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                : planLower === "plus" || planLower === "pro"
                                ? "bg-violet-50 border-violet-200 text-violet-700"
                                : planLower === "core"
                                ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                                : "bg-blue-50 border-blue-200 text-blue-700"
                            }`}>
                              {account.username ? account.username.substring(0, 2) : "US"}
                            </div>
                            <div className="flex flex-col">
                              <span className="text-xs font-bold text-slate-800">
                                {account.username || "Client"}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500">
                                {account.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Plan Tier */}
                        <td className="py-4.5 px-6">
                          <div className="flex items-center gap-2">
                            <select
                              value={account.plan}
                              disabled={updatingUser === account.email}
                              onChange={(e) => handleUpdateUser(account.email, { plan: e.target.value })}
                              className={`bg-white border rounded-xl px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer shadow-sm ${
                                planLower === "ultimate"
                                  ? "border-emerald-300 text-emerald-700 focus:ring-emerald-500"
                                  : planLower === "plus"
                                  ? "border-violet-300 text-violet-700 focus:ring-violet-500"
                                  : planLower === "core"
                                  ? "border-indigo-300 text-indigo-700 focus:ring-indigo-500"
                                  : "border-blue-300 text-blue-700 focus:ring-blue-500"
                              }`}
                            >
                              <option value="rookie">ROOKIE (3/d)</option>
                              <option value="core">CORE (15/d)</option>
                              <option value="plus">PLUS (50/d)</option>
                              <option value="ultimate">ULTIMATE (150/d)</option>
                            </select>
                          </div>
                        </td>

                        {/* Usage & Remaining Uses */}
                        <td className="py-4.5 px-6">
                          <div className="flex flex-col gap-1 max-w-[180px]">
                            <div className="flex justify-between items-center text-[10px] font-bold">
                              <span className="text-slate-600 flex items-center gap-1">
                                <Zap className="w-3 h-3 text-amber-500 fill-amber-400" />
                                {account.usageCount || 0} / {account.maxUses} used
                              </span>
                              <span className="text-indigo-600 font-extrabold">
                                {account.remainingUses} remaining
                              </span>
                            </div>
                            
                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200/50">
                              <div 
                                className="bg-indigo-600 h-full rounded-full transition-all"
                                style={{ width: `${Math.min(100, ((account.usageCount || 0) / (account.maxUses || 1)) * 100)}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>

                        {/* Created At */}
                        <td className="py-4.5 px-6">
                          <span className="text-[11px] text-slate-500 font-semibold">
                            {account.createdAt ? new Date(account.createdAt).toLocaleDateString() : "N/A"}
                          </span>
                        </td>

                        {/* Action Buttons: Reset Usage or Custom Edit */}
                        <td className="py-4.5 px-6 text-right">
                          <div className="inline-flex items-center gap-2 justify-end">
                            
                            {/* Reset Usage Button */}
                            <button
                              onClick={() => handleUpdateUser(account.email, { usageCount: 0 })}
                              disabled={updatingUser === account.email}
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                              title="Reset usage counter to 0 (refill daily credits)"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset Uses</span>
                            </button>

                            {/* Edit Remaining Uses Custom Modal Button */}
                            <button
                              onClick={() => {
                                setEditingUsesAccount(account);
                                setCustomRemainingInput(String(account.remainingUses));
                              }}
                              disabled={updatingUser === account.email}
                              className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                              title="Edit custom remaining uses"
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>Edit Remaining</span>
                            </button>

                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Modal for editing custom remaining uses */}
      {editingUsesAccount && (
        <div 
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-uses-title"
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div className="bg-white rounded-3xl max-w-sm w-full border border-slate-200 shadow-2xl p-6 relative flex flex-col gap-4">
            
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
                  Admin Modifier
                </span>
                <h3 id="edit-uses-title" className="font-display font-extrabold text-lg text-slate-900 mt-2">
                  Edit Remaining Uses
                </h3>
                <p className="text-xs text-slate-500 font-medium truncate mt-0.5 max-w-[240px]">
                  {editingUsesAccount.email}
                </p>
              </div>
              <button 
                onClick={() => setEditingUsesAccount(null)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold transition-colors cursor-pointer"
                aria-label="Close Modal"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1.5">
                Set Desired Remaining Uses Today
              </label>
              <input 
                type="number"
                min="0"
                max="1000"
                autoFocus
                value={customRemainingInput}
                onChange={(e) => setCustomRemainingInput(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none rounded-xl px-4 py-3 text-sm font-bold text-slate-800"
              />
              <p className="text-[10px] text-slate-400 font-medium mt-1.5">
                Current plan limit for {editingUsesAccount.plan.toUpperCase()} is {editingUsesAccount.maxUses} uses/day.
              </p>
            </div>

            <div className="flex gap-2 mt-2">
              <button
                type="button"
                onClick={() => setEditingUsesAccount(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2.5 rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const rem = parseInt(customRemainingInput, 10);
                  if (!isNaN(rem)) {
                    handleUpdateUser(editingUsesAccount.email, { remainingUses: rem });
                  }
                }}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
              >
                Save Changes
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

