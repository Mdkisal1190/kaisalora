import "./globals.css";
import { CurrencyProvider } from "@/components/currency-provider";
import ServiceWorkerRegister from "./service-worker-register";
import InstallPrompt from "./install-prompt";

export const metadata = {
  title: "KAISALORA — Create. Discover. Sell.",
  description:
    "Discover, create and sell digital products with KAISALORA.",
  applicationName: "KAISALORA",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "KAISALORA",
    statusBarStyle: "default",
  },
};

export const viewport = {
  themeColor: "#17133b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ServiceWorkerRegister />
        <InstallPrompt />
        <CurrencyProvider>{children}</CurrencyProvider>
      </body>
    </html>
  );
}
