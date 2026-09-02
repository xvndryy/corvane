import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2, Sparkles, Info } from "lucide-react";

interface ToastData {
  id: number;
  message: string;
}

export function triggerToast(message: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("corvane-toast", { detail: { message } }));
  }
}

export default function GlobalToast() {
  const [toast, setToast] = useState<ToastData | null>(null);

  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ message: string }>;
      if (customEvent.detail && customEvent.detail.message) {
        setToast({
          id: Date.now(),
          message: customEvent.detail.message
        });
      }
    };

    window.addEventListener("corvane-toast", handleToastEvent);
    return () => window.removeEventListener("corvane-toast", handleToastEvent);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 2500); // Auto dismiss after 2.5 seconds

    return () => clearTimeout(timer);
  }, [toast?.id]);

  return (
    <AnimatePresence mode="wait">
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.95 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[999999] pointer-events-auto"
        >
          <div className="bg-slate-900/95 dark:bg-white/95 text-white dark:text-slate-900 border border-slate-800 dark:border-slate-200 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 max-w-md font-display">
            <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center shrink-0 text-white shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
            <p className="text-xs font-bold tracking-tight whitespace-nowrap leading-none">
              {toast.message}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
