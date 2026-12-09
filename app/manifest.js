export default function manifest() {
  return {
    id: "/",
    name: "KAISALORA — Create. Discover. Sell.",
    short_name: "KAISALORA",
    description: "Discover, create and sell digital products with KAISALORA.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#090b16",
    theme_color: "#17133b",
    categories: ["shopping", "business"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any"
      }
    ]
  };
}
