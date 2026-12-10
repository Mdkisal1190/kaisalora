"use client";

import { useState } from "react";
import { CurrencySelector } from "@/components/currency-provider";

export default function HomeHeader({ user, siteName = "KAISALORA", logoUrl = "" }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header home-header">
      <a className="logo" href="/" onClick={closeMenu}>{logoUrl ? <img src={logoUrl} alt={siteName} style={{ maxHeight: 36, maxWidth: 180, objectFit: "contain" }} /> : <>{siteName}<span>.</span></>}</a>
      <nav id="home-mobile-navigation" className={menuOpen ? "is-open" : ""} aria-label="Main navigation">
        <a href="/explore" onClick={closeMenu}>Explore</a>
        <a href="/creators" onClick={closeMenu}>Creators</a>
        <a href="/#categories" onClick={closeMenu}>Categories</a>
        <a href="/sell" onClick={closeMenu}>Sell on KAISALORA</a>
      </nav>
      <div className="home-header-actions">
        <CurrencySelector />
        <a className="login-button" href={user ? "/dashboard" : "/login"}>
          {user ? "My account" : "Sign in"}
        </a>
        <button
          className="mobile-menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-controls="home-mobile-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
