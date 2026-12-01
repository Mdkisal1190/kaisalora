import "./globals.css";

export const metadata = {
  title: "KAISALORA — Create. Discover. Sell.",
  description:
    "Discover, create and sell digital products with KAISALORA.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
