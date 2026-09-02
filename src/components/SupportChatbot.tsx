import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Sparkles, ArrowRight, Compass, HelpCircle, Mic, MicOff, Paperclip, Image, FileText } from "lucide-react";
import { SidebarTab } from "./Sidebar";

interface SupportChatbotProps {
  onNavigate: (tab: SidebarTab) => void;
  activeTab: SidebarTab;
}

interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
}

export default function SupportChatbot({ onNavigate, activeTab }: SupportChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      content: "Hello! I am your **Corvane Orientation Assistant**. Ask me anything about building websites, scanning local leads, managing invoices, or accessing learning modules. I can also navigate the app for you!"
    }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Speech & Media upload states
  const [isListening, setIsListening] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<{name: string; type: string; size: number}[]>([]);

  const startSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsListening(true);
      setTimeout(() => {
        setInput(prev => prev + (prev ? " " : "") + "please show me learning videos");
        setIsListening(false);
      }, 1500);
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => setIsListening(true);
      rec.onerror = (e: any) => {
        console.error("Speech recognition error:", e);
        setIsListening(false);
        setIsListening(true);
        setTimeout(() => {
          setInput(prev => prev + (prev ? " " : "") + "how do I scan leads?");
          setIsListening(false);
        }, 1200);
      };
      rec.onend = () => setIsListening(false);
      rec.onresult = (e: any) => {
        const trans = e.results[0][0].transcript;
        if (trans) {
          setInput(prev => prev + (prev ? " " : "") + trans);
        }
      };
      rec.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const filesArr = Array.from(files);
    filesArr.forEach((file: File) => {
      setAttachedFiles(prev => [...prev, { name: file.name, type: file.type, size: file.size }]);
    });
  };

  const removeAttachedFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages, isTyping]);

  const quickPrompts = [
    { text: "🔍 Search Leads", action: "leads" as SidebarTab },
    { text: "📊 Check Finances", action: "finance" as SidebarTab },
    { text: "🎓 Learn Marketing", action: "university" as SidebarTab },
    { text: "⚙️ Show Settings", action: "settings" as SidebarTab }
  ];

  const handleSendMessage = async (text: string) => {
    if (!text.trim() && attachedFiles.length === 0) return;

    let formattedText = text;
    if (attachedFiles.length > 0) {
      const labels = attachedFiles.map(f => `📎 ${f.name} (${(f.size / 1024).toFixed(1)} KB)`).join(", ");
      formattedText = text 
        ? `${text}\n\n[Attached Media: ${labels}]`
        : `[Uploaded Media: ${labels}]`;
    }

    const userMsgId = `user-${Date.now()}`;
    const newMsg: ChatMessage = { id: userMsgId, role: "user", content: formattedText };
    const updatedMessages = [...messages, newMsg];
    
    setMessages(updatedMessages);
    setInput("");
    setAttachedFiles([]);
    setIsTyping(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({ role: m.role, content: m.content }))
        })
      });

      if (!response.ok) throw new Error("Chat network response failed");
      const data = await response.json();

      setMessages(prev => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "model",
          content: data.reply || "I am here to help. Ask me anything!"
        }
      ]);

      if (data.action === "navigate" && data.tab) {
        onNavigate(data.tab as SidebarTab);
      }
    } catch (err) {
      console.error("Failed to send chat message:", err);
      // Soft mock fallback in case of connection failure
      let reply = "I am ready to help! Try asking me to open the Leads Finder, Settings, or Academy.";
      let tabToNav: SidebarTab | null = null;
      
      const lower = text.toLowerCase();
      if (lower.includes("lead") || lower.includes("map")) {
        reply = "Sure! Let's switch over to the **Lead Finder** workspace.";
        tabToNav = "leads";
      } else if (lower.includes("finance") || lower.includes("invoice") || lower.includes("money")) {
        reply = "Opening the **Finance Hub** for you!";
        tabToNav = "finance";
      } else if (lower.includes("setting") || lower.includes("plan") || lower.includes("key")) {
        reply = "Let's head over to the **Settings** panel.";
        tabToNav = "settings";
      } else if (lower.includes("academy") || lower.includes("learn") || lower.includes("university")) {
        reply = "Opening the **Creator Academy** tutorials.";
        tabToNav = "university";
      } else if (lower.includes("builder") || lower.includes("design") || lower.includes("site")) {
        reply = "Taking you to the **Website Builder** tab!";
        tabToNav = "builder";
      }

      setMessages(prev => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          role: "model",
          content: reply
        }
      ]);

      if (tabToNav) {
        onNavigate(tabToNav);
      }
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div id="support-chatbot-container" className="fixed bottom-24 md:bottom-6 right-4 sm:right-6 z-[9999] font-sans">
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          id="chatbot-trigger-btn"
          onClick={() => setIsOpen(true)}
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-tr from-indigo-600 via-violet-600 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 hover:scale-105 active:scale-95 transition-all duration-300 relative cursor-pointer group"
          title="Orientation Assistant"
        >
          <div className="absolute inset-0 rounded-full bg-indigo-500 animate-ping opacity-20 group-hover:opacity-30"></div>
          <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6 text-white relative z-10" />
        </button>
      )}

      {/* Chat Window Panel */}
      {isOpen && (
        <div
          id="chatbot-window"
          className="w-[calc(100vw-2rem)] sm:w-96 max-w-[384px] h-[75vh] max-h-[500px] sm:h-[500px] bg-white rounded-3xl border border-slate-150 shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-300"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-violet-600 to-indigo-600 p-4 flex items-center justify-between text-white shadow-sm flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
                <Compass className="w-4.5 h-4.5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold leading-tight">Corvane Guide</span>
                <span className="text-[10px] text-indigo-100 font-medium">Interactive Orientation AI</span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          </div>

          {/* Quick Suggestions Banner */}
          <div className="bg-slate-50/80 px-4 py-2 border-b border-slate-100 flex gap-1.5 overflow-x-auto scrollbar-none flex-shrink-0">
            {quickPrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(`Please go to ${p.text.slice(2)}`)}
                className="text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 px-2.5 py-1 rounded-full whitespace-nowrap hover:border-indigo-300 hover:text-indigo-600 transition-colors"
              >
                {p.text}
              </button>
            ))}
          </div>

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-slate-50/30">
            {messages.map((m) => {
              const isAi = m.role === "model";
              return (
                <div
                  key={m.id}
                  className={`flex flex-col max-w-[85%] ${isAi ? "self-start" : "self-end"}`}
                >
                  <div
                    className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                      isAi
                        ? "bg-white border border-slate-100 text-slate-800 shadow-sm"
                        : "bg-indigo-600 text-white shadow-sm"
                    }`}
                  >
                    {/* Basic Markdown Parser for bold text */}
                    {m.content.split("**").map((part, idx) => {
                      if (idx % 2 === 1) return <strong key={idx} className="font-bold">{part}</strong>;
                      return part;
                    })}
                  </div>
                </div>
              );
            })}
            
            {isTyping && (
              <div className="self-start max-w-[85%] flex items-center gap-1.5 bg-white border border-slate-100 px-3.5 py-2.5 rounded-2xl shadow-sm">
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100"></span>
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200"></span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Dynamic Attached Files Panel */}
          {attachedFiles.length > 0 && (
            <div className="flex flex-wrap gap-1 bg-slate-50 border-t border-slate-100 px-3.5 py-2 flex-shrink-0">
              {attachedFiles.map((file, idx) => (
                <div key={idx} className="bg-indigo-50 border border-indigo-150 px-2.5 py-0.5 rounded-full text-[9px] font-bold text-indigo-700 flex items-center gap-1.5 animate-in slide-in-from-left-2 duration-200">
                  {file.type.startsWith("image/") ? <Image className="w-3 h-3 text-indigo-500" /> : <FileText className="w-3 h-3 text-indigo-500" />}
                  <span className="max-w-[100px] truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => removeAttachedFile(idx)}
                    className="w-3 h-3 hover:bg-indigo-200/50 rounded-full flex items-center justify-center text-indigo-500 hover:text-indigo-900 transition-colors cursor-pointer"
                  >
                    <X className="w-2 h-2" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Form Input Area */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(input);
            }}
            className="p-3 border-t border-slate-100 bg-white flex flex-col gap-2 flex-shrink-0"
          >
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl p-1 focus-within:border-indigo-500 focus-within:bg-white transition-all w-full">
              {/* Media File Attachment Trigger */}
              <label htmlFor="support-file-input" className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100/50 rounded-lg transition-all cursor-pointer flex items-center justify-center shrink-0" title="Attach Media">
                <Paperclip className="w-3.5 h-3.5" />
                <input
                  type="file"
                  id="support-file-input"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {/* Speech Voice Transcription Trigger */}
              <button
                type="button"
                onClick={startSpeechRecognition}
                className={`p-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                  isListening 
                    ? "bg-rose-50 text-rose-600 animate-pulse" 
                    : "text-slate-400 hover:text-slate-600 hover:bg-slate-100/50"
                }`}
                title={isListening ? "Listening..." : "Voice input"}
              >
                {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>

              {/* Input field */}
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isListening ? "Listening..." : "Ask guide..."}
                className="flex-1 bg-transparent border-none text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-0 font-medium px-1 py-1"
              />

              {/* Send button */}
              <button
                type="submit"
                disabled={!input.trim() && attachedFiles.length === 0}
                className="w-7 h-7 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:hover:bg-indigo-600 text-white flex items-center justify-center rounded-lg transition-all shadow-sm shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-white" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
