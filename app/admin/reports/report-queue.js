"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const statuses = ["open", "reviewing", "resolved", "dismissed"];

export default function ProductReportQueue({ initialReports = [] }) {
  const [reports, setReports] = useState(initialReports);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");

  async function updateReport(report, status, note) {
    setBusyId(report.id);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("Admin session expired. Please sign in again.");

      const { data: updatedReport, error: statusError } = await supabase
        .from("product_reports")
        .update({ status })
        .eq("id", report.id)
        .select("id,status")
        .maybeSingle();
      if (statusError) throw statusError;
      if (!updatedReport) throw new Error("Report status was not changed. Check administrator access and try again.");

      setReports(rows => rows.map(row => row.id === report.id ? { ...row, status } : row));

      const { error: reviewError } = await supabase.from("product_report_reviews").upsert({
        report_id: report.id,
        review_note: note.trim() || null,
        reviewer_id: user.id,
        reviewed_at: new Date().toISOString(),
      }, { onConflict: "report_id" }).select("report_id").single();

      if (reviewError) {
        setMessage("Status was saved, but the private review note was not saved. Please retry the note. " + reviewError.message);
        return;
      }

      setReports(rows => rows.map(row => row.id === report.id ? { ...row, status, review_note: note.trim() || "" } : row));
      setMessage("Report status and private review note saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update this report.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="admin-content">
      {message && <p className="form-message" role="status">{message}</p>}
      <div className="section-heading"><h2>Incoming reports</h2><span className="muted">{reports.filter(row => row.status === "open" || row.status === "reviewing").length} active</span></div>
      {!reports.length ? (
        <div className="empty-state"><h3>No product reports</h3><p>New private reports will appear here.</p></div>
      ) : (
        <div className="admin-review-list">
          {reports.map(report => (
            <ReportCard key={report.id} report={report} busy={busyId === report.id} disabled={!!busyId} onSave={updateReport} />
          ))}
        </div>
      )}
    </section>
  );
}

function ReportCard({ report, busy, disabled, onSave }) {
  const [status, setStatus] = useState(report.status);
  const [note, setNote] = useState(report.review_note || "");
  return (
    <article className="admin-review-card">
      <div>
        <h3>{report.products?.title || "Product listing"}</h3>
        <p><strong>Reason:</strong> {report.reason}</p>
        <p>{report.details}</p>
        <span className="field-hint">Report ID: {report.id}</span>
        <span className="field-hint">Reporter: {report.reporter_id} · {new Date(report.created_at).toLocaleString()}</span>
        <label className="report-admin-field">Review note (private)
          <textarea rows={3} maxLength={1000} value={note} onChange={event => setNote(event.target.value)} placeholder="Record the evidence checked and the reason for the decision." />
        </label>
        <label className="report-admin-field">Status
          <select value={status} onChange={event => setStatus(event.target.value)}>
            {statuses.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <button className="primary-button" disabled={disabled} onClick={() => onSave(report, status, note)}>{busy ? "Saving…" : "Save review"}</button>
      </div>
    </article>
  );
}
