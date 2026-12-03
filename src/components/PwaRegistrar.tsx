"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegistrar() {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.error("SW registration failed:", err);
      });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (!installPrompt || dismissed) return null;

  const handleInstall = async () => {
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-2xl bg-emerald-900 px-4 py-2.5 text-white shadow-xl border border-emerald-700">
      <button
        type="button"
        onClick={() => void handleInstall()}
        className="inline-flex items-center gap-2 text-xs font-bold hover:text-amber-300 transition-colors"
      >
        <Download className="w-4 h-4 text-amber-300" />
        تثبيت تطبيق ورتل على جهازك
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="إغلاق"
        className="p-1 rounded-lg text-emerald-300 hover:text-white hover:bg-emerald-800"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
