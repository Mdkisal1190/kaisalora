import "./globals.css";
import { CurrencyProvider } from "@/components/currency-provider";
import ServiceWorkerRegister from "./service-worker-register";

export const metadata = {
  title: "KAISALORA — Create. Discover. Sell.",
  description:
    "Discover, create and sell digital products with KAISALORA.",
  applicationName: "KAISALORA",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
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
        <CurrencyProvider>{children}</CurrencyProvider>
      </body>
    </html>
  );
}
