import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  Search, 
  Download, 
  CheckCircle2, 
  BookOpen, 
  Lock, 
  Sparkles, 
  ArrowRight, 
  FileText, 
  ShieldAlert, 
  RefreshCw,
  Crown,
  SlidersHorizontal,
  Check
} from 'lucide-react';

export interface Guide {
  id: string;
  title: string;
  description: string;
  difficulty: 'Basics' | 'Intermediate' | 'Advanced' | 'Expert';
  requiredPlan: 'pro' | 'agency' | 'plus' | 'ultimate';
  filename: string;
  contentType: string;
  createdAt: string;
  completed?: boolean;
  locked?: boolean;
  lockReason?: string;
}

const DEFAULT_UNIVERSITY_GUIDES: Guide[] = [
  {
    id: "agency-foundations-legal",
    title: "Agency Foundations & Legal Client Contracts",
    description: "Essential groundwork for structuring your digital agency, setting up client agreements, and pricing service packages.",
    difficulty: "Basics",
    requiredPlan: "pro",
    filename: "agency-foundations-legal.pdf",
    contentType: "pdf",
    createdAt: "2026-01-10T10:00:00Z"
  },
  {
    id: "cold-outreach-mastery",
    title: "High-Converting Cold Email & Outreach Scripts",
    description: "Proven templates, subject lines, and multi-channel outreach workflows to land discovery calls with local business owners.",
    difficulty: "Intermediate",
    requiredPlan: "pro",
    filename: "cold-outreach-mastery.pdf",
    contentType: "pdf",
    createdAt: "2026-01-15T10:00:00Z"
  },
  {
    id: "closing-high-ticket-deals",
    title: "Closing High-Ticket Web & Retainer Packages",
    description: "How to structure proposals, present ROI scorecards, and close $3,000–$10,000 monthly retainer deals consistently.",
    difficulty: "Intermediate",
    requiredPlan: "pro",
    filename: "closing-high-ticket-deals.pdf",
    contentType: "pdf",
    createdAt: "2026-02-01T10:00:00Z"
  },
  {
    id: "agency-scaling-sops",
    title: "Agency Scaling Systems & Team SOPs",
    description: "Standard operating procedures, contractor hiring frameworks, and automated client onboarding pipelines.",
    difficulty: "Advanced",
    requiredPlan: "pro",
    filename: "agency-scaling-sops.pdf",
    contentType: "pdf",
    createdAt: "2026-02-15T10:00:00Z"
  },
  {
    id: "enterprise-whitelabel-expansion",
    title: "Enterprise Whitelabel & Franchise Expansion",
    description: "Exclusive strategies for landing multi-location franchises, corporate partners, and white-label agency partnerships.",
    difficulty: "Expert",
    requiredPlan: "agency",
    filename: "enterprise-whitelabel-expansion.pdf",
    contentType: "pdf",
    createdAt: "2026-03-01T10:00:00Z"
  },
  {
    id: "ai-automation-retainers",
    title: "Selling High-Margin AI Workflows & Bot Retainers",
    description: "Custom AI bot workflows, automated CRM syncs, and recurring monthly retention strategies for local service businesses.",
    difficulty: "Expert",
    requiredPlan: "agency",
    filename: "ai-automation-retainers.pdf",
    contentType: "pdf",
    createdAt: "2026-03-10T10:00:00Z"
  }
];

interface UniversityProps {
  userPlan?: string;
  onNavigateToSettings?: (section?: string) => void;
}

