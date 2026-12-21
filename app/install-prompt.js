"use client";

import { useEffect, useState } from "react";

export default function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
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

  if (!installEvent || installed) return null;

  const install = async () => {
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  return (
    <button
      type="button"
      onClick={install}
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
