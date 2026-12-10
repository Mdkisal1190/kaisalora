"use client";

import { useState } from "react";
import Link from "next/link";
import { CurrencySelector } from "@/components/currency-provider";

export default function HomeHeader({ user, siteName = "KAISALORA", logoUrl = "" }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header home-header">
      <Link className="logo" href="/" onClick={closeMenu}>{logoUrl ? <img src={logoUrl} alt={siteName} style={{ maxHeight: 36, maxWidth: 180, objectFit: "contain" }} /> : <>{siteName}<span>.</span></>}</Link>
      <nav id="home-mobile-navigation" className={menuOpen ? "is-open" : ""} aria-label="Main navigation">
        <Link href="/explore" onClick={closeMenu}>Explore</Link>
        <Link href="/creators" onClick={closeMenu}>Creators</Link>
        <Link href="/#categories" onClick={closeMenu}>Categories</Link>
        <Link href="/sell" onClick={closeMenu}>Sell on KAISALORA</Link>
      </nav>
      <div className="home-header-actions">
        <CurrencySelector />
        <Link className="login-button" href={user ? "/dashboard" : "/login"}>
          {user ? "My account" : "Sign in"}
        </Link>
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
