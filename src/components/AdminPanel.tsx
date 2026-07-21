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
  X,
  UserCheck
} from "lucide-react";

interface Account {
  username: string;
  email: string;
  plan: string;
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

  // Validate stored key or entered key
  useEffect(() => {
    if (adminKey === "cR9#vA2!sE7$uR4&kY9%") {
      setIsAuthenticated(true);
      fetchAccounts(adminKey);
    }
  }, [adminKey]);

  const handleAuthenticate = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const key = inputKey.trim();

    if (key.length !== 20) {
      setAuthError(`Key must be exactly 20 characters. You entered ${key.length} characters.`);
      return;
    }

    if (key === "cR9#vA2!sE7$uR4&kY9%") {
      sessionStorage.setItem("corvane_admin_key", key);
      setAdminKey(key);
      setIsAuthenticated(true);
    } else {
      setAuthError("Access Denied: Invalid 20-character encrypted key.");
    }
  };

  const fetchAccounts = async (key: string) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/accounts?adminKey=${key}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to load accounts.");
      }
      setAccounts(data.accounts || []);
    } catch (err: any) {
      setError(err.message || "An error occurred while loading administrative records.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePlan = async (email: string, newPlan: string) => {
    setUpdatingUser(email);
    try {
      const response = await fetch("/api/admin/update-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminKey,
          email,
          plan: newPlan
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update subscription tier.");
      }
      
      // Update local state smoothly
      setAccounts(prev => prev.map(acc => {
        if (acc.email.toLowerCase() === email.toLowerCase()) {
          return { ...acc, plan: newPlan };
        }
        return acc;
      }));

      showToast(`Successfully updated ${email} to ${newPlan.toUpperCase()} plan.`);
    } catch (err: any) {
      alert(err.message || "Could not change plan.");
    } finally {
      setUpdatingUser(null);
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
    window.location.href = "/";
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
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-300">
          
          {/* Subtle background glow */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
          
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-14 h-14 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl flex items-center justify-center mb-4">
              <Lock className="w-6 h-6 text-indigo-400" />
            </div>
            <h1 className="font-display font-extrabold text-2xl text-white tracking-tight">Admin Portal</h1>
            <p className="text-xs text-slate-400 font-semibold mt-1 max-w-xs leading-relaxed">
              To gain administrative database privileges, please submit your encrypted 20-character long master key.
            </p>
          </div>

          {authError && (
            <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-2xl text-xs font-semibold flex gap-2 items-center leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAuthenticate} className="flex flex-col gap-4">
            <div>
              <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block mb-2">
                20-Character Encrypted Key
              </label>
              <input
                type="password"
                maxLength={20}
                required
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="••••••••••••••••••••"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-xl px-4 py-3.5 text-xs text-indigo-300 placeholder:text-slate-600 font-mono font-medium tracking-widest text-center"
              />
              <div className="flex justify-between items-center mt-2 px-1 text-[9px] text-slate-500 font-bold uppercase tracking-wider">
                <span>Required: 20 Chars</span>
                <span className={inputKey.length === 20 ? "text-emerald-400" : "text-indigo-400"}>
                  {inputKey.length} / 20 Selected
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs py-3.5 rounded-xl shadow-lg shadow-indigo-950/40 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              Verify Master Key
            </button>

            <button
              type="button"
              onClick={handleExitAdmin}
              className="w-full text-center text-[10px] font-bold text-slate-500 hover:text-slate-400 mt-2 transition-colors"
            >
              ← Return to Corvane Homepage
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      
      {/* Toast Alert Banner */}
      {toastMessage && (
        <div className="fixed top-5 right-5 bg-slate-900 border border-slate-800 text-white text-xs font-extrabold px-5 py-4 rounded-2xl shadow-xl flex items-center gap-3 animate-in slide-in-from-top-5 duration-300 z-50">
          <div className="w-5 h-5 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center">
            <Check className="w-3 h-3 text-emerald-400" />
          </div>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Admin SubHeader / Banner */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-950">
              <Sliders className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-extrabold text-sm sm:text-base tracking-tight">Corvane Control Center</h1>
                <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-md tracking-wider">
                  Live Sync
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Account Database & Billing Modifiers</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchAccounts(adminKey)}
              disabled={loading}
              className="p-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition-all cursor-pointer"
              title="Refresh Account List"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleExitAdmin}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 hover:text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to App</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Statistical Summary Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white border border-slate-150 p-4 rounded-2xl shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block leading-none">Total Accounts</span>
              <span className="text-xl font-black font-display text-slate-900 mt-1 block leading-none">
                {loading ? "..." : stats.total}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-150 p-4 rounded-2xl shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block leading-none">Rookie Plan</span>
              <span className="text-xl font-black font-display text-blue-600 mt-1 block leading-none">
                {loading ? "..." : stats.rookie}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-150 p-4 rounded-2xl shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-indigo-500" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block leading-none">Core Plan</span>
              <span className="text-xl font-black font-display text-indigo-600 mt-1 block leading-none">
                {loading ? "..." : stats.core}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-150 p-4 rounded-2xl shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 bg-violet-50 border border-violet-100 rounded-xl flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-violet-500" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block leading-none">Plus / Pro</span>
              <span className="text-xl font-black font-display text-violet-600 mt-1 block leading-none">
                {loading ? "..." : stats.plus}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-150 p-4 rounded-2xl shadow-sm flex items-center gap-3.5 col-span-2 md:col-span-1">
            <div className="w-10 h-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block leading-none">Ultimate Tier</span>
              <span className="text-xl font-black font-display text-emerald-600 mt-1 block leading-none">
                {loading ? "..." : stats.ultimate}
              </span>
            </div>
          </div>
        </div>

        {/* Database Search Filter Toolbar */}
        <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
          
          {/* Search bar input */}
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user accounts by email address, username..."
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none rounded-xl pl-10 pr-4 py-2.5 text-xs font-semibold placeholder:text-slate-400"
            />
          </div>

          {/* Tab buttons / Filters */}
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

        {/* Users Accounts Data Table Layout */}
        <div className="bg-white border border-slate-150 rounded-2xl shadow-sm overflow-hidden">
          {error && (
            <div className="p-6 bg-rose-50 border-b border-rose-100 text-rose-700 text-xs font-bold leading-relaxed text-center">
              ⚠️ {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-150 text-[10px] text-slate-400 font-extrabold uppercase tracking-widest">
                  <th className="py-4 px-6">User Account</th>
                  <th className="py-4 px-6">Email Address</th>
                  <th className="py-4 px-6">Current Tier</th>
                  <th className="py-4 px-6">Date Registered</th>
                  <th className="py-4 px-6 text-right">Modify Subscription</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-xs font-bold text-slate-400">
                      <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                      Loading administrative account list...
                    </td>
                  </tr>
                ) : filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-xs font-bold text-slate-400">
                      No customer accounts match your current query filters.
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map((account) => {
                    const planLower = account.plan?.toLowerCase() || "plus";
                    return (
                      <tr key={account.email} className="hover:bg-slate-50/40 transition-colors">
                        
                        {/* User identity profile cell */}
                        <td className="py-4.5 px-6 shrink-0">
                          <div className="flex items-center gap-3">
                            <div className={`w-8.5 h-8.5 rounded-full flex items-center justify-center text-xs font-bold uppercase tracking-wide border shadow-sm ${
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
                                {account.username || "Anonymous Client"}
                              </span>
                              <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
                                Active Member
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Email cell */}
                        <td className="py-4.5 px-6">
                          <span className="text-xs font-medium text-slate-700 font-mono">
                            {account.email}
                          </span>
                        </td>

                        {/* Current Plan Badge cell */}
                        <td className="py-4.5 px-6">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border rounded-full text-[9px] font-black uppercase tracking-wider ${
                            planLower === "ultimate" || planLower === "enterprise"
                              ? "bg-emerald-50/80 border-emerald-200 text-emerald-700"
                              : planLower === "plus" || planLower === "pro"
                              ? "bg-violet-50/80 border-violet-200 text-violet-700"
                              : planLower === "core"
                              ? "bg-indigo-50/80 border-indigo-200 text-indigo-700"
                              : "bg-blue-50/80 border-blue-200 text-blue-700"
                          }`}>
                            <span className="w-1.5 h-1.5 bg-current rounded-full"></span>
                            {account.plan}
                          </span>
                        </td>

                        {/* Created Date cell */}
                        <td className="py-4.5 px-6">
                          <span className="text-[11px] text-slate-500 font-semibold leading-relaxed">
                            {account.createdAt ? new Date(account.createdAt).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            }) : "N/A"}
                          </span>
                        </td>

                        {/* Plan selectors modifier drop down */}
                        <td className="py-4.5 px-6 text-right">
                          <div className="inline-flex items-center justify-end">
                            {updatingUser === account.email ? (
                              <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <select
                                value={account.plan}
                                onChange={(e) => handleUpdatePlan(account.email, e.target.value)}
                                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 focus:outline-none rounded-xl px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 transition-all cursor-pointer"
                              >
                                <option value="rookie">Rookie</option>
                                <option value="core">Core</option>
                                <option value="plus">Plus / Pro</option>
                                <option value="ultimate">Ultimate</option>
                              </select>
                            )}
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
    </div>
  );
}
