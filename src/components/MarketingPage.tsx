import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sparkles, 
  ArrowRight, 
  Check, 
  Globe, 
  Shield, 
  Zap, 
  MousePointer, 
  Layers, 
  Play, 
  Star, 
  ChevronRight, 
  MessageSquare,
  Users,
  Terminal,
  Activity,
  Heart
} from "lucide-react";

interface MarketingPageProps {
  onLogin: (email?: string, token?: string) => void;
  onSearchToGenerate: (prompt: string) => void;
}

export default function MarketingPage({ onLogin, onSearchToGenerate }: MarketingPageProps) {
  const [prompt, setPrompt] = useState("");
  const [isAnnual, setIsAnnual] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  // Animated live workspace simulator tab state
  const [mockupActiveTab, setMockupActiveTab] = useState<'hero' | 'features' | 'testimonials'>('hero');

  useEffect(() => {
    const interval = setInterval(() => {
      setMockupActiveTab((prev) => {
        if (prev === 'hero') return 'features';
        if (prev === 'features') return 'testimonials';
        return 'hero';
      });
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  // Authenticated login states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'login' | 'signup'>('login');
  const [loginEmail, setLoginEmail] = useState("");
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Google Login simulation & live OAuth states
  const [showGoogleSelector, setShowGoogleSelector] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState("");
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "GOOGLE_AUTH_SUCCESS") {
        const { token, user } = event.data;
        if (token) {
          localStorage.setItem("corvane_auth_token", token);
        }
        setIsModalOpen(false);
        setShowGoogleSelector(false);
        onLogin(user?.email, token);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onLogin]);

  const handleGoogleClick = async () => {
    setIsGoogleSubmitting(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/google/url");
      const data = await res.json();
      if (data.configured && data.url) {
        const authWindow = window.open(data.url, "google_oauth_popup", "width=520,height=650");
        if (!authWindow) {
          setLoginError("Please allow popups in your browser to sign in with Google.");
        }
      } else {
        setShowGoogleSelector(true);
      }
    } catch (err) {
      setShowGoogleSelector(true);
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const handleGoogleLogin = async (email: string, name: string) => {
    setIsGoogleSubmitting(true);
    setLoginError("");
    try {
      const response = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Google login failed');
      }
      if (data.token) {
        localStorage.setItem("corvane_auth_token", data.token);
      }
      setIsModalOpen(false);
      setShowGoogleSelector(false);
      onLogin(data.user?.email || email, data.token);
    } catch (err: any) {
      setLoginError(err.message || 'An error occurred during Google authentication.');
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const handleOpenLoginModal = (tab: 'login' | 'signup' = 'login') => {
    setModalTab(tab);
    setLoginEmail("");
    setLoginUsername("");
    setLoginPassword("");
    setLoginError("");
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    const email = loginEmail.trim();
    const username = loginUsername.trim();
    const password = loginPassword;

    if (!email) {
      setLoginError("Please enter your email address.");
      return;
    }
    if (modalTab === 'signup' && !username) {
      setLoginError("Please enter a username.");
      return;
    }
    if (!password || password.length < 6) {
      setLoginError("Password must be at least 6 characters long.");
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = modalTab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = modalTab === 'login' 
        ? { email, password }
        : { username, email, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      if (data.token) {
        localStorage.setItem("corvane_auth_token", data.token);
      }

      setIsModalOpen(false);
      // Pass the logged-in email and token to the main application
      onLogin(data.user?.email || email, data.token);
    } catch (err: any) {
      setLoginError(err.message || 'An error occurred during authentication.');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Rotating typewriter animation for prompt input placeholder
  const placeholders = [
    "Build a modern aesthetic landing page for a creative design agency",
    "Create a clean portfolio website with a dark theme for a designer",
    "Design an organic bakery shop portal with booking integration",
    "Generate a dark monospace developer portfolio in Seattle",
    "Build a warm editorial tea room reservation hub in Paris"
  ];
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [currentPlaceholder, setCurrentPlaceholder] = useState("");
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Typewriter effect logic
  useEffect(() => {
    let timer: any;
    const targetText = placeholders[placeholderIndex];
    const typingSpeed = isDeleting ? 30 : 60;
    
    if (!isDeleting && charIndex === targetText.length) {
      // Pause at full word
      timer = setTimeout(() => setIsDeleting(true), 2500);
    } else if (isDeleting && charIndex === 0) {
      setIsDeleting(false);
      setPlaceholderIndex((prev) => (prev + 1) % placeholders.length);
    } else {
      timer = setTimeout(() => {
        setCharIndex((prev) => prev + (isDeleting ? -1 : 1));
      }, typingSpeed);
    }

    setCurrentPlaceholder(targetText.substring(0, charIndex));
    return () => clearTimeout(timer);
  }, [charIndex, isDeleting, placeholderIndex]);

  const handleSubmitPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    onSearchToGenerate(prompt);
  };

  const features = [
    {
      title: "Natural Language Blueprinting",
      description: "Type simple sentences to instantly lay out sections, colors, fonts, and assets.",
      icon: MessageSquare,
      gradient: "from-blue-500 to-indigo-500"
    },
    {
      title: "Contextual Design Intelligence",
      description: "Generates high-contrast visual hierarchies matching modern tech aesthetics automatically.",
      icon: Sparkles,
      gradient: "from-indigo-500 to-violet-500"
    },
    {
      title: "Frictionless Code Export",
      description: "Instantly copy production-ready React + Tailwind components directly to your clipboard.",
      icon: Terminal,
      gradient: "from-violet-500 to-fuchsia-500"
    },
    {
      title: "Lead Radar Integration",
      description: "Scans coordinates on Google Maps to find businesses lacking high-fidelity websites.",
      icon: Globe,
      gradient: "from-emerald-500 to-teal-500"
    },
    {
      title: "Autonomous Copylines",
      description: "Craft customized, ultra-persuasive pitch messages based on the client's local rating.",
      icon: Zap,
      gradient: "from-amber-500 to-orange-500"
    },
    {
      title: "Fluid Multi-device Previews",
      description: "Instantly view and test layout properties on desktop, tablet, and mobile with one click.",
      icon: Layers,
      gradient: "from-rose-500 to-pink-500"
    }
  ];

  const testimonials = [
    {
      name: "Dimitri Volk",
      role: "Freelance SaaS Maker",
      quote: "Generating mock layouts for local leads takes me 3 minutes instead of 3 hours. My conversion rate is up 40%.",
      avatar: "DV",
      rating: 5
    },
    {
      name: "Clara Vance",
      role: "Digital Agency Lead",
      quote: "The styling is astonishingly good out of the box. No boring templates — it feels crafted by a real Swiss agency.",
      avatar: "CV",
      rating: 5
    },
    {
      name: "Kenji Sato",
      role: "Growth Marketer",
      quote: "Using the Lead Finder paired with the copy generator has allowed us to book 15 meetings in our first week of outreach.",
      avatar: "KS",
      rating: 5
    },
    {
      name: "Sarah Jenkins",
      role: "Product Designer",
      quote: "It's a beautiful React-centric playground. Copying Tailwind code saves me so much configuration time.",
      avatar: "SJ",
      rating: 5
    }
  ];

  return (
    <div id="marketing-root" className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-600 selection:text-white">
      {/* Dynamic Sticky Top Navbar */}
      <nav 
        id="marketing-nav"
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          isScrolled 
            ? "bg-white/80 backdrop-blur-md shadow-sm border-b border-slate-100 py-3" 
            : "bg-transparent py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => handleOpenLoginModal('login')}>
            <span className="font-display font-extrabold text-xl text-slate-900 tracking-tight">Corvane</span>
          </div>

          {/* Links */}
          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <a href="#features" className="hover:text-indigo-600 transition-colors">Features</a>
          </div>

          {/* CTAs */}
          <div className="flex items-center gap-3">
            <button 
              onClick={() => handleOpenLoginModal('login')}
              className="text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer px-3 py-2"
            >
              Log in
            </button>
            <button 
              onClick={() => handleOpenLoginModal('signup')}
              className="bg-gradient-to-r from-violet-600 to-indigo-500 text-white font-bold text-sm px-5 py-2.5 rounded-full hover:opacity-95 shadow-sm shadow-indigo-100 transition-all cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden bg-white">
        {/* Top down ambient highlight */}
        <div className="absolute top-0 inset-x-0 h-[600px] bg-gradient-to-b from-indigo-50/50 via-violet-50/15 to-transparent pointer-events-none"></div>

        {/* Abstract Drifting Glowing Blobs (Pulsing and rotating) */}
        <div className="absolute -top-12 left-1/4 w-[500px] h-[500px] bg-gradient-to-tr from-violet-400/20 to-indigo-400/20 rounded-full blur-[120px] animate-pulse-slow pointer-events-none"></div>
        <div className="absolute top-1/4 right-1/4 w-[550px] h-[550px] bg-gradient-to-br from-fuchsia-400/15 to-pink-400/15 rounded-full blur-[140px] animate-float-slower pointer-events-none"></div>
        <div className="absolute -bottom-10 left-1/3 w-[400px] h-[400px] bg-gradient-to-tr from-indigo-300/20 to-teal-200/20 rounded-full blur-[110px] animate-float-slow pointer-events-none"></div>

        {/* Premium multi-layered geometric drifting shapes with glassmorphism styling */}
        <div className="absolute top-36 right-16 w-32 h-32 rounded-3xl border border-indigo-200/40 bg-indigo-50/10 backdrop-blur-[6px] shadow-lg shadow-indigo-950/5 animate-float-slow hidden lg:flex flex-col p-4 justify-between pointer-events-none">
          <div className="flex justify-between items-center">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></span>
            <span className="text-[8px] font-mono font-bold text-indigo-400">0.8s load</span>
          </div>
          <div className="h-1 bg-indigo-100 rounded-full w-full">
            <div className="h-full bg-indigo-600 rounded-full w-3/4"></div>
          </div>
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">Vibe Check</span>
        </div>

        <div className="absolute top-52 left-12 w-24 h-24 rounded-2xl border border-violet-200/40 bg-violet-50/15 backdrop-blur-[8px] shadow-md animate-float-slower hidden lg:flex flex-col p-3 justify-between pointer-events-none">
          <Sparkles className="w-5 h-5 text-violet-500 animate-pulse" />
          <div className="space-y-1">
            <div className="h-1 bg-violet-100 rounded-full w-4/5"></div>
            <div className="h-1 bg-violet-100 rounded-full w-1/2"></div>
          </div>
          <span className="text-[8px] font-extrabold text-violet-400 uppercase tracking-wider block leading-none">Engine 3.5</span>
        </div>

        {/* Decorative thin accent ring */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[900px] border border-slate-100 rounded-full pointer-events-none [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_70%)]"></div>

        <div className="max-w-5xl mx-auto px-6 flex flex-col items-center text-center relative">
          
          {/* New pill shaped badge */}
          <div className="inline-flex items-center gap-2 bg-indigo-50 border border-indigo-100/60 px-4 py-1.5 rounded-full text-indigo-600 text-xs font-bold mb-8 animate-fade-in shadow-sm shadow-indigo-100/30">
            <span className="bg-indigo-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-md uppercase">NEW</span>
            <span>Corvane Engine 3.5 Live with real-time Tailwind export</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight max-w-4xl font-display">
            Build a client website by <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-indigo-500 animate-pulse">just describing it</span>
          </h1>

          <p className="mt-5 text-sm sm:text-lg text-slate-500 font-medium max-w-2xl leading-relaxed">
            The premium design-first platform for landing page agencies. Scan coordinate targets, draft visual sections instantly, and copy clean React code.
          </p>

          {/* Interactive Prompt Box */}
          <form 
            onSubmit={handleSubmitPrompt}
            className="w-full max-w-2xl mt-10 bg-white p-2.5 rounded-2xl border border-slate-200/80 shadow-lg shadow-indigo-950/5 flex flex-col sm:flex-row gap-2 relative z-10 hover:border-slate-300 transition-all"
          >
            <div className="flex-1 flex items-center px-4 gap-2">
              <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse flex-shrink-0" />
              <input 
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={currentPlaceholder || "e.g. Build a landing page..."}
                className="w-full text-xs sm:text-sm text-slate-800 focus:outline-none placeholder:text-slate-400 font-medium"
              />
            </div>
            <button 
              type="submit"
              className="bg-gradient-to-r from-violet-600 to-indigo-500 hover:opacity-95 text-white font-bold text-xs sm:text-sm px-6 py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-indigo-100 transition-all cursor-pointer flex-shrink-0"
            >
              Generate Design
              <ArrowRight className="w-4 h-4 animate-pulse" />
            </button>
          </form>

          {/* Prompt quick tags */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-xs font-semibold text-slate-400">
            <span>Or try:</span>
            {["Artisanal Cafe", "SaaS CRM Product", "Design Boutique Portfolio"].map((tag, idx) => (
              <button 
                key={idx}
                type="button"
                onClick={() => setPrompt(`Create a beautiful website for a ${tag}`)}
                className="bg-slate-50 hover:bg-slate-100 border border-slate-100 hover:border-slate-200 px-2.5 py-1 rounded-lg text-[11px] text-slate-500 cursor-pointer transition-all hover:scale-105"
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Live Mockup Frame with Cycle and Interactive Hover */}
          <div className="w-full mt-16 rounded-3xl border border-slate-200 bg-white shadow-2xl p-3 relative group overflow-hidden animate-scale-pulse">
            
            {/* Ambient Abstract Glowing Highlights */}
            <div className="absolute -top-10 -right-10 w-44 h-44 bg-violet-400/20 rounded-full blur-2xl animate-pulse pointer-events-none"></div>
            <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-indigo-400/20 rounded-full blur-2xl animate-pulse pointer-events-none"></div>

            <div className="h-7 bg-slate-50 border-b border-slate-100 flex items-center px-4 gap-1.5 rounded-t-2xl relative z-10">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400/80"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-400/80"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-green-400/80"></span>
              <div className="bg-white text-[10px] text-slate-400 font-bold px-8 py-0.5 rounded-md mx-auto border border-slate-100 truncate w-64 text-center">
                corvane.co/workspace/chronos-ai
              </div>
            </div>
            
            {/* Visual Workspace Mockup */}
            <div className="bg-slate-50 h-[380px] sm:h-[480px] rounded-b-2xl overflow-hidden flex relative select-none z-10">
              
              {/* Left sidebar simulator */}
              <div className="w-44 bg-white border-r border-slate-100 p-4 hidden sm:flex flex-col gap-4 text-left">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Structure</span>
                <div className="flex flex-col gap-1.5">
                  <button 
                    type="button"
                    onClick={() => setMockupActiveTab('hero')}
                    className={`text-xs px-2.5 py-1.5 rounded-lg font-bold flex items-center justify-between text-left relative transition-all cursor-pointer ${
                      mockupActiveTab === 'hero' 
                        ? "text-indigo-600" 
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {mockupActiveTab === 'hero' && (
                      <motion.div 
                        layoutId="mockupActiveTabBackground"
                        className="absolute inset-0 bg-indigo-50/70 rounded-lg shadow-xs"
                        transition={{ type: "spring", stiffness: 350, damping: 28 }}
                      />
                    )}
                    <span className="relative z-10">🏠 Home Page</span>
                  </button>
                  <button 
                    type="button"
                    onClick={() => setMockupActiveTab('features')}
                    className={`text-xs px-2.5 py-1.5 rounded-lg font-bold flex items-center justify-between text-left relative transition-all cursor-pointer ${
                      mockupActiveTab === 'features' 
                        ? "text-indigo-600" 
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {mockupActiveTab === 'features' && (
                      <motion.div 
                        layoutId="mockupActiveTabBackground"
                        className="absolute inset-0 bg-indigo-50/70 rounded-lg shadow-xs"
                        transition={{ type: "spring", stiffness: 350, damping: 28 }}
                      />
                    )}
                    <span className="relative z-10">✨ Features Block</span>
                  </button>
                  <button 
                    type="button"
                    onClick={() => setMockupActiveTab('testimonials')}
                    className={`text-xs px-2.5 py-1.5 rounded-lg font-bold flex items-center justify-between text-left relative transition-all cursor-pointer ${
                      mockupActiveTab === 'testimonials' 
                        ? "text-indigo-600" 
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {mockupActiveTab === 'testimonials' && (
                      <motion.div 
                        layoutId="mockupActiveTabBackground"
                        className="absolute inset-0 bg-indigo-50/70 rounded-lg shadow-xs"
                        transition={{ type: "spring", stiffness: 350, damping: 28 }}
                      />
                    )}
                    <span className="relative z-10">💬 Testimonials</span>
                  </button>
                  <span className="text-slate-400 text-xs px-2.5 py-1.5 rounded-lg font-medium cursor-not-allowed">
                    📞 Contact Hub
                  </span>
                </div>
              </div>

              {/* Central Canvas Simulator */}
              <div className="flex-1 flex flex-col p-5 bg-slate-100 relative overflow-hidden">
                
                {/* Micro Animated Background grid inside mockup */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(99,102,241,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(99,102,241,0.03)_1px,transparent_1px)] bg-[size:16px_16px]"></div>

                {/* Simulated Floating Tooltip / Workspace Controller */}
                <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-xl p-4 sm:p-5 max-w-sm sm:max-w-md mx-auto mt-6 sm:mt-10 flex flex-col gap-3 text-left relative z-10 transition-all duration-500">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
                      <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest">Corvane Builder</span>
                    </div>
                    <span className="text-[8px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider">
                      {mockupActiveTab === 'hero' ? 'Rendering Hero' : mockupActiveTab === 'features' ? 'Laying Grid' : 'Review Phase'}
                    </span>
                  </div>

                  {/* Dynamic cycled workspace container */}
                  {mockupActiveTab === 'hero' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 font-display">Chronos AI website drafted!</h3>
                      <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                        Designed with an indigo & lavender aesthetic palette, using customized visual sections and responsive CTA cards.
                      </p>
                      <div className="mt-3 p-2 bg-indigo-50/50 border border-indigo-100/30 rounded-lg text-[9px] font-mono text-indigo-600 flex justify-between items-center">
                        <span>🚀 npm run dev --host</span>
                        <span className="animate-pulse">● Connected</span>
                      </div>
                    </div>
                  )}

                  {mockupActiveTab === 'features' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 font-display">Grid Features Formulated</h3>
                      <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                        Auto-mapped feature listings featuring "Cognitive Load Mapping", "Unified Calm Inbox", and "Autonomous Rescheduling".
                      </p>
                      <div className="mt-3 grid grid-cols-3 gap-1">
                        <div className="bg-violet-50 border border-violet-100 rounded p-1 text-center text-[8px] font-bold text-violet-700">Layout: Bento</div>
                        <div className="bg-violet-50 border border-violet-100 rounded p-1 text-center text-[8px] font-bold text-violet-700">Gap: 1.5rem</div>
                        <div className="bg-violet-50 border border-violet-100 rounded p-1 text-center text-[8px] font-bold text-violet-700">Columns: 3</div>
                      </div>
                    </div>
                  )}

                  {mockupActiveTab === 'testimonials' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 font-display">Social Proof Embedded</h3>
                      <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                        Lauded by digital makers. Clean feedback bubbles structured for maximum reader persuasion and conversion.
                      </p>
                      <div className="mt-3 flex items-center gap-1.5">
                        <span className="text-[8px] font-mono text-emerald-600 bg-emerald-50 border border-emerald-100/50 px-1.5 py-0.5 rounded">Rating: 5.0 ★</span>
                        <span className="text-[8px] font-mono text-slate-400">Synced from Google Maps reviews</span>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 mt-2">
                    <button onClick={() => onLogin()} type="button" className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[9px] sm:text-[10px] px-3.5 py-1.5 rounded-lg cursor-pointer transition-all">
                      Enter Workspace
                    </button>
                    <button onClick={() => onLogin()} type="button" className="border border-slate-200 bg-white text-slate-600 hover:text-slate-800 font-semibold text-[9px] sm:text-[10px] px-3.5 py-1.5 rounded-lg cursor-pointer transition-all">
                      Copy React Code
                    </button>
                  </div>
                </div>

                {/* Simulated Floating Cursor dragging or clicking elements */}
                <div 
                  className="absolute pointer-events-none transition-all duration-1000 z-20"
                  style={{
                    top: mockupActiveTab === 'hero' ? '70%' : mockupActiveTab === 'features' ? '30%' : '50%',
                    left: mockupActiveTab === 'hero' ? '80%' : mockupActiveTab === 'features' ? '15%' : '45%',
                  }}
                >
                  <div className="relative">
                    <MousePointer className="w-5 h-5 text-indigo-600 drop-shadow-md fill-indigo-500" />
                    <span className="absolute left-4 top-4 bg-slate-900 text-white text-[7px] font-extrabold px-1.5 py-0.5 rounded-md shadow uppercase tracking-wider whitespace-nowrap">
                      {mockupActiveTab === 'hero' ? 'Click Section' : mockupActiveTab === 'features' ? 'Resize Grid' : 'Audit stars'}
                    </span>
                  </div>
                </div>

                {/* Floating controls in frame */}
                <div className="absolute bottom-5 inset-x-5 flex justify-between items-center bg-white/95 backdrop-blur-sm border border-slate-200 px-4 py-2.5 rounded-2xl shadow-md z-10">
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <Zap className="w-4 h-4 text-amber-500 animate-pulse" />
                    <span>Real-time layout edit synced</span>
                  </div>
                  <span className="text-[10px] bg-indigo-50 border border-indigo-100 text-indigo-600 font-extrabold px-3 py-1 rounded-full uppercase">
                    100% Tailwind CSS
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Social Proof Strip */}
      <section className="bg-slate-50 border-y border-slate-100 py-10">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Loved by independent agency builders & modern freelancers
          </p>
          <div className="flex flex-wrap items-center justify-center gap-10 md:gap-16 mt-6 opacity-40 grayscale">
            <span className="text-base font-extrabold font-mono tracking-tight text-slate-800">LINEAR</span>
            <span className="text-base font-extrabold font-mono tracking-tight text-slate-800">FRAMER</span>
            <span className="text-base font-extrabold font-mono tracking-tight text-slate-800">VITE</span>
            <span className="text-base font-extrabold font-mono tracking-tight text-slate-800">TAILWIND</span>
            <span className="text-base font-extrabold font-mono tracking-tight text-slate-800">NOTION</span>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section id="features" className="py-20 md:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto flex flex-col items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Product Capabilities</span>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">
              Everything you need to capture and publish clients
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed font-semibold">
              Skip static design tools. Draft interactive, beautiful sites directly connected to a real geographic lead-generation dashboard.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 mt-16">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div 
                  key={idx}
                  className="p-8 rounded-3xl bg-slate-50 border border-slate-100 hover:border-slate-200 hover:shadow-lg transition-all duration-300 flex flex-col gap-4 group hover:-translate-y-1 cursor-pointer"
                  onClick={onLogin}
                >
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${feat.gradient} flex items-center justify-center text-white`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm group-hover:text-indigo-600 transition-colors">
                      {feat.title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed font-semibold mt-1.5">
                      {feat.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Large Spotlight Feature Block */}
          <div className="mt-16 bg-gradient-to-tr from-slate-900 to-indigo-950 text-white rounded-3xl p-8 md:p-14 flex flex-col md:flex-row items-center justify-between gap-10 shadow-xl shadow-indigo-950/20">
            <div className="flex-1 flex flex-col gap-5 text-left">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Spotlight Utility</span>
              <h3 className="text-2xl md:text-3xl font-bold font-display">Integrated local Radar Lead Scanner</h3>
              <p className="text-xs text-indigo-200 leading-relaxed font-medium">
                No active website is a critical business liability. Corvane searches physical business clusters using Google Map details, filters low review targets, and drafts customizable outreach pitches on the spot.
              </p>
              <ul className="flex flex-col gap-2.5 text-xs text-indigo-100 font-semibold mt-2">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  Filter targets with &lt; 4.5 reviews or lacking digital portals.
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  Draft direct business landing pages in 30 seconds with custom colors.
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  Export pure production React + Tailwind code with copy-clipboard.
                </li>
              </ul>
              <button 
                onClick={onLogin}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-3 rounded-xl shadow-md cursor-pointer self-start transition-all mt-4"
              >
                Launch Lead Finder
              </button>
            </div>
            
            <div className="flex-1 bg-slate-950 border border-slate-800 p-4 rounded-2xl w-full hidden md:block">
              <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono border-b border-slate-800 pb-2 mb-3">
                <span>⚡ SCAN RESULT: BOSTON CAFE CHIPS</span>
                <span className="text-rose-400">● NO WEBSITE</span>
              </div>
              <div className="flex flex-col gap-2">
                <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 flex flex-col gap-1">
                  <span className="text-xs font-bold text-slate-100">Copley Artisanal Tea</span>
                  <span className="text-[9px] text-slate-500">240 Boylston St, Boston, MA</span>
                  <div className="flex gap-1.5 mt-2">
                    <span className="text-[9px] bg-rose-500/15 text-rose-300 font-bold px-2 py-0.5 rounded uppercase">Score: 92% Outreach</span>
                    <span className="text-[9px] bg-indigo-500/15 text-indigo-300 font-bold px-2 py-0.5 rounded uppercase">Rating: 3.4 ★</span>
                  </div>
                </div>
                <div className="bg-slate-900 p-3 rounded-lg border border-slate-800/50 flex flex-col gap-1 opacity-50">
                  <span className="text-xs font-bold text-slate-300">Tremont Cafe Bakers</span>
                  <span className="text-[9px] text-slate-500">Tremont St, Boston</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 bg-slate-50 border-t border-slate-100">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <div className="max-w-xl mx-auto flex flex-col items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">3-Step Process</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              From lead scan to live client website
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mt-16 relative">
            {/* Connecting dotted line for styling */}
            <div className="hidden md:block absolute top-12 left-1/4 right-1/4 h-[1px] border-t-2 border-dashed border-slate-200 z-0"></div>

            <div className="flex flex-col items-center relative z-10">
              <div className="w-12 h-12 rounded-full bg-indigo-600 text-white font-extrabold text-base flex items-center justify-center shadow-md">
                1
              </div>
              <h3 className="font-bold text-slate-800 text-sm mt-5">Describe Your Idea</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed font-semibold max-w-xs">
                Type what kind of business or aesthetic style you want, or scan coordinates using map indicators.
              </p>
            </div>

            <div className="flex flex-col items-center relative z-10">
              <div className="w-12 h-12 rounded-full bg-indigo-600 text-white font-extrabold text-base flex items-center justify-center shadow-md">
                2
              </div>
              <h3 className="font-bold text-slate-800 text-sm mt-5">AI Builds It</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed font-semibold max-w-xs">
                Corvane instantly outputs fully styled layouts, matching color presets, high-end copy, and asset grids.
              </p>
            </div>

            <div className="flex flex-col items-center relative z-10">
              <div className="w-12 h-12 rounded-full bg-indigo-600 text-white font-extrabold text-base flex items-center justify-center shadow-md">
                3
              </div>
              <h3 className="font-bold text-slate-800 text-sm mt-5">Publish Instantly</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed font-semibold max-w-xs">
                Map custom subdomains with one tap, or copy the pure React structure straight to build your production projects.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-xl mx-auto flex flex-col items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Flexible Rates</span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Simple pricing that scales with you
            </h2>
            
            {/* Monthly/Annual Toggle Switch */}
            <div className="flex items-center gap-3 mt-4 bg-slate-50 border border-slate-200/60 p-1 rounded-full">
              <button 
                type="button"
                onClick={() => setIsAnnual(false)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${!isAnnual ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
              >
                Monthly
              </button>
              <button 
                type="button"
                onClick={() => setIsAnnual(true)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${isAnnual ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
              >
                Annual
                <span className="bg-emerald-500 text-white text-[8px] font-extrabold px-1.5 py-0.5 rounded-full">
                  Save 20%
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-16 max-w-6xl mx-auto">
            {/* Plan 1: Rookie */}
            <div className="p-6 rounded-3xl border border-slate-200 flex flex-col justify-between bg-white hover:border-slate-300 transition-all duration-300">
              <div>
                <span className="text-xs font-extrabold text-slate-400 uppercase tracking-widest block">Rookie</span>
                <div className="flex items-baseline gap-1 mt-3">
                  <span className="text-3xl font-extrabold text-slate-950">Free</span>
                </div>
                <p className="text-[11px] text-slate-400 font-semibold leading-relaxed mt-4">
                  For individual testing. Try designing basic landing cards without database storage.
                </p>
                
                <ul className="flex flex-col gap-3 text-xs text-slate-500 font-medium mt-6 border-t border-slate-50 pt-6">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    3 draft uses per day
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    3 local radar leads
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    Basic color presets
                  </li>
                </ul>
              </div>
              <button 
                onClick={() => handleOpenLoginModal('signup')}
                className="w-full mt-8 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold py-2.5 rounded-xl text-xs cursor-pointer transition-all"
              >
                Get Started Free
              </button>
            </div>

            {/* Plan 2: Core */}
            <div className="p-6 rounded-3xl border border-slate-200 flex flex-col justify-between bg-white hover:border-slate-300 transition-all duration-300">
              <div>
                <span className="text-xs font-extrabold text-slate-400 uppercase tracking-widest block">Core</span>
                <div className="flex items-baseline gap-1 mt-3">
                  <span className="text-3xl font-extrabold text-slate-950">€{isAnnual ? "12" : "15"}</span>
                  <span className="text-xs text-slate-400 font-medium">/mo</span>
                </div>
                <p className="text-[11px] text-slate-400 font-semibold leading-relaxed mt-4">
                  Essential starting agency tools. Supports daily outreach logs and invoice tracking.
                </p>
                
                <ul className="flex flex-col gap-3 text-xs text-slate-500 font-medium mt-6 border-t border-slate-50 pt-6">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    15 draft uses per day
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    5 local leads/scan
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    Professional copy editor
                  </li>
                </ul>
              </div>
              <button 
                onClick={() => handleOpenLoginModal('signup')}
                className="w-full mt-8 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold py-2.5 rounded-xl text-xs cursor-pointer transition-all"
              >
                Choose Core
              </button>
            </div>

            {/* Plan 3: Plus (HIGHLIGHTED / RECOMMENDED) */}
            <div className="p-6 rounded-3xl border border-indigo-500/80 ring-2 ring-indigo-500/10 flex flex-col justify-between bg-gradient-to-b from-indigo-50/5 to-indigo-50/20 shadow-md relative scale-105">
              <span className="absolute top-3 right-3 bg-indigo-600 text-white text-[8px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                Popular
              </span>
              <div>
                <span className="text-xs font-extrabold text-indigo-600 uppercase tracking-widest block">Plus</span>
                <div className="flex items-baseline gap-1 mt-3">
                  <span className="text-3xl font-extrabold text-indigo-950">€{isAnnual ? "20" : "25"}</span>
                  <span className="text-xs text-slate-400 font-medium">/mo</span>
                </div>
                <p className="text-[11px] text-slate-500 font-semibold leading-relaxed mt-4">
                  Unlocks deeper database credits, responsive layouts, and full custom domain domains.
                </p>
                
                <ul className="flex flex-col gap-3 text-xs text-slate-600 font-bold mt-6 border-t border-indigo-100 pt-6">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                    50 draft uses per day
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                    10 local leads/scan
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                    Full custom domain mapping
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                    React Code Export Engine
                  </li>
                </ul>
              </div>
              <button 
                onClick={() => handleOpenLoginModal('signup')}
                className="w-full mt-8 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer transition-all shadow-sm shadow-indigo-100"
              >
                Choose Plus Plan
              </button>
            </div>

            {/* Plan 4: Ultimate */}
            <div className="p-6 rounded-3xl border border-slate-200 flex flex-col justify-between bg-white hover:border-slate-300 transition-all duration-300">
              <div>
                <span className="text-xs font-extrabold text-slate-400 uppercase tracking-widest block">Ultimate</span>
                <div className="flex items-baseline gap-1 mt-3">
                  <span className="text-3xl font-extrabold text-slate-950">€{isAnnual ? "48" : "60"}</span>
                  <span className="text-xs text-slate-400 font-medium">/mo</span>
                </div>
                <p className="text-[11px] text-slate-400 font-semibold leading-relaxed mt-4">
                  Serious agency growth. Complete local lead databases with priority real-time AI assistant companion!
                </p>
                
                <ul className="flex flex-col gap-3 text-xs text-slate-500 font-medium mt-6 border-t border-slate-50 pt-6">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    150 draft uses per day
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    Unlimited radar searches
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    Real-time AI Canvas Companion
                  </li>
                </ul>
              </div>
              <button 
                onClick={() => handleOpenLoginModal('signup')}
                className="w-full mt-8 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer transition-all"
              >
                Activate Ultimate
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Carousel Section */}
      <section id="testimonials" className="py-20 bg-slate-50 border-t border-slate-150 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-xl mx-auto flex flex-col items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Client Reviews</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Lauded by high-performing digital makers
            </h2>
          </div>

          {/* Scrolling Marquee Testimonial Cards */}
          <div className="relative mt-16 overflow-x-auto flex gap-6 pb-6 select-none scrollbar-thin max-w-5xl mx-auto">
            {testimonials.map((test, idx) => (
              <div 
                key={idx}
                className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm min-w-[280px] sm:min-w-[320px] flex-shrink-0 flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex gap-1 mb-3">
                    {[...Array(test.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 italic leading-relaxed">
                    "{test.quote}"
                  </p>
                </div>
                <div className="flex items-center gap-3 border-t border-slate-50 pt-4">
                  <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                    {test.avatar}
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-slate-800">{test.name}</h4>
                    <p className="text-[10px] text-slate-400 font-semibold">{test.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final Call to Action Section */}
      <section className="py-20 md:py-28 bg-gradient-to-tr from-violet-600 to-indigo-700 text-white text-center relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-white/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-indigo-500/10 rounded-full blur-2xl"></div>

        <div className="max-w-3xl mx-auto px-6 relative z-10 flex flex-col items-center gap-6">
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight font-display">
            Start building for free
          </h2>
          <p className="text-sm sm:text-base text-indigo-100 leading-relaxed max-w-xl font-medium">
            Join thousands of independent designers mapping and launching local SaaS assets in seconds. No credit card required.
          </p>
          <button 
            onClick={() => handleOpenLoginModal('signup')}
            className="bg-white hover:bg-slate-50 text-indigo-600 font-extrabold text-sm sm:text-base px-8 py-4 rounded-full shadow-lg shadow-indigo-950/20 cursor-pointer transition-transform hover:scale-[1.02]"
          >
            Get Started Instantly
          </button>
          <span className="text-[10px] text-indigo-200/80 font-semibold tracking-wider uppercase block">
            Instant Setup • Free Tier Preloaded
          </span>
        </div>
      </section>

      {/* Multi-column Footer */}
      <footer className="bg-slate-900 text-slate-400 py-16 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-5 gap-10">
          <div className="md:col-span-2 flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-extrabold text-lg text-white">Corvane</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold max-w-xs">
              Autonomous styling, visual component generation, and coordinate local prospect scraping. Configured in Portland and Amsterdam.
            </p>
            <span className="text-[10px] text-slate-500 font-semibold mt-4">
              © 2026 Corvane Ventures Inc. All rights reserved.
            </span>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Product</h4>
            <div className="flex flex-col gap-2.5 text-xs">
              <a href="#features" className="hover:text-white transition-colors">Visual Canvas</a>
              <a href="#features" className="hover:text-white transition-colors">Lead Finder Radar</a>
              <a href="#pricing" className="hover:text-white transition-colors">Pricing Matrix</a>
              <a href="#how-it-works" className="hover:text-white transition-colors">Component Export</a>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Resources</h4>
            <div className="flex flex-col gap-2.5 text-xs">
              <span className="hover:text-white transition-colors cursor-pointer" onClick={() => handleOpenLoginModal('login')}>Academy Files</span>
              <span className="hover:text-white transition-colors cursor-pointer" onClick={() => handleOpenLoginModal('login')}>Visual Preset Guides</span>
              <span className="hover:text-white transition-colors cursor-pointer" onClick={() => handleOpenLoginModal('login')}>Agency Retainers</span>
              <span className="hover:text-white transition-colors cursor-pointer" onClick={() => handleOpenLoginModal('login')}>Community</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Legal & Portal</h4>
            <div className="flex flex-col gap-2.5 text-xs">
              <span className="hover:text-white transition-colors cursor-pointer">Privacy Charter</span>
              <span className="hover:text-white transition-colors cursor-pointer">Terms of Service</span>
              <button 
                type="button"
                onClick={() => {
                  window.history.pushState({}, "", "/admin");
                  window.dispatchEvent(new Event("popstate"));
                }}
                className="text-left text-slate-500 hover:text-slate-300 text-[11px] font-medium transition-colors cursor-pointer mt-1"
              >
                <span>Admin Access</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* AUTH LOGIN / SIGNUP MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm font-sans"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              transition={{ type: "spring", duration: 0.45, bounce: 0.15 }}
              className={`relative w-full max-w-md rounded-3xl p-6 md:p-8 shadow-2xl transition-colors duration-300 ${
                showGoogleSelector ? "bg-[#121212] border border-slate-800 text-white" : "bg-white border border-slate-100 text-slate-900"
              }`}
            >
            
            {/* Close Button */}
            <button 
              onClick={() => {
                setIsModalOpen(false);
                setShowGoogleSelector(false);
              }}
              className={`absolute top-4 right-4 w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                showGoogleSelector 
                  ? "bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white" 
                  : "bg-slate-50 border-slate-100 text-slate-400 hover:text-slate-600"
              }`}
            >
              ✕
            </button>

            {/* Logo and Headings */}
            {!showGoogleSelector && (
              <div className="flex flex-col items-center text-center gap-1.5 mb-6">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-indigo-100">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-display font-extrabold text-xl text-slate-900 mt-2">
                  {modalTab === 'login' ? "Welcome back to Corvane" : "Create your Corvane account"}
                </h3>
                <p className="text-xs text-slate-400 font-semibold max-w-xs">
                  {modalTab === 'login' 
                    ? "Access your dashboard, saved drafts, and local lead radars." 
                    : "Start designing visually, copying premium React templates, and finding clients."}
                </p>
              </div>
            )}

            {/* Error Message */}
            {loginError && (
              <div className={`text-xs font-bold p-3.5 rounded-2xl mb-4 text-center leading-relaxed ${
                showGoogleSelector 
                  ? "bg-rose-950/40 border border-rose-800/50 text-rose-300" 
                  : "bg-rose-50 border border-rose-100 text-rose-700"
              }`}>
                ⚠️ {loginError}
              </div>
            )}

            {/* Tabs inside modal */}
            {showGoogleSelector ? (
              <div className="flex flex-col gap-4 animate-in fade-in duration-200">
                {/* Google Brand Header */}
                <div className="flex items-center gap-2 mb-1">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span className="text-sm font-medium text-slate-300">Accedi con Google / Sign in with Google</span>
                </div>

                {/* Scegli un account Header */}
                <div className="mb-2">
                  <h2 className="text-xl font-normal text-white tracking-tight">Scegli un account / Choose an account</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Continua su <span className="text-blue-400 font-medium hover:underline cursor-pointer">Corvane Studio</span>
                  </p>
                </div>

                <div className="p-3 bg-blue-950/40 border border-blue-800/50 rounded-xl text-[11px] text-blue-200 leading-relaxed">
                  💡 <span className="font-semibold">Live Google OAuth 2.0:</span> If <code className="bg-blue-900/60 px-1 py-0.5 rounded text-blue-300">GOOGLE_CLIENT_ID</code> is set in environment secrets, clicking Google opens a real Google OAuth popup. In demo preview mode, pick any account below to sign in instantly.
                </div>

                {isGoogleSubmitting ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-3">
                    <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-xs text-slate-400 font-medium">Verifica credenziali Google...</span>
                  </div>
                ) : (
                  <>
                    {/* Accounts List styled exact like reference screenshot */}
                    <div className="flex flex-col border-y border-slate-800 divide-y divide-slate-800/80 my-1 max-h-[260px] overflow-y-auto pr-1">
                      
                      {/* Andrija Gasic */}
                      <button
                        type="button"
                        onClick={() => handleGoogleLogin("gasicandrija7@gmail.com", "Andrija Gasic")}
                        className="w-full text-left py-3 px-1 hover:bg-slate-800/50 flex items-center gap-3 transition-colors cursor-pointer group"
                      >
                        <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-semibold shrink-0">
                          A
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-slate-100 group-hover:text-blue-400 transition-colors truncate">Andrija Gasic</span>
                          <span className="text-xs text-slate-400 truncate">gasicandrija7@gmail.com</span>
                        </div>
                      </button>

                      {/* starzboyy */}
                      <button
                        type="button"
                        onClick={() => handleGoogleLogin("stxrzzboy@gmail.com", "starzboyy")}
                        className="w-full text-left py-3 px-1 hover:bg-slate-800/50 flex items-center gap-3 transition-colors cursor-pointer group"
                      >
                        <div className="w-9 h-9 rounded-full bg-amber-800 flex items-center justify-center text-white text-sm font-semibold shrink-0">
                          S
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-slate-100 group-hover:text-blue-400 transition-colors truncate">starzboyy</span>
                          <span className="text-xs text-slate-400 truncate">stxrzzboy@gmail.com</span>
                        </div>
                      </button>

                      {/* xvndry */}
                      <button
                        type="button"
                        onClick={() => handleGoogleLogin("xxvndry@gmail.com", "xvndry")}
                        className="w-full text-left py-3 px-1 hover:bg-slate-800/50 flex items-center gap-3 transition-colors cursor-pointer group"
                      >
                        <div className="w-9 h-9 rounded-full bg-orange-600 flex items-center justify-center text-white text-sm font-semibold shrink-0">
                          X
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-slate-100 group-hover:text-blue-400 transition-colors truncate">xvndry</span>
                          <span className="text-xs text-slate-400 truncate">xxvndry@gmail.com</span>
                        </div>
                      </button>

                      {/* Lamine Yamal */}
                      <button
                        type="button"
                        onClick={() => handleGoogleLogin("ilverolamineyamal@gmail.com", "Lamine Yamal")}
                        className="w-full text-left py-3 px-1 hover:bg-slate-800/50 flex items-center gap-3 transition-colors cursor-pointer group"
                      >
                        <div className="w-9 h-9 rounded-full bg-rose-700 flex items-center justify-center text-white text-sm font-semibold shrink-0">
                          L
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-slate-100 group-hover:text-blue-400 transition-colors truncate">Lamine Yamal</span>
                          <span className="text-xs text-slate-400 truncate">ilverolamineyamal@gmail.com</span>
                        </div>
                      </button>

                    </div>

                    {/* Custom Email Input */}
                    <div className="flex flex-col gap-2 mt-2">
                      <span className="text-xs font-medium text-slate-400">Utilizza un altro account / Use another account:</span>
                      <div className="flex gap-2">
                        <input
                          type="email"
                          value={customGoogleEmail}
                          onChange={(e) => setCustomGoogleEmail(e.target.value)}
                          placeholder="email@gmail.com"
                          className="flex-1 bg-[#1e1e1e] border border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                        />
                        <button
                          type="button"
                          disabled={!customGoogleEmail.trim().includes("@")}
                          onClick={() => handleGoogleLogin(customGoogleEmail, customGoogleEmail.split("@")[0])}
                          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-medium text-xs px-3.5 py-2 rounded-lg transition-colors cursor-pointer shrink-0"
                        >
                          Accedi
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => { setShowGoogleSelector(false); setLoginError(""); }}
                      className="text-left text-xs font-medium text-slate-400 hover:text-white mt-2 cursor-pointer transition-colors"
                    >
                      ← Torna al login via email
                    </button>
                  </>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 bg-slate-50 border border-slate-100 p-1 rounded-2xl mb-5 relative overflow-hidden">
                  <button
                    type="button"
                    onClick={() => { setModalTab('login'); setLoginError(""); }}
                    className={`py-2 rounded-xl text-xs font-extrabold relative cursor-pointer z-10 transition-colors duration-200 ${modalTab === 'login' ? "text-indigo-600" : "text-slate-400 hover:text-slate-600"}`}
                  >
                    {modalTab === 'login' && (
                      <motion.div 
                        layoutId="activeModalTabBackground"
                        className="absolute inset-0 bg-white rounded-xl shadow-sm border border-slate-100 -z-10"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => { setModalTab('signup'); setLoginError(""); }}
                    className={`py-2 rounded-xl text-xs font-extrabold relative cursor-pointer z-10 transition-colors duration-200 ${modalTab === 'signup' ? "text-indigo-600" : "text-slate-400 hover:text-slate-600"}`}
                  >
                    {modalTab === 'signup' && (
                      <motion.div 
                        layoutId="activeModalTabBackground"
                        className="absolute inset-0 bg-white rounded-xl shadow-sm border border-slate-100 -z-10"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                    Sign Up
                  </button>
                </div>

                {/* Google Sign In Button */}
                <button
                  type="button"
                  onClick={handleGoogleClick}
                  className="w-full mb-4 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs sm:text-sm py-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2.5 shadow-sm active:scale-98"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                  </svg>
                  <span className="font-semibold text-slate-700">Continue with Google</span>
                </button>

                <div className="flex items-center gap-2.5 text-slate-300 my-4">
                  <div className="h-[1px] bg-slate-150 flex-1"></div>
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">or email login</span>
                  <div className="h-[1px] bg-slate-150 flex-1"></div>
                </div>

                {/* Input fields */}
                <form onSubmit={handleModalSubmit} className="flex flex-col gap-4 w-full">
                  <AnimatePresence mode="popLayout">
                    {modalTab === 'signup' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, y: -10 }}
                        animate={{ opacity: 1, height: "auto", y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="pb-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Username</label>
                          <input
                            type="text"
                            required
                            value={loginUsername}
                            onChange={(e) => setLoginUsername(e.target.value)}
                            placeholder="e.g. agency_creator"
                            className="w-full bg-slate-50 border border-slate-200/80 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 placeholder:text-slate-400"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="e.g. hello@example.com"
                      className="w-full bg-slate-50 border border-slate-200/80 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Password</label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border border-slate-200/80 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 placeholder:text-slate-400"
                    />
                  </div>

                  {/* Action button */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-gradient-to-r from-violet-600 to-indigo-500 hover:opacity-95 text-white font-bold text-xs sm:text-sm py-3 rounded-xl shadow-md shadow-indigo-100 transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 mt-2"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        Authenticating...
                      </>
                    ) : modalTab === 'login' ? (
                      "Access Corvane Workspace"
                    ) : (
                      "Create Agency Workspace"
                    )}
                  </button>

                  <div className="flex flex-col gap-1.5 text-center text-[10px] text-slate-400 font-semibold mt-1">
                    <div>
                      {modalTab === 'login' ? (
                        <span>
                          New to the platform?{" "}
                          <button type="button" onClick={() => setModalTab('signup')} className="text-indigo-600 hover:underline font-bold">Create Account</button>
                        </span>
                      ) : (
                        <span>
                          Already have an account?{" "}
                          <button type="button" onClick={() => setModalTab('login')} className="text-indigo-600 hover:underline font-bold">Sign In</button>
                        </span>
                      )}
                    </div>
                    <div>
                      <button 
                        type="button" 
                        onClick={() => {
                          setModalTab('login');
                          setLoginEmail("guest@example.com");
                          setLoginPassword("password123");
                          setLoginError("");
                        }}
                        className="text-slate-500 hover:text-indigo-600 font-bold bg-slate-50 hover:bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                      >
                        ⚡ Quick Demo Login (guest@example.com)
                      </button>
                    </div>
                  </div>
                </form>
              </>
            )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
