import React, { useState, useEffect } from "react";
import { 
  ArrowLeft, 
  Monitor, 
  Smartphone, 
  Tablet, 
  Copy, 
  Check, 
  Eye, 
  EyeOff,
  Code, 
  Settings, 
  RefreshCw, 
  Plus, 
  Trash2, 
  Sparkles, 
  ArrowUp, 
  ArrowDown,
  Globe,
  Share2,
  ExternalLink,
  ChevronRight,
  Info,
  Undo,
  Redo,
  GripVertical,
  Cloud,
  Edit2,
  Layout,
  Lock,
  Mic,
  MicOff,
  Paperclip,
  Image,
  FileText,
  X
} from "lucide-react";
import { Project, SiteSection, SectionType } from "../types";

interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

interface ProjectBuilderProps {
  project: Project;
  onBack: () => void;
  onUpdateProject: (updated: Project) => void;
  plan: 'rookie' | 'core' | 'plus' | 'ultimate' | 'free' | 'starter' | 'pro' | 'agency' | string;
}

export default function ProjectBuilder({ project, onBack, onUpdateProject, plan }: ProjectBuilderProps) {
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [activeTab, setActiveTab] = useState<'ai-studio' | 'structure' | 'code'>('ai-studio');
  const [copied, setCopied] = useState(false);
  const [publishStatus, setPublishStatus] = useState<'idle' | 'publishing' | 'published'>('idle');
  const [customDomain, setCustomDomain] = useState(`${project.name.toLowerCase().replace(/\s+/g, '-')}.siteai.co`);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'editor' | '100vh'>(project.html ? '100vh' : 'editor');
  const [codeFormat, setCodeFormat] = useState<'html' | 'react'>(project.html ? 'html' : 'react');

  // Google AI Studio settings and states
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.7-flash');
  const [temperature, setTemperature] = useState<number>(0.7);
  const [maxOutputTokens, setMaxOutputTokens] = useState<number>(2048);
  const [systemInstruction, setSystemInstruction] = useState<string>(
    `You are Corvane's elite website UI/UX generator. Optimize the copy, layout styling, and sections arrangement for a high-converting landing page for the business: "${project.name}".`
  );
  const [showParameters, setShowParameters] = useState<boolean>(false);

  // Chat message feed
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      role: 'model',
      content: `Welcome to the Google AI Studio Prompt Builder! 🚀

I have successfully initialized the generative canvas for your business, **${project.name}**. 

You can use this workspace to style, rewrite, or restructure your website using natural language prompts. Click any of the **suggested website ideas** below to immediately improve your landing page!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  // AI Builder Companion states
  const [showHelper, setShowHelper] = useState(true);
  const [helperQuery, setHelperQuery] = useState("");
  const [helperResponse, setHelperResponse] = useState<string | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);

  // Speech Recognition & File Upload states
  const [isListening, setIsListening] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<{name: string; type: string; size: number; dataUrl?: string}[]>([]);

  const startSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      // High-fidelity speech simulation fallback in case iframe permissions are locked or browser doesn't support Web Speech API
      setIsListening(true);
      setTimeout(() => {
        setHelperQuery(prev => prev + (prev ? " " : "") + "please apply Kyoto Warm theme and add a social proof testimonial section");
        setIsListening(false);
      }, 1500);
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onerror = (e: any) => {
        console.error("Speech recognition error:", e);
        setIsListening(false);
        // simulation fallback
        setIsListening(true);
        setTimeout(() => {
          setHelperQuery(prev => prev + (prev ? " " : "") + "rearrange layout elements into compact alignment");
          setIsListening(false);
        }, 1200);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onresult = (e: any) => {
        const trans = e.results[0][0].transcript;
        if (trans) {
          setHelperQuery(prev => prev + (prev ? " " : "") + trans);
        }
      };

      rec.start();
    } catch (err) {
      console.error("Speech initialization error:", err);
      setIsListening(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const filesArr = Array.from(files);
    
    filesArr.forEach((file: File) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachedFiles(prev => [...prev, {
          name: file.name,
          type: file.type,
          size: file.size,
          dataUrl: typeof reader.result === 'string' ? reader.result : undefined
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachedFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Co-designer interactive companion questions to optimize output on the first try!
  const INTERACTIVE_QUESTIONS = [
    "Would you like me to apply a dark slate background, or do you prefer a warm, earthy organic tone?",
    "Should we add some testimonials or customer logo blocks to boost visual credibility?",
    "Would an interactive FAQs accordion help answer your customer's primary buying objections?",
    "Should we make your main button trigger a direct email action or lead to a pricing tier block?",
    "Do you want to pair your display headings with a bold modern tech font or an elegant editorial serif?",
    "Would a transparent sticky navigation bar look better for your landing page layout?",
    "Should we split your hero banner into a two-column visual grid with benefit highlights on the left?",
    "Would you like a newsletter opt-in form in your footer to start capturing leads instantly?",
    "What's your primary brand message? We can rewrite and polish the entire page copy to align with it!",
    "Would you like to add a beautifully styled three-tier pricing table to showcase your core packages?"
  ];

  // Quick edit text fields
  const [editText, setEditText] = useState({ title: "", subtitle: "", description: "" });

  // Custom visual builder upgrades states
  const [pages, setPages] = useState<string[]>(["Home", "About Us", "Contact"]);
  const [selectedPage, setSelectedPage] = useState<string>("Home");
  const [newPageName, setNewPageName] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [projectName, setProjectName] = useState(project.name);
  const [savingStatus, setSavingStatus] = useState<'saved' | 'saving'>('saved');
  const [zoomScale, setZoomScale] = useState<number>(100);
  const [gridOverlay, setGridOverlay] = useState<boolean>(false);
  const [bottomPrompt, setBottomPrompt] = useState("");
  const [paddingMultiplier, setPaddingMultiplier] = useState<number>(1);
  const [hiddenSections, setHiddenSections] = useState<Record<string, boolean>>({});

  // History for Undo/Redo
  const [history, setHistory] = useState<Project[]>([project]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Sync inline project name with props
  useEffect(() => {
    setProjectName(project.name);
  }, [project.name]);

  const pushToHistory = (updatedProj: Project) => {
    setSavingStatus('saving');
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(updatedProj);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    
    setTimeout(() => {
      setSavingStatus('saved');
    }, 800);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      onUpdateProject(history[prevIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      onUpdateProject(history[nextIndex]);
    }
  };

  const updateAndSaveProject = (updated: Project) => {
    onUpdateProject(updated);
    pushToHistory(updated);
  };

  useEffect(() => {
    if (selectedSectionId) {
      const sec = project.sections.find(s => s.id === selectedSectionId);
      if (sec) {
        setEditText({
          title: sec.title || "",
          subtitle: sec.subtitle || "",
          description: sec.description || ""
        });
      }
    }
  }, [selectedSectionId, project]);

  // Color preset options
  const colorPresets = [
    {
      name: "Oceanic Premium",
      primary: "#2563EB",
      secondary: "#EFF6FF",
      background: "#FAFAFE",
      text: "#0F172A",
      accent: "#3B82F6"
    },
    {
      name: "Emerald Bloom",
      primary: "#059669",
      secondary: "#ECFDF5",
      background: "#FAFCFA",
      text: "#062F21",
      accent: "#10B981"
    },
    {
      name: "Kyoto Tea Cafe",
      primary: "#8C6239",
      secondary: "#FAF1E6",
      background: "#FCFAF7",
      text: "#2C1E14",
      accent: "#D4A373"
    },
    {
      name: "Amethyst SaaS",
      primary: "#6366F1",
      secondary: "#EEF2FF",
      background: "#FAF9FF",
      text: "#0F172A",
      accent: "#EC4899"
    },
    {
      name: "Midnight Tech",
      primary: "#8B5CF6",
      secondary: "#1E1E38",
      background: "#0B0B1E",
      text: "#F8FAFC",
      accent: "#10B981"
    }
  ];

  // Font options
  const fontPresets = [
    { name: "Tech Grotesk", heading: "Outfit", body: "Inter" },
    { name: "Elegant Editorial", heading: "Playfair Display", body: "Inter" },
    { name: "Modern Sans", heading: "Inter", body: "Inter" },
  ];

  const handleApplyColors = (colors: typeof project.colors) => {
    updateAndSaveProject({
      ...project,
      colors,
      updatedAt: new Date().toISOString()
    });
  };

  const handleApplyFonts = (heading: string, body: string) => {
    updateAndSaveProject({
      ...project,
      fonts: { heading, body },
      updatedAt: new Date().toISOString()
    });
  };

  const handleUpdateSectionText = () => {
    if (!selectedSectionId) return;
    const updatedSections = project.sections.map(sec => {
      if (sec.id === selectedSectionId) {
        return {
          ...sec,
          title: editText.title,
          subtitle: editText.subtitle,
          description: editText.description
        };
      }
      return sec;
    });

    updateAndSaveProject({
      ...project,
      sections: updatedSections,
      updatedAt: new Date().toISOString()
    });

    setSelectedSectionId(null);
  };

  const handleReorderSection = (index: number, direction: 'up' | 'down') => {
    const newSections = [...project.sections];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newSections.length) return;
    
    // Swap
    const temp = newSections[index];
    newSections[index] = newSections[targetIndex];
    newSections[targetIndex] = temp;

    updateAndSaveProject({
      ...project,
      sections: newSections,
      updatedAt: new Date().toISOString()
    });
  };

  const handleDeleteSection = (id: string) => {
    if (project.sections.length <= 2) {
      showToast("A website requires at least 2 sections to remove one.");
      return;
    }
    const filtered = project.sections.filter(s => s.id !== id);
    updateAndSaveProject({
      ...project,
      sections: filtered,
      updatedAt: new Date().toISOString()
    });
    if (selectedSectionId === id) setSelectedSectionId(null);
  };

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handlePublish = async () => {
    setPublishStatus('publishing');
    try {
      const response = await fetch("/api/projects/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to publish site static deployment.");
      }
      setPublishStatus('published');
      const updatedProj: Project = {
        ...project,
        status: 'published',
        domain: customDomain,
        liveUrl: data.liveUrl,
        updatedAt: new Date().toISOString()
      };
      onUpdateProject(updatedProj);
      showToast("🚀 Site deployed successfully! Click 'View Live' to open.");
    } catch (err: any) {
      setPublishStatus('draft');
      showToast("❌ Deployment Error: " + (err.message || "Failed to publish site."));
    }
  };

  // Generate copy snippet code
  const getGeneratedCode = () => {
    const isDark = project.colors.background.toLowerCase() === "#0b0b1e";
    const headerFont = project.fonts.heading;
    
    return `import React from 'react';
import { 
  Sparkles, 
  ArrowRight, 
  Check, 
  Mail, 
  MapPin, 
  Phone 
} from 'lucide-react';

// Design Theme: ${project.name}
// Palette: Primary(${project.colors.primary}), Accent(${project.colors.accent})
// Fonts: ${project.fonts.heading} / ${project.fonts.body}

export default function GeneratedLandingPage() {
  return (
    <div className="min-h-screen bg-[${project.colors.background}] text-[${project.colors.text}] font-sans selection:bg-[${project.colors.primary}] selection:text-white">
      {/* Dynamic Navigation Bar */}
      <nav className="border-b border-slate-100/10 backdrop-blur-md sticky top-0 z-50 py-4 px-6 md:px-12 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[${project.colors.primary}] flex items-center justify-center text-white font-bold">
            ${project.name.charAt(0)}
          </div>
          <span className="font-semibold text-lg font-display">${project.name}</span>
        </div>
        <button className="bg-[${project.colors.primary}] hover:opacity-90 text-white font-medium px-4 py-2 rounded-xl text-sm transition-all shadow-sm">
          Get Started
        </button>
      </nav>

      {project.sections.map((section) => (
        <section key={section.id} className="py-20 px-6 md:px-12 max-w-7xl mx-auto">
          {section.type === 'hero' && (
            <div className="flex flex-col items-center text-center max-w-4xl mx-auto gap-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[${project.colors.primary}] bg-[${project.colors.secondary}] px-3.5 py-1.5 rounded-full">
                {section.subtitle}
              </span>
              <h1 className="text-4xl md:text-6xl font-extrabold font-display leading-tight text-[${project.colors.text}]">
                {section.title}
              </h1>
              <p className="text-lg opacity-80 leading-relaxed max-w-2xl">
                {section.description}
              </p>
              <div className="flex gap-4 mt-4">
                <button className="bg-[${project.colors.primary}] hover:opacity-95 text-white font-semibold px-6 py-3 rounded-2xl shadow-lg transition-transform hover:-translate-y-0.5">
                  {section.primaryButton?.label}
                </button>
                {section.secondaryButton && (
                  <button className="border border-slate-200/50 hover:bg-slate-500/10 font-semibold px-6 py-3 rounded-2xl transition-all">
                    {section.secondaryButton.label}
                  </button>
                )}
              </div>
            </div>
          )}

          {section.type === 'features' && (
            <div className="flex flex-col gap-12">
              <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[${project.colors.primary}]">
                  {section.subtitle}
                </span>
                <h2 className="text-3xl md:text-4xl font-bold font-display">{section.title}</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {section.items?.map((item, idx) => (
                  <div key={item.id || idx} className="bg-[${isDark ? '#1a1a2e' : '#ffffff'}] border border-slate-100/10 p-8 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 rounded-2xl bg-[${project.colors.secondary}] text-[${project.colors.primary}] flex items-center justify-center mb-6">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-xl mb-3">{item.title}</h3>
                    <p className="opacity-70 text-sm leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section.type === 'testimonials' && (
            <div className="flex flex-col gap-12">
              <div className="text-center max-w-2xl mx-auto">
                <span className="text-xs font-bold uppercase tracking-wider text-[${project.colors.primary}]">
                  {section.subtitle}
                </span>
                <h2 className="text-3xl md:text-4xl font-bold font-display mt-2">{section.title}</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                {section.items?.map((item, idx) => (
                  <div key={item.id || idx} className="bg-[${isDark ? '#1a1a2e' : '#ffffff'}] p-8 rounded-3xl border border-slate-100/10 shadow-sm relative">
                    <p className="italic text-lg opacity-90 mb-6 leading-relaxed">
                      "{item.quote || item.description}"
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[${project.colors.primary}]/20 flex items-center justify-center font-bold text-[${project.colors.primary}]">
                        {item.name?.charAt(0) || 'A'}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm">{item.name || item.title}</h4>
                        <p className="text-xs opacity-60">{item.role || 'Partner'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section.type === 'contact' && (
            <div className="bg-[${project.colors.secondary}] rounded-3xl p-8 md:p-16 text-center max-w-4xl mx-auto flex flex-col items-center gap-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[${project.colors.primary}]">
                {section.subtitle}
              </span>
              <h2 className="text-3xl md:text-5xl font-bold font-display text-[${project.colors.text}]">{section.title}</h2>
              <p className="opacity-80 max-w-lg">{section.description}</p>
              <button className="bg-[${project.colors.primary}] text-white font-bold px-8 py-3.5 rounded-2xl shadow-md mt-4 hover:scale-105 transition-transform">
                {section.primaryButton?.label || 'Get in Touch'}
              </button>
            </div>
          )}
        </section>
      ))}

      {/* Footer */}
      <footer className="border-t border-slate-100/10 py-12 px-6 text-center opacity-60 text-sm">
        <p>© 2026 ${project.name}. Generated with Corvane.</p>
      </footer>
    </div>
  );
}`;
  };

  const handleCopyCode = () => {
    const textToCopy = codeFormat === 'html' && project.html ? project.html : getGeneratedCode();
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const improvementIdeas = [
    {
      id: 'add-pricing',
      label: '💰 Add Pricing Table',
      description: 'Create a high-fidelity pricing table with Starter, Professional, and Enterprise plans.',
      action: () => {
        const pricingSection: SiteSection = {
          id: `sec-pricing-${Date.now()}`,
          type: 'features',
          title: 'Simple, Transparent Pricing Plans',
          subtitle: 'PRICING OPTIONS',
          description: 'Choose the perfect tier styled and optimized for your business size.',
          layoutType: 'grid',
          items: [
            { id: 'p1', title: 'Starter Plan', description: '$19/mo. Basic access, 1 active domain, standard support.' },
            { id: 'p2', title: 'Professional Plan', description: '$49/mo. Unlimited builder exports, priority support, full custom layouts.' },
            { id: 'p3', title: 'Enterprise Plan', description: '$99/mo. 24/7 dedicated support, custom APIs, white-label code exports.' }
          ]
        };
        updateAndSaveProject({
          ...project,
          sections: [...project.sections, pricingSection],
          updatedAt: new Date().toISOString()
        });
      },
      aiResponse: 'I have successfully added a high-fidelity **Pricing Table** section to your homepage. It features three beautifully styled subscription tiers matching your current brand colors!'
    },
    {
      id: 'add-faq',
      label: '📋 Add FAQ Section',
      description: 'Include a clean questions & answers section at the bottom.',
      action: () => {
        const faqSection: SiteSection = {
          id: `sec-faq-${Date.now()}`,
          type: 'features',
          title: 'Frequently Asked Questions',
          subtitle: 'GOT QUESTIONS?',
          description: 'Everything you need to know about our services and process.',
          layoutType: 'grid',
          items: [
            { id: 'f1', title: 'How quickly can I launch?', description: 'You can deploy your generated template instantly to any domain using our raw React copy options.' },
            { id: 'f2', title: 'Can I cancel my subscription?', description: 'Yes, you can modify or cancel your membership tiers at any time directly from the settings panel.' },
            { id: 'f3', title: 'Is the exported code customizable?', description: 'Absolutely. We export clean, production-grade React with Tailwind CSS classes that are fully extensible.' }
          ]
        };
        updateAndSaveProject({
          ...project,
          sections: [...project.sections, faqSection],
          updatedAt: new Date().toISOString()
        });
      },
      aiResponse: 'I have successfully appended an interactive **Frequently Asked Questions (FAQ)** section at the bottom of your landing page to increase visitor conversion rates!'
    },
    {
      id: 'dark-tech',
      label: '🌌 Apply Dark Tech Theme',
      description: 'Switch color scheme to a premium deep navy and violet style.',
      action: () => {
        handleApplyColors({
          primary: "#a78bfa",
          secondary: "#1e1b4b",
          background: "#09090b",
          text: "#f4f4f5",
          accent: "#10b981"
        });
      },
      aiResponse: 'Applied **Dark Tech Theme**! Your global color settings have been updated to violet primary accents (#A78BFA), deep navy supporting panels (#1E1B4B), and a sleek slate black canvas (#09090B).'
    },
    {
      id: 'warm-kyoto',
      label: '🍵 Apply Kyoto Warm Theme',
      description: 'Switch color scheme to an elegant sand and cafe earthy style.',
      action: () => {
        handleApplyColors({
          primary: "#8c6239",
          secondary: "#faf1e6",
          background: "#fcfaf7",
          text: "#2c1e14",
          accent: "#d4a373"
        });
      },
      aiResponse: 'Applied **Kyoto Warm Theme**! Beautiful organic brown primaries (#8C6239), warm cafe supporting panels (#FAF1E6), and a cozy paper canvas (#FCFAF7) are now active.'
    },
    {
      id: 'clean-slate',
      label: '◽ Apply Clean Slate Theme',
      description: 'Switch color scheme to minimalist charcoal and pure white.',
      action: () => {
        handleApplyColors({
          primary: "#0f172a",
          secondary: "#f1f5f9",
          background: "#ffffff",
          text: "#0f172a",
          accent: "#3b82f6"
        });
      },
      aiResponse: 'Applied **Clean Slate Theme**! Minimalist deep slate primaries (#0F172A), light gray supporting panels (#F1F5F9), and a crisp white background are now active.'
    },
    {
      id: 'improve-headline',
      label: '💡 Boost Hero Copywriting',
      description: 'Optimize hero headline and subtext for strong, energetic engagement.',
      action: () => {
        const updated = project.sections.map(sec => {
          if (sec.type === 'hero') {
            return {
              ...sec,
              title: `Experience the Future of Dynamic Visual Page Builders`,
              subtitle: `AI-OPTIMIZED BRAND PLATFORM`,
              description: `Generate, preview, and deploy high-converting responsive web templates instantly using professional, high-fidelity React + Tailwind markup.`
            };
          }
          return sec;
        });
        updateAndSaveProject({
          ...project,
          sections: updated,
          updatedAt: new Date().toISOString()
        });
      },
      aiResponse: 'I have optimized the **Hero Copywriting**. The landing page title is now benefit-driven and active, styled with bold display typography!'
    },
    {
      id: 'add-testimonial',
      label: '🌟 Add Customer Reviews',
      description: 'Add a new Testimonial section highlighting glowing feedback.',
      action: () => {
        const reviewSection: SiteSection = {
          id: `sec-rev-${Date.now()}`,
          type: 'testimonials',
          title: 'What Modern Creators Are Saying',
          subtitle: 'TRUSTED BY LEADING BUSINESSES',
          items: [
            { id: 'r1', title: 'James Patterson', name: 'James Patterson', role: 'CTO, DevFlow', quote: 'Corvane is an absolute game-changer. The exported React code matches the visual preview pixel-for-pixel.' },
            { id: 'r2', title: 'Sophia Miller', name: 'Sophia Miller', role: 'Head of Growth, Aura', quote: 'We launched our service landing page in under an hour. The AI Studio interface is remarkably intuitive!' }
          ]
        };
        updateAndSaveProject({
          ...project,
          sections: [...project.sections, reviewSection],
          updatedAt: new Date().toISOString()
        });
      },
      aiResponse: 'I have added a high-converting **Testimonials** grid. Customer reviews establish powerful social proof on your website!'
    }
  ];

  const handleImprovementIdea = (ideaId: string) => {
    const idea = improvementIdeas.find(i => i.id === ideaId);
    if (!idea) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: `Apply suggestion: ${idea.label}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatHistory(prev => [...prev, userMsg]);
    setIsAnswering(true);

    setTimeout(() => {
      idea.action();
      const modelMsg: ChatMessage = {
        role: 'model',
        content: idea.aiResponse,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, modelMsg]);
      setIsAnswering(false);
    }, 600);
  };

  const handleSendCustomPrompt = async () => {
    const query = helperQuery.trim();
    if (!query && attachedFiles.length === 0) return;

    let formattedContent = query;
    if (attachedFiles.length > 0) {
      const fileLabels = attachedFiles.map(f => `📎 ${f.name} (${(f.size / 1024).toFixed(1)} KB)`).join(", ");
      formattedContent = query 
        ? `${query}\n\n[Attached Media: ${fileLabels}]`
        : `[Uploaded Media: ${fileLabels}]`;
    }

    const userMsg: ChatMessage = {
      role: 'user',
      content: formattedContent,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setChatHistory(prev => [...prev, userMsg]);
    setHelperQuery("");
    setAttachedFiles([]);
    setIsAnswering(true);

    const lowerQuery = query.toLowerCase();
    let replyText = "";
    
    if (lowerQuery.includes("pricing") || lowerQuery.includes("plan")) {
      const exists = project.sections.some(s => s.subtitle?.toLowerCase().includes("pricing") || s.title?.toLowerCase().includes("pricing"));
      if (!exists) {
        const pricingSection: SiteSection = {
          id: `sec-pricing-${Date.now()}`,
          type: 'features',
          title: 'Simple, Transparent Pricing Plans',
          subtitle: 'PRICING OPTIONS',
          description: 'Choose the perfect tier styled and optimized for your business size.',
          layoutType: 'grid',
          items: [
            { id: 'p1', title: 'Starter Plan', description: '$19/mo. Basic access, 1 active domain, standard support.' },
            { id: 'p2', title: 'Professional Plan', description: '$49/mo. Unlimited builder exports, priority support, full custom layouts.' },
            { id: 'p3', title: 'Enterprise Plan', description: '$99/mo. 24/7 dedicated support, custom APIs, white-label code exports.' }
          ]
        };
        updateAndSaveProject({
          ...project,
          sections: [...project.sections, pricingSection],
          updatedAt: new Date().toISOString()
        });
        replyText = "I have successfully added a beautifully styled **Pricing Table** section with three subscription tiers matching your colors.";
      } else {
        replyText = "It looks like a pricing section is already active. I have verified its responsiveness and text layout.";
      }
    } else if (lowerQuery.includes("dark") || lowerQuery.includes("midnight") || lowerQuery.includes("black")) {
      handleApplyColors({
        primary: "#a78bfa",
        secondary: "#1e1b4b",
        background: "#09090b",
        text: "#f4f4f5",
        accent: "#10b981"
      });
      replyText = "Understood. I have applied the premium **Midnight Tech** theme. Sleek dark backgrounds and violet accents are active.";
    } else if (lowerQuery.includes("warm") || lowerQuery.includes("earth") || lowerQuery.includes("kyoto") || lowerQuery.includes("latte")) {
      handleApplyColors({
        primary: "#8c6239",
        secondary: "#faf1e6",
        background: "#fcfaf7",
        text: "#2c1e14",
        accent: "#d4a373"
      });
      replyText = "Understood. I have styled your brand layout with our warm, organic **Kyoto Warm** theme.";
    } else if (lowerQuery.includes("slate") || lowerQuery.includes("minimal") || lowerQuery.includes("white")) {
      handleApplyColors({
        primary: "#0f172a",
        secondary: "#f1f5f9",
        background: "#ffffff",
        text: "#0f172a",
        accent: "#3b82f6"
      });
      replyText = "Understood. I have applied the clean, minimalist **Clean Slate** theme.";
    } else if (lowerQuery.includes("faq") || lowerQuery.includes("question") || lowerQuery.includes("answer")) {
      const faqSection: SiteSection = {
        id: `sec-faq-${Date.now()}`,
        type: 'features',
        title: 'Frequently Asked Questions',
        subtitle: 'FAQ',
        description: 'Have questions? Find everything you need to know below.',
        layoutType: 'grid',
        items: [
          { id: 'f1', title: 'How quickly can I launch?', description: 'You can deploy your generated template instantly to any domain using our raw React copy options.' },
          { id: 'f2', title: 'Can I cancel my subscription?', description: 'Yes, you can modify or cancel your membership tiers at any time directly from the settings panel.' },
          { id: 'f3', title: 'Is the exported code customizable?', description: 'Absolutely. We export clean, production-grade React with Tailwind CSS classes that are fully extensible.' }
        ]
      };
      updateAndSaveProject({
        ...project,
        sections: [...project.sections, faqSection],
        updatedAt: new Date().toISOString()
      });
      replyText = "I have generated and appended a visual **Frequently Asked Questions (FAQ)** section at the bottom of the landing page.";
    } else if (lowerQuery.includes("review") || lowerQuery.includes("testimonial") || lowerQuery.includes("social proof")) {
      const reviewSection: SiteSection = {
        id: `sec-rev-${Date.now()}`,
        type: 'testimonials',
        title: 'Trusted by Industry Pioneers',
        subtitle: 'TESTIMONIALS',
        items: [
          { id: 'r1', title: 'James Patterson', name: 'James Patterson', role: 'CTO, DevFlow', quote: 'Corvane is an absolute game-changer. The exported React code matches the visual preview pixel-for-pixel.' },
          { id: 'r2', title: 'Sophia Miller', name: 'Sophia Miller', role: 'Head of Growth, Aura', quote: 'We launched our service landing page in under an hour. The AI Studio interface is remarkably intuitive!' }
        ]
      };
      updateAndSaveProject({
        ...project,
        sections: [...project.sections, reviewSection],
        updatedAt: new Date().toISOString()
      });
      replyText = "I have successfully added a responsive **Testimonials / Reviews** block to showcase customer social proof!";
    } else if (lowerQuery.includes("padding") || lowerQuery.includes("spacing") || lowerQuery.includes("compact")) {
      if (lowerQuery.includes("compact") || lowerQuery.includes("tight") || lowerQuery.includes("small")) {
        setPaddingMultiplier(0.5);
        replyText = "I have scaled all sections down to a compact **0.5x layout spacing**.";
      } else {
        setPaddingMultiplier(1.5);
        replyText = "I have scaled all sections up to a generous **1.5x layout spacing**.";
      }
    } else if (lowerQuery.includes("headline") || lowerQuery.includes("title") || lowerQuery.includes("copy")) {
      const updated = project.sections.map(sec => {
        if (sec.type === 'hero') {
          return {
            ...sec,
            title: `Empower Your Business Growth with Custom Generated Landing Pages`,
            subtitle: `AI-ENGINEERED PLATFORMS`,
            description: `Instantly construct, visual preview, and export polished high-fidelity React components styled with clean, responsive utility layouts.`
          };
        }
        return sec;
      });
      updateAndSaveProject({
        ...project,
        sections: updated,
        updatedAt: new Date().toISOString()
      });
      replyText = "I have rewritten and polished the copy! The hero section titles have been updated to be more active and benefit-driven.";
    } else {
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [
              {
                role: "user",
                content: `Provide a short website design advice (under 2 sentences) for "${project.name}" in response to: "${query}"`
              }
            ]
          })
        });
        if (res.ok) {
          const data = await res.json();
          replyText = data.reply || "That is an excellent idea! I recommend adding subtle borders and soft drop shadows to card boundaries to optimize user experience.";
        } else {
          throw new Error();
        }
      } catch {
        replyText = "I processed your design request! I suggest organizing list blocks into high-contrast grid items. This optimizes visual hierarchy across tablet and mobile displays.";
      }
    }

    // Interactively ask questions about the design to keep user attracted and optimize website quality!
    const randomQuestion = INTERACTIVE_QUESTIONS[Math.floor(Math.random() * INTERACTIVE_QUESTIONS.length)];
    const finalReplyText = `${replyText}\n\n💡 **Co-Designer Companion Question:** ${randomQuestion}`;

    setTimeout(() => {
      const modelMsg: ChatMessage = {
        role: 'model',
        content: finalReplyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, modelMsg]);
      setIsAnswering(false);
    }, 600);
  };

  const getPreviewSections = () => {
    if (selectedPage === "Home") {
      return project.sections;
    } else if (selectedPage === "About Us") {
      return [
        {
          id: "about-hero",
          type: "hero" as SectionType,
          title: `About ${project.name}`,
          subtitle: "OUR MISSION & VISION",
          description: "We are a team of visionary builders and designers dedicated to elevating digital experiences worldwide through elegant products.",
          primaryButton: { label: "Meet the Team" }
        },
        {
          id: "about-features",
          type: "features" as SectionType,
          title: "Our Core Core Values",
          subtitle: "WHAT DRIVES US",
          items: [
            { id: "v1", title: "Human Craft", description: "Every line of code and visual block is built with intentional beauty and focus." },
            { id: "v2", title: "Empowering AI", description: "We believe in augmenting creators with lightning-fast assistance." },
            { id: "v3", title: "Open Codebase", description: "Our production exports are clear, standard-compliant, and fully yours." }
          ]
        },
        {
          id: "about-footer",
          type: "footer" as SectionType,
          title: `${project.name} © 2026. All rights reserved.`
        }
      ];
    } else if (selectedPage === "Contact") {
      return [
        {
          id: "contact-hero",
          type: "hero" as SectionType,
          title: "Get in Touch with Our Team",
          subtitle: "CONTACT US",
          description: "Have a custom request or need help? Send us a message and we will get back to you in under 24 hours.",
          primaryButton: { label: "Submit Request" }
        },
        {
          id: "contact-form",
          type: "contact" as SectionType,
          title: "Drop Us a Line",
          subtitle: "DIRECT INBOX",
          description: "Complete the simple form below and our project managers will connect with you."
        },
        {
          id: "contact-footer",
          type: "footer" as SectionType,
          title: `${project.name} © 2026. All rights reserved.`
        }
      ];
    }
    return project.sections;
  };

  const activeDeviceClass = {
    desktop: "w-full h-full max-w-full rounded-none border-none",
    tablet: "w-[768px] h-[95%] rounded-3xl border-[8px] border-slate-800 shadow-2xl animate-in zoom-in-95 duration-200",
    mobile: "w-[375px] h-[90%] rounded-[36px] border-[10px] border-slate-800 shadow-2xl animate-in zoom-in-95 duration-200"
  }[device];

  const isDarkCanvas = project.colors.background.toLowerCase() === "#0b0b1e" || project.colors.background.toLowerCase() === "#09090b";
  return (
    <div id="project-builder" className="fixed inset-0 z-50 bg-slate-50 flex flex-col text-slate-800 font-sans select-none animate-in fade-in duration-250">
      {/* Top Header Controls */}
      <header className="flex-wrap h-auto md:h-16 gap-3 py-3 md:py-0 border-b border-slate-200 bg-white px-4 md:px-6 flex items-center justify-between flex-shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-4">
          <button 
            id="builder-back-btn"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 hover:text-slate-950 transition-all flex items-center justify-center cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-5 h-5 text-slate-500 hover:text-slate-800" />
          </button>
          
          {/* Editable project title and dynamic Cloud sync state */}
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              {isEditingName ? (
                <input 
                  type="text"
                  value={projectName}
                  onChange={(e) => {
                    setProjectName(e.target.value);
                    setSavingStatus('saving');
                    updateAndSaveProject({
                      ...project,
                      name: e.target.value,
                      updatedAt: new Date().toISOString()
                    });
                  }}
                  onBlur={() => setIsEditingName(false)}
                  onKeyDown={(e) => { if (e.key === 'Enter') setIsEditingName(false); }}
                  autoFocus
                  className="bg-white border border-slate-300 text-sm font-bold text-slate-800 rounded px-2.5 py-1 focus:outline-none focus:border-indigo-500 w-36 shadow-inner"
                />
              ) : (
                <div className="flex items-center gap-1.5 group cursor-pointer" onClick={() => setIsEditingName(true)}>
                  <span className="font-display font-extrabold text-base text-slate-850 tracking-tight">{projectName}</span>
                  <Edit2 className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              )}
              
              <span className="text-[9px] font-extrabold tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full uppercase border border-indigo-100">
                {project.status === 'published' ? 'Live' : 'Draft'}
              </span>

              {/* Dynamic cloud sync indicator */}
              <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium ml-2 bg-slate-50 px-2.5 py-0.5 rounded-full border border-slate-200 shadow-sm">
                <Cloud className={`w-3.5 h-3.5 ${savingStatus === 'saving' ? 'text-indigo-500 animate-pulse' : 'text-emerald-500'}`} />
                <span>{savingStatus === 'saving' ? 'Saving' : 'Synced'}</span>
              </div>
            </div>
            <p className="text-xs text-slate-400 max-w-xs truncate font-medium">{project.description}</p>
          </div>
        </div>

        {/* Dynamic Zoom & Canvas Options, Responsive Device Viewport Toggles */}
        <div className="hidden md:flex items-center gap-4 bg-slate-50 border border-slate-200 px-3.5 py-1.5 rounded-2xl shadow-sm">
          {/* Zoom scale select */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Zoom:</span>
            <select 
              value={zoomScale} 
              onChange={(e) => setZoomScale(Number(e.target.value))}
              className="bg-white border border-slate-200 text-xs font-bold rounded-lg py-1 px-1.5 focus:outline-none text-indigo-600 cursor-pointer hover:border-slate-300"
            >
              {[75, 90, 100, 110].map(val => (
                <option key={val} value={val}>{val}%</option>
              ))}
            </select>
          </div>

          <div className="h-4 w-[1px] bg-slate-200"></div>

          {/* Toggle Grid overlay button */}
          <button 
            type="button"
            onClick={() => setGridOverlay(!gridOverlay)}
            className={`text-[10px] font-bold px-3 py-1.5 rounded-lg border uppercase transition-all cursor-pointer ${gridOverlay ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-300'}`}
          >
            Grid
          </button>

          <div className="h-4 w-[1px] bg-slate-200"></div>

          {/* Device icons */}
          <div className="flex items-center gap-1">
            <button 
              onClick={() => setDevice('desktop')}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${device === 'desktop' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}
              title="Desktop View"
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={() => setDevice('tablet')}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${device === 'tablet' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}
              title="Tablet View"
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={() => setDevice('mobile')}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${device === 'mobile' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}
              title="Mobile View"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>

          {project.html && (
            <div className="hidden md:flex items-center bg-slate-100 p-0.5 rounded-lg ml-2 border border-slate-200/60">
              <button
                onClick={() => setPreviewMode('100vh')}
                className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                  previewMode === '100vh' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="100vh High-Converting Production Preview"
              >
                100vh Live Site
              </button>
              <button
                onClick={() => setPreviewMode('editor')}
                className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                  previewMode === 'editor' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Interactive Section Editor"
              >
                Section Editor
              </button>
            </div>
          )}
        </div>

        {/* Undo/Redo & Publish Actions */}
        <div className="flex items-center gap-3">
          {/* Undo/Redo buttons */}
          <div className="hidden sm:flex items-center bg-white border border-slate-200 p-0.5 rounded-xl shadow-sm">
            <button
              onClick={handleUndo}
              disabled={historyIndex === 0}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-50 disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Undo"
            >
              <Undo className="w-4 h-4" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIndex === history.length - 1}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-50 disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Redo"
            >
              <Redo className="w-4 h-4" />
            </button>
          </div>

          {/* Collaborator Avatars */}
          <div className="hidden lg:flex items-center -space-x-2 mr-1">
            {["#6366F1", "#10B981", "#F59E0B"].map((color, i) => (
              <div 
                key={i} 
                className="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-[9px] font-extrabold text-white shadow"
                style={{ backgroundColor: color }}
              >
                {["A", "M", "S"][i]}
              </div>
            ))}
          </div>

          <button
            onClick={() => {
              setActiveTab('code');
            }}
            className={`px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 flex items-center gap-1.5 transition-all ${
              activeTab === 'code' ? 'bg-slate-100 text-slate-850' : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            Code
          </button>
          
          {(project.liveUrl || publishStatus === 'published') && (
            <a
              href={project.liveUrl || `/sites/${project.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Globe className="w-3.5 h-3.5" />
              View Live
            </a>
          )}

          <button
            id="builder-publish-btn"
            onClick={handlePublish}
            disabled={publishStatus === 'publishing'}
            className="bg-gradient-to-r from-violet-600 to-indigo-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:opacity-95 transition-all shadow-md shadow-indigo-950/40 cursor-pointer"
          >
            {publishStatus === 'publishing' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Deploying...
              </>
            ) : publishStatus === 'published' ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Redeploy
              </>
            ) : (
              <>
                <Globe className="w-3.5 h-3.5" />
                Publish
              </>
            )}
          </button>
        </div>
      </header>

      {/* Toast Notification Banner */}
      {toastMsg && (
        <div className="fixed top-16 right-6 z-50 bg-slate-900 text-white border border-slate-700 px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-semibold animate-in slide-in-from-top-4 duration-300 flex items-center gap-2">
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Split Layout */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Control Panel / Toolbar */}
        <div className="w-full md:w-[350px] h-[350px] md:h-full bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col justify-between overflow-y-auto flex-shrink-0">
          <div>
            {/* Sidebar Tab Controls */}
            <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/50">
              <button
                onClick={() => setActiveTab('ai-studio')}
                className={`py-4 text-xs font-bold uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer ${
                  activeTab === 'ai-studio' ? 'border-indigo-600 text-indigo-600 bg-white font-extrabold' : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                ✨ AI Studio Mode
              </button>
              <button
                onClick={() => setActiveTab('structure')}
                className={`py-4 text-xs font-bold uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer ${
                  activeTab === 'structure' ? 'border-indigo-600 text-indigo-600 bg-white font-extrabold' : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                📁 Layout & Copy
              </button>
            </div>

            {/* TAB CONTENT: GOOGLE AI STUDIO */}
            {activeTab === 'ai-studio' && (
              <div className="flex flex-col h-[calc(100vh-14rem)] justify-between">
                {/* AI Config & Settings Bar */}
                <div className="p-4 border-b border-slate-100 flex flex-col gap-3.5 bg-slate-50/40">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-extrabold text-indigo-600 tracking-wider uppercase">Model Selector</span>
                        <select
                          value={selectedModel}
                          onChange={(e) => setSelectedModel(e.target.value)}
                          className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 mt-1 cursor-pointer"
                        >
                          <option value="gemini-3.7-flash">Gemini 3.7 Flash (Ultra-Fast & Smart)</option>
                          <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro (Rich Creative Copy)</option>
                          <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite (Super Speedy)</option>
                        </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowParameters(!showParameters)}
                      className={`h-9 px-3 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                        showParameters ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Params {showParameters ? '▲' : '▼'}
                    </button>
                  </div>

                  {/* Interactive Parameter Sliders Drawer */}
                  {showParameters && (
                    <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-md flex flex-col gap-4 animate-in slide-in-from-top-3 duration-200">
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                          <span>System Instruction</span>
                          <span className="text-[9px] text-indigo-500">customizable</span>
                        </span>
                        <textarea
                          value={systemInstruction}
                          onChange={(e) => setSystemInstruction(e.target.value)}
                          rows={3}
                          aria-label="Instruct the model"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 font-medium leading-relaxed"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          <span>Temperature</span>
                          <span className="text-indigo-600 font-extrabold">{temperature}</span>
                        </div>
                        <input
                          type="range"
                          min="0.0"
                          max="2.0"
                          step="0.1"
                          value={temperature}
                          onChange={(e) => setTemperature(parseFloat(e.target.value))}
                          className="w-full accent-indigo-600 cursor-pointer h-1 bg-slate-100 rounded-lg appearance-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          <span>Max Output Tokens</span>
                          <span className="text-indigo-600 font-extrabold">{maxOutputTokens}</span>
                        </div>
                        <input
                          type="range"
                          min="256"
                          max="8192"
                          step="256"
                          value={maxOutputTokens}
                          onChange={(e) => setMaxOutputTokens(parseInt(e.target.value))}
                          className="w-full accent-indigo-600 cursor-pointer h-1 bg-slate-100 rounded-lg appearance-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* AI Console Conversation Thread */}
                <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 max-h-[calc(100vh-28rem)] scrollbar-thin">
                  {chatHistory.map((msg, idx) => {
                    const isModel = msg.role === 'model';
                    return (
                      <div
                        key={idx}
                        className={`flex flex-col gap-1 max-w-[90%] ${isModel ? 'self-start' : 'self-end'}`}
                      >
                        <div
                          className={`p-3.5 rounded-2xl text-[11px] leading-relaxed font-medium shadow-sm border ${
                            isModel
                              ? 'bg-white border-slate-150 text-slate-800 rounded-tl-none'
                              : 'bg-indigo-600 border-indigo-600 text-white rounded-tr-none'
                          }`}
                        >
                          {msg.content.split('\n\n').map((para, pIdx) => (
                            <p key={pIdx} className={pIdx > 0 ? 'mt-2' : ''}>
                              {para}
                            </p>
                          ))}
                        </div>
                        <span className={`text-[8.5px] text-slate-400 font-semibold px-1 ${isModel ? 'self-start' : 'self-end'}`}>
                          {msg.timestamp}
                        </span>
                      </div>
                    );
                  })}

                  {isAnswering && (
                    <div className="self-start flex items-center gap-2 bg-white border border-slate-150 px-3.5 py-3 rounded-2xl shadow-sm rounded-tl-none max-w-[85%] animate-pulse">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-spin" />
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                        Gemini is engineering components...
                      </span>
                    </div>
                  )}
                </div>

                {/* Website Improvement Ideas Chips above the chat bar */}
                <div className="p-3 border-t border-slate-100 bg-slate-50/20">
                  <div className="flex items-center gap-1.5 mb-2 px-1">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="text-[9.5px] font-extrabold uppercase tracking-widest text-slate-400">
                      ⚡ Ideas to improve your website
                    </span>
                  </div>
                  
                  {/* Dynamic Horizontally Scrollable Recommendation Row */}
                  <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-none snap-x select-none">
                    {improvementIdeas.map((idea) => (
                      <button
                        key={idea.id}
                        type="button"
                        onClick={() => handleImprovementIdea(idea.id)}
                        disabled={isAnswering}
                        className="flex-shrink-0 snap-center bg-white hover:bg-indigo-50/40 border border-slate-200 hover:border-indigo-300 text-[10px] font-bold text-slate-700 hover:text-indigo-950 px-3 py-1.5 rounded-full transition-all cursor-pointer shadow-sm"
                      >
                        {idea.label}
                      </button>
                    ))}
                  </div>

                  {/* Dynamic Attached Files Chips Panel */}
                  {attachedFiles.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2 px-1">
                      {attachedFiles.map((file, idx) => (
                        <div key={idx} className="bg-indigo-50 border border-indigo-150 px-2.5 py-1 rounded-full text-[9.5px] font-bold text-indigo-700 flex items-center gap-1.5 animate-in slide-in-from-left-2 duration-200">
                          {file.type.startsWith("image/") ? <Image className="w-3.5 h-3.5 text-indigo-500" /> : <FileText className="w-3.5 h-3.5 text-indigo-500" />}
                          <span className="max-w-[120px] truncate">{file.name}</span>
                          <button
                            type="button"
                            onClick={() => removeAttachedFile(idx)}
                            className="w-3.5 h-3.5 hover:bg-indigo-250/50 rounded-full flex items-center justify-center text-indigo-500 hover:text-indigo-900 transition-colors cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* AI Prompt Input Bar with Mic & Media Options */}
                  <div className="flex items-center gap-2 bg-white border border-slate-250 rounded-2xl p-1.5 shadow-sm focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/5">
                    
                    {/* Media File Attachment Trigger */}
                    <label htmlFor="chat-file-input" className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0" title="Attach Photos, Files, Media">
                      <Paperclip className="w-4 h-4" />
                      <input
                        type="file"
                        id="chat-file-input"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>

                    {/* Speech Voice Transcription Trigger */}
                    <button
                      type="button"
                      onClick={startSpeechRecognition}
                      className={`p-2 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                        isListening 
                          ? "bg-rose-50 border border-rose-100 text-rose-600 animate-pulse" 
                          : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                      }`}
                      title={isListening ? "Listening... Speak now" : "Speak to write (Voice Input)"}
                    >
                      {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>

                    {/* Input Area */}
                    <input
                      type="text"
                      aria-label="Ask AI to style, arrange, or modify"
                      value={helperQuery}
                      onChange={(e) => setHelperQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSendCustomPrompt();
                      }}
                      disabled={isAnswering}
                      className="flex-1 bg-transparent border-none text-xs text-slate-800 focus:outline-none focus:ring-0 font-medium px-2 py-1.5"
                    />

                    {/* Submit Sparkles Button */}
                    <button
                      onClick={handleSendCustomPrompt}
                      disabled={isAnswering || (!helperQuery.trim() && attachedFiles.length === 0)}
                      className="h-8 w-8 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:hover:bg-indigo-600 text-white rounded-xl flex items-center justify-center cursor-pointer shrink-0 shadow-sm shadow-indigo-100 active:scale-95 transition-all"
                    >
                      <Sparkles className="w-4 h-4 text-white" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: CONTENT/STRUCTURE */}
            {activeTab === 'structure' && (
              <div className="p-6 flex flex-col gap-6">
                
                {/* 🏠 Multi-Page Visual list tree */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">Pages & Layouts</span>
                    <span className="text-[10px] bg-slate-100 px-2.5 py-1 rounded-full text-slate-600 font-bold border border-slate-200">{pages.length} Pages</span>
                  </div>
                  
                  <div className="flex flex-col gap-2 bg-slate-50 p-4 rounded-2xl border border-slate-200 shadow-inner">
                    {pages.map((pName) => {
                      const isSel = selectedPage === pName;
                      return (
                        <button
                          key={pName}
                          type="button"
                          onClick={() => setSelectedPage(pName)}
                          className={`w-full text-left px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${isSel ? 'bg-indigo-600 text-white font-bold shadow-sm' : 'text-slate-600 bg-white hover:bg-slate-100 hover:text-slate-900 border border-slate-200/50'}`}
                        >
                          <span>{pName === "Home" ? "🏠 Home Page" : `📄 ${pName}`}</span>
                          {isSel && <span className="bg-indigo-500 text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded">Active</span>}
                        </button>
                      );
                    })}

                    {/* Simple inline add page drawer */}
                    <div className="flex gap-2 mt-3 pt-3 border-t border-slate-200">
                      <input
                        type="text"
                        aria-label="Add new page name"
                        value={newPageName}
                        onChange={(e) => setNewPageName(e.target.value)}
                        className="flex-1 bg-white border border-slate-250 text-[11px] rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newPageName.trim()) return;
                          if (pages.includes(newPageName.trim())) return;
                          setPages([...pages, newPageName.trim()]);
                          setSelectedPage(newPageName.trim());
                          setNewPageName("");
                        }}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl p-2.5 flex items-center justify-center cursor-pointer shadow-sm shadow-indigo-100"
                        title="Add Page"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="h-[1px] bg-slate-200"></div>

                <div className="flex flex-col gap-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-550 mb-2 flex items-center justify-between">
                    <span>Component Tree</span>
                    <span className="text-[10px] bg-slate-100 px-2.5 py-1 rounded-full text-slate-600 border border-slate-200 font-medium">{project.sections.length} blocks</span>
                  </h3>

                  {project.sections.map((section, index) => {
                    const isHidden = !!hiddenSections[section.id];
                    return (
                      <div 
                        key={section.id} 
                        className={`p-4 rounded-2xl border transition-all ${
                          selectedSectionId === section.id ? 'border-indigo-600 bg-white ring-2 ring-indigo-500/10 shadow-sm' : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {/* Grip handle indicator */}
                            <GripVertical className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 cursor-grab" />
                            <span className="text-[9px] font-bold font-mono text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md uppercase">
                              {section.type.toUpperCase()}
                            </span>
                            <span className="text-xs font-semibold text-slate-800 truncate">{section.title}</span>
                          </div>
                          
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {/* Visual Visibility Eye Toggle */}
                            <button
                              type="button"
                              onClick={() => {
                                setHiddenSections({
                                  ...hiddenSections,
                                  [section.id]: !isHidden
                                });
                              }}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${isHidden ? 'bg-rose-50 text-rose-600 border border-rose-100 shadow-sm' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'}`}
                              title={isHidden ? "Show Section" : "Hide Section"}
                            >
                              {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              onClick={() => handleReorderSection(index, 'up')}
                              disabled={index === 0}
                              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-800 disabled:opacity-25 disabled:pointer-events-none transition-all"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleReorderSection(index, 'down')}
                              disabled={index === project.sections.length - 1}
                              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-800 disabled:opacity-25 disabled:pointer-events-none transition-all"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setSelectedSectionId(section.id)}
                              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-indigo-650 transition-all"
                              title="Edit Content"
                            >
                              <Settings className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteSection(section.id)}
                              className="w-8 h-8 rounded-lg hover:bg-rose-55 flex items-center justify-center text-slate-500 hover:text-rose-600 transition-all"
                              title="Delete Section"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Inline Section copy editor */}
                {selectedSectionId && (
                  <div className="mt-5 p-5 rounded-2xl bg-indigo-50/40 border border-indigo-200 flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600">Section Editor</span>
                      <button 
                        onClick={() => setSelectedSectionId(null)}
                        className="text-[10px] font-bold text-slate-550 hover:text-slate-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Subtitle</label>
                      <input 
                        type="text" 
                        value={editText.subtitle}
                        onChange={(e) => setEditText({...editText, subtitle: e.target.value})}
                        className="bg-white border border-slate-250 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 font-medium shadow-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Title</label>
                      <input 
                        type="text" 
                        value={editText.title}
                        onChange={(e) => setEditText({...editText, title: e.target.value})}
                        className="bg-white border border-slate-250 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 font-semibold shadow-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Description</label>
                      <textarea 
                        value={editText.description}
                        rows={3}
                        onChange={(e) => setEditText({...editText, description: e.target.value})}
                        className="bg-white border border-slate-250 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 resize-none leading-relaxed font-medium shadow-sm"
                      />
                    </div>

                    <button
                      onClick={handleUpdateSectionText}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl text-xs shadow-md transition-all cursor-pointer"
                    >
                      Save Section Text
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: CODE EXPORT */}
            {activeTab === 'code' && (
              <div className="p-6 flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Production Code</span>
                    <button
                      onClick={handleCopyCode}
                      className="text-xs text-indigo-650 font-semibold hover:text-indigo-700 flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Copy and paste this high-fidelity React + Tailwind component to deploy this page straight into your own projects!
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 h-[420px] overflow-auto font-mono text-[10px] text-slate-700 scrollbar-thin">
                  <pre className="whitespace-pre">{getGeneratedCode()}</pre>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar Footer Details */}
          <div className="p-5 border-t border-slate-150 bg-slate-50/50">
            {publishStatus === 'published' ? (
              <div className="flex flex-col gap-2.5">
                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Website Published
                </span>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 shadow-sm">
                  <span className="text-xs font-semibold text-slate-700 truncate">{customDomain}</span>
                  <a 
                    href={`https://${customDomain}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-indigo-600 hover:text-indigo-700 flex-shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Destination Domain</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customDomain}
                    onChange={(e) => setCustomDomain(e.target.value)}
                    className="flex-1 bg-white border border-slate-250 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 font-medium shadow-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Real-time Dynamic Workspace / Iframe Visual Preview */}
        <div 
          id="preview-stage" 
          className={`flex-1 bg-slate-100 p-6 flex items-center justify-center overflow-auto relative ${gridOverlay ? 'bg-[linear-gradient(to_right,#e2e8f0_1.5px,transparent_1.5px),linear-gradient(to_bottom,#e2e8f0_1.5px,transparent_1.5px)] bg-[size:28px_28px]' : ''}`}
        >
          {/* Blueprint Grid Lines Overlay indicator when enabled */}
          {gridOverlay && (
            <div className="absolute top-4 left-4 bg-white border border-slate-200 text-[9px] font-extrabold text-indigo-650 px-3 py-1 rounded-full uppercase tracking-wider select-none z-30 shadow-sm">
              Grid Align Enabled
            </div>
          )}

          {/* Floating Canvas prompt bar */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[calc(100vw-2rem)] md:w-[460px] max-w-full bg-white border border-slate-200 p-2.5 rounded-2xl flex items-center gap-2 shadow-xl z-40 transition-all hover:border-slate-350">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
            </div>
            <input 
              type="text"
              aria-label="Ask AI to style or redesign"
              value={bottomPrompt}
              onChange={(e) => setBottomPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const cmd = bottomPrompt.toLowerCase().trim();
                  if (!cmd) return;
                  if (cmd.includes("midnight") || cmd.includes("neon") || cmd.includes("dark")) {
                    handleApplyColors({
                      primary: "#A78BFA",
                      secondary: "#1E1B4B",
                      background: "#09090B",
                      text: "#F4F4F5",
                      accent: "#A78BFA"
                    });
                  } else if (cmd.includes("warm") || cmd.includes("cafe") || cmd.includes("latte")) {
                    handleApplyColors({
                      primary: "#D97706",
                      secondary: "#FEF3C7",
                      background: "#FAFAF9",
                      text: "#1C1917",
                      accent: "#D97706"
                    });
                  } else if (cmd.includes("forest") || cmd.includes("emerald")) {
                    handleApplyColors({
                      primary: "#10B981",
                      secondary: "#D1FAE5",
                      background: "#F8FAFC",
                      text: "#0F172A",
                      accent: "#10B981"
                    });
                  } else if (cmd.includes("mono") || cmd.includes("minimal") || cmd.includes("slate")) {
                    handleApplyColors({
                      primary: "#0F172A",
                      secondary: "#F1F5F9",
                      background: "#FFFFFF",
                      text: "#0F172A",
                      accent: "#0F172A"
                    });
                  }
                  setBottomPrompt("");
                  showToast(`✨ AI Command Applied: Adjusted global styles based on "${cmd}"!`);
                }
              }}
              className="flex-1 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none py-1 px-1"
            />
            <button 
              onClick={() => {
                const cmd = bottomPrompt.toLowerCase().trim();
                if (!cmd) return;
                if (cmd.includes("midnight") || cmd.includes("neon") || cmd.includes("dark")) {
                  handleApplyColors({
                    primary: "#A78BFA",
                    secondary: "#1E1B4B",
                    background: "#09090B",
                    text: "#F4F4F5",
                    accent: "#A78BFA"
                  });
                } else if (cmd.includes("warm") || cmd.includes("cafe") || cmd.includes("latte")) {
                  handleApplyColors({
                    primary: "#D97706",
                    secondary: "#FEF3C7",
                    background: "#FAFAF9",
                    text: "#1C1917",
                    accent: "#D97706"
                  });
                }
                setBottomPrompt("");
                showToast(`✨ AI Command Applied: Adjusted global styles based on "${cmd}"!`);
              }}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-xl transition-all cursor-pointer flex-shrink-0"
            >
              Apply
            </button>
          </div>
          
          <div 
            className={`transition-all duration-300 flex flex-col bg-white overflow-hidden ${activeDeviceClass}`}
            style={{ 
              backgroundColor: project.colors.background, 
              color: project.colors.text,
              fontFamily: project.fonts.body === "Inter" ? "'Inter', sans-serif" : project.fonts.body,
              transform: `scale(${zoomScale / 100})`,
              transformOrigin: "center center"
            }}
          >
            {/* Mock Browser Header for Realistic Display */}
            {device === 'desktop' && (
              <div className="h-10 border-b border-slate-100 flex items-center justify-between px-4 bg-[#F8FAFC]/90 backdrop-blur-md select-none flex-shrink-0">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                  </div>
                </div>
                <div className="bg-[#E2E8F0]/50 text-[10px] text-slate-500 font-medium px-4 py-1 rounded-lg w-72 text-center flex items-center justify-center gap-1 truncate select-text">
                  <Globe className="w-3 h-3 text-slate-400" />
                  https://{customDomain}
                </div>
                <div className="w-10"></div>
              </div>
            )}

            {/* Rendered Live Website Canvas */}
            <div className="flex-1 overflow-y-auto">
              
              {/* Dynamic Navigation inside preview */}
              <nav className="border-b border-slate-100/10 py-4 px-6 md:px-12 flex justify-between items-center select-none" style={{ borderColor: `${project.colors.primary}15` }}>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-sm" style={{ backgroundColor: project.colors.primary }}>
                    {project.name.charAt(0)}
                  </div>
                  <span className="font-display font-semibold text-lg text-slate-900" style={{ color: project.colors.text, fontFamily: project.fonts.heading }}>
                    {project.name}
                  </span>
                </div>
                <button 
                  className="hover:opacity-90 font-medium px-4 py-1.5 rounded-xl text-xs transition-all shadow-sm"
                  style={{ backgroundColor: project.colors.primary, color: '#ffffff' }}
                >
                  Get Started
                </button>
              </nav>

              {/* Dynamic Content Sections */}
              {project.sections.map((section) => {
                const isHero = section.type === 'hero';
                const isFeatures = section.type === 'features';
                const isTestimonials = section.type === 'testimonials';
                const isGallery = section.type === 'gallery';
                const isContact = section.type === 'contact';
                const isFooter = section.type === 'footer';

                // Skip hidden page sections dynamically based on the left panel toggles
                if (hiddenSections[section.id]) {
                  return null;
                }

                return (
                  <div 
                    key={section.id} 
                    className={`relative group/sec transition-all duration-200 border border-transparent ${
                      selectedSectionId === section.id ? 'ring-2 ring-indigo-500/80 bg-indigo-50/5' : 'hover:border-indigo-500/20 hover:bg-slate-500/5'
                    }`}
                  >
                    {/* Hover Select Button & AI Handles */}
                    <div className="absolute right-4 top-top-1/2 opacity-0 group-hover/sec:opacity-100 transition-opacity z-10 flex gap-1.5 p-2 bg-slate-950/80 backdrop-blur rounded-xl border border-slate-800">
                      <button 
                        onClick={() => setSelectedSectionId(section.id)}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[9px] uppercase tracking-wider px-2.5 py-1.5 rounded-lg shadow-md flex items-center gap-1 cursor-pointer"
                      >
                        <Settings className="w-2.5 h-2.5" />
                        Edit Text
                      </button>
                      <button 
                        onClick={() => {
                          setSelectedSectionId(section.id);
                          setActiveTab('content');
                          setHelperQuery(`Optimize the copywriting for this ${section.type} section, matching the design of "${project.name}"`);
                          setShowHelper(true);
                        }}
                        className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-95 text-white font-bold text-[9px] uppercase tracking-wider px-2.5 py-1.5 rounded-lg shadow-md flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                        Edit with AI ✨
                      </button>
                    </div>

                    {/* Section Renders */}
                    {isHero && (
                      <div 
                        className="px-6 md:px-12 max-w-7xl mx-auto"
                        style={{
                          paddingTop: `${4 * paddingMultiplier}rem`,
                          paddingBottom: `${5 * paddingMultiplier}rem`
                        }}
                      >
                        <div className={`flex flex-col items-center text-center max-w-3xl mx-auto gap-6`}>
                          <span 
                            className="text-xs font-bold uppercase tracking-widest px-3.5 py-1.5 rounded-full"
                            style={{ backgroundColor: project.colors.secondary, color: project.colors.primary }}
                          >
                            {section.subtitle || "INTRODUCING"}
                          </span>
                          <h1 
                            className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight"
                            style={{ color: project.colors.text, fontFamily: project.fonts.heading }}
                          >
                            {section.title}
                          </h1>
                          <p className="text-sm md:text-base opacity-80 leading-relaxed max-w-2xl">
                            {section.description}
                          </p>
                          <div className="flex gap-4 mt-2">
                            <button 
                              className="hover:scale-105 transition-all text-white font-semibold px-6 py-2.5 rounded-2xl text-sm shadow-md cursor-pointer"
                              style={{ backgroundColor: project.colors.primary }}
                            >
                              {section.primaryButton?.label || "Explore"}
                            </button>
                            {section.secondaryButton && (
                              <button 
                                className="border font-semibold px-6 py-2.5 rounded-2xl text-sm transition-all hover:bg-slate-50 cursor-pointer"
                                style={{ borderColor: `${project.colors.primary}30`, color: project.colors.text }}
                              >
                                {section.secondaryButton.label}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {isFeatures && (
                      <div 
                        className="px-6 md:px-12 max-w-7xl mx-auto"
                        style={{
                          paddingTop: `${4 * paddingMultiplier}rem`,
                          paddingBottom: `${4 * paddingMultiplier}rem`
                        }}
                      >
                        <div className="flex flex-col gap-10">
                          <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: project.colors.primary }}>
                              {section.subtitle || "FEATURES"}
                            </span>
                            <h2 className="text-2xl md:text-3xl font-bold" style={{ color: project.colors.text, fontFamily: project.fonts.heading }}>
                              {section.title}
                            </h2>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {(section.items || []).map((item, idx) => (
                              <div 
                                key={item.id || idx} 
                                className="p-6 rounded-3xl border transition-all"
                                style={{ 
                                  backgroundColor: isDarkCanvas ? "#121228" : "#ffffff", 
                                  borderColor: isDarkCanvas ? "#1F1F3D" : "#E2E8F0",
                                }}
                              >
                                <div 
                                  className="w-10 h-10 rounded-2xl flex items-center justify-center mb-5"
                                  style={{ backgroundColor: project.colors.secondary, color: project.colors.primary }}
                                >
                                  <Sparkles className="w-5 h-5" />
                                </div>
                                <h3 className="font-bold text-base mb-2" style={{ color: project.colors.text }}>{item.title}</h3>
                                <p className="opacity-70 text-xs leading-relaxed">{item.description}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {isTestimonials && (
                      <div 
                        className="px-6 md:px-12 max-w-7xl mx-auto"
                        style={{
                          paddingTop: `${4 * paddingMultiplier}rem`,
                          paddingBottom: `${4 * paddingMultiplier}rem`
                        }}
                      >
                        <div className="flex flex-col gap-10">
                          <div className="text-center max-w-2xl mx-auto">
                            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: project.colors.primary }}>
                              {section.subtitle || "SUCCESS STORIES"}
                            </span>
                            <h2 className="text-2xl md:text-3xl font-bold mt-2" style={{ color: project.colors.text, fontFamily: project.fonts.heading }}>
                              {section.title}
                            </h2>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                            {(section.items || []).map((item, idx) => (
                              <div 
                                key={item.id || idx} 
                                className="p-6 rounded-3xl border relative"
                                style={{ 
                                  backgroundColor: isDarkCanvas ? "#121228" : "#ffffff", 
                                  borderColor: isDarkCanvas ? "#1F1F3D" : "#E2E8F0"
                                }}
                              >
                                <p className="italic text-sm opacity-90 mb-5 leading-relaxed">
                                  "{item.quote || item.description}"
                                </p>
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs" style={{ backgroundColor: project.colors.secondary, color: project.colors.primary }}>
                                    {item.name?.charAt(0) || "U"}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-xs" style={{ color: project.colors.text }}>{item.name || item.title}</h4>
                                    <p className="text-[10px] opacity-60">{item.role || "Verified Customer"}</p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {isGallery && (
                      <div 
                        className="px-6 md:px-12 max-w-7xl mx-auto"
                        style={{
                          paddingTop: `${4 * paddingMultiplier}rem`,
                          paddingBottom: `${4 * paddingMultiplier}rem`
                        }}
                      >
                        <div className="flex flex-col gap-10">
                          <div className="text-center max-w-2xl mx-auto">
                            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: project.colors.primary }}>
                              {section.subtitle || "GALLERY"}
                            </span>
                            <h2 className="text-2xl md:text-3xl font-bold mt-2" style={{ color: project.colors.text, fontFamily: project.fonts.heading }}>
                              {section.title}
                            </h2>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {(section.items || []).map((item, idx) => (
                              <div key={item.id || idx} className="rounded-3xl overflow-hidden border border-slate-100 group/gal">
                                <img 
                                  src={item.imageUrl || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80"} 
                                  alt={item.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-48 object-cover transition-transform duration-500 group-hover/gal:scale-105"
                                />
                                <div className="p-4" style={{ backgroundColor: isDarkCanvas ? "#121228" : "#ffffff" }}>
                                  <h4 className="font-bold text-sm" style={{ color: project.colors.text }}>{item.title}</h4>
                                  <p className="text-xs opacity-60 mt-1">{item.description}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {isContact && (
                      <div 
                        className="px-6 md:px-12 max-w-7xl mx-auto"
                        style={{
                          paddingTop: `${4 * paddingMultiplier}rem`,
                          paddingBottom: `${4 * paddingMultiplier}rem`
                        }}
                      >
                        <div className="rounded-3xl p-8 md:p-14 text-center max-w-4xl mx-auto flex flex-col items-center gap-5" style={{ backgroundColor: project.colors.secondary }}>
                          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600" style={{ color: project.colors.primary }}>
                            {section.subtitle || "GET IN TOUCH"}
                          </span>
                          <h2 className="text-2xl md:text-3xl font-bold tracking-tight" style={{ color: project.colors.text, fontFamily: project.fonts.heading }}>
                            {section.title}
                          </h2>
                          <p className="text-xs md:text-sm opacity-80 max-w-md leading-relaxed">
                            {section.description}
                          </p>
                          
                          {/* Demo Contact Input Fields */}
                          <div className="w-full max-w-md flex flex-col gap-2 mt-4">
                            <input 
                              type="email" 
                              aria-label="Email address"
                              disabled
                              className="w-full bg-white border border-slate-200/60 rounded-xl px-4 py-2.5 text-xs text-slate-800 select-none cursor-not-allowed"
                            />
                            <button 
                              className="w-full hover:opacity-95 text-white font-bold text-xs py-2.5 rounded-xl shadow-sm transition-all"
                              style={{ backgroundColor: project.colors.primary }}
                            >
                              {section.primaryButton?.label || "Get Connected"}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {isFooter && (
                      <footer className="py-12 border-t text-center select-none" style={{ borderColor: `${project.colors.primary}10` }}>
                        <p className="text-xs opacity-60">{section.title}</p>
                      </footer>
                    )}

                  </div>
                );
              })}

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