export default function University({ userPlan = 'pro', onNavigateToSettings }: UniversityProps) {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filters & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  
  // Downloading state
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  
  // Upgrade Modal State
  const [showUpgradeModal, setShowUpgradeModal] = useState<boolean>(false);
  const [upgradeModalMessage, setUpgradeModalMessage] = useState<string>('');

  // Section level gate check
  const normalizedPlan = userPlan.toLowerCase();
  const isSectionLocked = normalizedPlan === 'free' || normalizedPlan === 'rookie';

  const applyFallbackGuides = () => {
    const isSectionUnlocked = normalizedPlan !== 'free' && normalizedPlan !== 'rookie';
    const computed = DEFAULT_UNIVERSITY_GUIDES.map(guide => {
      const req = (guide.requiredPlan || '').toLowerCase();
      let locked = false;
      let lockReason = '';

      if (!isSectionUnlocked) {
        locked = true;
        lockReason = 'University requires Starter, Pro, or Agency plan';
      } else if (normalizedPlan === 'starter' && (req === 'ultimate' || req === 'agency' || req === 'pro' || req === 'plus')) {
        locked = true;
        lockReason = 'Exclusive to Pro and Agency subscribers';
      } else if ((req === 'ultimate' || req === 'agency') && normalizedPlan !== 'agency') {
        locked = true;
        lockReason = 'Exclusive to Agency plan subscribers';
      }

      return {
        ...guide,
        locked,
        lockReason
      };
    });
    setGuides(computed);
  };

  const fetchGuides = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem("corvane_auth_token") || localStorage.getItem("token") || "";
      const headers: Record<string, string> = { "Accept": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/university/guides?plan=${encodeURIComponent(userPlan)}`, {
        headers
      });

      const contentType = res.headers.get("content-type") || "";
      if (!res.ok || !contentType.includes("application/json")) {
        console.warn("University API returned non-JSON or status " + res.status + ", loading resilient catalog.");
        applyFallbackGuides();
        return;
      }

      const data = await res.json();
      if (data && Array.isArray(data.guides) && data.guides.length > 0) {
        setGuides(data.guides);
      } else {
        applyFallbackGuides();
      }
    } catch (err: any) {
      console.warn("Could not fetch remote guides, using catalog fallback:", err);
      applyFallbackGuides();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuides();
  }, [userPlan]);

  // Handle PDF Download
  const handleDownload = async (guide: Guide) => {
    // Check client-side gating first
    const isStarter = normalizedPlan === 'starter' || normalizedPlan === 'core';
    const isFree = normalizedPlan === 'free' || normalizedPlan === 'rookie';
    const req = (guide.requiredPlan || '').toLowerCase();

    if (isFree) {
      setUpgradeModalMessage(`Access to "${guide.title}" requires a Starter, Pro, or Agency plan.`);
      setShowUpgradeModal(true);
      return;
    }

    if (isStarter && (req === 'ultimate' || req === 'agency' || req === 'pro' || req === 'plus')) {
      setUpgradeModalMessage(`The guide "${guide.title}" is exclusive to Pro or Agency plan members.`);
      setShowUpgradeModal(true);
      return;
    }

    if ((req === 'ultimate' || req === 'agency') && normalizedPlan !== 'agency' && normalizedPlan !== 'ultimate') {
      setUpgradeModalMessage(`The guide "${guide.title}" is exclusive to Agency plan members.`);
      setShowUpgradeModal(true);
      return;
    }

    try {
      setDownloadingId(guide.id);
      const token = localStorage.getItem("corvane_auth_token") || localStorage.getItem("token") || "";
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const response = await fetch(`/api/university/guides/${guide.id}/download`, {
        headers
      });

      if (response.status === 403) {
        const contentType = response.headers.get("content-type") || "";
        let errMsg = 'Upgrade required to access this PDF guide.';
        if (contentType.includes("application/json")) {
          try {
            const errData = await response.json();
            if (errData?.error) errMsg = errData.error;
          } catch (e) {}
        }
        setUpgradeModalMessage(errMsg);
        setShowUpgradeModal(true);
        return;
      }

      if (!response.ok) {
        throw new Error('Server download error. Please try again.');
      }

      // Download PDF blob
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = guide.filename || `${guide.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      // Automatically mark as completed in state (and server persisted)
      setGuides((prev) =>
        prev.map((g) => (g.id === guide.id ? { ...g, completed: true } : g))
      );
    } catch (err: any) {
      alert(err.message || 'Failed to download guide.');
    } finally {
      setDownloadingId(null);
    }
  };

  // Filtered guides calculation
  const filteredGuides = guides.filter((guide) => {
    // Keyword Search
    const matchesQuery =
      guide.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      guide.description.toLowerCase().includes(searchQuery.toLowerCase());

    // Difficulty Filter
    const matchesDifficulty =
      selectedDifficulty === 'all' ||
      guide.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();

    // Completion Status Filter
    const matchesStatus =
      selectedStatus === 'all' ||
      (selectedStatus === 'completed' && guide.completed) ||
      (selectedStatus === 'incomplete' && !guide.completed);

    return matchesQuery && matchesDifficulty && matchesStatus;
  });

  const totalGuides = guides.length;
  const completedCount = guides.filter((g) => g.completed).length;
  const completionPercentage = totalGuides > 0 ? Math.round((completedCount / totalGuides) * 100) : 0;

  // Render Difficulty Badge Helper
  const renderDifficultyBadge = (difficulty: Guide['difficulty']) => {
    switch (difficulty) {
      case 'Basics':
        return (
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
            Basics
          </span>
        );
      case 'Intermediate':
        return (
          <span className="bg-blue-50 text-blue-700 border border-blue-200/80 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
            Intermediate
          </span>
        );
      case 'Advanced':
        return (
          <span className="bg-purple-50 text-purple-700 border border-purple-200/80 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
            Advanced
          </span>
        );
      case 'Expert':
        return (
          <span className="bg-amber-50 text-amber-800 border border-amber-200/80 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
            Expert
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-300 font-['Space_Grotesk',sans-serif]">
      {/* HEADER BANNER */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-gradient-to-br from-blue-100/40 via-purple-100/30 to-transparent rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-gradient-to-tr from-blue-600 to-purple-600 text-white rounded-xl shadow-sm">
                <GraduationCap className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
                Corvane University
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Agency Growth Library
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
              Downloadable frameworks, client acquisition SOPs, and high-ticket closing guides. Built as a browsable reference center for modern agency creators.
            </p>
          </div>

          {!isSectionLocked && (
            <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl min-w-[220px]">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5">
                <span>Reading Progress</span>
                <span className="text-blue-600">{completionPercentage}%</span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-blue-600 to-purple-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
                <span>{completedCount} of {totalGuides} Guides Read</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              </p>
            </div>
          )}
        </div>
      </div>

      {/* SECTION GATE PROMPT (Free & Core Plans) */}
      {isSectionLocked ? (
        <div className="bg-white border-2 border-indigo-100 rounded-3xl p-8 text-center max-w-3xl mx-auto shadow-sm relative overflow-hidden">
          <div className="w-16 h-16 bg-gradient-to-tr from-blue-50 to-purple-50 border border-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-600">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">
            Corvane University is Locked
          </h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed mb-6">
            Access to our full agency growth library, cold outreach scripts, closing SOPs, and downloadable PDF frameworks is available exclusively for <strong className="text-slate-900">Pro</strong> and <strong className="text-slate-900">Agency</strong> plan members.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => onNavigateToSettings && onNavigateToSettings('plans')}
              className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Upgrade to Pro Plan
            </button>
          </div>

          <p className="text-xs text-slate-400 mt-4">
            Currently on <span className="uppercase font-bold text-slate-500">{normalizedPlan}</span> plan. Upgrade anytime from your Settings panel.
          </p>
        </div>
      ) : (
        <>
          {/* SEARCH & FILTERS BAR */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search guides by title or keyword"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500 transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Difficulty Filter */}
              <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
                {['all', 'Basics', 'Intermediate', 'Advanced', 'Expert'].map((level) => (
                  <button
                    key={level}
                    onClick={() => setSelectedDifficulty(level)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedDifficulty.toLowerCase() === level.toLowerCase()
                        ? 'bg-white text-slate-900 shadow-sm font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {level === 'all' ? 'All Levels' : level}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
                {[
                  { key: 'all', label: 'All Status' },
                  { key: 'completed', label: 'Read' },
                  { key: 'incomplete', label: 'Unread' }
                ].map((st) => (
                  <button
                    key={st.key}
                    onClick={() => setSelectedStatus(st.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedStatus === st.key
                        ? 'bg-white text-slate-900 shadow-sm font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* LOADING STATE */}
          {loading && (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
              <p className="text-xs font-bold text-slate-600">Loading Corvane University library...</p>
            </div>
          )}

          {/* ERROR STATE */}
          {!loading && error && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center text-red-700 flex flex-col items-center justify-center gap-2">
              <ShieldAlert className="w-6 h-6 text-red-600" />
              <p className="text-xs font-bold">{error}</p>
              <button
                onClick={fetchGuides}
                className="mt-2 text-xs bg-red-600 text-white px-4 py-2 rounded-xl font-bold cursor-pointer"
              >
                Retry Loading
              </button>
            </div>
          )}

          {/* NO RESULTS STATE */}
          {!loading && !error && filteredGuides.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
              <BookOpen className="w-8 h-8 text-slate-300" />
              <h3 className="font-bold text-slate-800 text-sm">No matching guides found</h3>
              <p className="text-xs text-slate-400">Try adjusting your search terms or difficulty filter.</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDifficulty('all');
                  setSelectedStatus('all');
                }}
                className="mt-3 text-xs text-blue-600 font-bold hover:underline cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          )}

          {/* GUIDE CARDS GRID */}
          {!loading && !error && filteredGuides.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredGuides.map((guide) => {
                const req = (guide.requiredPlan || '').toLowerCase();
                const isAgencyOnly = req === 'ultimate' || req === 'agency';
                const isProOnly = req === 'plus' || req === 'pro';

                const isLockedForUser = 
                  normalizedPlan === 'free' || normalizedPlan === 'rookie' ||
                  (normalizedPlan === 'starter' && (isAgencyOnly || isProOnly)) ||
                  ((normalizedPlan === 'pro' || normalizedPlan === 'plus') && isAgencyOnly);

                return (
                  <div
                    key={guide.id}
                    className={`bg-white border rounded-2xl p-6 shadow-sm flex flex-col justify-between transition-all hover:shadow-md ${
                      guide.completed
                        ? 'border-emerald-200/80 bg-emerald-50/10'
                        : isLockedForUser
                        ? 'border-slate-200 bg-slate-50/40'
                        : 'border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          {renderDifficultyBadge(guide.difficulty)}
                          
                          {isAgencyOnly && (
                            <span className="bg-gradient-to-r from-purple-50 to-indigo-50 text-indigo-900 border border-indigo-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                              <Crown className="w-3 h-3 text-indigo-600" />
                              Agency Plan
                            </span>
                          )}
                          {!isAgencyOnly && isProOnly && (
                            <span className="bg-gradient-to-r from-amber-50 to-orange-50 text-amber-900 border border-amber-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                              <Crown className="w-3 h-3 text-amber-600" />
                              Pro Plan
                            </span>
                          )}
                        </div>

                        {/* Completion Indicator */}
                        {guide.completed ? (
                          <span className="bg-emerald-50 text-emerald-700 text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Read
                          </span>
                        ) : (
                          <span className="bg-slate-100 text-slate-500 text-[11px] font-medium px-2.5 py-1 rounded-full flex items-center gap-1">
                            <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                            Unread
                          </span>
                        )}
                      </div>

                      {/* Title & Description */}
                      <h3 className="font-bold text-base text-slate-900 mb-1.5 leading-snug">
                        {guide.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed font-normal mb-6">
                        {guide.description}
                      </p>
                    </div>

                    {/* Action Button */}
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                      <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        PDF Framework
                      </span>

                      {isLockedForUser ? (
                        <button
                          onClick={() => {
                            if (isAgencyOnly) {
                              setUpgradeModalMessage(`The guide "${guide.title}" is exclusive to Agency plan members.`);
                            } else {
                              setUpgradeModalMessage(`The guide "${guide.title}" is exclusive to Pro or Agency plan members.`);
                            }
                            setShowUpgradeModal(true);
                          }}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl border border-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5 text-amber-600" />
                          Locked ({isAgencyOnly ? 'Agency Only' : 'Pro Plan Required'})
                        </button>
                      ) : (
                        <button
                          onClick={() => handleDownload(guide)}
                          disabled={downloadingId === guide.id}
                          className={`text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer ${
                            guide.completed
                              ? 'bg-slate-900 hover:bg-slate-800 text-white'
                              : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white'
                          }`}
                        >
                          {downloadingId === guide.id ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              Downloading...
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              {guide.completed ? 'Re-download PDF' : 'Download PDF Guide'}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* UPGRADE MODAL */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-amber-50 border border-amber-200 text-amber-600 rounded-2xl flex items-center justify-center mb-4">
              <Crown className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">
              Subscription Upgrade Required
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-6">
              {upgradeModalMessage || 'Upgrade your plan to access this exclusive guide.'}
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-3 rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setShowUpgradeModal(false);
                  if (onNavigateToSettings) {
                    onNavigateToSettings('plans');
                  }
                }}
                className="flex-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white text-xs font-bold py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Upgrade Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
