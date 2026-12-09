"use client";

export default function FreeClaimButton() {
  return <div className="free-claim-action">
    <button className="primary-button" disabled>Temporarily unavailable</button>
    <p className="form-message" role="status">Free claims will reopen after the secure order system is aligned with the live database.</p>
  </div>;
}
