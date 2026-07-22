import React, { useState, useEffect } from "react";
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
  CreditCard
} from "lucide-react";
import { Project } from "../types";
import { SidebarTab } from "./Sidebar";
import { APIProvider, Map, AdvancedMarker, Pin } from "@vis.gl/react-google-maps";
import { motion, AnimatePresence } from "motion/react";
import SettingsPage from "./SettingsPage";

interface MainContentProps {
  activeTab: SidebarTab;
  onSelectProject: (proj: Project) => void;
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
  onSelectProject, 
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
  const [checkoutCard, setCheckoutCard] = useState("");
  const [checkoutExpiry, setCheckoutExpiry] = useState("");
  const [checkoutCvv, setCheckoutCvv] = useState("");
  const [checkoutName, setCheckoutName] = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [funnelStageHover, setFunnelStageHover] = useState<string | null>(null);

  // Settings sub-tab state
  const [settingsPanel, setSettingsPanel] = useState<'profile' | 'plans' | 'usage' | 'api'>('plans');

  const generationSteps = [
    "Analyzing brand requirements...",
    "Selecting premium typography and color pairings...",
    "Synthesizing persuasive copy blocks...",
    "Structuring responsive visual sections...",
    "Assembling code blocks..."
  ];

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

  // Geocoding helper for Target Area / City
  const getCityCoordinates = async (city: string, apiKey?: string): Promise<{ lat: number; lng: number }> => {
    const normalized = city.trim().toLowerCase();
    
    const cityDict: Record<string, { lat: number; lng: number }> = {
      milan: { lat: 45.4642, lng: 9.1900 },
      milano: { lat: 45.4642, lng: 9.1900 },
      boston: { lat: 42.3601, lng: -71.0589 },
      london: { lat: 51.5074, lng: -0.1278 },
      paris: { lat: 48.8566, lng: 2.3522 },
      tokyo: { lat: 35.6762, lng: 139.6503 },
      rome: { lat: 41.9028, lng: 12.4964 },
      roma: { lat: 41.9028, lng: 12.4964 },
      "new york": { lat: 40.7128, lng: -74.0060 },
      ny: { lat: 40.7128, lng: -74.0060 },
      nyc: { lat: 40.7128, lng: -74.0060 },
      "san francisco": { lat: 37.7749, lng: -122.4194 },
      sf: { lat: 37.7749, lng: -122.4194 },
      "los angeles": { lat: 34.0522, lng: -118.2437 },
      la: { lat: 34.0522, lng: -118.2437 },
      chicago: { lat: 41.8781, lng: -87.6298 },
      sydney: { lat: -33.8688, lng: 151.2093 },
      berlin: { lat: 52.5200, lng: 13.4050 },
      madrid: { lat: 40.4168, lng: -3.7038 },
      barcelona: { lat: 41.3851, lng: 2.1734 },
      toronto: { lat: 43.6532, lng: -79.3832 },
    };

    if (cityDict[normalized]) {
      return cityDict[normalized];
    }

    try {
      const response = await fetch('/api/geocode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.results && data.results[0]?.geometry?.location) {
          const loc = data.results[0].geometry.location;
          return { lat: loc.lat, lng: loc.lng };
        }
      }
    } catch (err) {
      console.error("Geocoding fetch failed:", err);
    }

