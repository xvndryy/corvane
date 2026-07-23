import React, { useState, useEffect, useRef } from "react";
import { 
  Plus, 
  Paperclip, 
  Send, 
  Sparkles, 
  Folder, 
  Eye, 
  Trash2, 
  Search, 
  ArrowRight, 
  TrendingUp, 
  Check, 
  Mail, 
  Phone, 
  DollarSign, 
  ArrowUpRight, 
  GraduationCap, 
  ChevronRight, 
  FileText,
  Clock,
  Laptop,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  MessageSquare,
  Lock,
  Compass,
  MapPin,
  Star,
  Layers,
  Sparkle,
  Copy,
  Users,
  ShieldAlert,
  Zap,
  BarChart3,
  KeyRound,
  Paintbrush,
  CreditCard,
  Monitor,
  Smartphone,
  Tablet,
  ExternalLink,
  Globe,
  X,
  Code,
  Share2,
  Mic,
  Image
} from "lucide-react";
import { Project } from "../types";
import { SidebarTab } from "./Sidebar";
import { WebBuilder } from "./WebBuilder";
import { LeadFinder, LeadItem } from "./LeadFinder";
import { APIProvider, Map, AdvancedMarker, Pin } from "@vis.gl/react-google-maps";
import { motion, AnimatePresence } from "motion/react";
import SettingsPage from "./SettingsPage";
import Finance from "./Finance";
import { 
  getCityCoordinates, 
  getMockAddresses, 
  getMockPhones, 
  INITIAL_INVOICES, 
  GENERATION_STEPS 
} from "../data/mockData";

interface MainContentProps {
  activeTab: SidebarTab;
  onTabChange?: (tab: SidebarTab) => void;
  onSelectProject: (proj: Project | null) => void;
  selectedProject?: Project | null;
  projects: Project[];
  onDeleteProject: (id: string) => void;
  onAddProject: (newProj: Project) => void;
  plan: 'rookie' | 'core' | 'plus' | 'ultimate';
  setPlan: (p: 'rookie' | 'core' | 'plus' | 'ultimate') => void;
  usesUsedToday: number;
  maxUses: number;
  incrementUses: (amount?: number) => boolean;
  googleMapsKey: string;
  setGoogleMapsKey: (k: string) => void;
  placesApiKey?: string;
  setPlacesApiKey?: (k: string) => void;
  initialPrompt?: string;
  clearInitialPrompt?: () => void;
  receivingMethod: { type: 'bank' | 'paypal'; details: string };
  setReceivingMethod: (m: { type: 'bank' | 'paypal'; details: string }) => void;
}

interface Lead {
  id: string;
  name: string;
  formattedAddress: string;
  phone: string;
  email: string;
  score: string;
  recommendation: string;
  lat: number;
  lng: number;
  rating: number;
}

