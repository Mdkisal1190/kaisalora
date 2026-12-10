import test from "node:test";
import assert from "node:assert/strict";
import { convertAmount, currencyForLocale, formatCurrency } from "../lib/currency.mjs";

const rates = { USD: 1, EUR: 0.9, BDT: 120, JPY: 150, KWD: 0.31 };

test("locale defaults select a familiar local currency", () => {
  assert.equal(currencyForLocale("bn-BD"), "BDT");
  assert.equal(currencyForLocale("en-IN"), "INR");
  assert.equal(currencyForLocale("en-GB"), "GBP");
  assert.equal(currencyForLocale("en-US"), "USD");
  assert.equal(currencyForLocale("en-US", "Asia/Dhaka"), "BDT");
  assert.equal(currencyForLocale("invalid"), "USD");
});

test("conversion uses USD-base rates without changing source amounts", () => {
  assert.equal(convertAmount(10, "EUR", "BDT", rates), 10 / 0.9 * 120);
  assert.equal(convertAmount(15, "USD", "USD", rates), 15);
  assert.equal(convertAmount(100, "JPY", "EUR", rates), 100 / 150 * 0.9);
});

test("conversion safely declines unknown currencies and invalid amounts", () => {
  assert.equal(convertAmount(10, "ABC", "BDT", rates), null);
  assert.equal(convertAmount(Number.NaN, "USD", "BDT", rates), null);
  assert.equal(convertAmount(10, "USD", "XYZ", rates), null);
});

test("Intl formatting respects currency-specific fraction digits", () => {
  assert.match(formatCurrency(1234.5, "USD", "en-US"), /1,234\.50/);
  assert.match(formatCurrency(1234, "JPY", "ja-JP"), /1,234/);
  assert.match(formatCurrency(1.234, "KWD", "en-KW"), /1\.234/);
});
