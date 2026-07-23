import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Send, 
  Paperclip, 
  Mic, 
  History, 
  Clock, 
  ArrowLeft, 
  ArrowRight,
  Monitor, 
  Smartphone, 
  Search, 
  Check, 
  RotateCcw, 
  Code, 
  Share2, 
  ExternalLink, 
  ChevronRight, 
  AlertTriangle, 
  X, 
  Wand2, 
  Palette, 
  Layers, 
  Eye, 
  RefreshCw, 
  CheckCircle2, 
  Image as ImageIcon,
  MessageSquare,
  Globe,
  Sliders,
  Copy
} from 'lucide-react';
import { Project, SiteSection, GenerationResponse } from '../types';

interface WebBuilderProps {
  project: Project | null;
  onUpdateProject: (project: Project) => void;
  onBack: () => void;
  onTabChange: (tab: string) => void;
  incrementUses: (amount?: number) => boolean;
  usesUsedToday: number;
  maxUses: number;
  plan: string;
}

export interface VersionItem {
  id: string;
  versionNumber: number;
  timestamp: string;
  label: string;
  projectState: Project;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  clarificationOptions?: {
    question: string;
    choices: string[];
    allowCustom?: boolean;
  };
  progressStatus?: string;
  attachedImage?: string;
}

export const WebBuilder: React.FC<WebBuilderProps> = ({
  project,
  onUpdateProject,
  onBack,
  onTabChange,
  incrementUses,
  usesUsedToday,
  maxUses,
  plan
}) => {
  // Global / Builder States
  const [activeProject, setActiveProject] = useState<Project | null>(project);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState<string>('');
  
  // Versions
  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [showVersionHistory, setShowVersionHistory] = useState<boolean>(false);
  const [versionToRevert, setVersionToRevert] = useState<VersionItem | null>(null);

  // Layout & View Mode
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [mobileActiveTab, setMobileActiveTab] = useState<'chat' | 'preview'>('chat');

  // Generation Loading State (Upper Middle Progress + Lower Middle Questionnaire)
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [genStepIndex, setGenStepIndex] = useState<number>(0);
  const [selectedStylePref, setSelectedStylePref] = useState<string>('Minimalist & Clean');

  // Edit State
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [streamingProgressMsg, setStreamingProgressMsg] = useState<string | null>(null);

  // Attachments & Code Modal
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [showCodeModal, setShowCodeModal] = useState<boolean>(false);

  // Toasts
  const [toast, setToast] = useState<string | null>(null);
  const [publishStatus, setPublishStatus] = useState<'idle' | 'publishing' | 'published'>('idle');

  // Custom choice input state for clarifying questions
  const [customAnswer, setCustomAnswer] = useState<string>('');

  const chatBottomRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Scroll chat to bottom on new messages
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingProgressMsg]);

  // Sync project prop if provided
  useEffect(() => {
    if (project) {
      setActiveProject(project);
      if (versions.length === 0) {
        setVersions([{
          id: 'v1',
          versionNumber: 1,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          label: 'Initial Workspace State',
          projectState: project
        }]);
      }
    }
  }, [project]);

  // Progress message sequence for generation loading state
  const GEN_PROGRESS_STEPS = [
    "Analyzing business requirements...",
    "Writing high-converting Hero section copy...",
    "Synthesizing cohesive color palette & typography...",
    "Structuring responsive grid components...",
    "Finalizing SEO metadata & call-to-actions..."
  ];

  // Helper to append a version
  const saveVersionSnapshot = (label: string, projState: Project) => {
    const nextVerNumber = versions.length + 1;
    const newVer: VersionItem = {
      id: `v-${Date.now()}`,
      versionNumber: nextVerNumber,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      label,
      projectState: JSON.parse(JSON.stringify(projState))
    };
    setVersions(prev => [newVer, ...prev]);
  };

  // Handle prompt submission
  const handleSubmitPrompt = async (e?: React.FormEvent, directPrompt?: string) => {
    if (e) e.preventDefault();
    const promptToUse = (directPrompt || inputPrompt).trim();
    if (!promptToUse && !attachedImage) return;

    // Check usage limits
    const allowed = incrementUses(1);
    if (!allowed) {
      showToast("⚡ Daily credit limit reached! Upgrade your plan in Settings to unlock more generations.");
      return;
    }

    const userMsgId = `msg-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: promptToUse,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachedImage: attachedImage || undefined
    };

    setMessages(prev => [...prev, userMsg]);
    setInputPrompt('');
    setAttachedImage(null);

    // If active project exists, it's an EDIT flow.
    if (activeProject) {
      await handleEditFlow(promptToUse, userMsgId);
    } else {
      // Starting State -> Initial Generation Flow
      await handleInitialGenerationFlow(promptToUse);
    }
  };

  // INITIAL GENERATION FLOW
  const handleInitialGenerationFlow = async (userPrompt: string) => {
    // Check if prompt is vague or missing key details (ambiguity check)
    const isShortOrVague = userPrompt.length < 30 || (!userPrompt.toLowerCase().includes("restaurant") && !userPrompt.toLowerCase().includes("gym") && !userPrompt.toLowerCase().includes("clinic") && !userPrompt.toLowerCase().includes("agency") && !userPrompt.toLowerCase().includes("coffee") && !userPrompt.toLowerCase().includes("portfolio") && !userPrompt.toLowerCase().includes("app") && !userPrompt.toLowerCase().includes("shop"));

    if (isShortOrVague) {
      // Ask clarifying question in chat
      const clarifyMsg: ChatMessage = {
        id: `msg-clarify-${Date.now()}`,
        sender: 'ai',
        text: `Great start! To help me tailor your site structure perfectly, which business niche or industry fits best?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        clarificationOptions: {
          question: "Select a primary industry style:",
          choices: [
            "Local Artisanal Coffee & Bakery",
            "High-Performance Fitness Gym",
            "Modern Dental & Medical Clinic",
            "Creative Agency & Tech SaaS",
            "Bespoke Personal Portfolio"
          ],
          allowCustom: true
        }
      };
      setMessages(prev => [...prev, clarifyMsg]);
      return;
    }

    // Begin Generation Loading State
    setIsGenerating(true);
    setGenStepIndex(0);

    const stepInterval = setInterval(() => {
      setGenStepIndex(prev => {
        if (prev < GEN_PROGRESS_STEPS.length - 1) return prev + 1;
        clearInterval(stepInterval);
        return prev;
      });
    }, 1200);

    try {
      // Call generate endpoint
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: `${userPrompt} (Visual Style: ${selectedStylePref})` })
      });

      const data = await res.json();
      clearInterval(stepInterval);

      if (!res.ok) {
        throw new Error(data.error || "Generation request failed");
      }

      // Build new Project object
      const newProj: Project = {
        id: `proj-${Date.now()}`,
        name: data.name || "Generated Brand Experience",
        description: data.description || "AI-generated web platform",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'draft',
        colors: data.colors || {
          primary: '#5865F2',
          secondary: '#EEF2FF',
          background: '#FAFAFC',
          text: '#0F172A',
          accent: '#A855F7'
        },
        fonts: data.fonts || {
          heading: 'Space Grotesk',
          body: 'Inter'
        },
        sections: data.sections || []
      };

      setActiveProject(newProj);
      onUpdateProject(newProj);
      saveVersionSnapshot("Version 1: Initial Generation", newProj);

      setIsGenerating(false);

      // Add AI summary message to chat
      const aiSummaryMsg: ChatMessage = {
        id: `msg-summary-${Date.now()}`,
        sender: 'ai',
        text: `✨ I've designed and generated your custom landing page for **${newProj.name}**!\n\n**Included Sections:**\n${newProj.sections.map(s => `• ${s.title} (${s.type})`).join('\n')}\n\nYou can refine any section, change colors, or adjust copy directly by typing in this chat.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiSummaryMsg]);
    } catch (err: any) {
      clearInterval(stepInterval);
      setIsGenerating(false);
      showToast("❌ Generation Error: " + (err.message || "Failed to generate site"));

      const errorMsg: ChatMessage = {
        id: `msg-err-${Date.now()}`,
        sender: 'ai',
        text: `⚠️ I ran into an issue generating the site layout: ${err.message || 'Please try again'}.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    }
  };

  // Handle choice selection for clarifying questions
  const handleSelectClarificationChoice = async (choiceText: string) => {
    const userChoiceMsg: ChatMessage = {
      id: `msg-choice-${Date.now()}`,
      sender: 'user',
      text: `Selected Option: ${choiceText}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, userChoiceMsg]);
    setCustomAnswer('');

    // Re-run initial generation with clarified prompt
    const lastUserPrompt = messages.filter(m => m.sender === 'user').slice(-1)[0]?.text || "Custom Web Design";
    const combinedPrompt = `${lastUserPrompt} - Business Category: ${choiceText}`;
    await handleInitialGenerationFlow(combinedPrompt);
  };

  // EDIT FLOW (Scoped / Full-site regeneration with streaming chat messages, NO loading screen)
  const handleEditFlow = async (editPrompt: string, userMsgId: string) => {
    if (!activeProject) return;
    setIsEditing(true);

    const lowerPrompt = editPrompt.toLowerCase();

    // Check if user specified scoped section
    let targetSectionType: string | null = null;
    if (lowerPrompt.includes("hero")) targetSectionType = "hero";
    else if (lowerPrompt.includes("feature")) targetSectionType = "features";
    else if (lowerPrompt.includes("testimonial") || lowerPrompt.includes("review")) targetSectionType = "testimonials";
    else if (lowerPrompt.includes("contact") || lowerPrompt.includes("form")) targetSectionType = "contact";
    else if (lowerPrompt.includes("footer")) targetSectionType = "footer";

    // Set streaming message in chat
    const editStatusText = targetSectionType 
      ? `Regenerating ${targetSectionType.toUpperCase()} section...`
      : `Updating site architecture and styling presets...`;
    
    setStreamingProgressMsg(editStatusText);

    try {
      // Simulate intelligent patch or call generate
      await new Promise(r => setTimeout(r, 1500));

      let updatedSections = [...activeProject.sections];
      let updatedColors = { ...activeProject.colors };
      let updatedFonts = { ...activeProject.fonts };

      // Handle color changes
      if (lowerPrompt.includes("dark") || lowerPrompt.includes("night")) {
        updatedColors = {
          primary: '#818CF8',
          secondary: '#1E1B4B',
          background: '#0F172A',
          text: '#F8FAFC',
          accent: '#C084FC'
        };
      } else if (lowerPrompt.includes("amber") || lowerPrompt.includes("warm") || lowerPrompt.includes("orange")) {
        updatedColors = {
          primary: '#D97706',
          secondary: '#FEF3C7',
          background: '#FFFDF9',
          text: '#1F2937',
          accent: '#F59E0B'
        };
      } else if (lowerPrompt.includes("emerald") || lowerPrompt.includes("green") || lowerPrompt.includes("mint")) {
        updatedColors = {
          primary: '#059669',
          secondary: '#D1FAE5',
          background: '#FAFCFB',
          text: '#064E3B',
          accent: '#10B981'
        };
      }

      // Handle scoped section edits vs full edit
      if (targetSectionType) {
        updatedSections = updatedSections.map(sec => {
          if (sec.type === targetSectionType) {
            return {
              ...sec,
              title: editPrompt.length > 20 ? editPrompt.slice(0, 60) : `${sec.title} (Updated)`,
              description: `Refined content based on your request: "${editPrompt}"`
            };
          }
          return sec;
        });
      } else {
        // Apply text update to main hero or general project details
        if (updatedSections.length > 0) {
          updatedSections[0] = {
            ...updatedSections[0],
            description: editPrompt.length > 15 ? editPrompt : updatedSections[0].description
          };
        }
      }

      const updatedProj: Project = {
        ...activeProject,
        colors: updatedColors,
        fonts: updatedFonts,
        sections: updatedSections,
        updatedAt: new Date().toISOString()
      };

      setActiveProject(updatedProj);
      onUpdateProject(updatedProj);

      const actionLabel = targetSectionType 
        ? `Updated ${targetSectionType.toUpperCase()} Section`
        : `Refined Styling & Layout`;

      saveVersionSnapshot(`Version ${versions.length + 1}: ${actionLabel}`, updatedProj);

      setStreamingProgressMsg(null);
      setIsEditing(false);

      // Add completion chat message
      const aiDoneMsg: ChatMessage = {
        id: `msg-done-${Date.now()}`,
        sender: 'ai',
        text: `✅ **Edit Applied!** I've updated the ${targetSectionType ? targetSectionType.toUpperCase() + ' section' : 'site design'} according to your instructions. Check out the live preview.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, aiDoneMsg]);

    } catch (err: any) {
      setStreamingProgressMsg(null);
      setIsEditing(false);
      showToast("❌ Edit Error: " + (err.message || "Failed to update project"));
    }
  };

  // Revert to Version
  const handleConfirmRevert = () => {
    if (!versionToRevert) return;
    const restoredProj = JSON.parse(JSON.stringify(versionToRevert.projectState));
    setActiveProject(restoredProj);
    onUpdateProject(restoredProj);

    saveVersionSnapshot(`Reverted to Version ${versionToRevert.versionNumber}`, restoredProj);

    const revertMsg: ChatMessage = {
      id: `msg-revert-${Date.now()}`,
      sender: 'ai',
      text: `🔄 **Reverted to Version ${versionToRevert.versionNumber}** ("${versionToRevert.label}"). Your live preview has been restored.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, revertMsg]);

    setVersionToRevert(null);
    setShowVersionHistory(false);
    showToast(`Restored site to Version ${versionToRevert.versionNumber}.`);
  };

  // Publish Site Action
  const handlePublishSite = async () => {
    if (!activeProject) return;
    setPublishStatus('publishing');
    try {
      const res = await fetch("/api/projects/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project: activeProject })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Publish failed");

      setPublishStatus('published');
      const publishedProj: Project = {
        ...activeProject,
        status: 'published',
        liveUrl: data.liveUrl
      };
      setActiveProject(publishedProj);
      onUpdateProject(publishedProj);
      showToast("🚀 Site deployed successfully! Click 'View Live' to open.");
    } catch (err: any) {
      setPublishStatus('idle');
      showToast("❌ Publish Error: " + (err.message || "Failed to publish"));
    }
  };

  // Attach Image Mock Handler
  const handleAttachImage = () => {
    const mockImage = "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=600&q=80";
    setAttachedImage(mockImage);
    showToast("📸 Reference screenshot attached!");
  };

  // Voice Dictation Mock Handler
  const handleVoiceDictation = () => {
    setInputPrompt("Redo the hero section with a bold headline and dark slate background");
    showToast("🎙️ Voice transcription captured!");
  };

  // RENDER STATE 1: EMPTY / STARTING STATE
  const isStartingState = !activeProject && messages.length === 0 && !isGenerating;

  return (
    <div className="w-full h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] bg-white text-slate-900 flex flex-col overflow-hidden relative font-sans select-none">
      
      {/* Toast Alert Banner */}
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-2xl border border-slate-700/50 flex items-center gap-2 animate-bounce">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* STATE 1: EMPTY / STARTING STATE Layout */}
      {isStartingState && (
        <div className="w-full h-full flex flex-col justify-between items-center relative overflow-hidden bg-white shrink-0">
          
          {/* Subtle Ambient Background Animation Blobs */}
          <div className="absolute top-1/4 left-1/3 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl animate-blob pointer-events-none" />
          <div className="absolute bottom-1/3 right-1/4 w-96 h-96 rounded-full bg-purple-500/10 blur-3xl animate-blob [animation-delay:4s] pointer-events-none" />

          {/* Top Bar for Empty State */}
          <div className="w-full p-4 flex justify-between items-center z-10 shrink-0">
            <button 
              onClick={onBack}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <div className="text-xs font-semibold text-slate-400">
              Corvane Web Architect
            </div>
          </div>

          {/* VISUAL CENTER: Centered Invitation to Find a Client */}
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4 max-w-md mx-auto z-10 my-auto shrink-0">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 p-0.5 shadow-xl shadow-indigo-500/15 mb-5 flex items-center justify-center animate-scale-pulse">
              <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center">
                <Wand2 className="w-8 h-8 text-indigo-600" />
              </div>
            </div>

            <h1 className="text-3xl font-extrabold font-display text-slate-900 tracking-tight mb-2">
              Find a Client
            </h1>
            <p className="text-slate-600 text-xs md:text-sm leading-relaxed mb-5 max-w-sm">
              Start building a website concept for a prospect, or locate unrepresented businesses nearby.
            </p>

            <button 
              onClick={() => onTabChange('leads')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs md:text-sm transition-all hover:scale-[1.02] shadow-md cursor-pointer"
            >
              <Search className="w-4 h-4 text-indigo-400" />
              <span>Discover Leads in Lead Finder</span>
            </button>
          </div>

          {/* FIXED BOTTOM CHAT BAR */}
          <div className="w-full max-w-2xl px-4 sm:px-6 pb-6 pr-20 md:pr-24 z-20 shrink-0">
            {attachedImage && (
              <div className="mb-2 inline-flex items-center gap-2 bg-slate-100 border border-slate-200 text-xs px-3 py-1.5 rounded-xl text-slate-700">
                <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                <span>Screenshot Reference Attached</span>
                <button onClick={() => setAttachedImage(null)} className="hover:text-red-600 ml-1">
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmitPrompt} className="relative bg-white border border-slate-200/90 rounded-2xl shadow-xl shadow-slate-200/50 p-2 flex items-center gap-2 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
              {/* Media Button on Left */}
              <button 
                type="button" 
                onClick={handleAttachImage}
                title="Attach Screenshot or Reference"
                className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer shrink-0"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              {/* Microphone Button on Left */}
              <button 
                type="button"
                onClick={handleVoiceDictation}
                title="Voice Dictation"
                className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer shrink-0"
              >
                <Mic className="w-4 h-4" />
              </button>

              {/* Text Input */}
              <input 
                type="text" 
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                placeholder="Start building"
                className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none px-2 font-sans"
              />

              {/* Compact Arrow Button */}
              <button 
                type="submit"
                disabled={!inputPrompt.trim() && !attachedImage}
                className="p-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-200 hover:opacity-95 disabled:opacity-40 disabled:shadow-none transition-all cursor-pointer flex items-center justify-center shrink-0"
                title="Generate Website"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
            
            <div className="text-center text-[11px] text-slate-400 mt-2 font-medium">
              Daily Credits Remaining: {Math.max(0, maxUses - usesUsedToday)} of {maxUses}
            </div>
          </div>
        </div>
      )}

      {/* GENERATION LOADING STATE (Upper Middle Progress + Lower Middle Questionnaire) */}
      {isGenerating && (
        <div className="w-full h-full bg-white flex flex-col justify-between items-center p-6 z-30 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-blue-50/30 via-indigo-50/20 to-white pointer-events-none" />

          {/* Upper Bar */}
          <div className="w-full flex justify-between items-center text-xs text-slate-400 z-10">
            <span className="font-bold tracking-widest text-indigo-600 uppercase">Corvane Engine</span>
            <span>Building Landing Page...</span>
          </div>

          {/* UPPER-MIDDLE: Progress Messaging */}
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md my-auto z-10">
            <div className="relative w-16 h-16 mb-6 flex items-center justify-center">
              <div className="absolute inset-0 rounded-2xl border-2 border-indigo-500/20 animate-ping" />
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 p-0.5 shadow-xl">
                <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center">
                  <RefreshCw className="w-7 h-7 text-indigo-600 animate-spin" />
                </div>
              </div>
            </div>

            <h2 className="text-lg font-bold font-display text-slate-900 mb-2">
              Synthesizing Website Schema
            </h2>
            <p className="text-sm font-semibold text-indigo-600 animate-pulse">
              {GEN_PROGRESS_STEPS[genStepIndex]}
            </p>

            {/* Slim progress bar */}
            <div className="w-64 h-1.5 bg-slate-100 rounded-full mt-4 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-500 rounded-full"
                style={{ width: `${((genStepIndex + 1) / GEN_PROGRESS_STEPS.length) * 100}%` }}
              />
            </div>
          </div>

          {/* LOWER-MIDDLE: Interface Style Questionnaire */}
          <div className="w-full max-w-xl bg-slate-50 border border-slate-200/80 rounded-2xl p-5 mb-8 z-10 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Refine Aesthetic Style
              </span>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              Select your preferred visual direction while the engine compiles your site:
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: "Minimalist & Clean", desc: "Monochrome, sleek layout" },
                { label: "Bold & Energetic", desc: "Vibrant indigo-purple gradients" },
                { label: "Dark Luxury", desc: "Deep slate, high contrast" },
                { label: "Warm Artisanal", desc: "Earthy tones, editorial serif" }
              ].map(opt => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setSelectedStylePref(opt.label)}
                  className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                    selectedStylePref === opt.label 
                      ? 'bg-white border-indigo-600 shadow-sm ring-2 ring-indigo-500/20' 
                      : 'bg-white/60 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-900">{opt.label}</span>
                    {selectedStylePref === opt.label && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 block">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STATE 2: ACTIVE BUILDER LAYOUT */}
      {!isStartingState && !isGenerating && (
        <div className="w-full h-full flex flex-col md:flex-row overflow-hidden bg-white">
          
          {/* MOBILE VIEW TOGGLE HEADER (Mobile only) */}
          <div className="md:hidden w-full bg-slate-900 text-white p-2.5 flex justify-between items-center border-b border-slate-800">
            <button onClick={onBack} className="p-1 text-slate-400 hover:text-white">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex bg-slate-800 p-1 rounded-lg gap-1 text-xs">
              <button 
                onClick={() => setMobileActiveTab('chat')}
                className={`px-3 py-1 rounded-md font-semibold transition-all ${mobileActiveTab === 'chat' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
              >
                Chat
              </button>
              <button 
                onClick={() => setMobileActiveTab('preview')}
                className={`px-3 py-1 rounded-md font-semibold transition-all ${mobileActiveTab === 'preview' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
              >
                Preview
              </button>
            </div>
            <button 
              onClick={() => setShowVersionHistory(true)}
              className="p-1 text-slate-400 hover:text-white"
            >
              <History className="w-4 h-4" />
            </button>
          </div>

          {/* LEFT PANEL: CHAT & EDIT ENGINE */}
          <div className={`w-full md:w-[380px] lg:w-[420px] h-full border-r border-slate-200/80 bg-white flex flex-col shrink-0 ${mobileActiveTab === 'preview' ? 'hidden md:flex' : 'flex'}`}>
            
            {/* Chat Panel Header */}
            <div className="p-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <button 
                  onClick={onBack}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer"
                  title="Back to Dashboard"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h2 className="text-sm font-bold font-display text-slate-900 truncate max-w-[180px]">
                    {activeProject?.name || 'Web Workspace'}
                  </h2>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>{activeProject?.status === 'published' ? 'Live Site' : 'Draft Mode'}</span>
                  </div>
                </div>
              </div>

              {/* Clock / Version History Button in Top Right */}
              <button 
                onClick={() => setShowVersionHistory(true)}
                className="p-2 rounded-xl border border-slate-200 hover:border-indigo-300 bg-white hover:bg-indigo-50/50 text-slate-700 hover:text-indigo-600 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                title="Version History & Revert"
              >
                <History className="w-4 h-4 text-indigo-600" />
                <span className="hidden sm:inline">v{versions.length}</span>
              </button>
            </div>

            {/* Chat Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
              {messages.map(msg => (
                <div key={msg.id} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed shadow-sm ${
                    msg.sender === 'user'
                      ? 'bg-slate-900 text-white rounded-br-none'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                  }`}>
                    {msg.attachedImage && (
                      <img src={msg.attachedImage} alt="Reference" className="w-full h-28 object-cover rounded-xl mb-2" />
                    )}
                    <div className="whitespace-pre-wrap">{msg.text}</div>

                    {/* Clarification Options if AI asked a question */}
                    {msg.clarificationOptions && (
                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                        <p className="font-bold text-slate-900 text-[11px]">
                          {msg.clarificationOptions.question}
                        </p>
                        <div className="flex flex-col gap-1.5">
                          {msg.clarificationOptions.choices.map((choice, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSelectClarificationChoice(choice)}
                              className="text-left px-3 py-2 rounded-xl bg-indigo-50/70 hover:bg-indigo-100/80 border border-indigo-200/60 text-indigo-900 text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-between"
                            >
                              <span>{choice}</span>
                              <ChevronRight className="w-3 h-3 text-indigo-600" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {msg.timestamp}
                  </span>
                </div>
              ))}

              {/* Streaming Progress Message during Edit (NO loading screen) */}
              {streamingProgressMsg && (
                <div className="flex flex-col items-start">
                  <div className="bg-indigo-50 border border-indigo-200 rounded-2xl rounded-bl-none p-3 text-xs text-indigo-900 font-medium flex items-center gap-2 animate-pulse">
                    <RefreshCw className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
                    <span>{streamingProgressMsg}</span>
                  </div>
                </div>
              )}

              <div ref={chatBottomRef} />
            </div>

            {/* FIXED BOTTOM CHAT INPUT FOR EDITS */}
            <div className="p-3 border-t border-slate-200 bg-white">
              {attachedImage && (
                <div className="mb-2 inline-flex items-center gap-2 bg-slate-100 text-xs px-2.5 py-1 rounded-lg text-slate-700">
                  <ImageIcon className="w-3 h-3 text-indigo-600" />
                  <span>Image attached</span>
                  <button onClick={() => setAttachedImage(null)} className="hover:text-red-600">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmitPrompt} className="relative bg-slate-50 border border-slate-200 rounded-xl p-1.5 flex items-center gap-1 focus-within:bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
                {/* Media Button on Left */}
                <button 
                  type="button" 
                  onClick={handleAttachImage}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer shrink-0"
                  title="Attach Screenshot or Reference"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                </button>

                {/* Voice Dictation Button on Left */}
                <button 
                  type="button" 
                  onClick={handleVoiceDictation}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer shrink-0"
                  title="Voice Dictation"
                >
                  <Mic className="w-3.5 h-3.5" />
                </button>

                {/* Text Input */}
                <input 
                  type="text" 
                  value={inputPrompt}
                  onChange={(e) => setInputPrompt(e.target.value)}
                  placeholder="Describe an edit (e.g. 'Redo just the hero section')..."
                  className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none px-2 font-sans"
                />

                {/* Compact Arrow Button */}
                <button 
                  type="submit"
                  disabled={!inputPrompt.trim() && !attachedImage}
                  className="p-2 rounded-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white shadow-xs hover:opacity-95 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center shrink-0"
                  title="Apply Edit"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT PANEL: LIVE PREVIEW & WORKSPACE CANVAS */}
          <div className={`flex-1 h-full bg-slate-100/80 flex flex-col overflow-hidden ${mobileActiveTab === 'chat' ? 'hidden md:flex' : 'flex'}`}>
            
            {/* Top Preview Control Bar */}
            <div className="h-12 border-b border-slate-200 bg-white px-4 flex items-center justify-between shrink-0 shadow-xs">
              
              {/* DESKTOP / MOBILE PREVIEW TOGGLE */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    previewDevice === 'desktop' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    previewDevice === 'mobile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>
              </div>

              {/* Action Buttons: Code, Publish, View Live */}
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setShowCodeModal(true)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Code className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Export Code</span>
                </button>

                {activeProject?.liveUrl ? (
                  <a 
                    href={activeProject.liveUrl} 
                    target="_blank" 
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition-all cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Live</span>
                  </a>
                ) : (
                  <button 
                    onClick={handlePublishSite}
                    disabled={publishStatus === 'publishing'}
                    className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white text-xs font-extrabold shadow-sm hover:opacity-95 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    {publishStatus === 'publishing' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Globe className="w-3.5 h-3.5" />
                    )}
                    <span>Publish Site</span>
                  </button>
                )}
              </div>
            </div>

            {/* PREVIEW CANVAS CONTAINER */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 flex justify-center items-start bg-slate-100">
              {activeProject && (
                <div 
                  className={`transition-all duration-300 bg-white shadow-xl rounded-2xl overflow-hidden border border-slate-200/80 ${
                    previewDevice === 'mobile' ? 'w-[375px] my-4 ring-8 ring-slate-900 rounded-[36px]' : 'w-full max-w-6xl'
                  }`}
                  style={{
                    backgroundColor: activeProject.colors.background,
                    color: activeProject.colors.text,
                    fontFamily: activeProject.fonts.body === 'Space Grotesk' ? '"Space Grotesk", sans-serif' : 'Inter, sans-serif'
                  }}
                >
                  {/* Site Navigation Header */}
                  <nav className="border-b border-slate-200/20 py-4 px-6 flex justify-between items-center backdrop-blur-md sticky top-0 z-20" style={{ backgroundColor: `${activeProject.colors.background}EE` }}>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-white text-xs" style={{ backgroundColor: activeProject.colors.primary }}>
                        {activeProject.name.charAt(0)}
                      </div>
                      <span className="font-bold text-base font-display">{activeProject.name}</span>
                    </div>
                    <button className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-90" style={{ backgroundColor: activeProject.colors.primary }}>
                      Get Started
                    </button>
                  </nav>

                  {/* Render Sections */}
                  {activeProject.sections.map(sec => (
                    <div key={sec.id} className="py-16 px-6 md:px-12 border-b border-slate-100/10">
                      {sec.type === 'hero' && (
                        <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-5">
                          {sec.subtitle && (
                            <span className="text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full text-white" style={{ backgroundColor: activeProject.colors.primary }}>
                              {sec.subtitle}
                            </span>
                          )}
                          <h1 className="text-3xl md:text-5xl font-extrabold font-display leading-tight">
                            {sec.title}
                          </h1>
                          <p className="text-sm md:text-base opacity-80 leading-relaxed max-w-xl">
                            {sec.description}
                          </p>
                          <div className="flex gap-3 mt-2">
                            <button className="px-6 py-3 rounded-xl font-bold text-xs text-white shadow-md hover:opacity-95 transition-transform hover:-translate-y-0.5" style={{ backgroundColor: activeProject.colors.primary }}>
                              {sec.primaryButton?.label || 'Get Started'}
                            </button>
                            {sec.secondaryButton && (
                              <button className="px-6 py-3 rounded-xl font-semibold text-xs border border-current opacity-70 hover:opacity-100">
                                {sec.secondaryButton.label}
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {sec.type === 'features' && (
                        <div className="max-w-4xl mx-auto space-y-8">
                          <div className="text-center space-y-2">
                            <span className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: activeProject.colors.primary }}>
                              {sec.subtitle || 'EXCELLENCE'}
                            </span>
                            <h2 className="text-2xl md:text-3xl font-bold font-display">{sec.title}</h2>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {(sec.items || [
                              { title: 'Ultra High Performance', description: 'Engineered for 99.9% uptime and instant response times.' },
                              { title: 'Seamless Integration', description: 'Connects natively with your existing digital tools.' },
                              { title: '24/7 Priority Support', description: 'Dedicated technical assistance available round the clock.' }
                            ]).map((item, i) => (
                              <div key={i} className="p-6 rounded-2xl border border-slate-200/30 bg-white/40 backdrop-blur-xs space-y-2">
                                <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white mb-3" style={{ backgroundColor: activeProject.colors.primary }}>
                                  <Sparkles className="w-5 h-5" />
                                </div>
                                <h3 className="font-bold text-base">{item.title}</h3>
                                <p className="text-xs opacity-70 leading-relaxed">{item.description}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {sec.type === 'testimonials' && (
                        <div className="max-w-3xl mx-auto space-y-8">
                          <div className="text-center space-y-2">
                            <span className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: activeProject.colors.primary }}>
                              {sec.subtitle || 'REVIEWS'}
                            </span>
                            <h2 className="text-2xl md:text-3xl font-bold font-display">{sec.title}</h2>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {(sec.items || [
                              { name: 'Marcus Vance', role: 'Founder & CEO', quote: 'Corvane completely transformed our digital presence in under 24 hours.' },
                              { name: 'Elena Rostova', role: 'Design Lead', quote: 'The attention to detail and typography hierarchy is second to none.' }
                            ]).map((item, i) => (
                              <div key={i} className="p-6 rounded-2xl border border-slate-200/30 bg-white/40 space-y-3">
                                <p className="text-xs italic opacity-85 leading-relaxed">"{item.quote || item.description}"</p>
                                <div>
                                  <div className="font-bold text-xs">{item.name || item.title}</div>
                                  <div className="text-[10px] opacity-60">{item.role}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {sec.type === 'contact' && (
                        <div className="max-w-2xl mx-auto text-center space-y-6">
                          <h2 className="text-2xl md:text-3xl font-bold font-display">{sec.title}</h2>
                          <p className="text-xs md:text-sm opacity-80">{sec.description}</p>
                          <form onSubmit={(e) => { e.preventDefault(); showToast("Message sent to business team!"); }} className="flex flex-col gap-3 max-w-md mx-auto">
                            <input type="email" placeholder="Your email address" required className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none" />
                            <button type="submit" className="px-6 py-2.5 rounded-xl font-bold text-xs text-white shadow-md" style={{ backgroundColor: activeProject.colors.primary }}>
                              {sec.primaryButton?.label || 'Send Message'}
                            </button>
                          </form>
                        </div>
                      )}

                      {sec.type === 'footer' && (
                        <div className="text-center py-6 text-xs opacity-60">
                          {sec.title}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VERSION HISTORY MODAL */}
      {showVersionHistory && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-base text-slate-900 font-display">Version History</h3>
              </div>
              <button onClick={() => setShowVersionHistory(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Select any past snapshot to revert your site layout to that state:
            </p>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {versions.map(ver => (
                <div 
                  key={ver.id}
                  className="p-3 rounded-xl border border-slate-200 hover:border-indigo-300 bg-slate-50/50 hover:bg-indigo-50/30 flex items-center justify-between transition-all"
                >
                  <div>
                    <div className="font-bold text-xs text-slate-900">
                      Version {ver.versionNumber}: {ver.label}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {ver.timestamp}
                    </div>
                  </div>

                  <button
                    onClick={() => setVersionToRevert(ver)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-xs cursor-pointer"
                  >
                    Revert
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* REVERT CONFIRMATION MODAL */}
      {versionToRevert && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4 animate-scale-pulse">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="font-bold text-lg text-slate-900 font-display">
                Revert to Version {versionToRevert.versionNumber}?
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Reverting will restore your site to "{versionToRevert.label}". Any edits made after this point will be discarded.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button 
                onClick={() => setVersionToRevert(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={handleConfirmRevert}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white font-extrabold text-xs shadow-md hover:opacity-95 cursor-pointer"
              >
                Confirm Revert
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXPORT CODE MODAL */}
      {showCodeModal && activeProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Code className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-base text-slate-900 font-display">Export React + Tailwind Code</h3>
              </div>
              <button onClick={() => setShowCodeModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Copy this React component directly into your project:
            </p>

            <pre className="p-4 bg-slate-950 text-slate-200 rounded-xl text-xs overflow-x-auto max-h-80 font-mono">
              <code>{`// ${activeProject.name} - Generated via Corvane AI
import React from 'react';

export default function ${activeProject.name.replace(/[^a-zA-Z0-9]/g, '')}Site() {
  return (
    <div className="min-h-screen font-sans" style={{ backgroundColor: '${activeProject.colors.background}', color: '${activeProject.colors.text}' }}>
      {/* Dynamic Sections */}
      ${activeProject.sections.map(s => `<section id="${s.id}">\n        {/* ${s.title} (${s.type}) */}\n      </section>`).join('\n      ')}
    </div>
  );
}`}</code>
            </pre>

            <div className="flex justify-end gap-2 pt-2">
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(`// ${activeProject.name}\n${JSON.stringify(activeProject, null, 2)}`);
                  showToast("Copied code to clipboard!");
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Code</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
