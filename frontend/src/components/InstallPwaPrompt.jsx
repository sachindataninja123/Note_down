import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

const DISMISS_KEY = "taskpulse:pwaDismissed";

const isStandaloneMode = () => {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
};

const isIosSafari = () => {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIos && isSafari;
};

export default function InstallPwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [showIosHint, setShowIosHint] = useState(
    () => !isStandaloneMode() && isIosSafari(),
  );

  useEffect(() => {
    if (isStandaloneMode()) return undefined;

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const onInstalled = () => {
      setDeferredPrompt(null);
      setShowIosHint(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (isStandaloneMode() || dismissed) return null;
  if (!deferredPrompt && !showIosHint) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="mt-auto border-t border-line p-3">
      <div className="relative rounded-xl border border-brand-100 bg-brand-50 p-3 text-xs">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install hint"
          className="absolute right-2 top-2 rounded p-0.5 text-ink-400 hover:text-ink-900 cursor-pointer"
        >
          <X size={13} />
        </button>

        {deferredPrompt ? (
          <div className="space-y-2 pr-4">
            <p className="font-semibold text-ink-900">Install TaskPulse App</p>
            <p className="text-[11px] leading-relaxed text-ink-600">
              Add to your home screen for full-screen mobile access.
            </p>
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 transition cursor-pointer"
            >
              <Download size={13} />
              Install App
            </button>
          </div>
        ) : (
          <div className="space-y-1 pr-4">
            <p className="font-semibold text-ink-900">Add to Home Screen</p>
            <p className="flex items-center gap-1 text-[11px] leading-relaxed text-ink-600">
              Tap <Share size={12} className="inline shrink-0 text-brand-600" />{" "}
              Share, then <strong>Add to Home Screen</strong>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