export default function MainContent({ 
  activeTab, 
  onTabChange,
  onSelectProject, 
  selectedProject,
  projects, 
  onDeleteProject, 
  onAddProject,
  plan,
  setPlan,
  usesUsedToday,
  maxUses,
  incrementUses,
  googleMapsKey,
  setGoogleMapsKey,
  placesApiKey,
  setPlacesApiKey,
  initialPrompt,
  clearInitialPrompt,
  receivingMethod,
  setReceivingMethod
}: MainContentProps) {
  const [prompt, setPrompt] = useState("");

  // Pre-load initial prompt if provided from landing page
  useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
      if (clearInitialPrompt) {
        clearInitialPrompt();
      }
    }
  }, [initialPrompt, clearInitialPrompt]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [toggleTab, setToggleTab] = useState<'all' | 'recent'>('all');
  const [mainToast, setMainToast] = useState<string | null>(null);

  // Leads finder states
  const [leadNiche, setLeadNiche] = useState("Artisanal Cafes");
  const [leadCity, setLeadCity] = useState("Boston");
  const [targetStars, setTargetStars] = useState<"all" | "low" | "medium">("all");
  const [isScanningLeads, setIsScanningLeads] = useState(false);
  const [scannedLeads, setScannedLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [generatedPitch, setGeneratedPitch] = useState<{ subject: string; body: string } | null>(null);
  const [isGeneratingPitch, setIsGeneratingPitch] = useState(false);
  const [pitchCopied, setPitchCopied] = useState(false);

  // Invoicing & Email pitch creator state
  const [invoiceClient, setInvoiceClient] = useState("");
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [businessType, setBusinessType] = useState("Veterinary Clinic");
  const [approachType, setApproachType] = useState("Security & SSL Audit");
  const [financeEmailDraft, setFinanceEmailDraft] = useState<{ subject: string; body: string } | null>(null);
  const [isGeneratingInvoiceEmail, setIsGeneratingInvoiceEmail] = useState(false);
  const [emailDraftCopied, setEmailDraftCopied] = useState(false);

  interface Invoice {
    id: string;
    client: string;
    date: string;
    amount: number;
    status: string;
    payoutType?: string;
    payoutDetails?: string;
  }

  const [invoices, setInvoices] = useState<Invoice[]>([
    { id: "inv-1", client: "Sora Kyoto Stay", date: "2026-06-28", amount: 1800, status: "paid" },
    { id: "inv-2", client: "Lumina Co", date: "2026-06-15", amount: 2400, status: "paid" },
    { id: "inv-3", client: "Kalon Ceramics", date: "2026-07-01", amount: 1200, status: "pending" }
  ]);

  // Stripe Payment Simulator States
  const [activePayInvoice, setActivePayInvoice] = useState<Invoice | null>(null);
  const [activeLesson, setActiveLesson] = useState<{
    title: string;
    subtitle: string;
    content: string;
    keyTakeaways: string[];
  } | null>(null);
  const [checkoutCard, setCheckoutCard] = useState("");
  const [checkoutExpiry, setCheckoutExpiry] = useState("");
  const [checkoutCvv, setCheckoutCvv] = useState("");
  const [checkoutName, setCheckoutName] = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [funnelStageHover, setFunnelStageHover] = useState<string | null>(null);

  // Settings sub-tab state
  const [settingsPanel, setSettingsPanel] = useState<'profile' | 'plans' | 'usage' | 'api'>('plans');

  // Media attachment state
  const [attachedMedia, setAttachedMedia] = useState<{ name: string; url: string; type: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<any>(null);

  // Microphone recording state
  const [isListening, setIsListening] = useState(false);

  // Interactive Creation Wizard answers during website creation loading screen
  const [quizAnswers, setQuizAnswers] = useState<{
    audience: 'walkins' | 'b2b' | 'luxury' | 'youth';
    vibe: 'minimal' | 'dark' | 'warm' | 'energetic' | 'corporate';
    cta: string;
    tone: string;
    features: string[];
  }>({
    audience: 'walkins',
    vibe: 'minimal',
    cta: 'Book Appointment',
    tone: 'Executive & Trustworthy',
    features: ['Testimonials & Reviews', 'Service Pricing Grid', 'Interactive Map']
  });

  // Toggle Speech Recognition for microphone button
  const toggleMicRecording = () => {
    if (isListening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        let basePrompt = prompt;

        recognition.onstart = () => setIsListening(true);
        recognition.onresult = (event: any) => {
          let currentTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            currentTranscript += event.results[i][0].transcript;
          }
          if (currentTranscript) {
            setPrompt(basePrompt ? `${basePrompt} ${currentTranscript}` : currentTranscript);
          }
        };
        recognition.onerror = (err: any) => {
          console.error("Speech recognition error:", err);
          setIsListening(false);
        };
        recognition.onend = () => setIsListening(false);

        recognition.start();
      } catch (err) {
        console.error("Speech recognition start failed:", err);
        setIsListening(false);
      }
    } else {
      // Fallback in iFrame sandbox environments
      setIsListening(true);
      setTimeout(() => {
        setPrompt((prev) => 
          prev 
            ? `${prev} with modern artisanal layout, online table booking, and elegant dark luxury theme` 
            : "Modern artisanal website with custom online booking and elegant dark luxury theme"
        );
        setIsListening(false);
      }, 1800);
    }
  };

  // AI Studio Preview Section state
  const [previewProject, setPreviewProject] = useState<Project | null>(null);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewTab, setPreviewTab] = useState<'visual' | 'schema'>('visual');
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [previewPublishUrl, setPreviewPublishUrl] = useState<string | null>(null);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const generationSteps = GENERATION_STEPS;

  // Map state
  const [centerCoord, setCenterCoord] = useState({ lat: 42.3601, lng: -71.0589 }); // Boston Default
  const [showPromptWarning, setShowPromptWarning] = useState(false);
  const hasValidMapKey = Boolean(googleMapsKey) && googleMapsKey.trim().length > 10;

  // Real-time step animator for generator
  useEffect(() => {
    let interval: any;
    if (isGenerating) {
      interval = setInterval(() => {
        setGenerationStep(prev => (prev < generationSteps.length - 1 ? prev + 1 : prev));
      }, 1200);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Modal Escape key listener for keyboard accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showPromptWarning) setShowPromptWarning(false);
        if (activePayInvoice) setActivePayInvoice(null);
        if (activeLesson) setActiveLesson(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showPromptWarning, activePayInvoice, activeLesson]);

  // Lead finder scanning
  const handleScanLeads = async () => {
    // Check usage limits
    if (!incrementUses(1)) return;

    setIsScanningLeads(true);
    setSelectedLead(null);
    setGeneratedPitch(null);

    try {
      const coords = await getCityCoordinates(leadCity);
      setCenterCoord(coords);

      const addresses = getMockAddresses(leadCity);
      const phones = getMockPhones(leadCity);

      // Dynamic mock list matching selected Niche/City
      setTimeout(() => {
        const mockPool: Lead[] = [
          { 
            id: "lead-1", 
            name: `The Blue Bean Espresso`, 
            formattedAddress: addresses[0], 
            phone: phones[0], 
            email: "hello@bluebeancafe.com", 
            score: "Outdated design (2018)", 
            recommendation: "Needs mobile responsive layout", 
            lat: coords.lat - 0.0081, 
            lng: coords.lng - 0.0131, 
            rating: 3.4 
          },
          { 
            id: "lead-2", 
            name: `Beacon Hill Botanicals`, 
            formattedAddress: addresses[1], 
            phone: phones[1], 
            email: "info@beaconhillbotanicals.com", 
            score: "No SSL Secure Lock", 
            recommendation: "Secure Shopify/React landing page", 
            lat: coords.lat + 0.0021, 
            lng: coords.lng - 0.0111, 
            rating: 4.1 
          },
          { 
            id: "lead-3", 
            name: `Verdant Bites Bistro`, 
            formattedAddress: addresses[2], 
            phone: phones[2], 
            email: "contact@verdantbites.com", 
            score: "Slow load speed (4.2s)", 
            recommendation: "Static Vite code speedup", 
            lat: coords.lat - 0.0061, 
            lng: coords.lng - 0.0041, 
            rating: 2.8 
          },
          { 
            id: "lead-4", 
            name: `Avenue Dental Care`, 
            formattedAddress: addresses[3], 
            phone: phones[3], 
            email: "info@avenuedental.com", 
            score: "No Google Map Listing Website", 
            recommendation: "Custom portfolio web presence", 
            lat: coords.lat - 0.0091, 
            lng: coords.lng + 0.0111, 
            rating: 3.2 
          },
          { 
            id: "lead-5", 
            name: `West End Wellness Gym`, 
            formattedAddress: addresses[4], 
            phone: phones[4], 
            email: "train@westendwellness.com", 
            score: "Broken reservation form", 
            recommendation: "One-click scheduling calendar", 
            lat: coords.lat + 0.0081, 
            lng: coords.lng + 0.0121, 
            rating: 4.6 
          }
        ];

        // Filter by rating stars
        const filtered = mockPool.filter(lead => {
          if (targetStars === "low") return lead.rating < 3.5;
          if (targetStars === "medium") return lead.rating < 4.5;
          return true;
        });

        // Slice results based on subscription tier limits
        const resultsLimit = plan === 'rookie' ? 3 : plan === 'core' ? 5 : plan === 'plus' ? 10 : 20;
        setScannedLeads(filtered.slice(0, resultsLimit));
        setIsScanningLeads(false);
      }, 1500);
    } catch (err) {
      console.error("Geocoding or scan failed:", err);
      setIsScanningLeads(false);
    }
  };

  // Generate outreach pitch inside Lead Finder
  const handleGeneratePitch = async (lead: Lead) => {
    // Check limit
    if (!incrementUses(1)) return;

    setSelectedLead(lead);
    setIsGeneratingPitch(true);
    setGeneratedPitch(null);

    try {
      const response = await fetch("/api/invoice-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientEmail: lead.email,
          businessType: leadNiche,
          approachType: "Performance & SSL Audit"
        })
      });

      if (!response.ok) throw new Error("Pitch creation failed");
      const data = await response.json();
      setGeneratedPitch({ subject: data.subject, body: data.body });
    } catch (err) {
      console.error(err);
      // Hardcoded high-end client pitch backup
      setGeneratedPitch({
        subject: `Outreach: Digital Concept Proposal for ${lead.name} 🚀`,
        body: `Hi Team,\n\nI was reviewing local ${leadNiche} listings in ${leadCity} and noticed that your website for ${lead.name} is currently flagged as having mobile performance constraints. Our testing indicates page speeds load in about 4.2 seconds, which may be impacting your visitor-to-booking conversions.\n\nI run a custom web development agency. I've sketched a modern, lightning-fast design concept specifically for ${lead.name}. It loads in under 0.8 seconds and is optimized to turn local searchers into scheduled bookings.\n\nWould you be open to a quick 5-minute interactive preview of this concept model?\n\nWarmly,\nCorvane Agency Team`
      });
    } finally {
      setIsGeneratingPitch(false);
    }
  };

  // Time-aware greeting helper
  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "Good morning";
    if (hour >= 12 && hour < 17) return "Good afternoon";
    return "Good evening";
  };

  // Time-ago formatter helper
  const formatTimeAgo = (dateStr?: string) => {
    if (!dateStr) return "Recently";
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDays = Math.floor(diffHr / 24);
    if (diffDays < 30) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };
  const showToast = (msg: string) => {
    setMainToast(msg);
    setTimeout(() => setMainToast(null), 4000);
  };

  // Create real-time Invoice
  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (plan === 'rookie') {
      showToast("Invoicing features require a Core or higher subscription plan. Upgrade in Settings!");
      return;
    }
    if (!invoiceClient || !invoiceAmount) return;

    // Increment credits
    if (!incrementUses(1)) return;

    setInvoices([
      {
        id: `inv-${Date.now()}`,
        client: invoiceClient,
        date: new Date().toISOString().split('T')[0],
        amount: parseFloat(invoiceAmount),
        status: "pending",
        payoutType: receivingMethod.type,
        payoutDetails: receivingMethod.details
      },
      ...invoices
    ]);
    setInvoiceClient("");
    setInvoiceAmount("");
  };

  // Generate Outreach Pitch Email (Finance tab)
  const handleGenerateFinanceEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (plan === 'rookie') {
      showToast("AI Outreach Email generator is locked on Rookie free plan. Upgrade in Settings!");
      return;
    }
    if (!clientEmail || !businessType) return;

    // Check credits
    if (!incrementUses(1)) return;

    setIsGeneratingInvoiceEmail(true);
    setFinanceEmailDraft(null);

    // Locked approach for Core plan
    const finalApproach = plan === 'core' ? "Standard Professional Pitch" : approachType;

    try {
      const response = await fetch("/api/invoice-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientEmail,
          businessType,
          approachType: finalApproach
        })
      });

      if (!response.ok) throw new Error("Failed to generate outreach email");
      const data = await response.json();
      setFinanceEmailDraft({ subject: data.subject, body: data.body });
    } catch (err) {
      console.error(err);
      setFinanceEmailDraft({
        subject: `Bespoke Digital Design Concept for your ${businessType}`,
        body: `Hi there,\n\nI was looking at local ${businessType} options and realized you don't have a modern, high-converting booking portal for client reservations.\n\nI designed a clean, mobile-optimized landing page blueprint suited for your brand. It includes instant scheduled slots and a modern visual vibe.\n\nApproach Category: ${finalApproach}\n\nWould you like to review this prototype live next week?\n\nWarmly,\nCorvane Agency Team`
      });
    } finally {
      setIsGeneratingInvoiceEmail(false);
    }
  };

  // Submit Website Generator prompt
  const handleGenerateWebsite = async (e?: React.FormEvent, skipWarning = false) => {
    if (e) e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    const wordCount = prompt.trim().split(/\s+/).filter(Boolean).length;
    if (wordCount < 30 && !skipWarning) {
      setShowPromptWarning(true);
      return;
    }

    setShowPromptWarning(false);
    setIsGenerating(true);
    setGenerationStep(0);

    // Increment credits
    if (!incrementUses(1)) {
      setIsGenerating(false);
      return;
    }

    let finalPrompt = prompt;
    if (attachedMedia) {
      finalPrompt = `${finalPrompt}\n[Attached Media Asset: ${attachedMedia.name}]`;
    }

    try {
      if (wordCount < 30 && skipWarning) {
        // Expand the prompt via the server
        try {
          const expandRes = await fetch("/api/expand-prompt", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt })
          });
          if (expandRes.ok) {
            const expandData = await expandRes.json();
            if (expandData.expandedPrompt) {
              finalPrompt = expandData.expandedPrompt;
              setPrompt(finalPrompt);
            }
          }
        } catch (err) {
          console.error("Error expanding prompt, using fallback:", err);
          finalPrompt = `${prompt} with a premium, elegant, and modern design, including a highly polished responsive layout, detailed services, custom client reviews, and an interactive contact portal.`;
        }
      }

      const enrichedPrompt = `${finalPrompt}\n\n[Interactive Creation Wizard Parameters: Target Audience: ${quizAnswers.audience}, Palette Vibe: ${quizAnswers.vibe}, CTA Goal: ${quizAnswers.cta}, Tone: ${quizAnswers.tone}, Essential Features: ${quizAnswers.features.join(', ')}]`;

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          prompt: enrichedPrompt,
          wizardAnswers: quizAnswers
        })
      });

      if (!response.ok) throw new Error("Generation request failed");
      const data = await response.json();

      // Custom color scheme overrides based on real-time creation wizard quiz answers
      let customColors = data.colors;
      if (quizAnswers.vibe === 'dark') {
        customColors = {
          primary: "#818CF8",
          secondary: "#1E293B",
          background: "#0F172A",
          text: "#F8FAFC",
          accent: "#F59E0B"
        };
      } else if (quizAnswers.vibe === 'warm') {
        customColors = {
          primary: "#78350F",
          secondary: "#FEF3C7",
          background: "#FAF6F0",
          text: "#271B10",
          accent: "#D97706"
        };
      } else if (quizAnswers.vibe === 'energetic') {
        customColors = {
          primary: "#EA580C",
          secondary: "#FFF7ED",
          background: "#FAFAFC",
          text: "#0F172A",
          accent: "#10B981"
        };
      } else if (quizAnswers.vibe === 'corporate') {
        customColors = {
          primary: "#0284C7",
          secondary: "#F0F9FF",
          background: "#F8FAFC",
          text: "#0F172A",
          accent: "#6366F1"
        };
      }

      let customSections = data.sections || [];
      if (quizAnswers.cta && customSections.length > 0 && customSections[0].primaryButton) {
        customSections[0].primaryButton.label = quizAnswers.cta;
      }
      if (quizAnswers.tone && customSections.length > 0) {
        customSections[0].subtitle = quizAnswers.tone.toUpperCase();
      }
      
      const newProj: Project = {
        id: `proj-${Date.now()}`,
        name: data.name || "Custom Project",
        description: data.description || finalPrompt,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'draft',
        colors: customColors || {
          primary: "#6366F1",
          secondary: "#EEF2FF",
          background: "#FAFAFA",
          text: "#0F172A",
          accent: "#EC4899"
        },
        fonts: data.fonts || {
          heading: "Outfit",
          body: "Inter"
        },
        sections: customSections
      };

      setTimeout(() => {
        onAddProject(newProj);
        onSelectProject(newProj);
        setIsGenerating(false);
        setPrompt("");
        setAttachedMedia(null);
      }, 1000);

    } catch (err) {
      console.error(err);
      setIsGenerating(false);
    }
  };

  const filteredProjects = toggleTab === 'recent' 
    ? [...projects].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 2)
    : projects;

  return (
    <main className="flex-1 bg-gradient-to-b from-white via-[#F8FAFC] to-[#F1F5F9] min-h-screen p-4 md:p-6 lg:p-8 overflow-y-auto select-none font-sans relative">
      {/* Immersive Full-Screen AI Loading Screen with Interactive Co-Pilot Quiz */}
      {isGenerating && (
        <div className="fixed inset-0 z-[99999] bg-slate-950/95 backdrop-blur-2xl flex flex-col items-center justify-center text-center p-6 overflow-y-auto">
          <div className="max-w-xl w-full flex flex-col items-center gap-6 my-auto">
            <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center relative shadow-2xl shadow-indigo-500/20">
              <Sparkles className="w-8 h-8 text-indigo-400 animate-pulse" />
              <div className="absolute -inset-1 rounded-3xl border border-indigo-500/40 border-t-transparent animate-spin pointer-events-none"></div>
            </div>

            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full">
                ✨ Gemini Generation Active
              </span>
              <h2 className="font-display font-extrabold text-2xl md:text-3xl text-white tracking-tight mt-3">
                Architecting Digital Canvas
              </h2>
              <p className="text-slate-400 text-xs font-medium mt-1">
                {generationSteps[generationStep]}
              </p>
            </div>

            {/* Progress Bar */}
            <div className="w-full max-w-sm bg-slate-800/80 h-2 rounded-full overflow-hidden border border-slate-700/50">
              <div 
                className="bg-gradient-to-r from-violet-500 via-indigo-500 to-amber-400 h-full rounded-full transition-all duration-700"
                style={{ width: `${((generationStep + 1) / generationSteps.length) * 100}%` }}
              ></div>
            </div>

            {/* Interactive Questions Container */}
            <div className="w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-5 md:p-6 shadow-2xl flex flex-col gap-4 text-left">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-extrabold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 animate-bounce" />
                  Real-time Creation Wizard:
                </span>
                <span className="text-[10px] text-indigo-300 font-extrabold bg-indigo-900/60 border border-indigo-700/50 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  Live Feed to Gemini
                </span>
              </div>

              {/* Question 1: Target Audience */}
              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-bold text-slate-300">
                  1. What is the primary target audience?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'walkins', label: '🚶 Walk-In Local Customers' },
                    { key: 'b2b', label: '💼 High-End B2B Clients' },
                    { key: 'luxury', label: '💎 Luxury & Premium Buyers' },
                    { key: 'youth', label: '🚀 Tech-Savvy & Youth' }
                  ].map(aud => (
                    <button
                      key={aud.key}
                      type="button"
                      onClick={() => setQuizAnswers(prev => ({ ...prev, audience: aud.key as any }))}
                      className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer text-left ${
                        quizAnswers.audience === aud.key 
                          ? 'bg-indigo-600/30 border-indigo-500 text-white shadow-md shadow-indigo-500/10' 
                          : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {aud.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question 2: Visual Theme / Color Vibe */}
              <div className="flex flex-col gap-2 pt-1">
                <label className="text-[11px] font-bold text-slate-300">
                  2. Select preferred color palette & vibe:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'minimal', label: '🎨 Clean Minimalist', desc: 'Off-white & indigo' },
                    { key: 'dark', label: '🌙 Dark Luxury', desc: 'Obsidian dark & gold' },
                    { key: 'warm', label: '🌿 Warm Terracotta', desc: 'Beige & warm earth' },
                    { key: 'energetic', label: '⚡ Bold Energetic', desc: 'Vibrant orange & emerald' },
                    { key: 'corporate', label: '💎 Corporate Trust', desc: 'Deep navy & cyan' }
                  ].map(item => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setQuizAnswers(prev => ({ ...prev, vibe: item.key as any }))}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                        quizAnswers.vibe === item.key 
                          ? 'bg-indigo-600/30 border-indigo-500 text-white shadow-md shadow-indigo-500/10' 
                          : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-xs font-bold">{item.label}</div>
                      <div className="text-[10px] text-slate-400 font-medium">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Question 3: Primary Call to Action Goal */}
              <div className="flex flex-col gap-2 pt-1">
                <label className="text-[11px] font-bold text-slate-300">
                  3. Primary Call-To-Action button goal:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    'Book Appointment',
                    'Direct Online Order',
                    'Request Free Quote',
                    'Start Free Trial'
                  ].map(ctaLabel => (
                    <button
                      key={ctaLabel}
                      type="button"
                      onClick={() => setQuizAnswers(prev => ({ ...prev, cta: ctaLabel }))}
                      className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center ${
                        quizAnswers.cta === ctaLabel 
                          ? 'bg-indigo-600/30 border-indigo-500 text-white' 
                          : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {ctaLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question 4: Tone of Copywriting */}
              <div className="flex flex-col gap-2 pt-1">
                <label className="text-[11px] font-bold text-slate-300">
                  4. Preferred copywriting tone:
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Executive & Trustworthy',
                    'Warm & Welcoming',
                    'Exclusive High-End',
                    'Innovative & Modern'
                  ].map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setQuizAnswers(prev => ({ ...prev, tone: t }))}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        quizAnswers.tone === t 
                          ? 'bg-indigo-600/30 border-indigo-500 text-white font-bold' 
                          : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question 5: Key Section Features */}
              <div className="flex flex-col gap-2 pt-1">
                <label className="text-[11px] font-bold text-slate-300">
                  5. Essential section features:
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Testimonials & Reviews',
                    'Service Pricing Grid',
                    'Interactive Map',
                    'FAQ Accordion'
                  ].map(feat => {
                    const selected = quizAnswers.features.includes(feat);
                    return (
                      <button
                        key={feat}
                        type="button"
                        onClick={() => {
                          setQuizAnswers(prev => ({
                            ...prev,
                            features: selected 
                              ? prev.features.filter(f => f !== feat)
                              : [...prev.features, feat]
                          }));
                        }}
                        className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          selected 
                            ? 'bg-emerald-600/30 border-emerald-500 text-emerald-200' 
                            : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        {selected ? '✓' : '+'} {feat}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Vague Prompt Warning Modal */}
      {showPromptWarning && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 animate-out fade-out">
          <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl flex flex-col gap-5">
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-100 text-amber-500 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            
            <div>
              <h3 className="font-display font-bold text-lg text-slate-800">Prompt is a bit brief!</h3>
              <p className="text-xs font-medium text-slate-400 mt-1.5 leading-relaxed">
                Your prompt is only <strong>{prompt.trim().split(/\s+/).filter(Boolean).length} words</strong>. Website ideas with at least 30 words outlining specific sections, target audience, and style preferences get significantly more custom-tailored results.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowPromptWarning(false);
                  const textId = activeTab === 'builder' ? 'builder-prompt-textarea' : 'prompt-textarea';
                  setTimeout(() => {
                    document.getElementById(textId)?.focus();
                  }, 50);
                }}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer text-center"
              >
                Let me improve it
              </button>
              
              <button
                type="button"
                onClick={() => {
                  handleGenerateWebsite(undefined, true);
                }}
                className="w-full bg-gradient-to-r from-violet-600 to-indigo-500 text-white font-bold py-2.5 rounded-xl text-xs shadow-md shadow-indigo-100/80 hover:opacity-95 transition-all cursor-pointer text-center"
              >
                Generate anyway (Auto-Expand Prompt) ✨
              </button>
            </div>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.22, ease: "easeInOut" }}
          className="w-full"
        >
          {/* VIEW: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="max-w-5xl mx-auto flex flex-col gap-6 font-sans select-none">
              
              {/* 1. TIME-AWARE GREETING */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-200/80 pb-4">
                <div>
                  <h1 className="font-display font-bold text-2xl md:text-3xl text-slate-900 tracking-tight">
                    {getTimeGreeting()}, <span className="bg-gradient-to-r from-[#5865F2] via-indigo-600 to-purple-600 bg-clip-text text-transparent">Creator</span>
                  </h1>
                  <p className="text-xs md:text-sm text-slate-500 font-medium mt-0.5">
                    Here is your workspace activity and performance snapshot.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3 py-1 rounded-full flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    Server Engine Operational
                  </span>
                </div>
              </div>

              {/* 2. DAILY USAGE BAR */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 relative overflow-hidden">
                <div className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full bg-gradient-to-br from-[#5865F2]/10 to-purple-500/10 blur-2xl pointer-events-none"></div>

                <div className="flex-1 w-full flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-[#5865F2]" />
                      <span>Daily AI Credits Usage</span>
                    </span>
                    <span className="font-mono text-slate-600">
                      {Math.max(0, maxUses - usesUsedToday)} of {maxUses} remaining
                    </span>
                  </div>
                  
                  {/* Slim Progress Bar */}
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-150">
                    <div 
                      className="bg-gradient-to-r from-[#5865F2] to-purple-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(0, (usesUsedToday / maxUses) * 100))}%` }}
                    ></div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onTabChange?.('settings');
                    setSettingsPanel('plans');
                  }}
                  className="shrink-0 text-xs font-bold text-[#5865F2] hover:text-purple-700 bg-indigo-50/80 hover:bg-indigo-100/80 border border-indigo-200/60 px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Manage Billing
                </button>
              </div>

              {/* 3. FEATURE OVERVIEW SECTION */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Web Builder Card */}
                <div 
                  onClick={() => onTabChange?.('builder')}
                  className="bg-white border border-slate-200/90 hover:border-[#5865F2]/60 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-[#5865F2] flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                      <Paintbrush className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-extrabold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full font-mono">
                      {projects.length} Sites
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-slate-900 text-sm group-hover:text-[#5865F2] transition-colors flex items-center justify-between">
                      Web Builder
                      <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#5865F2] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
                      {projects.filter(p => p.status === 'published').length > 0 
                        ? `${projects.filter(p => p.status === 'published').length} published sites live`
                        : "Generate & customize React web platforms"}
                    </p>
                  </div>
                </div>

                {/* Lead Finder Card */}
                <div 
                  onClick={() => onTabChange?.('leads')}
                  className="bg-white border border-slate-200/90 hover:border-[#5865F2]/60 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                      <Search className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-extrabold text-purple-600 bg-purple-50 px-2.5 py-0.5 rounded-full font-mono">
                      {scannedLeads.length > 0 ? `${scannedLeads.length} Leads` : "Maps Active"}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-slate-900 text-sm group-hover:text-purple-600 transition-colors flex items-center justify-between">
                      Lead Finder
                      <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-purple-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
                      Scan Google Maps for unrepresented business prospects.
                    </p>
                  </div>
                </div>

                {/* Finance Card */}
                <div 
                  onClick={() => onTabChange?.('finance')}
                  className="bg-white border border-slate-200/90 hover:border-[#5865F2]/60 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full font-mono">
                      ${invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.amount, 0).toLocaleString()} Earned
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-slate-900 text-sm group-hover:text-emerald-600 transition-colors flex items-center justify-between">
                      Finance Hub
                      <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
                      {invoices.length} client invoice ledgers & payout testing.
                    </p>
                  </div>
                </div>
              </div>

              {/* 4 & 5. RECENT WORK vs NEW USER ONBOARDING STATE */}
              {(projects.length > 0 || scannedLeads.length > 0 || invoices.length > 0) ? (
                <div className="flex flex-col gap-8 mt-2">
                  
                  {/* Row 1: Recently Built Websites */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                        <Laptop className="w-4 h-4 text-[#5865F2]" />
                        Recently Built Websites
                      </h2>
                      <button
                        onClick={() => onTabChange?.('builder')}
                        className="text-xs font-bold text-[#5865F2] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        View All ({projects.length}) <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {projects.length > 0 ? (
                      <div className="overflow-x-auto snap-x snap-mandatory flex gap-4 pb-3 scrollbar-none">
                        {projects.map((proj, idx) => (
                          <div 
                            key={proj.id}
                            style={{ animationDelay: `${idx * 100}ms` }}
                            className="snap-start min-w-[280px] sm:min-w-[320px] max-w-[340px] bg-white border border-slate-200/90 hover:border-[#5865F2]/50 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300"
                          >
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-mono font-extrabold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md truncate max-w-[150px]">
                                  {proj.domain || `${proj.name.toLowerCase().replace(/[^a-z0-9]/g, '')}.corvane.site`}
                                </span>
                                <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                  proj.status === 'published' 
                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                                    : 'bg-amber-50 text-amber-600 border-amber-200'
                                }`}>
                                  {proj.status}
                                </span>
                              </div>

                              <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                                {proj.name}
                              </h3>
                              <p className="text-xs text-slate-500 font-medium line-clamp-2 mt-1">
                                {proj.description}
                              </p>
                            </div>

                            <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2">
                              <div className="text-[10px] text-slate-400 font-medium">
                                <div>Created: {formatTimeAgo(proj.createdAt)}</div>
                                <div>Edited: {formatTimeAgo(proj.updatedAt)}</div>
                              </div>

                              <button
                                onClick={() => {
                                  onSelectProject(proj);
                                  onTabChange?.('builder');
                                }}
                                className="bg-gradient-to-r from-[#5865F2] to-purple-600 hover:opacity-95 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                              >
                                Open in Builder
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-4 text-center text-xs text-slate-400 font-medium">
                        No websites created yet. Launch the Web Builder to generate one.
                      </div>
                    )}
                  </div>

                  {/* Row 2: Recently Pitched Businesses */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                        <Search className="w-4 h-4 text-purple-600" />
                        Recently Pitched Businesses
                      </h2>
                      <button
                        onClick={() => onTabChange?.('leads')}
                        className="text-xs font-bold text-purple-600 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        Open Lead Finder <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="overflow-x-auto snap-x snap-mandatory flex gap-4 pb-3 scrollbar-none">
                      {(scannedLeads.length > 0 ? scannedLeads : [
                        { id: 'l1', name: 'The Blue Bean Espresso', formattedAddress: '74 Newbury St, Boston', email: 'contact@bluebean.com', score: 'Mobile Performance Audit', recommendation: 'Modern landing page proposal', rating: 3.8, lat: 0, lng: 0 },
                        { id: 'l2', name: 'Beacon Hill Botanicals', formattedAddress: '12 Charles St, Boston', email: 'hello@beaconhill.com', score: 'No SSL Secure Lock', recommendation: 'Shopify/React storefront', rating: 4.1, lat: 0, lng: 0 },
                        { id: 'l3', name: 'Verdant Bites Bistro', formattedAddress: '200 Hanover St, Boston', email: 'bistro@verdantbites.com', score: 'Slow load time (4.2s)', recommendation: 'Static Vite speedup', rating: 3.2, lat: 0, lng: 0 }
                      ]).map((lead, idx) => (
                        <div 
                          key={lead.id}
                          style={{ animationDelay: `${idx * 100}ms` }}
                          className="snap-start min-w-[280px] sm:min-w-[320px] max-w-[340px] bg-white border border-slate-200/90 hover:border-purple-300 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-extrabold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md">
                                PITCHED PROSPECT
                              </span>
                              <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border bg-indigo-50 text-indigo-600 border-indigo-200">
                                Audit Sent
                              </span>
                            </div>

                            <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                              {lead.name}
                            </h3>
                            <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                              {lead.formattedAddress}
                            </p>
                            <div className="text-[11px] font-medium text-slate-600 bg-slate-50 p-2 rounded-xl mt-2 border border-slate-100">
                              <span className="text-purple-700 font-bold">Audit:</span> {lead.score}
                            </div>
                          </div>

                          <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2">
                            <div className="text-[10px] text-slate-400 font-medium">
                              <div>Created: 2h ago</div>
                              <div>Status: Pitched</div>
                            </div>

                            <button
                              onClick={() => onTabChange?.('leads')}
                              className="bg-slate-900 hover:bg-black text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                            >
                              View Lead
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Row 3: Recently Sold Websites */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-emerald-600" />
                        Recently Sold Websites
                      </h2>
                      <button
                        onClick={() => onTabChange?.('finance')}
                        className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        Open Finance Hub <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="overflow-x-auto snap-x snap-mandatory flex gap-4 pb-3 scrollbar-none">
                      {invoices.map((inv, idx) => (
                        <div 
                          key={inv.id}
                          style={{ animationDelay: `${idx * 100}ms` }}
                          className="snap-start min-w-[280px] sm:min-w-[320px] max-w-[340px] bg-white border border-slate-200/90 hover:border-emerald-300 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-mono font-extrabold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                                REF #{inv.id}
                              </span>
                              <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                inv.status === 'paid' 
                                  ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                                  : 'bg-amber-50 text-amber-600 border-amber-200'
                              }`}>
                                {inv.status === 'paid' ? 'Sold / Paid' : 'Pending Pitch'}
                              </span>
                            </div>

                            <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                              {inv.client}
                            </h3>
                            <div className="text-base font-extrabold text-slate-900 mt-1">
                              ${inv.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs text-slate-400 font-normal">USD</span>
                            </div>
                          </div>

                          <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2">
                            <div className="text-[10px] text-slate-400 font-medium">
                              <div>Created: {formatTimeAgo(inv.date)}</div>
                              <div>Status: {inv.status}</div>
                            </div>

                            <button
                              onClick={() => onTabChange?.('finance')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                            >
                              View Ledger
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              ) : (
                /* NEW USER ONBOARDING STATE */
                <div className="bg-slate-50/80 border border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col gap-5 relative overflow-hidden mt-2">
                  <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-gradient-to-br from-[#5865F2]/10 via-purple-500/10 to-transparent blur-3xl pointer-events-none"></div>

                  <div>
                    <span className="text-[10px] font-extrabold text-[#5865F2] bg-indigo-50 border border-indigo-200/80 px-3 py-1 rounded-full uppercase tracking-wider">
                      Welcome to Corvane
                    </span>
                    <h2 className="font-display font-bold text-xl text-slate-900 tracking-tight mt-2">
                      Your Agency Onboarding Roadmap
                    </h2>
                    <p className="text-xs text-slate-500 font-medium mt-1 max-w-xl leading-relaxed">
                      You are set up on the default white canvas. Follow these three simple steps to find your first client, generate a custom web platform, and collect your first payout.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
                    {/* Step 1 */}
                    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 group hover:border-[#5865F2]/50 transition-all">
                      <div>
                        <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 font-bold text-xs flex items-center justify-center mb-3">
                          1
                        </div>
                        <h3 className="font-display font-bold text-sm text-slate-900 group-hover:text-[#5865F2] transition-colors">
                          Find Your First Client
                        </h3>
                        <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
                          Scan Google Maps for local unrepresented businesses without websites or SSL locks.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTabChange?.('leads')}
                        className="w-full bg-gradient-to-r from-[#5865F2] to-purple-600 text-white font-bold text-xs py-2 rounded-xl shadow-sm hover:opacity-95 transition-all cursor-pointer text-center flex items-center justify-center gap-1.5"
                      >
                        <Search className="w-3.5 h-3.5" />
                        Open Lead Finder
                      </button>
                    </div>

                    {/* Step 2 */}
                    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 group hover:border-[#5865F2]/50 transition-all">
                      <div>
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 text-[#5865F2] font-bold text-xs flex items-center justify-center mb-3">
                          2
                        </div>
                        <h3 className="font-display font-bold text-slate-900 text-sm group-hover:text-[#5865F2] transition-colors">
                          Build Your First Website
                        </h3>
                        <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
                          Describe any business concept in natural language to compile a responsive site in 30s.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTabChange?.('builder')}
                        className="w-full bg-gradient-to-r from-[#5865F2] to-purple-600 text-white font-bold text-xs py-2 rounded-xl shadow-sm hover:opacity-95 transition-all cursor-pointer text-center flex items-center justify-center gap-1.5"
                      >
                        <Paintbrush className="w-3.5 h-3.5" />
                        Launch Web Builder
                      </button>
                    </div>

                    {/* Step 3 */}
                    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 group hover:border-[#5865F2]/50 transition-all">
                      <div>
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 font-bold text-xs flex items-center justify-center mb-3">
                          3
                        </div>
                        <h3 className="font-display font-bold text-slate-900 text-sm group-hover:text-emerald-600 transition-colors">
                          Track Revenue & Invoices
                        </h3>
                        <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
                          Draft client pitch proposals and offer direct Stripe checkout simulator links.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTabChange?.('finance')}
                        className="w-full bg-gradient-to-r from-[#5865F2] to-purple-600 text-white font-bold text-xs py-2 rounded-xl shadow-sm hover:opacity-95 transition-all cursor-pointer text-center flex items-center justify-center gap-1.5"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Explore Finance Hub
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

      {/* VIEW: WEB BUILDER */}
      {activeTab === 'builder' && (
        <WebBuilder 
          project={selectedProject || null}
          onUpdateProject={(updated) => {
            onSelectProject(updated);
            const exists = projects.some(p => p.id === updated.id);
            if (!exists) {
              onAddProject(updated);
            }
          }}
          onBack={() => {
            onSelectProject(null);
            onTabChange?.('dashboard');
          }}
          onTabChange={(tab) => onTabChange?.(tab as SidebarTab)}
          incrementUses={incrementUses}
          usesUsedToday={usesUsedToday}
          maxUses={maxUses}
          plan={plan}
        />
      )}

      {/* VIEW: LEAD FINDER */}
      {activeTab === 'leads' && (
        <LeadFinder
          plan={plan}
          usesUsedToday={usesUsedToday}
          maxUses={maxUses}
          googleMapsKey={googleMapsKey}
          placesApiKey={placesApiKey}
          onPitchBusiness={(lead) => {
            setSelectedLead({
              id: lead.id,
              name: lead.name,
              formattedAddress: lead.formattedAddress,
              phone: lead.phone,
              email: `${lead.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@gmail.com`,
              score: 'No Website Found',
              recommendation: `Custom web platform for ${lead.category}`,
              lat: lead.lat,
              lng: lead.lng,
              rating: lead.rating || 4.0
            });
            onTabChange?.('finance');
          }}
          onBuildWebsite={(lead) => {
            const newProj: Project = {
              id: `proj-${Date.now()}`,
              name: lead.name,
              description: `High-converting modern website design concept for ${lead.name} (${lead.category} located at ${lead.formattedAddress}).`,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              status: 'draft',
              colors: {
                primary: '#2563eb',
                secondary: '#4f46e5',
                background: '#ffffff',
                text: '#0f172a',
                accent: '#f59e0b'
              },
              fonts: {
                heading: 'Space Grotesk',
                body: 'Inter'
              },
              sections: []
            };

            onAddProject(newProj);
            onSelectProject(newProj);
            setPrompt(`Build a modern, high-converting website for ${lead.name}, a ${lead.category} business in ${lead.formattedAddress}. Include services, online booking, customer reviews, and interactive contact form.`);
            onTabChange?.('builder');
          }}
          onUpgradePlan={() => onTabChange?.('settings')}
          onUsageUpdated={() => {
            if (incrementUses) {
              incrementUses(0);
            }
          }}
        />
      )}

      {/* VIEW: FINANCE HUB */}
      {activeTab === 'finance' && (
        <Finance 
          selectedLeadFromFinder={selectedLead}
          receivingMethod={receivingMethod}
          onNavigateToSettings={() => {
            if (onTabChange) {
              onTabChange('settings');
            }
          }}
        />
      )}
      {false && (
        <div className="max-w-5xl mx-auto flex flex-col gap-6 animate-in fade-in duration-300">
          {/* Revenue Ledger Indicators */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Gross Revenue (Secured)</span>
              <h3 className="font-display font-extrabold text-2xl text-slate-800 mt-1 flex items-center gap-1">
                <DollarSign className="w-5 h-5 text-indigo-500" />
                {invoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + inv.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              <p className="text-[10px] text-emerald-500 font-bold flex items-center mt-2">
                <TrendingUp className="w-3 h-3 mr-1" /> +{invoices.filter(inv => inv.status === 'paid').length * 15}% this month
              </p>
            </div>
            
            <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Average Deal Value</span>
              <h3 className="font-display font-extrabold text-2xl text-slate-800 mt-1 flex items-center gap-1">
                <DollarSign className="w-5 h-5 text-indigo-500" />
                {(invoices.length > 0 ? invoices.reduce((sum, inv) => sum + inv.amount, 0) / invoices.length : 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold flex items-center mt-2">
                Across {invoices.length} active projects
              </p>
            </div>

            <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Pending Payments</span>
              <h3 className="font-display font-extrabold text-2xl text-slate-800 mt-1 flex items-center gap-1">
                <DollarSign className="w-5 h-5 text-amber-500" />
                {invoices.filter(inv => inv.status === 'pending').reduce((sum, inv) => sum + inv.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              <p className="text-[10px] text-amber-500 font-bold flex items-center mt-2 animate-pulse">
                {invoices.filter(inv => inv.status === 'pending').length} invoice{invoices.filter(inv => inv.status === 'pending').length !== 1 ? 's' : ''} outstanding
              </p>
            </div>
          </div>

          {/* Interactive Conversion Pipeline Funnel (Suggestion 4 & Suggestion 1 details) */}
          <div className="bg-white border border-slate-100 text-slate-800 rounded-3xl p-6 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 -mt-12 -mr-12 w-48 h-48 bg-indigo-100/30 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-48 h-48 bg-emerald-100/20 rounded-full blur-3xl pointer-events-none"></div>
            
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-5 pb-3 border-b border-slate-100">
              <div>
                <span className="text-[9px] font-black tracking-widest text-indigo-600 uppercase bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-md">Pipeline Analysis</span>
                <h3 className="font-display font-extrabold text-base text-slate-800 mt-1.5 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-600" />
                  Stripe Revenue Funnel & Leads Conversion Pipeline
                </h3>
              </div>
              <p className="text-[11px] text-slate-500 max-w-sm">
                Hover over funnel stages to unlock Creator Academy scaling guidelines.
              </p>
            </div>

            {/* Funnel Horizontal Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              
              {/* Stage 1 */}
              <div 
                onMouseEnter={() => setFunnelStageHover('leads')}
                onMouseLeave={() => setFunnelStageHover(null)}
                className={`p-4 rounded-2xl border transition-all duration-200 cursor-help relative ${
                  funnelStageHover === 'leads' 
                    ? 'border-indigo-400 bg-indigo-50/50 shadow-md scale-[1.02]' 
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-[9px] text-indigo-600 font-extrabold uppercase">1. Prospects</span>
                  <span className="text-[10px] bg-white text-slate-500 font-bold px-1.5 py-0.5 rounded border border-slate-150">100% Start</span>
                </div>
                <div className="mt-3">
                  <span className="text-xl font-extrabold block text-slate-800">24 Leads</span>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-indigo-600 h-full w-full"></div>
                  </div>
                </div>
              </div>

              {/* Stage 2 */}
              <div 
                onMouseEnter={() => setFunnelStageHover('pitched')}
                onMouseLeave={() => setFunnelStageHover(null)}
                className={`p-4 rounded-2xl border transition-all duration-200 cursor-help relative ${
                  funnelStageHover === 'pitched' 
                    ? 'border-indigo-400 bg-indigo-50/50 shadow-md scale-[1.02]' 
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-[9px] text-indigo-600 font-extrabold uppercase">2. Outreach</span>
                  <span className="text-[10px] bg-indigo-50 text-indigo-600 font-bold px-1.5 py-0.5 rounded border border-indigo-100">62.5% Rate</span>
                </div>
                <div className="mt-3">
                  <span className="text-xl font-extrabold block text-slate-800">15 Pitched</span>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-indigo-500 h-full w-[62.5%]"></div>
                  </div>
                </div>
              </div>

              {/* Stage 3 */}
              <div 
                onMouseEnter={() => setFunnelStageHover('invoiced')}
                onMouseLeave={() => setFunnelStageHover(null)}
                className={`p-4 rounded-2xl border transition-all duration-200 cursor-help relative ${
                  funnelStageHover === 'invoiced' 
                    ? 'border-indigo-400 bg-indigo-50/50 shadow-md scale-[1.02]' 
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-[9px] text-indigo-600 font-extrabold uppercase">3. Proposals</span>
                  <span className="text-[10px] bg-indigo-50 text-indigo-600 font-bold px-1.5 py-0.5 rounded border border-indigo-100">40.0% Conv</span>
                </div>
                <div className="mt-3">
                  <span className="text-xl font-extrabold block text-slate-800">{invoices.length} Invoiced</span>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-indigo-450 h-full" style={{ width: `${Math.min(100, (invoices.length / 15) * 100)}%` }}></div>
                  </div>
                </div>
              </div>

              {/* Stage 4 */}
              <div 
                onMouseEnter={() => setFunnelStageHover('paid')}
                onMouseLeave={() => setFunnelStageHover(null)}
                className={`p-4 rounded-2xl border transition-all duration-200 cursor-help relative ${
                  funnelStageHover === 'paid' 
                    ? 'border-emerald-500 bg-emerald-50/50 shadow-md scale-[1.02]' 
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-[9px] text-emerald-600 font-extrabold uppercase">4. Secured</span>
                  <span className="text-[10px] bg-emerald-50 text-emerald-600 font-bold px-1.5 py-0.5 rounded border border-emerald-100">
                    {invoices.length > 0 ? Math.round((invoices.filter(i => i.status === 'paid').length / invoices.length) * 100) : 0}% Paid
                  </span>
                </div>
                <div className="mt-3">
                  <span className="text-xl font-extrabold block text-slate-800">{invoices.filter(i => i.status === 'paid').length} Secured</span>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-emerald-500 h-full" style={{ width: `${invoices.length > 0 ? (invoices.filter(i => i.status === 'paid').length / invoices.length) * 100 : 0}%` }}></div>
                  </div>
                </div>
              </div>

            </div>

            {/* Dynamic Pro Tip Guidance (Bridges Academy courses smoothly) */}
            <div className="bg-indigo-50/50 border border-indigo-100/80 p-4 rounded-2xl mt-4 text-xs flex gap-3 items-center">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 border border-indigo-250 text-indigo-600 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="min-w-0">
                <span className="font-extrabold text-[10px] uppercase text-indigo-600 tracking-wider">
                  {funnelStageHover === 'leads' && "Academy Pro Guide: Sourcing Goldmine Leads"}
                  {funnelStageHover === 'pitched' && "Academy Pro Guide: Cold Pitch Engineering"}
                  {funnelStageHover === 'invoiced' && "Academy Pro Guide: Professional Closing Proposals"}
                  {funnelStageHover === 'paid' && "Academy Pro Guide: Doubling Cashflow with Stripe"}
                  {!funnelStageHover && "Stripe Strategy: High-Frequency Payment Conversion Tips"}
                </span>
                <p className="text-slate-600 leading-normal font-medium text-[11px] mt-0.5">
                  {funnelStageHover === 'leads' && "Focus on artisanal or brick-and-mortar storefronts with a rating between 2.5 and 3.8 stars. They are highly incentivized to upgrade their digital reputation and purchase high-ticket designs."}
                  {funnelStageHover === 'pitched' && "Leverage our AI Outreach Creator to inject urgent loading speed and SSL certificates audit scores. A custom mobile performance warning converts cold leads to warm prospects 3x faster."}
                  {funnelStageHover === 'invoiced' && "Never quote projects without a dynamic breakdown. Generate clean client invoice proposals inside our Creator panel, and offer custom installment payments for quick sign-offs."}
                  {funnelStageHover === 'paid' && "Enable instant Checkout simulator loops! Allowing clients to settle outstanding invoices via direct secure Stripe widgets reduces invoice payment delay cycles from 14 days down to 2 minutes."}
                  {!funnelStageHover && "Secure client checkout loops are the heart of agency growth. Try creating invoices and clicking 'Pay' next to pending entries to launch our Stripe Secure Checkout simulator."}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Ledger Card */}
            <div className="lg:col-span-7 bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
              <div className="flex justify-between items-center mb-5 border-b border-slate-50 pb-3">
                <div>
                  <h2 className="font-display font-bold text-base text-slate-800">Invoice Registry Ledger</h2>
                  <p className="text-[11px] text-slate-400 font-semibold">Historic tracking of generated client projects.</p>
                </div>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full uppercase">
                  {invoices.length} entries
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {invoices.map(inv => (
                  <div key={inv.id} className="flex justify-between items-center p-3.5 border border-slate-100 rounded-2xl hover:border-slate-200 hover:bg-slate-50/20 transition-all">
                    <div>
                      <h4 className="font-bold text-xs text-slate-800">{inv.client}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{inv.date}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-indigo-600 bg-indigo-50/50 border border-indigo-100/30 px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-widest">
                          Routing: {inv.payoutType || receivingMethod.type}
                        </span>
                      </p>
                    </div>
                    <div className="text-right flex items-center gap-3">
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">${inv.amount.toLocaleString()}</span>
                        <span className={`text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border inline-block mt-1 ${
                          inv.status === 'paid' 
                            ? 'bg-emerald-500/5 text-emerald-500 border-emerald-500/10' 
                            : 'bg-amber-500/5 text-amber-500 border-amber-500/10'
                        }`}>
                          {inv.status}
                        </span>
                      </div>
                      
                      {inv.status === 'pending' && (
                        <button
                          onClick={() => {
                            setCheckoutCard("");
                            setCheckoutExpiry("");
                            setCheckoutCvv("");
                            setCheckoutName("");
                            setPaymentSuccess(false);
                            setIsProcessingPayment(false);
                            setActivePayInvoice(inv);
                          }}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-xl cursor-pointer shadow-sm transition-all hover:scale-105"
                        >
                          Pay
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Panel: AI Invoice Outreach Email & Creator */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {/* AI Invoice & Email generator (Locked for Rookie Plan) */}
              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm relative overflow-hidden">
                
                {/* Visual Lock Overlay for Rookie Plan */}
                {plan === 'rookie' && (
                  <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-30 p-6 flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4">
                      <Lock className="w-6 h-6 text-indigo-600" />
                    </div>
                    <span className="text-sm font-bold text-slate-800">Outreach Email Generator Locked</span>
                    <p className="text-xs text-slate-400 max-w-xs mt-1.5 mb-6 leading-relaxed">
                      Rookie Free plans are locked out of invoicing and customized sales email creation tools. Upgrade to Core or Plus in Settings!
                    </p>
                    <button
                      onClick={() => {
                        setPlan('plus');
                        setSettingsPanel('plans');
                        onSelectProject(null as any); // just a hack to clear builder
                      }}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-md cursor-pointer"
                    >
                      Unlock with Plus Plan
                    </button>
                  </div>
                )}

                <h2 className="font-display font-bold text-base text-slate-800 flex items-center gap-2 mb-1">
                  <Sparkles className="w-4.5 h-4.5 text-indigo-500 animate-pulse" />
                  AI Outreach Email Creator
                </h2>
                <p className="text-[11px] text-slate-400 font-semibold mb-5">
                  Draft pitch outreach proposals targeting new prospective clients.
                </p>

                <form onSubmit={handleGenerateFinanceEmail} className="flex flex-col gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Prospect Email</label>
                    <input 
                      type="email" 
                      required
                      placeholder="owner@localveterinary.com" 
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Business Type</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Veterinary Clinic" 
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-medium"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Outreach Style</label>
                      
                      {plan === 'core' && (
                        <span className="text-[9px] font-bold text-slate-400 uppercase flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5 text-slate-400" />
                          Locked
                        </span>
                      )}
                    </div>

                    <select 
                      disabled={plan === 'core'}
                      value={approachType}
                      onChange={(e) => setApproachType(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs text-slate-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 font-semibold"
                    >
                      {plan === 'core' ? (
                        <option>Standard Professional Outreach</option>
                      ) : (
                        <>
                          <option>Security & SSL Audit (Urgent)</option>
                          <option>Casual & Friendly (Artisanal Coffee/Bakery)</option>
                          <option>Problem-First (Loading Speed focus)</option>
                          <option>Promo-First (Special Package Offer)</option>
                        </>
                      )}
                    </select>

                    {plan === 'core' && (
                      <span className="text-[9px] text-slate-400 font-medium block mt-1.5 leading-tight">
                        💡 Core Plan is locked to "Standard Professional". Upgrade to **Plus** to pick other customized templates!
                      </span>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isGeneratingInvoiceEmail || !clientEmail || !businessType}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer shadow-md shadow-indigo-100"
                  >
                    {isGeneratingInvoiceEmail ? "Drafting Sales Email..." : "Generate Sales Pitch"}
                  </button>
                </form>
              </div>

              {/* Pitch Output */}
              {financeEmailDraft && (
                <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-indigo-600 uppercase">Outreach Template</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`Subject: ${financeEmailDraft.subject}\n\n${financeEmailDraft.body}`);
                        setEmailDraftCopied(true);
                        setTimeout(() => setEmailDraftCopied(false), 2000);
                      }}
                      className="text-[10px] font-bold text-indigo-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg flex items-center gap-1.5"
                    >
                      {emailDraftCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {emailDraftCopied ? "Copied" : "Copy Copy"}
                    </button>
                  </div>

                  <div className="bg-slate-50 p-2.5 px-3.5 rounded-xl border border-slate-100 text-xs font-bold text-slate-700 truncate">
                    Subject: {financeEmailDraft.subject}
                  </div>

                  <textarea 
                    value={financeEmailDraft.body}
                    rows={6}
                    readOnly
                    className="w-full bg-slate-50/50 border border-slate-100 rounded-xl p-4 font-mono text-xs text-slate-600 leading-relaxed focus:outline-none resize-none"
                  />
                </div>
              )}

              {/* Quick Bill Creator */}
              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm relative overflow-hidden">
                {plan === 'rookie' && (
                  <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-30 p-6 flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4">
                      <Lock className="w-6 h-6 text-indigo-600" />
                    </div>
                    <span className="text-sm font-bold text-slate-800">Quick Invoice Creator Locked</span>
                    <p className="text-xs text-slate-400 max-w-xs mt-1.5 mb-6 leading-relaxed">
                      Upgrade to Core or Plus plan to generate and save interactive invoice billing ledgers!
                    </p>
                  </div>
                )}
                
                <h2 className="font-display font-bold text-base text-slate-800 mb-3">Quick Invoice Creator</h2>
                <form onSubmit={handleCreateInvoice} className="flex flex-col gap-3">
                  <input 
                    type="text" 
                    required
                    placeholder="Client/Project Name" 
                    value={invoiceClient}
                    onChange={(e) => setInvoiceClient(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-semibold"
                  />
                  <input 
                    type="number" 
                    required
                    placeholder="Invoice Amount ($)" 
                    value={invoiceAmount}
                    onChange={(e) => setInvoiceAmount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-semibold"
                  />
                  <button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Generate Invoice
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: ACADEMY / UNIVERSITY */}
      {activeTab === 'university' && (
        <div className="max-w-4xl mx-auto flex flex-col gap-6">
          <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm">
            <h1 className="font-display font-extrabold text-2xl text-slate-800 mb-1 flex items-center gap-2">
              <GraduationCap className="w-7 h-7 text-indigo-600" />
              Creator Academy
            </h1>
            <p className="text-xs text-slate-400 font-semibold mb-6">
              Learn how to locate, pitch, and sell custom landing pages to local small businesses using generative intelligence.
            </p>

            {/* Plan-based Academy check */}
            {plan === 'rookie' ? (
              <div className="border border-indigo-100/60 p-6 rounded-3xl bg-indigo-50/20 text-center flex flex-col items-center">
                <Lock className="w-10 h-10 text-indigo-600 mb-3" />
                <h3 className="font-bold text-sm text-slate-800">Plus Subscription Required</h3>
                <p className="text-xs text-slate-400 max-w-sm mt-1 mb-5">
                  The Creator Academy tutorials, guides, and cold calling templates are unlocked for Plus and Ultimate plan members. Upgrade in Settings!
                </p>
                <button
                  onClick={() => {
                    setPlan('plus');
                    setSettingsPanel('plans');
                    onSelectProject(null as any);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-md cursor-pointer"
                >
                  Unlock Academy with Plus
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border border-slate-100 p-5 rounded-2xl bg-slate-50/30 flex flex-col justify-between gap-4">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center mb-4">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-sm text-slate-800">Agency Cold Pitching Secrets</h3>
                      <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full uppercase">Plus</span>
                    </div>
                    <p className="text-xs text-slate-400 font-semibold leading-relaxed">
                      Learn how to turn cold business leads into warm visual sales pitches using customized local scan scores.
                    </p>
                  </div>
                  <button 
                    onClick={() => setActiveLesson({
                      title: "Visual Outreach Masterclass",
                      subtitle: "Chapter 1 • Cold Client Conversion",
                      content: "In this masterclass, you will learn how to turn cold local business leads into paying clients by building tailored visual previews before sending your initial pitch message.",
                      keyTakeaways: [
                        "Scan local business websites and identify missing mobile responsiveness",
                        "Generate a 30-second live Corvane preview link using AI templates",
                        "Send a short personalized email highlighting 2 actionable fixes",
                        "Include your Corvane live preview link to demonstrate instant value"
                      ]
                    })}
                    className="text-xs text-indigo-600 font-bold flex items-center gap-1 hover:translate-x-0.5 transition-transform self-start cursor-pointer"
                  >
                    Read Guide <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="border border-slate-100 p-5 rounded-2xl bg-slate-50/30 flex flex-col justify-between gap-4">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-sm text-slate-800">Landing Page Copywriting</h3>
                      <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full uppercase">Plus</span>
                    </div>
                    <p className="text-xs text-slate-400 font-semibold leading-relaxed">
                      Master writing clear, persuasive, outcome-focused headlines that convert readers into warm inquiries.
                    </p>
                  </div>
                  <button 
                    onClick={() => setActiveLesson({
                      title: "The Art of High-Converting Copywriting",
                      subtitle: "Chapter 2 • Messaging & Conversion",
                      content: "Learn how to write outcome-driven landing page headlines that immediately capture visitor attention and drive high conversion rates.",
                      keyTakeaways: [
                        "Focus headlines on client business outcomes, not product features",
                        "Use clear social proof badges above the fold",
                        "Keep call-to-action buttons visible on every screen fold",
                        "Eliminate jargon and speak directly to customer pain points"
                      ]
                    })}
                    className="text-xs text-indigo-600 font-bold flex items-center gap-1 hover:translate-x-0.5 transition-transform self-start cursor-pointer"
                  >
                    Watch Video <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Ultimate Exclusive Masterclass Guide */}
                <div className="border border-slate-100 p-5 rounded-2xl bg-slate-50/30 flex flex-col justify-between gap-4 md:col-span-2 relative overflow-hidden">
                  {plan !== 'ultimate' && (
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center text-center p-4">
                      <Lock className="w-8 h-8 text-white mb-2" />
                      <span className="text-xs font-bold text-white uppercase tracking-wider">Ultimate Tier Masterclass</span>
                      <p className="text-[10px] text-slate-300 max-w-sm mt-1 mb-4">
                        Unlock deep-dive agency scale tutorials and high-ticket sales script libraries on the Ultimate Plan.
                      </p>
                      <button
                        onClick={() => {
                          setPlan('ultimate');
                          setSettingsPanel('plans');
                          onSelectProject(null as any);
                        }}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[10px] px-3.5 py-1.5 rounded-lg shadow-md cursor-pointer"
                      >
                        Activate Ultimate Plan
                      </button>
                    </div>
                  )}

                  <div className="relative">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-sm text-slate-800">Advanced Agency Scale-Up ($10K/mo)</h3>
                      <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full uppercase">Ultimate Exclusive</span>
                    </div>
                    <p className="text-xs text-slate-400 font-semibold leading-relaxed max-w-xl">
                      Unlocks premium contract blueprints, sub-contracting playbooks, advanced local SEO audits, and custom retainer scripts used to close high-ticket service packages.
                    </p>
                  </div>
                  <button 
                    onClick={() => setActiveLesson({
                      title: "High-Ticket Contract & Scaling Blueprint",
                      subtitle: "Chapter 3 • $10K/Mo Agency Scaling",
                      content: "Complete guide to positioning high-ticket recurring retainer agreements, delegating execution, and closing $2,500+ monthly client retainers.",
                      keyTakeaways: [
                        "Structure $2,500/mo website maintenance & SEO service packages",
                        "Use standardized master service agreement contract templates",
                        "Automate monthly client reports with automated metric tracking",
                        "Build a scalable referral incentive loop with existing business clients"
                      ]
                    })}
                    className="text-xs text-indigo-600 font-bold flex items-center gap-1 hover:translate-x-0.5 transition-transform self-start relative z-10 cursor-pointer"
                  >
                    Open Masterclass Guide <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW: SETTINGS */}
      {activeTab === 'settings' && (
        <div className="max-w-6xl mx-auto flex flex-col gap-6 font-sans">
          <SettingsPage 
            plan={plan}
            setPlan={setPlan}
            googleMapsKey={googleMapsKey}
            setGoogleMapsKey={setGoogleMapsKey}
            placesApiKey={placesApiKey}
            setPlacesApiKey={setPlacesApiKey}
            receivingMethod={receivingMethod}
            setReceivingMethod={setReceivingMethod}
          />
        </div>
      )}

      {/* STRIPE SECURE CHECKOUT SIMULATOR MODAL (Suggestion 1: Interactive Client Payment Portal) */}
      {activePayInvoice && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-md w-full border border-slate-100 flex flex-col relative animate-in fade-in zoom-in-95 duration-200 font-sans">
            
            {/* Header Badge: Secure Lock */}
            <div className="bg-indigo-600 text-white p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 -mt-8 -mr-8 w-24 h-24 bg-indigo-500/30 rounded-full blur-xl"></div>
              <div className="flex justify-between items-center mb-4 relative z-10">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-90">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Stripe Secure Checkout
                </div>
                <button 
                  onClick={() => setActivePayInvoice(null)}
                  className="text-white hover:text-indigo-200 transition-colors cursor-pointer text-sm font-semibold bg-white/10 px-2.5 py-1 rounded-lg"
                >
                  Cancel
                </button>
              </div>

              <div className="relative z-10">
                <span className="text-[10px] text-indigo-200 font-bold block uppercase tracking-wider">PAYABLE TO Corvane Agency</span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl font-extrabold">${activePayInvoice.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  <span className="text-xs text-indigo-200 font-bold">USD</span>
                </div>
                <p className="text-xs text-indigo-100/80 font-medium mt-1.5 truncate">
                  Invoice Ledger Ref: #{activePayInvoice.id} • Client: {activePayInvoice.client}
                </p>
              </div>
            </div>

            {/* Simulated Live Credit Card Graphic */}
            <div className="px-6 pt-6 pb-2">
              <div className="w-full h-44 bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-2xl p-5 text-white flex flex-col justify-between shadow-lg relative overflow-hidden">
                <div className="absolute -right-12 -bottom-12 w-36 h-36 bg-indigo-600/10 rounded-full blur-2xl"></div>
                
                <div className="flex justify-between items-center">
                  {/* EMV Microchip */}
                  <div className="w-10 h-7 bg-amber-400/30 border border-amber-300/20 rounded-md flex items-center justify-center p-1">
                    <div className="w-full h-full bg-amber-400/40 rounded flex flex-col gap-0.5 justify-around">
                      <div className="h-px bg-amber-500/40 w-full"></div>
                      <div className="h-px bg-amber-500/40 w-full"></div>
                    </div>
                  </div>

                  {/* Visa/Mastercard Logo */}
                  {checkoutCard.replace(/\s/g, '').startsWith('4') ? (
                    <span className="font-display italic font-black text-indigo-400 tracking-wide text-lg">VISA</span>
                  ) : checkoutCard.replace(/\s/g, '').startsWith('5') ? (
                    <span className="font-display italic font-black text-amber-500 tracking-wide text-lg">Mastercard</span>
                  ) : (
                    <span className="font-display font-bold text-slate-400 text-xs tracking-widest uppercase">STRIPE PAY</span>
                  )}
                </div>

                {/* Card Number */}
                <div className="font-mono text-base tracking-widest text-slate-100 mt-2">
                  {checkoutCard || "•••• •••• •••• ••••"}
                </div>

                {/* Card footer details */}
                <div className="flex justify-between items-end mt-2">
                  <div>
                    <span className="text-[7px] text-slate-500 uppercase font-bold block">Card Holder</span>
                    <span className="text-xs font-bold tracking-wide text-slate-200 truncate max-w-[200px] block">
                      {checkoutName.toUpperCase() || "NAME SURNAME"}
                    </span>
                  </div>
                  <div className="flex gap-4">
                    <div>
                      <span className="text-[7px] text-slate-500 uppercase font-bold block">Expires</span>
                      <span className="text-xs font-bold tracking-wide text-slate-200 block">
                        {checkoutExpiry || "MM/YY"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[7px] text-slate-500 uppercase font-bold block">CVV</span>
                      <span className="text-xs font-bold tracking-wide text-slate-200 block">
                        {checkoutCvv || "•••"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Payout Routing Details Banner (User's Main Payment Receiving Method) */}
            <div className="mx-6 mt-1 mb-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-150 flex flex-col gap-1.5 text-xs text-slate-600 font-sans">
              <div className="flex justify-between items-center font-bold text-slate-700">
                <span className="text-[9px] text-slate-400 uppercase tracking-widest font-extrabold">Payout Routing Connection</span>
                <span className="text-indigo-600 uppercase text-[8px] font-black bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200/50">
                  {receivingMethod.type}
                </span>
              </div>
              <p className="font-semibold text-slate-500 text-[11px] leading-relaxed">
                {receivingMethod.type === 'bank' && `Settled directly to Bank Wire routing coordinates:`}
                {receivingMethod.type === 'paypal' && `Billed directly to PayPal merchant gateway:`}
                <span className="block font-mono text-[10px] text-slate-800 font-bold bg-white px-2.5 py-1.5 rounded-xl mt-1 border border-slate-150 break-all leading-tight">
                  {receivingMethod.details || 'Bank: Chase Bank • ACCT: 9812-4829-12'}
                </span>
              </p>
              
              {/* If the user entered a live link, give the client option to click it */}
              {(receivingMethod.details.includes('http') || receivingMethod.details.includes('paypal.me')) && (
                <a
                  href={receivingMethod.details.startsWith('http') ? receivingMethod.details : `https://${receivingMethod.details}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-2 w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] py-2.5 px-4 rounded-xl text-center shadow-sm cursor-pointer transition-all flex items-center justify-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Pay Real Live Amount (€{activePayInvoice?.amount})
                </a>
              )}
            </div>

            {/* Checkout Form or Success screen */}
            {!paymentSuccess ? (
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!checkoutCard || !checkoutExpiry || !checkoutCvv || !checkoutName) {
                    showToast("Please fill out all payment details.");
                    return;
                  }
                  setIsProcessingPayment(true);
                  
                  // Simulate realistic bank token verification
                  await new Promise(resolve => setTimeout(resolve, 2200));
                  
                  setIsProcessingPayment(false);
                  setPaymentSuccess(true);
                  
                  // Update invoice status to 'paid'
                  setInvoices(prev => prev.map(inv => inv.id === activePayInvoice.id ? { ...inv, status: 'paid' } : inv));
                }}
                className="p-6 flex flex-col gap-4 text-xs font-semibold"
              >
                {/* Field: Name */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-slate-400 font-bold uppercase">Name on Card</label>
                  <input 
                    type="text" 
                    required
                    disabled={isProcessingPayment}
                    placeholder="Jane Doe"
                    value={checkoutName}
                    onChange={(e) => setCheckoutName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800"
                  />
                </div>

                {/* Field: Card Number */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-slate-400 font-bold uppercase">Card Number</label>
                  <div className="relative">
                    <input 
                      type="text" 
                      required
                      disabled={isProcessingPayment}
                      placeholder="4242 4242 4242 4242"
                      value={checkoutCard}
                      onChange={(e) => {
                        // Card input mask - format with spaces every 4 characters, up to 19 characters total
                        let val = e.target.value.replace(/\D/g, '');
                        if (val.length > 16) val = val.substring(0, 16);
                        let formatted = val.match(/.{1,4}/g)?.join(' ') || val;
                        setCheckoutCard(formatted);
                      }}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-slate-800 font-mono tracking-widest"
                    />
                    <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  </div>
                </div>

                {/* Multi Field Row */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Field: Expiry */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-400 font-bold uppercase">Expiration Date</label>
                    <input 
                      type="text" 
                      required
                      disabled={isProcessingPayment}
                      placeholder="MM/YY"
                      value={checkoutExpiry}
                      onChange={(e) => {
                        // Expiry format mask (MM/YY)
                        let val = e.target.value.replace(/\D/g, '');
                        if (val.length > 4) val = val.substring(0, 4);
                        if (val.length > 2) {
                          val = val.substring(0, 2) + '/' + val.substring(2);
                        }
                        setCheckoutExpiry(val);
                      }}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800 font-mono"
                    />
                  </div>

                  {/* Field: CVV */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-400 font-bold uppercase">CVC / CVV</label>
                    <input 
                      type="password" 
                      required
                      disabled={isProcessingPayment}
                      placeholder="•••"
                      value={checkoutCvv}
                      onChange={(e) => {
                        let val = e.target.value.replace(/\D/g, '');
                        if (val.length > 3) val = val.substring(0, 3);
                        setCheckoutCvv(val);
                      }}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800 font-mono"
                    />
                  </div>
                </div>

                {/* Secure Processing Button */}
                <button
                  type="submit"
                  disabled={isProcessingPayment}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl shadow-md transition-colors cursor-pointer mt-2 text-xs flex justify-center items-center gap-2"
                >
                  {isProcessingPayment ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Encrypting Payment...
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      Pay ${activePayInvoice.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} Securing Funds
                    </>
                  )}
                </button>

                <div className="text-[10px] text-slate-400 font-semibold text-center flex items-center justify-center gap-1 mt-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                  Simulated secure tokenized Stripe SSL payment channel active.
                </div>
              </form>
            ) : (
              // Success Screen!
              <div className="p-8 flex flex-col items-center justify-center text-center animate-in zoom-in-95 duration-200">
                <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-4 shadow-sm animate-bounce">
                  <Check className="w-8 h-8" />
                </div>
                
                <h4 className="font-display font-extrabold text-base text-slate-800">Secure Stripe Payment Captured</h4>
                <p className="text-[11px] text-slate-400 font-semibold max-w-xs mt-1.5 leading-relaxed">
                  Successful deposit transfer finalized. Invoice ledger status upgraded to <strong className="text-emerald-600 uppercase">Paid</strong>.
                </p>

                {/* Summary Box */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 w-full mt-6 flex flex-col gap-2.5 text-left text-[11px] font-semibold text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">Stripe Reference</span>
                    <span className="font-mono text-slate-800 font-bold">ch_1N9aXzLkd921</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">Card Brand</span>
                    <span className="text-slate-800">Visa ending in {checkoutCard.slice(-4) || "4242"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">Transferred Total</span>
                    <span className="text-indigo-600 font-extrabold">${activePayInvoice.amount.toLocaleString()} USD</span>
                  </div>
                </div>

                <button
                  onClick={() => setActivePayInvoice(null)}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl cursor-pointer mt-6 text-xs"
                >
                  Return to Invoice Ledger
                </button>
              </div>
            )}

          </div>
        </div>
      )}
      {/* Interactive Lesson Masterclass Modal */}
      {activeLesson && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 relative flex flex-col gap-4">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                  {activeLesson.subtitle}
                </span>
                <h3 className="font-display font-extrabold text-xl text-slate-900 mt-2">
                  {activeLesson.title}
                </h3>
              </div>
              <button 
                onClick={() => setActiveLesson(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium bg-slate-50 p-4 rounded-2xl border border-slate-100">
              {activeLesson.content}
            </p>

            <div>
              <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">
                Key Actionable Steps
              </h4>
              <ul className="flex flex-col gap-2">
                {activeLesson.keyTakeaways.map((item, idx) => (
                  <li key={idx} className="flex gap-2.5 items-start text-xs font-semibold text-slate-700">
                    <div className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0 text-[10px] font-bold mt-0.5">
                      ✓
                    </div>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex gap-3 mt-2">
              <button 
                onClick={() => setActiveLesson(null)}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-3 rounded-xl transition-all shadow-md cursor-pointer text-center"
              >
                Mark Masterclass Completed
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Toast Notification */}
      {mainToast && (
        <div className="fixed bottom-6 right-6 z-[999999] bg-slate-900 text-white border border-slate-700 rounded-2xl p-4 shadow-2xl flex items-center gap-3 max-w-md animate-in slide-in-from-bottom-5 duration-200">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0 font-bold text-xs">
            ✓
          </div>
          <p className="text-xs font-semibold leading-snug">{mainToast}</p>
        </div>
      )}

      {/* AI Studio Live Preview Modal Section */}
      {previewProject && (
        <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 md:p-6 font-sans">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-6xl h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            
            {/* Header Bar */}
            <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-col md:flex-row items-center justify-between gap-3 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white font-bold">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-extrabold text-sm text-white">{previewProject.name}</h3>
                    <span className="text-[10px] font-extrabold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
                      AI Studio Preview
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium truncate max-w-md">{previewProject.description}</p>
                </div>
              </div>

              {/* Viewport Switcher & Tabs */}
              <div className="flex items-center gap-3">
                {/* Viewport Switcher */}
                <div className="bg-slate-800 p-1 rounded-xl flex items-center gap-1 border border-slate-700/80">
                  <button
                    onClick={() => setPreviewViewport('desktop')}
                    className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                      previewViewport === 'desktop' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Desktop View (100%)"
                  >
                    <Monitor className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPreviewViewport('tablet')}
                    className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                      previewViewport === 'tablet' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Tablet View (768px)"
                  >
                    <Tablet className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPreviewViewport('mobile')}
                    className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                      previewViewport === 'mobile' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Mobile View (375px)"
                  >
                    <Smartphone className="w-4 h-4" />
                  </button>
                </div>

                {/* View Mode Toggle */}
                <div className="bg-slate-800 p-1 rounded-xl flex items-center gap-1 border border-slate-700/80">
                  <button
                    onClick={() => setPreviewTab('visual')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      previewTab === 'visual' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Visual Canvas
                  </button>
                  <button
                    onClick={() => setPreviewTab('schema')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      previewTab === 'schema' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Code className="w-3.5 h-3.5" />
                    Schema JSON
                  </button>
                </div>

                {/* Open in full Builder */}
                <button
                  onClick={() => {
                    onSelectProject(previewProject);
                    setPreviewProject(null);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Laptop className="w-3.5 h-3.5" />
                  Open Builder
                </button>

                {/* Close Button */}
                <button
                  onClick={() => setPreviewProject(null)}
                  className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 bg-slate-100 overflow-y-auto p-4 flex justify-center items-start relative">
              {previewTab === 'visual' ? (
                <div 
                  className={`bg-white shadow-2xl transition-all duration-300 min-h-full border border-slate-200 overflow-hidden ${
                    previewViewport === 'desktop' ? 'w-full max-w-5xl rounded-2xl' :
                    previewViewport === 'tablet' ? 'w-[768px] rounded-2xl' :
                    'w-[375px] rounded-3xl'
                  }`}
                  style={{
                    backgroundColor: previewProject.colors?.background || '#FFFFFF',
                    color: previewProject.colors?.text || '#0F172A'
                  }}
                >
                  {/* Render Mock Preview Header */}
                  <div 
                    className="px-6 py-4 flex items-center justify-between border-b"
                    style={{ borderColor: `${previewProject.colors?.primary}20` }}
                  >
                    <div className="font-display font-extrabold text-lg" style={{ color: previewProject.colors?.primary }}>
                      {previewProject.name}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold opacity-75 hidden sm:inline">Features</span>
                      <span className="text-xs font-semibold opacity-75 hidden sm:inline">Reviews</span>
                      <button
                        className="text-xs font-bold px-4 py-2 rounded-xl text-white shadow-sm"
                        style={{ backgroundColor: previewProject.colors?.primary || '#4F46E5' }}
                      >
                        {previewProject.sections?.[0]?.primaryButton?.label || 'Get Started'}
                      </button>
                    </div>
                  </div>

                  {/* Render Sections */}
                  {previewProject.sections && previewProject.sections.length > 0 ? (
                    <div className="flex flex-col">
                      {previewProject.sections.map((sec, idx) => (
                        <div 
                          key={sec.id || idx}
                          className="p-8 md:p-12 border-b last:border-b-0 flex flex-col gap-6"
                          style={{ borderColor: `${previewProject.colors?.primary}15` }}
                        >
                          {sec.type === 'hero' && (
                            <div className="flex flex-col gap-4 text-center items-center py-6">
                              {sec.subtitle && (
                                <span 
                                  className="text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full"
                                  style={{ 
                                    backgroundColor: `${previewProject.colors?.primary}15`, 
                                    color: previewProject.colors?.primary 
                                  }}
                                >
                                  {sec.subtitle}
                                </span>
                              )}
                              <h1 className="font-display font-extrabold text-2xl md:text-4xl max-w-2xl leading-tight">
                                {sec.title}
                              </h1>
                              <p className="text-sm opacity-80 max-w-xl leading-relaxed">
                                {sec.content}
                              </p>
                              <div className="flex items-center gap-3 mt-2">
                                <button
                                  className="px-6 py-3 rounded-2xl text-white font-extrabold text-xs shadow-md"
                                  style={{ backgroundColor: previewProject.colors?.primary }}
                                >
                                  {sec.primaryButton?.label || 'Get Started Now'}
                                </button>
                                {sec.secondaryButton && (
                                  <button
                                    className="px-6 py-3 rounded-2xl font-bold text-xs border"
                                    style={{ 
                                      borderColor: previewProject.colors?.primary,
                                      color: previewProject.colors?.primary 
                                    }}
                                  >
                                    {sec.secondaryButton.label}
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {sec.type === 'features' && (
                            <div className="flex flex-col gap-6">
                              <div className="text-center">
                                <h2 className="font-display font-extrabold text-xl md:text-2xl">{sec.title}</h2>
                                {sec.subtitle && <p className="text-xs opacity-70 mt-1">{sec.subtitle}</p>}
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {sec.items?.map((item, i) => (
                                  <div 
                                    key={i} 
                                    className="p-5 rounded-2xl border"
                                    style={{ 
                                      backgroundColor: `${previewProject.colors?.primary}05`,
                                      borderColor: `${previewProject.colors?.primary}20`
                                    }}
                                  >
                                    <h4 className="font-bold text-sm mb-1">{item.title}</h4>
                                    <p className="text-xs opacity-75 leading-relaxed">{item.description || item.subtitle}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {sec.type === 'testimonials' && (
                            <div className="flex flex-col gap-6">
                              <div className="text-center">
                                <h2 className="font-display font-extrabold text-xl md:text-2xl">{sec.title}</h2>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {sec.items?.map((item, i) => (
                                  <div key={i} className="p-5 rounded-2xl bg-white/80 border shadow-sm flex flex-col justify-between gap-3">
                                    <p className="text-xs italic opacity-85">"{item.quote || item.description}"</p>
                                    <div className="text-xs font-bold">{item.name || item.title}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {sec.type === 'contact' && (
                            <div className="flex flex-col gap-6 max-w-xl mx-auto w-full">
                              <div className="text-center">
                                <h2 className="font-display font-extrabold text-xl md:text-2xl">{sec.title}</h2>
                                <p className="text-xs opacity-75 mt-1">{sec.content}</p>
                              </div>

                              <form 
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  setContactSubmitted(true);
                                  setTimeout(() => setContactSubmitted(false), 3000);
                                }}
                                className="flex flex-col gap-3 p-5 rounded-2xl border bg-white/60"
                              >
                                {contactSubmitted ? (
                                  <div className="p-4 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl text-center flex items-center justify-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                                    Message received! We will be in touch shortly.
                                  </div>
                                ) : (
                                  <>
                                    <input 
                                      type="text" 
                                      placeholder="Your Name" 
                                      required
                                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                                    />
                                    <input 
                                      type="email" 
                                      placeholder="Your Email Address" 
                                      required
                                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                                    />
                                    <textarea 
                                      rows={3} 
                                      placeholder="How can we help you?" 
                                      required
                                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white resize-none"
                                    />
                                    <button
                                      type="submit"
                                      className="w-full py-2.5 rounded-xl text-white text-xs font-extrabold cursor-pointer"
                                      style={{ backgroundColor: previewProject.colors?.primary }}
                                    >
                                      Send Inquiry Message
                                    </button>
                                  </>
                                )}
                              </form>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-12 text-center text-slate-400 text-xs font-semibold">
                      No visual sections available for this draft yet.
                    </div>
                  )}

                  {/* Footer */}
                  <div className="p-6 text-center text-xs opacity-60 border-t">
                    © {new Date().getFullYear()} {previewProject.name}. Powered by Corvane AI Studio.
                  </div>
                </div>
              ) : (
                /* Schema View */
                <div className="w-full max-w-4xl bg-slate-900 rounded-2xl p-6 text-slate-200 font-mono text-xs overflow-x-auto border border-slate-800 shadow-xl relative">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
                      Project Schema Manifest
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(JSON.stringify(previewProject, null, 2));
                        setCopiedSchema(true);
                        setTimeout(() => setCopiedSchema(false), 2000);
                      }}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      {copiedSchema ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedSchema ? 'Copied!' : 'Copy JSON'}
                    </button>
                  </div>
                  <pre className="text-indigo-300 leading-relaxed whitespace-pre-wrap">
                    {JSON.stringify(previewProject, null, 2)}
                  </pre>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

        </motion.div>
      </AnimatePresence>
    </main>
  );
}
