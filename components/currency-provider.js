"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { CURRENCY_CODES, currencyForLocale, formatCurrency, convertAmount } from "@/lib/currency.mjs";

const CurrencyContext = createContext(null);
const STORAGE_KEY = "kaisalora-display-currency";

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState("USD");
  const [locale, setLocale] = useState("en-US");
  const [rates, setRates] = useState({ USD: 1 });
  const [rateUpdatedAt, setRateUpdatedAt] = useState("");
  const [rateStatus, setRateStatus] = useState("loading");

  useEffect(() => {
    const browserLocale = navigator.languages?.[0] || navigator.language || "en-US";
    setLocale(browserLocale);
    let preferred = currencyForLocale(browserLocale, Intl.DateTimeFormat().resolvedOptions().timeZone);
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) preferred = saved.toUpperCase();
    } catch {
      // Currency selection still works for this session when storage is unavailable.
    }
    setCurrency(preferred);

    let active = true;
    fetch("/api/currency-rates")
      .then((response) => {
        if (!response.ok) throw new Error("Exchange rates are temporarily unavailable.");
        return response.json();
      })
      .then((data) => {
        if (!active || !data?.rates || data.base !== "USD") return;
        setRates({ ...data.rates, USD: 1 });
        setRateUpdatedAt(data.updatedAt || "");
        setRateStatus("ready");
      })
      .catch(() => {
        if (active) setRateStatus("unavailable");
      });
    return () => { active = false; };
  }, []);

  const availableCurrencies = useMemo(() => {
    const codes = new Set([...Object.keys(rates), ...CURRENCY_CODES.filter((code) => code === "USD")]);
    return [...codes].sort();
  }, [rates]);

  function chooseCurrency(next) {
    const code = String(next || "USD").toUpperCase();
    if (!availableCurrencies.includes(code)) return;
    setCurrency(code);
    try { window.localStorage.setItem(STORAGE_KEY, code); } catch { /* optional preference */ }
  }

  function displayMoney(amount, sourceCurrency = "USD") {
    const converted = convertAmount(amount, sourceCurrency, currency, rates);
    if (converted === null) return formatCurrency(amount, sourceCurrency, locale);
    return formatCurrency(converted, currency, locale);
  }

  const value = {
    currency,
    locale,
    rates,
    rateUpdatedAt,
    rateStatus,
    availableCurrencies,
    chooseCurrency,
    displayMoney
  };

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error("useCurrency must be used inside CurrencyProvider.");
  return value;
}

export function CurrencySelector() {
  const { currency, availableCurrencies, chooseCurrency, rateStatus, rateUpdatedAt } = useCurrency();
  return (
    <label className="currency-selector">
      <span>Display currency</span>
      <select aria-label="Display currency" value={currency} onChange={(event) => chooseCurrency(event.target.value)}>
        {!availableCurrencies.includes(currency) ? <option value={currency}>{currency}</option> : null}
        {availableCurrencies.map((code) => <option value={code} key={code}>{code}</option>)}
      </select>
      <small>{rateStatus === "ready" ? `Daily indicative rates${rateUpdatedAt ? ` · source updated ${rateUpdatedAt}` : ""}` : rateStatus === "loading" ? "Loading daily exchange rates…" : "Rates unavailable · showing original listing price"}</small>
      <small><a href="https://github.com/fawazahmed0/exchange-api" target="_blank" rel="noreferrer">Rate data source: fawazahmed0 exchange-api</a></small>
    </label>
  );
}

export function Money({ amount, currency: sourceCurrency = "USD", className = "" }) {
  const { currency, locale, rates, rateStatus } = useCurrency();
  const source = String(sourceCurrency || "USD").toUpperCase();
  if (Number(amount) === 0) return <span className={className}>Free</span>;
  const converted = convertAmount(amount, source, currency, rates);
  if (converted === null) {
    return <span className={className}>{formatCurrency(amount, source, locale)}{source !== currency ? <small className="price-conversion-note">{rateStatus === "loading" ? "Loading rate · original listing price" : "Rate unavailable · original listing price"}</small> : null}</span>;
  }
  return <span className={className}>{formatCurrency(converted, currency, locale)}{source !== currency ? <small className="price-conversion-note">Approximate conversion · original listing: {formatCurrency(amount, source, locale)} · not the final checkout amount</small> : null}</span>;
}
