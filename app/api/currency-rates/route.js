export const revalidate = 86400;

const RATE_SOURCES = [
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json",
  "https://latest.currency-api.pages.dev/v1/currencies/usd.min.json"
];

export async function GET() {
  for (const url of RATE_SOURCES) {
    try {
      const response = await fetch(url, {
        next: { revalidate: 86400 },
        headers: { Accept: "application/json" }
      });
      if (!response.ok) continue;
      const data = await response.json();
      const sourceRates = data?.usd;
      if (!sourceRates || typeof sourceRates !== "object") continue;

      const rates = Object.fromEntries(
        Object.entries(sourceRates).filter(([code, rate]) =>
          /^[a-z]{3}$/.test(code) && Number.isFinite(Number(rate)) && Number(rate) > 0
        ).map(([code, rate]) => [code.toUpperCase(), Number(rate)])
      );
      if (!rates.USD || rates.USD !== 1) continue;

      return Response.json({
        base: "USD",
        rates,
        updatedAt: response.headers.get("last-modified") || null,
        provider: "fawazahmed0/exchange-api",
        indicativeOnly: true,
        updateFrequency: "daily"
      }, {
        headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=172800" }
      });
    } catch {
      // Try the documented Cloudflare Pages mirror if the primary CDN is unavailable.
    }
  }

  return Response.json(
    { error: "Exchange rates are temporarily unavailable." },
    { status: 502, headers: { "Cache-Control": "no-store" } }
  );
}
