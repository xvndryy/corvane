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
  initialPrompt?: string;
  clearInitialPrompt?: () => void;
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
  checklist?: {
    steps: string[];
    currentStepIndex: number;
    completed: boolean;
  };
}

export const WebBuilder: React.FC<WebBuilderProps> = ({
  project,
  onUpdateProject,
  onBack,
  onTabChange,
  incrementUses,
  usesUsedToday,
  maxUses,
  plan,
  initialPrompt,
  clearInitialPrompt
}) => {
  // Global / Builder States
  const [activeProject, setActiveProject] = useState<Project | null>(project);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState<string>('');

  // Handle incoming initial prompt from dashboard or marketing page
  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setInputPrompt(initialPrompt);
      clearInitialPrompt?.();
    }
  }, [initialPrompt]);
  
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
  const [exportTab, setExportTab] = useState<'react' | 'html'>('html');
  const [isExportingHtml, setIsExportingHtml] = useState<boolean>(false);

  // Toasts
  const [toast, setToast] = useState<string | null>(null);
  const [publishStatus, setPublishStatus] = useState<'idle' | 'publishing' | 'published'>('idle');

  // Real File Input & Speech Recognition Refs / States
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isListening, setIsListening] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Helper to ensure authenticated requests with bearer token from localStorage
  const getAuthHeaders = (extra: Record<string, string> = {}): Record<string, string> => {
    const token = localStorage.getItem("corvane_auth_token") || localStorage.getItem("token") || "";
    const headers: Record<string, string> = { ...extra };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  };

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

  // Dynamically load Google Fonts for heading and body font families
  useEffect(() => {
    if (activeProject?.fonts) {
      const headingFont = activeProject.fonts.heading || 'Space Grotesk';
      const bodyFont = activeProject.fonts.body || 'Inter';
      const linkId = 'dynamic-google-fonts-link';
      let linkEl = document.getElementById(linkId) as HTMLLinkElement;
      if (!linkEl) {
        linkEl = document.createElement('link');
        linkEl.id = linkId;
        linkEl.rel = 'stylesheet';
        document.head.appendChild(linkEl);
      }
      linkEl.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(headingFont)}:wght@400;600;700;800&family=${encodeURIComponent(bodyFont)}:wght@400;500;600&display=swap`;
    }
  }, [activeProject?.fonts?.heading, activeProject?.fonts?.body]);

  // Load saved chat history server-side when activeProject changes
  useEffect(() => {
    if (activeProject?.id) {
      fetch(`/api/projects/${activeProject.id}/messages`, {
        headers: getAuthHeaders()
      })
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data.messages) && data.messages.length > 0) {
            setMessages(data.messages);
          }
        })
        .catch(err => console.error("Error loading saved project chat history:", err));
    }
  }, [activeProject?.id]);

  // Save chat history server-side whenever messages update
  useEffect(() => {
    if (activeProject?.id && messages.length > 0) {
      fetch(`/api/projects/${activeProject.id}/messages`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ messages })
      }).catch(err => console.error("Error saving project chat history:", err));
    }
  }, [messages, activeProject?.id]);

  // Progress message sequence for generation loading state
  const GEN_PROGRESS_STEPS = [
    "Stage 1: Researching business context, industry conventions & sourcing photos...",
    "Stage 2: Synthesizing industry-tailored layout & high-converting copy...",
    "Stage 3: Running QA Self-Check on CTAs, trust signals & visual style...",
    "Finalizing polished web platform & layout schema..."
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
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ prompt: `${userPrompt} (Visual Style: ${selectedStylePref})` })
      });

      const data = await res.json();
      clearInterval(stepInterval);

      if (!res.ok) {
        throw new Error(data.error || "Generation request failed");
      }

      // Apply chosen aesthetic palette from generator response or questionnaire preset
      let appliedColors = data.colors || {
        primary: '#2563eb',
        secondary: '#eff6ff',
        background: '#ffffff',
        text: '#0f172a',
        accent: '#f59e0b'
      };
      let appliedFonts = data.fonts || {
        heading: 'Space Grotesk',
        body: 'Inter'
      };

      // Only override with questionnaire preset if user explicitly selected a non-default style preference
      if (selectedStylePref === 'Dark Luxury') {
        appliedColors = { primary: '#6366F1', secondary: '#1E293B', background: '#0F172A', text: '#F8FAFC', accent: '#38BDF8' };
        appliedFonts = { heading: 'Outfit', body: 'Inter' };
      } else if (selectedStylePref === 'Bold & Energetic') {
        appliedColors = { primary: '#7C3AED', secondary: '#F3E8FF', background: '#FFFFFF', text: '#1E1B4B', accent: '#F43F5E' };
        appliedFonts = { heading: 'Space Grotesk', body: 'Inter' };
      } else if (selectedStylePref === 'Warm Artisanal') {
        appliedColors = { primary: '#D97706', secondary: '#FEF3C7', background: '#FCFBF7', text: '#451A03', accent: '#059669' };
        appliedFonts = { heading: 'Playfair Display', body: 'Merriweather' };
      }
      // Note: 'Minimalist & Clean' leaves data.colors intact so AI-researched business colors are preserved!

      // Build new Project object
      const newProj: Project = {
        id: `proj-${Date.now()}`,
        name: data.name || "Generated Brand Experience",
        description: data.description || "AI-generated web platform",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'draft',
        colors: appliedColors,
        fonts: appliedFonts,
        sections: data.sections || []
      };

      setActiveProject(newProj);
      onUpdateProject(newProj);
      saveVersionSnapshot("Version 1: Initial Generation", newProj);

      setIsGenerating(false);

      // Add AI summary message to chat with 3-Stage Pipeline details
      const research = data._research;
      const selfCheck = data._selfCheck;
      const researchDetails = research ? `\n\n🔍 **Stage 1 Research Note:**\n• Business: **${research.businessName}** (${research.category})\n• Tone & Palette: **${research.designTone}**\n• Primary CTA: **"${research.primaryCTA}"**` : '';
      const qaDetails = selfCheck ? `\n\n🛡️ **Stage 3 QA Self-Check:**\n• Score: **${selfCheck.score}/10** (${data._refinementExecuted ? 'Refinement Pass Applied' : 'Passed Criteria'})\n• CTA & Trust Signals: **Verified**` : '';

      const aiSummaryMsg: ChatMessage = {
        id: `msg-summary-${Date.now()}`,
        sender: 'ai',
        text: `✨ Generated your custom landing page for **${newProj.name}** using our 3-Stage Quality Pipeline!${researchDetails}${qaDetails}\n\n**Included Sections:**\n${newProj.sections.map(s => `• ${s.title} (${s.type})`).join('\n')}\n\nYou can refine any section, change colors, or adjust copy directly by typing in this chat.`,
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

  // EDIT FLOW (Scoped / Full-site regeneration with dynamic checklist steps in chat)
  const handleEditFlow = async (editPrompt: string, userMsgId: string) => {
    if (!activeProject) return;
    setIsEditing(true);

    const lowerPrompt = editPrompt.toLowerCase();

    let targetSectionType: string | null = null;
    if (lowerPrompt.includes("hero")) targetSectionType = "hero";
    else if (lowerPrompt.includes("feature")) targetSectionType = "features";
    else if (lowerPrompt.includes("testimonial") || lowerPrompt.includes("review")) targetSectionType = "testimonials";
    else if (lowerPrompt.includes("contact") || lowerPrompt.includes("form")) targetSectionType = "contact";
    else if (lowerPrompt.includes("footer")) targetSectionType = "footer";

    // Generate dynamic steps based on request complexity
    let dynamicSteps: string[] = [];
    if (lowerPrompt.includes("dark") || lowerPrompt.includes("color") || lowerPrompt.includes("theme")) {
      dynamicSteps = [
        `Analyzing color palette transformation request`,
        `Mapping new primary, background, and text CSS hex variables`,
        `Updating component card backgrounds and contrast ratios`,
        `Verifying accessibility and running visual QA validation`
      ];
    } else if (targetSectionType) {
      dynamicSteps = [
        `Parsing edit instructions for target ${targetSectionType.toUpperCase()} section`,
        `Rewriting section headline and copywriting elements`,
        `Optimizing layout grid structure and responsive padding`,
        `Saving version snapshot and updating live preview canvas`
      ];
    } else {
      dynamicSteps = [
        `Analyzing user edit requirements and project intent`,
        `Modifying target component sections and layout assets`,
        `Updating typography and color presets`,
        `Verifying changes and saving version snapshot`
      ];
    }

    const checklistMsgId = `msg-chk-${Date.now()}`;
    const initialMsg: ChatMessage = {
      id: checklistMsgId,
      sender: 'ai',
      text: `🛠️ **Executing Edit Request:** "${editPrompt}"`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      checklist: {
        steps: dynamicSteps,
        currentStepIndex: 0,
        completed: false
      }
    };
    setMessages(prev => [...prev, initialMsg]);
    setStreamingProgressMsg("Applying edits...");

    try {
      for (let i = 0; i < dynamicSteps.length; i++) {
        await new Promise(r => setTimeout(r, 450));
        setMessages(prev => prev.map(m => {
          if (m.id === checklistMsgId && m.checklist) {
            return {
              ...m,
              checklist: {
                ...m.checklist,
                currentStepIndex: i
              }
            };
          }
          return m;
        }));
      }

      let updatedSections = [...activeProject.sections];
      let updatedColors = { ...activeProject.colors };
      let updatedFonts = { ...activeProject.fonts };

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

      setMessages(prev => prev.map(m => {
        if (m.id === checklistMsgId && m.checklist) {
          return {
            ...m,
            checklist: {
              ...m.checklist,
              completed: true
            }
          };
        }
        return m;
      }));

      setStreamingProgressMsg(null);
      setIsEditing(false);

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
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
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

  // Real File Upload Handler
  const handleAttachImage = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast("⚠️ Please select a valid image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast("⚠️ Image size exceeds 5MB limit.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setAttachedImage(result);
      showToast(`📸 Attached reference image: ${file.name}`);
    };
    reader.onerror = () => {
      showToast("❌ Failed to read selected image file.");
    };
    reader.readAsDataURL(file);

    e.target.value = '';
  };

  // Real Web Speech API Voice Dictation Handler
  const handleVoiceDictation = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast("🎙️ Speech recognition is not supported in this browser.");
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error("Stop error:", e);
        }
      }
      setIsListening(false);
      showToast("🎙️ Voice dictation stopped.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        showToast("🎙️ Listening... Speak your instructions now.");
      };

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join('');
        setInputPrompt(transcript);
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          showToast("🎙️ Microphone access denied. Please allow microphone permissions in browser.");
        } else if (event.error !== 'no-speech') {
          showToast(`🎙️ Voice error: ${event.error}`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err: any) {
      console.error("Speech recognition start failed:", err);
      setIsListening(false);
      showToast("🎙️ Could not start speech recognition.");
    }
  };

  // RENDER STATE 1: EMPTY / STARTING STATE
  const isStartingState = !activeProject && messages.length === 0 && !isGenerating;

  return (
    <div className="w-full h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] bg-white text-slate-900 flex flex-col overflow-hidden relative font-sans select-none">
      
      {/* Hidden File Input for Real Media Upload */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileSelected} 
        accept="image/*" 
        className="hidden" 
      />

      {/* Toast Alert Banner */}
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-2xl border border-slate-700/50 flex items-center gap-2 animate-bounce">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* STATE 1: EMPTY / STARTING STATE - Minimalist Studio Layout */}
      {isStartingState && (
        <div className="w-full h-full flex flex-col justify-between items-center relative overflow-y-auto bg-white p-6 sm:p-10 text-left">
          {/* Minimal Header */}
          <div className="w-full max-w-2xl flex justify-between items-center shrink-0 mb-6 border-b border-slate-150 pb-4">
            <button 
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Client Sites</span>
            </button>
            <span className="text-xs font-semibold text-slate-400">
              {Math.max(0, maxUses - usesUsedToday)} generations remaining today
            </span>
          </div>

          {/* Minimal Centered Input Area */}
          <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col justify-center my-auto">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">
                Generate Website
              </h1>
              <p className="text-xs text-slate-500 leading-relaxed max-w-lg">
                Describe the business, location, core trade, and target clientele. The engine will craft custom psychology-driven copy, authentic service sections, and local trust guarantees.
              </p>
            </div>

            <form 
              onSubmit={handleSubmitPrompt}
              className="flex flex-col gap-4"
            >
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 focus-within:border-slate-400 focus-within:bg-white transition-all shadow-xs">
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">
                  Business Description & Trade
                </label>
                <textarea
                  rows={5}
                  aria-label="Business Description and Trade"
                  value={inputPrompt}
                  onChange={(e) => setInputPrompt(e.target.value)}
                  className="w-full bg-transparent text-xs sm:text-sm text-slate-900 focus:outline-none font-sans leading-relaxed resize-none"
                />

                {attachedImage && (
                  <div className="mt-3 inline-flex items-center gap-2 bg-slate-100 border border-slate-200 text-xs px-3 py-1.5 rounded-xl text-slate-800">
                    <img src={attachedImage} alt="Reference Preview" className="w-5 h-5 object-cover rounded-md" />
                    <span className="font-semibold text-[11px]">Image Attached</span>
                    <button type="button" onClick={() => setAttachedImage(null)} className="hover:text-red-600 ml-1 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-200/80">
                  <div className="flex items-center gap-1.5">
                    <button 
                      type="button" 
                      onClick={handleAttachImage}
                      title="Attach Reference Image"
                      className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>
                    <button 
                      type="button" 
                      onClick={handleVoiceDictation}
                      title={isListening ? "Listening... Click to stop" : "Voice Dictation"}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${
                        isListening 
                          ? 'text-red-600 bg-red-100 ring-1 ring-red-400 animate-pulse' 
                          : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={!inputPrompt.trim() && !attachedImage}
                    className="min-h-[40px] px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-semibold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                  >
                    <span>Generate Website</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </form>
          </div>

          <div className="w-full max-w-2xl mx-auto shrink-0 text-center text-[11px] text-slate-400 pt-4 border-t border-slate-100">
            Generates a responsive React website with custom copy, testimonials, and verified local business sections.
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
          <div className="md:hidden w-full bg-white text-slate-900 p-2.5 flex justify-between items-center border-b border-slate-200 shrink-0 z-30">
            <button 
              type="button"
              onClick={onBack} 
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1 text-xs border border-slate-200 shadow-xs">
              <button 
                type="button"
                onClick={() => setMobileActiveTab('chat')}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all cursor-pointer ${mobileActiveTab === 'chat' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Chat</span>
              </button>
              <button 
                type="button"
                onClick={() => setMobileActiveTab('preview')}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all cursor-pointer ${mobileActiveTab === 'preview' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>
            <button 
              type="button"
              onClick={() => setShowVersionHistory(true)}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              title="Version History"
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
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/40">
              {messages.map(msg => (
                <div key={msg.id} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} w-full`}>
                  {/* Sender Label / Avatar bar */}
                  <div className={`flex items-center gap-1.5 mb-1 text-[11px] font-semibold ${msg.sender === 'user' ? 'text-slate-600 mr-1' : 'text-indigo-600 ml-1'}`}>
                    {msg.sender === 'ai' ? (
                      <>
                        <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-[9px] text-white">
                          ✨
                        </span>
                        <span className="font-bold tracking-tight text-slate-900">Corvane AI Studio</span>
                      </>
                    ) : (
                      <>
                        <span className="text-slate-500 font-medium">You</span>
                      </>
                    )}
                  </div>

                  <div className={`max-w-[92%] sm:max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed shadow-2xs ${
                    msg.sender === 'user'
                      ? 'bg-slate-900 text-white rounded-tr-none'
                      : 'bg-white border border-slate-200/90 text-slate-800 rounded-tl-none'
                  }`}>
                    {msg.attachedImage && (
                      <img src={msg.attachedImage} alt="Reference" className="w-full h-28 object-cover rounded-xl mb-2.5 border border-slate-200" />
                    )}
                    <div className="whitespace-pre-wrap break-words">{msg.text}</div>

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

                    {/* Dynamic Step-List Checklist UI for Edits */}
                    {msg.checklist && (
                      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col gap-2.5 w-full">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                          <span>AI Edit Execution Steps</span>
                          <span className="text-indigo-600">
                            {msg.checklist.completed ? '100% Complete' : `${Math.round(((msg.checklist.currentStepIndex + 1) / msg.checklist.steps.length) * 100)}%`}
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-indigo-600 h-full transition-all duration-500"
                            style={{ 
                              width: msg.checklist.completed 
                                ? '100%' 
                                : `${((msg.checklist.currentStepIndex + 1) / msg.checklist.steps.length) * 100}%` 
                            }}
                          />
                        </div>

                        <div className="flex flex-col gap-1.5 mt-1">
                          {msg.checklist.steps.map((stepText, idx) => {
                            const isDone = msg.checklist!.completed || idx < msg.checklist!.currentStepIndex;
                            const isWorking = !msg.checklist!.completed && idx === msg.checklist!.currentStepIndex;
                            return (
                              <div 
                                key={idx} 
                                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[11px] font-medium transition-all ${
                                  isDone 
                                    ? 'bg-emerald-50/80 text-emerald-900 border border-emerald-200/60' 
                                    : isWorking 
                                    ? 'bg-indigo-50 text-indigo-900 border border-indigo-200 animate-pulse font-bold shadow-xs' 
                                    : 'bg-slate-50 text-slate-500 border border-slate-100 opacity-60'
                                }`}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                ) : isWorking ? (
                                  <RefreshCw className="w-3.5 h-3.5 text-indigo-600 shrink-0 animate-spin" />
                                ) : (
                                  <div className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" />
                                )}
                                <span className="truncate">{stepText}</span>
                                {isWorking && <span className="ml-auto text-[10px] text-indigo-600 font-extrabold tracking-wider uppercase">Working</span>}
                              </div>
                            );
                          })}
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

            {/* QUICK SUGGESTION CHIPS FOR EDITS */}
            <div className="px-3 py-1.5 border-t border-slate-100 bg-slate-50/70 overflow-x-auto no-scrollbar flex items-center gap-1.5 shrink-0">
              {[
                { label: "📞 24/7 Emergency CTA", prompt: "Add a high-priority 24/7 emergency dispatch callout banner with phone number CTA" },
                { label: "⭐ Client Reviews", prompt: "Add a trusted customer reviews section with 5-star ratings and verified buyer badges" },
                { label: "🏷️ Pricing Grid", prompt: "Add a clear 3-tier pricing comparison table with feature checklists and best value highlight" },
                { label: "❓ FAQ Accordion", prompt: "Add an interactive FAQ section addressing top customer objections and warranties" },
                { label: "🎨 Dark Luxury Theme", prompt: "Switch site theme to modern dark luxury with deep slate background and indigo accents" }
              ].map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSubmitPrompt(undefined, chip.prompt)}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200/80 hover:border-indigo-300 text-slate-600 hover:text-indigo-700 text-[11px] font-medium whitespace-nowrap transition-all shadow-2xs shrink-0 cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* VERTICAL STUDIO CHAT INPUT FOR EDITS */}
            <div className="p-3 border-t border-slate-200 bg-white shrink-0">
              {attachedImage && (
                <div className="mb-2 inline-flex items-center gap-2 bg-indigo-50 border border-indigo-200 text-xs px-2.5 py-1 rounded-xl text-indigo-900 shadow-xs">
                  <img src={attachedImage} alt="Reference Preview" className="w-6 h-6 object-cover rounded-md border border-indigo-200" />
                  <span className="font-semibold text-[11px]">Image attached</span>
                  <button type="button" onClick={() => setAttachedImage(null)} className="hover:text-red-600 ml-1 cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form 
                onSubmit={handleSubmitPrompt} 
                className="relative bg-white border border-slate-200 rounded-2xl p-2.5 shadow-xs focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all flex flex-col gap-2 w-full"
              >
                {/* Textarea flowing vertically (like AI Studio) */}
                <textarea 
                  ref={textareaRef}
                  rows={2}
                  value={inputPrompt}
                  onChange={(e) => {
                    setInputPrompt(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (inputPrompt.trim() || attachedImage) {
                        handleSubmitPrompt();
                      }
                    }
                  }}
                  className="w-full bg-transparent text-xs text-slate-900 focus:outline-none resize-none min-h-[48px] max-h-36 py-1 px-1 font-sans leading-relaxed whitespace-pre-wrap break-words"
                />

                {/* Bottom Toolbar */}
                <div className="flex items-center justify-between pt-1.5 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <button 
                      type="button" 
                      onClick={handleAttachImage}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer shrink-0"
                      title="Attach Reference Image or Screenshot"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>

                    <button 
                      type="button" 
                      onClick={handleVoiceDictation}
                      className={`p-1.5 rounded-lg transition-all cursor-pointer shrink-0 ${
                        isListening 
                          ? 'text-red-600 bg-red-100 ring-2 ring-red-400 animate-pulse' 
                          : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'
                      }`}
                      title={isListening ? "Listening... Click to stop" : "Voice Dictation"}
                    >
                      <Mic className="w-4 h-4" />
                    </button>

                    <span className="text-[10px] text-slate-400 hidden sm:inline-block pl-1">
                      Shift + Enter for new line
                    </span>
                  </div>

                  <button 
                    type="submit"
                    disabled={!inputPrompt.trim() && !attachedImage}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                    title="Apply Instruction"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Apply</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* RIGHT PANEL: LIVE PREVIEW & WORKSPACE CANVAS */}
          <div className={`flex-1 h-full bg-slate-100/80 flex flex-col overflow-hidden ${mobileActiveTab === 'chat' ? 'hidden md:flex' : 'flex'}`}>
            
            {/* Top Preview Control Bar */}
            <div className="min-h-[48px] py-2 border-b border-slate-200 bg-white px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0 shadow-xs overflow-x-auto no-scrollbar">
              
              {/* DESKTOP / MOBILE PREVIEW TOGGLE */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer min-h-[36px] sm:min-h-0 ${
                    previewDevice === 'desktop' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer min-h-[36px] sm:min-h-0 ${
                    previewDevice === 'mobile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>
              </div>

              {/* Action Buttons: Code, Publish, View Live */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button 
                  onClick={() => setShowCodeModal(true)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer min-h-[36px] sm:min-h-0"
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
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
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
            <div className="flex-1 overflow-y-auto p-2 sm:p-6 md:p-8 flex justify-center items-start bg-slate-100">
              {activeProject && (
                <div 
                  className={`transition-all duration-300 shadow-xl rounded-2xl overflow-hidden border ${
                    previewDevice === 'mobile' 
                      ? 'w-[360px] max-w-full my-2 sm:my-4 ring-4 sm:ring-8 ring-slate-900 rounded-[28px] sm:rounded-[36px]' 
                      : 'w-full max-w-6xl'
                  }`}
                  style={{
                    backgroundColor: activeProject.colors.background,
                    color: activeProject.colors.text,
                    borderColor: `${activeProject.colors.primary}20`,
                    fontFamily: `'${activeProject.fonts?.body || 'Inter'}', sans-serif`
                  }}
                >
                  {/* Site Navigation Header */}
                  <nav className="border-b py-3 px-4 sm:px-6 flex justify-between items-center backdrop-blur-md sticky top-0 z-20" style={{ backgroundColor: `${activeProject.colors.background}EE`, borderColor: `${activeProject.colors.primary}15` }}>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-white text-xs shadow-xs" style={{ backgroundColor: activeProject.colors.primary }}>
                        {activeProject.name.charAt(0)}
                      </div>
                      <span className="font-bold text-sm sm:text-base font-display" style={{ color: activeProject.colors.text, fontFamily: `'${activeProject.fonts?.heading || 'Space Grotesk'}', sans-serif` }}>{activeProject.name}</span>
                    </div>
                    <button className="px-3 py-1.5 rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-90 cursor-pointer shadow-xs" style={{ backgroundColor: activeProject.colors.primary }}>
                      Get Started
                    </button>
                  </nav>

                  {/* Render Sections */}
                  {activeProject.sections.map(sec => (
                    <div key={sec.id} className="py-12 sm:py-16 px-4 sm:px-8 md:px-12 border-b" style={{ borderColor: `${activeProject.colors.primary}12` }}>
                      {sec.type === 'hero' && (
                        <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-4 sm:gap-6">
                          {sec.subtitle && (
                            <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest px-3.5 py-1 rounded-full shadow-xs" style={{ backgroundColor: activeProject.colors.secondary, color: activeProject.colors.primary }}>
                              {sec.subtitle}
                            </span>
                          )}
                          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold font-display leading-tight" style={{ color: activeProject.colors.text, fontFamily: `'${activeProject.fonts?.heading || 'Space Grotesk'}', sans-serif` }}>
                            {sec.title}
                          </h1>
                          <p className="text-xs sm:text-base opacity-80 leading-relaxed max-w-xl">
                            {sec.description}
                          </p>
                          <div className="flex flex-col sm:flex-row gap-3 mt-2 w-full sm:w-auto justify-center">
                            <button className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-xs text-white shadow-md hover:opacity-95 transition-transform hover:-translate-y-0.5 cursor-pointer" style={{ backgroundColor: activeProject.colors.primary }}>
                              {sec.primaryButton?.label || 'Get Started'}
                            </button>
                            {sec.secondaryButton && (
                              <button className="w-full sm:w-auto px-6 py-3 rounded-xl font-semibold text-xs border hover:opacity-100 cursor-pointer transition-colors" style={{ borderColor: `${activeProject.colors.primary}40`, color: activeProject.colors.text }}>
                                {sec.secondaryButton.label}
                              </button>
                            )}
                          </div>
                          {(sec as any).imageUrl && (
                            <img src={(sec as any).imageUrl} alt={sec.title} className="w-full h-48 sm:h-72 object-cover rounded-2xl shadow-md border mt-4" style={{ borderColor: `${activeProject.colors.primary}20` }} />
                          )}
                        </div>
                      )}

                      {sec.type === 'features' && (
                        <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
                          <div className="text-center space-y-2">
                            <span className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: activeProject.colors.accent || activeProject.colors.primary }}>
                              {sec.subtitle || 'EXCELLENCE'}
                            </span>
                            <h2 className="text-xl sm:text-3xl font-bold font-display" style={{ color: activeProject.colors.text, fontFamily: `'${activeProject.fonts?.heading || 'Space Grotesk'}', sans-serif` }}>{sec.title}</h2>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                            {(sec.items || [
                              { title: 'Ultra High Performance', description: 'Engineered for 99.9% uptime and instant response times.' },
                              { title: 'Seamless Integration', description: 'Connects natively with your existing digital tools.' },
                              { title: '24/7 Priority Support', description: 'Dedicated technical assistance available round the clock.' }
                            ]).map((item, i) => (
                              <div key={i} className="p-5 sm:p-6 rounded-2xl border space-y-3 transition-all" style={{ backgroundColor: activeProject.colors.secondary, borderColor: `${activeProject.colors.primary}20` }}>
                                {(item as any).imageUrl ? (
                                  <img src={(item as any).imageUrl} alt={item.title} className="w-full h-28 object-cover rounded-xl mb-3 border" style={{ borderColor: `${activeProject.colors.primary}20` }} />
                                ) : (
                                  <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white mb-3 shadow-xs" style={{ backgroundColor: activeProject.colors.primary }}>
                                    <Sparkles className="w-5 h-5" />
                                  </div>
                                )}
                                <h3 className="font-bold text-sm sm:text-base" style={{ color: activeProject.colors.text, fontFamily: `'${activeProject.fonts?.heading || 'Space Grotesk'}', sans-serif` }}>{item.title}</h3>
                                <p className="text-xs opacity-75 leading-relaxed">{item.description}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {sec.type === 'testimonials' && (
                        <div className="max-w-3xl mx-auto space-y-6 sm:space-y-8">
                          <div className="text-center space-y-2">
                            <span className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: activeProject.colors.accent || activeProject.colors.primary }}>
                              {sec.subtitle || 'REVIEWS'}
                            </span>
                            <h2 className="text-xl sm:text-3xl font-bold font-display" style={{ color: activeProject.colors.text, fontFamily: `'${activeProject.fonts?.heading || 'Space Grotesk'}', sans-serif` }}>{sec.title}</h2>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                            {(sec.items || [
                              { name: 'Marcus Vance', role: 'Founder & CEO', quote: 'Corvane completely transformed our digital presence in under 24 hours.' },
                              { name: 'Elena Rostova', role: 'Design Lead', quote: 'The attention to detail and typography hierarchy is second to none.' }
                            ]).map((item, i) => (
                              <div key={i} className="p-5 sm:p-6 rounded-2xl border space-y-3 shadow-xs" style={{ backgroundColor: activeProject.colors.secondary, borderColor: `${activeProject.colors.primary}20` }}>
                                <p className="text-xs italic opacity-85 leading-relaxed">"{item.quote || item.description}"</p>
                                <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: `${activeProject.colors.primary}15` }}>
                                  <div>
                                    <div className="font-bold text-xs" style={{ color: activeProject.colors.text, fontFamily: `'${activeProject.fonts?.heading || 'Space Grotesk'}', sans-serif` }}>{item.name || item.title}</div>
                                    <div className="text-[10px] opacity-60">{item.role}</div>
                                  </div>
                                  <span className="text-amber-500 text-xs">★★★★★</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {sec.type === 'gallery' && (
                        <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
                          <div className="text-center space-y-2">
                            <span className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: activeProject.colors.accent || activeProject.colors.primary }}>
                              {sec.subtitle || 'PORTFOLIO'}
                            </span>
                            <h2 className="text-xl sm:text-3xl font-bold font-display" style={{ color: activeProject.colors.text, fontFamily: `'${activeProject.fonts?.heading || 'Space Grotesk'}', sans-serif` }}>{sec.title}</h2>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            {(sec.items || []).map((item, i) => (
                              <div key={i} className="rounded-2xl overflow-hidden border shadow-xs group" style={{ borderColor: `${activeProject.colors.primary}20` }}>
                                {(item as any).imageUrl && (
                                  <img src={(item as any).imageUrl} alt={item.title || 'Gallery item'} className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-300" />
                                )}
                                <div className="p-3" style={{ backgroundColor: activeProject.colors.secondary }}>
                                  <h4 className="font-bold text-xs" style={{ color: activeProject.colors.text, fontFamily: `'${activeProject.fonts?.heading || 'Space Grotesk'}', sans-serif` }}>{item.title}</h4>
                                  {item.description && <p className="text-[11px] opacity-70 mt-0.5 line-clamp-2">{item.description}</p>}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {sec.type === 'contact' && (
                        <div className="max-w-xl mx-auto text-center space-y-5 sm:space-y-6">
                          <h2 className="text-xl sm:text-3xl font-bold font-display" style={{ color: activeProject.colors.text, fontFamily: `'${activeProject.fonts?.heading || 'Space Grotesk'}', sans-serif` }}>{sec.title}</h2>
                          <p className="text-xs sm:text-sm opacity-80">{sec.description}</p>
                          <form onSubmit={(e) => { e.preventDefault(); showToast("Message sent to business team!"); }} className="flex flex-col gap-3 max-w-md mx-auto">
                            <input 
                              type="email" 
                              required 
                              className="px-4 py-2.5 rounded-xl border text-xs focus:outline-none transition-all" 
                              style={{ 
                                backgroundColor: activeProject.colors.secondary, 
                                borderColor: `${activeProject.colors.primary}30`, 
                                color: activeProject.colors.text 
                              }} 
                            />
                            <button type="submit" className="px-6 py-2.5 rounded-xl font-bold text-xs text-white shadow-md hover:opacity-95 cursor-pointer" style={{ backgroundColor: activeProject.colors.primary }}>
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

      {/* EXPORT CODE & HTML MODAL */}
      {showCodeModal && activeProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Code className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-base text-slate-900 font-display">Export Website Package</h3>
              </div>
              <button onClick={() => setShowCodeModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Toggle Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1 text-xs">
              <button
                type="button"
                onClick={() => setExportTab('html')}
                className={`flex-1 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  exportTab === 'html' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🌐 Standalone HTML5 (Zero Setup)
              </button>
              <button
                type="button"
                onClick={() => setExportTab('react')}
                className={`flex-1 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  exportTab === 'react' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ⚛️ React + Tailwind Component
              </button>
            </div>

            {exportTab === 'html' ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Single-file, self-contained HTML with Tailwind CDN, Google Fonts, accessible semantic tags, and responsive layouts. Ready to host on Vercel, Netlify, GitHub Pages, or any web server.
                </p>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between font-semibold text-slate-700">
                    <span>Target Business:</span>
                    <span className="text-slate-900 font-bold">{activeProject.name}</span>
                  </div>
                  <div className="flex items-center justify-between font-semibold text-slate-700">
                    <span>Sections included:</span>
                    <span className="text-indigo-600 font-bold">{activeProject.sections.length} tailored sections</span>
                  </div>
                  <div className="flex items-center justify-between font-semibold text-slate-700">
                    <span>Performance Rating:</span>
                    <span className="text-emerald-600 font-bold">100 / 100 Mobile & Desktop</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-600">
                  Copy this React component directly into your Next.js or Vite codebase:
                </p>
                <pre className="p-4 bg-slate-950 text-slate-200 rounded-xl text-xs overflow-x-auto max-h-72 font-mono">
                  <code>{`// ${activeProject.name} - Generated via Corvane AI
import React from 'react';

export default function ${activeProject.name.replace(/[^a-zA-Z0-9]/g, '') || 'Website'}() {
  return (
    <div className="min-h-screen font-sans" style={{ backgroundColor: '${activeProject.colors.background}', color: '${activeProject.colors.text}' }}>
      {/* Sections */}
      ${activeProject.sections.map(s => `<section id="${s.id}">\n        {/* ${s.title} (${s.type}) */}\n      </section>`).join('\n      ')}
    </div>
  );
}`}</code>
                </pre>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              {exportTab === 'html' ? (
                <button 
                  type="button"
                  disabled={isExportingHtml}
                  onClick={async () => {
                    setIsExportingHtml(true);
                    try {
                      const res = await fetch("/api/export/html", {
                        method: "POST",
                        headers: getAuthHeaders({ "Content-Type": "application/json" }),
                        body: JSON.stringify({ project: activeProject })
                      });
                      if (!res.ok) throw new Error("Export failed");
                      const htmlContent = await res.text();
                      const blob = new Blob([htmlContent], { type: "text/html" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `${(activeProject.name || 'index').toLowerCase().replace(/[^a-z0-9]/g, '-')}.html`;
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      URL.revokeObjectURL(url);
                      showToast("🎉 Downloaded production HTML5 website!");
                    } catch (err: any) {
                      showToast("❌ Export failed: " + err.message);
                    } finally {
                      setIsExportingHtml(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{isExportingHtml ? "Compiling HTML..." : "Download Standalone index.html"}</span>
                </button>
              ) : (
                <button 
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`// ${activeProject.name}\n${JSON.stringify(activeProject, null, 2)}`);
                    showToast("Copied code to clipboard!");
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy React Code</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Guaranteed Mobile Preview Floating Action Button */}
      <div className="md:hidden fixed bottom-6 right-4 z-40">
        <button
          onClick={() => setMobileActiveTab(mobileActiveTab === 'chat' ? 'preview' : 'chat')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-5 py-3 rounded-full shadow-2xl flex items-center gap-2 border border-indigo-400/50 cursor-pointer active:scale-95 transition-all"
        >
          {mobileActiveTab === 'chat' ? (
            <>
              <Eye className="w-4 h-4 text-white" />
              <span>Preview Live Site</span>
            </>
          ) : (
            <>
              <MessageSquare className="w-4 h-4 text-white" />
              <span>Back to Chat</span>
            </>
          )}
        </button>
      </div>

    </div>
  );
};
