export const revalidate = 3600;

export async function GET() {
  try {
    const response = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 3600 },
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("Exchange-rate provider request failed.");
    const data = await response.json();
    if (data?.result !== "success" || !data?.rates || typeof data.rates !== "object") {
      throw new Error("Exchange-rate provider returned an invalid response.");
    }

    const rates = Object.fromEntries(
      Object.entries(data.rates).filter(([code, rate]) =>
        /^[A-Z]{3}$/.test(code) && Number.isFinite(Number(rate)) && Number(rate) > 0
      )
    );
    rates.USD = 1;

    return Response.json({
      base: "USD",
      rates,
      updatedAt: data.time_last_update_utc || null,
      provider: "open.er-api.com",
      indicativeOnly: true
    }, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" }
    });
  } catch {
    return Response.json(
      { error: "Exchange rates are temporarily unavailable." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
