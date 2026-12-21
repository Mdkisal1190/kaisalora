"use client";

import { useEffect, useState } from "react";

export default function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    setInstalled(standalone);

    const onBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  const install = async () => {
    if (installEvent) {
      await installEvent.prompt();
      await installEvent.userChoice;
      setInstallEvent(null);
      return;
    }

    window.alert(
      "To install KAISALORA: open your browser menu (⋮), then choose 'Install app' or 'Add to Home screen'."
    );
  };

  return (
    <button
      type="button"
      onClick={install}
      aria-label="Install KAISALORA app"
      style={{
        position: "fixed",
        right: "16px",
        bottom: "16px",
        zIndex: 1000,
        border: "1px solid rgba(255,255,255,.22)",
        borderRadius: "999px",
        padding: "12px 18px",
        background: "#7040dc",
        color: "#fff",
        fontWeight: 700,
        boxShadow: "0 8px 28px rgba(0,0,0,.3)",
        cursor: "pointer"
      }}
    >
      Install KAISALORA
    </button>
  );
}