    // Deterministic hashing fallback for other cities
    let hash = 0;
    for (let i = 0; i < city.length; i++) {
      hash = city.charCodeAt(i) + ((hash << 5) - hash);
    }
    const lat = 35 + (Math.abs(hash % 200) / 10);
    const lng = -10 + (Math.abs((hash >> 3) % 400) / 10);
    return { lat, lng };
  };

  const getMockAddresses = (city: string): string[] => {
    const norm = city.toLowerCase();
    if (norm.includes("milan") || norm.includes("milano")) {
      return [
        "Via Monte Napoleone 12, Milan, Italy",
        "Corso Buenos Aires 45, Milan, Italy",
        "Via Dante 8, Milan, Italy",
        "Piazza del Duomo 3, Milan, Italy",
        "Corso Como 10, Milan, Italy"
      ];
    }
    if (norm.includes("london")) {
      return [
        "221B Baker St, London, UK",
        "45 Piccadilly, London, UK",
        "12 Wardour St, London, UK",
        "88 Regent St, London, UK",
        "104 Shoreditch High St, London, UK"
      ];
    }
    if (norm.includes("paris")) {
      return [
        "15 Rue de Rivoli, Paris, France",
        "82 Avenue des Champs-Élysées, Paris, France",
        "4 Boulevard Saint-Germain, Paris, France",
        "29 Rue de Belleville, Paris, France",
        "12 Rue Vieille-du-Temple, Paris, France"
      ];
    }
    if (norm.includes("tokyo")) {
      return [
        "3-12-4 Minami-Aoyama, Tokyo, Japan",
        "1-21-1 Shibuya, Tokyo, Japan",
        "5-10-1 Ginza, Tokyo, Japan",
        "2-4-8 Shinjuku, Tokyo, Japan",
        "1-1-2 Roppongi, Tokyo, Japan"
      ];
    }
    if (norm.includes("rome") || norm.includes("roma")) {
      return [
        "Via del Corso 112, Rome, Italy",
        "Piazza di Spagna 45, Rome, Italy",
        "Via Veneto 88, Rome, Italy",
        "Via dei Condotti 12, Rome, Italy",
        "Viale di Trastevere 204, Rome, Italy"
      ];
    }
    return [
      `294 Broadway, ${city}, USA`,
      `42 Main Street, ${city}, USA`,
      `128 Oak Avenue, ${city}, USA`,
      `12 Commonwealth Road, ${city}, USA`,
      `220 Pine Street, ${city}, USA`
    ];
  };

  const getMockPhones = (city: string): string[] => {
    const norm = city.toLowerCase();
    if (norm.includes("milan") || norm.includes("milano") || norm.includes("rome") || norm.includes("roma")) {
      return [
        "+39 02 555 0143",
        "+39 02 555 0982",
        "+39 02 555 1211",
        "+39 02 555 4422",
        "+39 02 555 9988"
      ];
    }
    if (norm.includes("london")) {
      return [
        "+44 20 7946 0143",
        "+44 20 7946 0982",
        "+44 20 7946 1211",
        "+44 20 7946 4422",
        "+44 20 7946 9988"
      ];
    }
    if (norm.includes("paris")) {
      return [
        "+33 1 42 27 01 43",
        "+33 1 42 27 09 82",
        "+33 1 42 27 12 11",
        "+33 1 42 27 44 22",
        "+33 1 42 27 99 88"
      ];
    }
    if (norm.includes("tokyo")) {
      return [
        "+81 3 5555 0143",
        "+81 3 5555 0982",
        "+81 3 5555 1211",
        "+81 3 5555 4422",
        "+81 3 5555 9988"
      ];
    }
    return [
      "(617) 555-0143",
      "(617) 555-0982",
      "(617) 555-1211",
      "(617) 555-4422",
      "(617) 555-9988"
    ];
  };

  // Lead finder scanning
  const handleScanLeads = async () => {
    // Check usage limits
    if (!incrementUses(1)) return;

    setIsScanningLeads(true);
    setSelectedLead(null);
    setGeneratedPitch(null);

    try {
      const coords = await getCityCoordinates(leadCity, googleMapsKey);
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

  const [activeLesson, setActiveLesson] = useState<{ title: string; subtitle: string; content: string; keyTakeaways: string[] } | null>(null);
  const [mainToast, setMainToast] = useState<string | null>(null);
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

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: finalPrompt })
      });

      if (!response.ok) throw new Error("Generation request failed");
      const data = await response.json();
      
      const newProj: Project = {
        id: `proj-${Date.now()}`,
        name: data.name || "Custom Project",
        description: data.description || finalPrompt,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'draft',
        colors: data.colors || {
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
        sections: data.sections || []
      };

      setTimeout(() => {
        onAddProject(newProj);
        onSelectProject(newProj);
        setIsGenerating(false);
        setPrompt("");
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
      {/* Immersive Full-Screen AI Loading Screen */}
      {isGenerating && (
        <div className="fixed inset-0 z-[99999] bg-slate-950/90 backdrop-blur-xl flex flex-col items-center justify-center text-center p-6">
          <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-8 relative">
            <Sparkles className="w-8 h-8 text-indigo-400 animate-pulse" />
            <div className="absolute inset-0 rounded-full border border-indigo-500/40 border-t-transparent animate-spin"></div>
          </div>
          <h2 className="font-display font-bold text-2xl text-white tracking-tight mb-2">Architecting Digital Canvas</h2>
          <p className="text-slate-400 text-sm max-w-sm font-medium h-6">
            {generationSteps[generationStep]}
          </p>
          <div className="w-56 bg-slate-800 h-1.5 rounded-full overflow-hidden mt-8">
            <div 
              className="bg-gradient-to-r from-violet-500 to-indigo-500 h-full rounded-full transition-all duration-1000"
              style={{ width: `${((generationStep + 1) / generationSteps.length) * 100}%` }}
            ></div>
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
        <div className="max-w-4xl mx-auto flex flex-col gap-6">
          
          {/* Centered Hero Section */}
          <div id="dashboard-hero" className="flex flex-col items-center text-center mt-2">
            {/* Pill Badge */}
            <div className="bg-white rounded-full px-4 py-1 shadow-sm shadow-indigo-100/60 border border-slate-100 flex items-center gap-2 mb-4 group hover:border-slate-200 transition-all cursor-pointer">
              <span className="bg-indigo-600 text-[9px] font-bold text-white px-2 py-0.5 rounded-full uppercase tracking-wider">
                Active
              </span>
              <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                Gemini 1.5 Flash Model is live <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </div>

            {/* Headline */}
            <h1 className="font-display font-extrabold text-3xl md:text-4xl text-slate-800 tracking-tight leading-none mb-2">
              What's on your mind?
            </h1>
            <p className="text-xs font-medium text-slate-400 max-w-lg mb-6">
              Describe your website idea. Corvane will design visual themes, copywriting, and compile modular responsive components in seconds.
            </p>

            {/* Prompt Input Area */}
            <form onSubmit={handleGenerateWebsite} className="w-full max-w-2xl relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-indigo-500 rounded-[24px] blur-xl opacity-20 group-focus-within:opacity-30 transition-opacity"></div>
              <div className="relative bg-white border border-slate-100 rounded-[24px] shadow-lg shadow-slate-100/80 p-3 flex flex-col gap-3 group-focus-within:border-indigo-100 transition-all">
                <textarea
                  id="prompt-textarea"
                  rows={2}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., A boutique retro record shop in London with a minimalist catalog and cozy listening room bookings..."
                  className="w-full bg-transparent px-4 pt-2 text-slate-700 placeholder:text-slate-400/80 font-medium text-sm focus:outline-none resize-none leading-relaxed"
                />
                
                <div className="flex items-center justify-between border-t border-slate-100/60 pt-2.5 px-3">
                  <div className="flex items-center gap-1">
                    <button 
                      type="button" 
                      className="w-9 h-9 rounded-xl hover:bg-slate-50 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      title="Attach File"
                    >
                      <Plus className="w-4.5 h-4.5" />
                    </button>
                    <button 
                      type="button" 
                      className="w-9 h-9 rounded-xl hover:bg-slate-50 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      title="Add Media Link"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="submit"
                    id="submit-prompt-btn"
                    disabled={!prompt.trim() || isGenerating}
                    className="w-10 h-10 rounded-full bg-gradient-to-r from-violet-600 to-indigo-500 text-white flex items-center justify-center hover:opacity-95 shadow-md shadow-indigo-100 disabled:opacity-40 disabled:pointer-events-none disabled:shadow-none cursor-pointer transition-all hover:scale-105 active:scale-95"
                  >
                    <Send className="w-4 h-4 rotate-0" />
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Project List */}
          <div 
            id="projects-panel" 
            className="bg-white border border-slate-100 rounded-3xl shadow-sm shadow-slate-100/40 p-5 md:p-6 flex flex-col gap-4"
          >
            {/* Header & Segments */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-100/80 pb-4">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-800">Your Workspaces</h2>
                <p className="text-xs text-slate-400 font-semibold">Manage and publish your generated websites.</p>
              </div>

              {/* Segmented Toggle Control */}
              <div className="flex items-center bg-slate-100/80 p-1 rounded-xl">
                <button
                  onClick={() => setToggleTab('all')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${toggleTab === 'all' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  My projects
                </button>
                <button
                  onClick={() => setToggleTab('recent')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${toggleTab === 'recent' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Recently viewed
                </button>
              </div>
            </div>

            {/* PROJECTS GRID LIST */}
            {filteredProjects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredProjects.map((proj) => (
                  <div 
                    key={proj.id}
                    id={`project-card-${proj.id}`}
                    className="group border border-slate-100 rounded-3xl bg-slate-50/50 p-5 flex flex-col justify-between hover:border-slate-200 hover:bg-white hover:shadow-xl hover:shadow-slate-100/40 transition-all duration-300"
                  >
                    <div>
                      {/* Card Header Tag */}
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[9px] font-bold tracking-widest font-mono text-slate-400 bg-slate-100 p-1 px-2 rounded-lg">
                          VITE SPA TEMPLATE
                        </span>
                        <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          proj.status === 'published' 
                            ? 'bg-emerald-500/5 text-emerald-500 border-emerald-500/10' 
                            : 'bg-amber-500/5 text-amber-500 border-amber-500/10'
                        }`}>
                          {proj.status}
                        </span>
                      </div>

                      {/* Info */}
                      <h3 className="font-display font-bold text-base text-slate-800 mb-1 group-hover:text-indigo-600 transition-colors">
                        {proj.name}
                      </h3>
                      <p className="text-xs text-slate-400 font-semibold line-clamp-2 leading-relaxed mb-4">
                        {proj.description}
                      </p>
                    </div>

                    <div className="border-t border-slate-100 pt-4 flex items-center justify-between gap-2">
                      <button 
                        onClick={() => onSelectProject(proj)}
                        className="bg-indigo-50/60 hover:bg-indigo-50 text-indigo-600 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Laptop className="w-3.5 h-3.5" />
                        Edit in Builder
                      </button>

                      <button 
                        onClick={() => onDeleteProject(proj.id)}
                        className="w-8.5 h-8.5 rounded-xl hover:bg-rose-50 hover:text-rose-600 text-slate-400 flex items-center justify-center transition-colors cursor-pointer"
                        title="Delete Project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* EMPTY STATE */
              <div id="projects-empty-state" className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 rounded-full bg-indigo-50 flex items-center justify-center mb-4 text-indigo-500">
                  <Sparkles className="w-6 h-6 animate-pulse text-indigo-500" />
                </div>
                <h3 className="font-display font-bold text-slate-800 text-base mb-1">No projects yet</h3>
                <p className="text-xs font-medium text-slate-400 max-w-xs mb-6">
                  Ready to test Corvane? Describe a website idea or start from templates.
                </p>
                
                <button
                  onClick={() => {
                    setPrompt("Artisanal Japanese matcha tea cafe with minimal product listings & calm visual style");
                    document.getElementById("prompt-textarea")?.focus();
                  }}
                  className="bg-gradient-to-r from-violet-600 to-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-full flex items-center gap-1.5 hover:opacity-95 shadow-md shadow-indigo-100 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Try Cafe Template
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW: BUILDER LAUNCHER (If activeTab === 'builder' and no project is open) */}
      {activeTab === 'builder' && (
        <div className="max-w-4xl mx-auto flex flex-col gap-8 font-sans">
          <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Paintbrush className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-display font-extrabold text-2xl text-slate-800">Corvane Builder</h1>
                <p className="text-xs text-slate-400 font-semibold mt-0.5">Bring your digital ideas to life with visual theme synthesis and interactive copy-blocks.</p>
              </div>
            </div>

            <div className="border-t border-slate-100/80 pt-6 mt-6 flex flex-col gap-6">
              <div className="bg-indigo-50/20 border border-indigo-100/50 rounded-2xl p-5 flex flex-col gap-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-200 to-violet-100 rounded-full blur-3xl opacity-30"></div>
                <div className="flex items-center gap-2 text-indigo-700 font-extrabold text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>AI Builder Copilot Chatbox</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  Specify details about your target client, brand style, colors, or core mission. Our model will instantly architect a premium modular layout for your agency client.
                </p>

                {/* The Chatbox inside the builder */}
                <form onSubmit={handleGenerateWebsite} className="w-full relative group mt-2">
                  <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-indigo-500 rounded-2xl blur-lg opacity-15 group-focus-within:opacity-25 transition-opacity"></div>
                  <div className="relative bg-white border border-slate-150 rounded-2xl shadow-sm p-3 flex flex-col gap-3 group-focus-within:border-indigo-500 transition-all">
                    <textarea
                      id="builder-prompt-textarea"
                      rows={3}
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="e.g. Design a sleek responsive portfolios page for a digital product designer in Paris, with minimalist dark aesthetics, grid layout of case studies, and smooth contact forms..."
                      className="w-full bg-transparent px-3 pt-2.5 text-slate-700 placeholder:text-slate-400 font-medium text-xs focus:outline-none resize-none leading-relaxed"
                    />
                    
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 px-2">
                      <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                        ✨ Prompt Synthesis Active
                      </span>
                      <button
                        type="submit"
                        disabled={!prompt.trim() || isGenerating}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-40 transition-all"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Assemble Site
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              {/* Or Open Existing Project section */}
              {projects.length > 0 && (
                <div className="border-t border-slate-100 pt-6 flex flex-col gap-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Work on Existing Drafts</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {projects.map((proj) => (
                      <div 
                        key={proj.id} 
                        className="p-4 bg-white border border-slate-150 hover:border-indigo-500 rounded-2xl flex items-center justify-between gap-3 transition-all shadow-sm"
                      >
                        <div className="min-w-0 flex-1">
                          <h5 className="text-xs font-bold text-slate-800 truncate">{proj.name}</h5>
                          <span className="text-[10px] text-slate-400 font-semibold truncate block mt-0.5">{proj.description}</span>
                        </div>
                        <button 
                          onClick={() => onSelectProject(proj)}
                          className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-xs font-bold px-3 py-1.5 rounded-xl flex-shrink-0 cursor-pointer"
                        >
                          Open
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* VIEW: LEAD FINDER */}
      {activeTab === 'leads' && (
        <div className="max-w-6xl mx-auto flex flex-col gap-6 font-sans">
          {/* Header Banner */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 md:p-6 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div>
              <h1 className="font-display font-extrabold text-xl text-slate-800 flex items-center gap-2">
                <Compass className="w-5 h-5 text-indigo-600 animate-spin-slow" />
                AI Lead Finder
              </h1>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                Pinpoint high-outreach business leads without active websites on our integrated Google Map.
              </p>
            </div>
            
            {/* Plan indicator */}
            <div className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-2.5 flex items-center gap-3">
              <Zap className="w-4 h-4 text-amber-500" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Search Limit</span>
                <span className="text-xs font-extrabold text-indigo-600">
                  {plan === 'rookie' ? "3 leads/scan (Rookie)" : plan === 'core' ? "5 leads/scan (Core)" : plan === 'plus' ? "10 leads/scan (Plus)" : "Unlimited leads/scan (Ultimate)"}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Controls & Lead List */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex flex-col gap-4">
                <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Search className="w-4.5 h-4.5 text-indigo-500" />
                  Search Parameters
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Niche Category</label>
                    <input 
                      type="text" 
                      value={leadNiche} 
                      onChange={(e) => setLeadNiche(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-semibold"
                      placeholder="e.g. Artisanal Cafe"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Target Area / City</label>
                    <input 
                      type="text" 
                      value={leadCity} 
                      onChange={(e) => setLeadCity(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-semibold"
                      placeholder="e.g. Boston"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <div className="w-full sm:w-auto">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1.5">Reputation / Review Stars</label>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setTargetStars("all")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${targetStars === "all" ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"}`}
                      >
                        All Rating
                      </button>
                      <button
                        onClick={() => setTargetStars("medium")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${targetStars === "medium" ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"}`}
                      >
                        &lt; 4.5 Stars
                      </button>
                      <button
                        onClick={() => setTargetStars("low")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${targetStars === "low" ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"}`}
                      >
                        &lt; 3.5 Stars
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={handleScanLeads}
                    disabled={isScanningLeads || !leadNiche || !leadCity}
                    className="w-full sm:w-auto bg-gradient-to-r from-violet-600 to-indigo-500 hover:opacity-95 text-white font-bold text-xs px-6 py-3 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md shadow-indigo-100 cursor-pointer self-end"
                  >
                    <Search className="w-4 h-4" />
                    {isScanningLeads ? "Scanning radar..." : "Scan Area"}
                  </button>
                </div>
              </div>

              {/* Scanned Results */}
              <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex-1 flex flex-col gap-4 min-h-[350px]">
                <div className="flex justify-between items-center border-b border-slate-50 pb-3">
                  <h3 className="font-display font-bold text-slate-800 text-sm">Prospect Results</h3>
                  <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full uppercase">
                    {scannedLeads.length} leads listed
                  </span>
                </div>

                {scannedLeads.length > 0 ? (
                  <div className="flex flex-col gap-3 overflow-y-auto max-h-[380px] pr-1.5 scrollbar-thin">
                    {scannedLeads.map(lead => {
                      const isSelected = selectedLead?.id === lead.id;
                      return (
                        <div 
                          key={lead.id}
                          onClick={() => setSelectedLead(lead)}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2.5 hover:shadow-md ${
                            isSelected ? "border-indigo-500 bg-indigo-50/20" : "border-slate-100 bg-slate-50/40 hover:bg-white"
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                                {lead.name}
                              </h4>
                              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{lead.formattedAddress}</p>
                            </div>
                            <span className="text-[9px] font-bold uppercase tracking-wide text-rose-500 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-lg flex items-center gap-1 flex-shrink-0">
                              <Lock className="w-2.5 h-2.5" />
                              No Website
                            </span>
                          </div>

                          <div className="flex items-center justify-between border-t border-dashed border-slate-200/60 pt-2.5">
                            <div className="flex gap-2">
                              <span className="text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-lg flex items-center gap-1">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {lead.rating} rating
                              </span>
                              <span className="text-[9px] font-bold text-slate-500 bg-slate-150 px-2 py-0.5 rounded-lg">
                                {lead.score}
                              </span>
                            </div>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleGeneratePitch(lead);
                              }}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] px-3 py-1.5 rounded-xl flex items-center gap-1 transition-all"
                            >
                              <Sparkles className="w-3 h-3 text-white" />
                              Pitch Concept
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center mb-3">
                      <Compass className="w-6 h-6 text-indigo-500 animate-pulse" />
                    </div>
                    <span className="text-xs font-bold text-slate-700">No leads scanned yet</span>
                    <p className="text-[11px] text-slate-400 max-w-xs mt-1 leading-relaxed">
                      Enter a niche and location above and click "Scan Area" to pinpoint local businesses with high outreach potential!
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Google Maps Panel */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              <div className="bg-white border border-slate-100 rounded-3xl p-4 shadow-sm h-[400px] overflow-hidden relative flex flex-col">
                <div className="flex justify-between items-center mb-3 px-1">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                    <Star className="w-4 h-4 text-indigo-500 animate-pulse" />
                    Interactive Map Canvas
                  </span>
                  
                  {!hasValidMapKey && (
                    <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg">
                      Map Sandbox Simulation
                    </span>
                  )}
                </div>

                <div className="flex-1 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/50 relative">
                  {hasValidMapKey ? (
                    <APIProvider apiKey={googleMapsKey} version="weekly">
                      <Map
                        center={centerCoord}
                        zoom={12}
                        mapId="DEMO_MAP_ID"
                        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                        style={{ width: '100%', height: '100%' }}
                      >
                        {scannedLeads.map((lead) => (
                          <AdvancedMarker 
                            key={lead.id} 
                            position={{ lat: lead.lat, lng: lead.lng }}
                            onClick={() => setSelectedLead(lead)}
                          >
                            <Pin background="#6366F1" glyphColor="#fff" borderColor="#4F46E5" />
                          </AdvancedMarker>
                        ))}
                      </Map>
                    </APIProvider>
                  ) : (
                    // Beautiful custom SVG/CSS vector map visualization
                    <div className="absolute inset-0 bg-slate-50 flex items-center justify-center select-none overflow-hidden">
                      {/* Grid overlay */}
                      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:24px_24px] opacity-40"></div>
                      
                      {/* Compass dial */}
                      <div className="w-72 h-72 rounded-full border border-dashed border-indigo-200 flex items-center justify-center animate-spin-slow opacity-60">
                        <div className="w-48 h-48 rounded-full border border-dashed border-indigo-300"></div>
                      </div>

                      {/* Radar animation sweep */}
                      {isScanningLeads && (
                        <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/10 to-transparent animate-pulse rounded-full blur-2xl"></div>
                      )}

                      {/* Vector Map Pins */}
                      {scannedLeads.map((lead) => {
                        const isSelected = selectedLead?.id === lead.id;
                        // Transform lat/lng coordinates to visual percentage markers relative to centerCoord
                        const topPct = 50 - (lead.lat - centerCoord.lat) * 2000;
                        const leftPct = 50 + (lead.lng - centerCoord.lng) * 2000;
                        return (
                          <button
                            key={lead.id}
                            onClick={() => setSelectedLead(lead)}
                            className="absolute -translate-x-1/2 -translate-y-1/2 group transition-transform hover:scale-110 active:scale-95 cursor-pointer z-10"
                            style={{ top: `${topPct}%`, left: `${leftPct}%` }}
                          >
                            <div className="relative">
                              <MapPin className={`w-7 h-7 filter drop-shadow-md transition-colors ${isSelected ? "text-rose-500" : "text-indigo-600 group-hover:text-indigo-500"}`} />
                              <span className="absolute top-1 left-1.5 text-[8px] font-bold text-white leading-none">
                                {lead.rating.toFixed(1)}
                              </span>
                            </div>
                          </button>
                        );
                      })}

                      {/* Splash prompt overlay if no Map Key */}
                      <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm p-3.5 rounded-2xl border border-slate-150 shadow-md text-center">
                        <span className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
                          For real Google Maps integration, configure your Map API Key in Settings under Integration Keys!
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Pitch Outreach Creator */}
              {selectedLead && (
                <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4">
                  <div className="flex justify-between items-center border-b border-slate-50 pb-2.5">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wide">Client Pitch Desk</span>
                      <h3 className="font-display font-bold text-slate-800 text-sm mt-0.5">Target: {selectedLead.name}</h3>
                    </div>
                    <button 
                      onClick={() => setSelectedLead(null)}
                      className="text-xs text-slate-400 hover:text-slate-600 font-semibold cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>

                  {isGeneratingPitch ? (
                    <div className="py-12 text-center flex flex-col items-center justify-center">
                      <Sparkles className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
                      <span className="text-xs font-semibold text-slate-600">Drafting personalized sales copy...</span>
                    </div>
                  ) : generatedPitch ? (
                    <div className="flex flex-col gap-3">
                      <div className="flex justify-between items-center bg-slate-50 p-2.5 px-4 rounded-xl border border-slate-100">
                        <span className="text-xs font-bold text-slate-700 truncate">
                          Subject: {generatedPitch.subject}
                        </span>
                        
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(`Subject: ${generatedPitch.subject}\n\n${generatedPitch.body}`);
                            setPitchCopied(true);
                            setTimeout(() => setPitchCopied(false), 2000);
                          }}
                          className="text-[10px] font-bold text-indigo-600 bg-white border border-slate-200 px-2.5 py-1 rounded-lg flex items-center gap-1.5 hover:border-indigo-300"
                        >
                          {pitchCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {pitchCopied ? "Copied" : "Copy"}
                        </button>
                      </div>

                      <textarea
                        value={generatedPitch.body}
                        rows={7}
                        readOnly
                        className="w-full bg-slate-50/50 border border-slate-100 rounded-2xl p-4 font-mono text-xs text-slate-600 leading-relaxed focus:outline-none resize-none"
                      />
                    </div>
                  ) : (
                    <div className="py-6 text-center flex flex-col items-center justify-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <Sparkles className="w-6 h-6 text-slate-400 mb-2" />
                      <span className="text-xs font-bold text-slate-600">AI Pitch Pitchbook ready</span>
                      <p className="text-[11px] text-slate-400 max-w-xs mt-1">
                        Click "Pitch Concept" on this prospect to draft an outreach proposal customized for their review stars.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW: FINANCE HUB */}
      {activeTab === 'finance' && (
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

        </motion.div>
      </AnimatePresence>
    </main>
  );
}
