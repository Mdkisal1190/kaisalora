export const COUNTRY_CURRENCY = {
  BD: "BDT", IN: "INR", US: "USD", GB: "GBP", IE: "EUR", DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR", PT: "EUR", NL: "EUR", BE: "EUR", AT: "EUR", FI: "EUR", GR: "EUR", SK: "EUR", SI: "EUR", LU: "EUR", CY: "EUR", MT: "EUR", EE: "EUR", LV: "EUR", LT: "EUR", HR: "EUR",
  PK: "PKR", NP: "NPR", LK: "LKR", MM: "MMK", TH: "THB", MY: "MYR", SG: "SGD", ID: "IDR", PH: "PHP", JP: "JPY", CN: "CNY", KR: "KRW", AU: "AUD", NZ: "NZD", CA: "CAD", CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN", CZ: "CZK", HU: "HUF", TR: "TRY",
  AE: "AED", SA: "SAR", QA: "QAR", KW: "KWD", BH: "BHD", OM: "OMR", JO: "JOD", EG: "EGP", ZA: "ZAR", NG: "NGN", KE: "KES", GH: "GHS", BR: "BRL", MX: "MXN", AR: "ARS", CL: "CLP", CO: "COP", PE: "PEN", UA: "UAH", RU: "RUB", IL: "ILS", TW: "TWD", HK: "HKD", VN: "VND", KH: "KHR", LA: "LAK", MV: "MVR", AF: "AFN", IQ: "IQD", MA: "MAD", TN: "TND", DZ: "DZD", NG: "NGN",
  SN: "XOF", CI: "XOF", BF: "XOF", ML: "XOF", NE: "XOF", TG: "XOF", BJ: "XOF", GW: "XOF", CM: "XAF", GA: "XAF", CG: "XAF", TD: "XAF", CF: "XAF", GQ: "XAF"
};

export const CURRENCY_CODES = [
  "AED","AFN","ALL","AMD","ANG","AOA","ARS","AUD","AWG","AZN","BAM","BBD","BDT","BGN","BHD","BIF","BMD","BND","BOB","BRL","BSD","BTN","BWP","BYN","BZD","CAD","CDF","CHF","CLF","CLP","CNH","CNY","COP","CRC","CUP","CVE","CZK","DJF","DKK","DOP","DZD","EGP","ERN","ETB","EUR","FJD","FKP","FOK","GBP","GGP","GEL","GHS","GIP","GMD","GNF","GTQ","GYD","HKD","HNL","HTG","HUF","IDR","ILS","IMP","INR","IQD","IRR","ISK","JEP","JMD","JOD","JPY","KES","KGS","KHR","KID","KMF","KPW","KRW","KWD","KYD","KZT","LAK","LBP","LKR","LRD","LSL","LYD","MAD","MDL","MGA","MKD","MMK","MNT","MOP","MRU","MUR","MVR","MWK","MXN","MYR","MZN","NAD","NGN","NIO","NOK","NPR","NZD","OMR","PAB","PEN","PGK","PHP","PKR","PLN","PYG","QAR","RON","RSD","RUB","RWF","SAR","SBD","SCR","SDG","SEK","SGD","SHP","SLE","SLL","SOS","SRD","SSP","STN","SYP","SZL","THB","TJS","TMT","TND","TOP","TRY","TTD","TVD","TWD","TZS","UAH","UGX","USD","UYU","UZS","VES","VND","VUV","WST","XAF","XCD","XCG","XDR","XOF","XPF","YER","ZAR","ZMW","ZWG","ZWL"
];

export function currencyForLocale(locale, timeZone = "") {
  const zone = String(timeZone || "");
  const zoneCurrencies = {
    "Asia/Dhaka": "BDT", "Asia/Kolkata": "INR", "Asia/Karachi": "PKR",
    "Asia/Kathmandu": "NPR", "Asia/Colombo": "LKR", "Europe/London": "GBP",
    "America/Toronto": "CAD", "America/Vancouver": "CAD",
    "Australia/Sydney": "AUD", "Australia/Melbourne": "AUD",
    "Asia/Dubai": "AED", "Asia/Singapore": "SGD", "Asia/Tokyo": "JPY"
  };
  if (zoneCurrencies[zone]) return zoneCurrencies[zone];
  try {
    const region = new Intl.Locale(locale || "en-US").region;
    return COUNTRY_CURRENCY[region] || "USD";
  } catch {
    return "USD";
  }
}

export function convertAmount(amount, fromCurrency, toCurrency, rates) {
  const value = Number(amount);
  const from = String(fromCurrency || "").toUpperCase();
  const to = String(toCurrency || "").toUpperCase();
  if (!Number.isFinite(value) || !from || !to) return null;
  if (from === to) return value;
  const fromRate = Number(rates?.[from]);
  const toRate = Number(rates?.[to]);
  if (!Number.isFinite(fromRate) || fromRate <= 0 || !Number.isFinite(toRate) || toRate <= 0) return null;
  return (value / fromRate) * toRate;
}

export function formatCurrency(amount, currency, locale) {
  const code = String(currency || "USD").toUpperCase();
  const value = Number(amount);
  if (!Number.isFinite(value)) return "—";
  try {
    return new Intl.NumberFormat(locale || "en", {
      style: "currency",
      currency: code,
      currencyDisplay: "symbol"
    }).format(value);
  } catch {
    return `${code} ${value.toFixed(2)}`;
  }
}


export function normalizeRateTable(sourceRates) {
  if (!sourceRates || typeof sourceRates !== "object") return null;
  const allowed = new Set(CURRENCY_CODES);
  const rates = Object.fromEntries(
    Object.entries(sourceRates)
      .filter(([code, rate]) =>
        allowed.has(String(code).toUpperCase()) &&
        Number.isFinite(Number(rate)) &&
        Number(rate) > 0
      )
      .map(([code, rate]) => [String(code).toUpperCase(), Number(rate)])
  );
  return rates.USD === 1 ? rates : null;
}
