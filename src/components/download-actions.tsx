"use client";
import { useState } from "react";
import type { PageSize } from "@/lib/types";
import { Icon } from "./icons";
export function DownloadActions({ id, slug }: { id: string; slug: string }) {
  const [size, setSize] = useState<PageSize>("letter");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endpoint = `/api/downloads/${id}?size=${size}`;
  async function download() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error || "Please try again later.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-${size}-colormyidol.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="download-actions">
      <fieldset>
        <legend>Choose your paper size</legend>
        <div className="paper-sizes">
          {(["letter", "a4"] as const).map((value) => (
            <label key={value} className={size === value ? "selected" : ""}>
              <input
                type="radio"
                name="paper-size"
                value={value}
                checked={size === value}
                onChange={() => setSize(value)}
              />
              <span>
                <strong>{value === "letter" ? "US Letter" : "A4"}</strong>
                <small>{value === "letter" ? "8.5 × 11 inches" : "210 × 297 mm"}</small>
              </span>
              {size === value && <Icon name="check" size={18} />}
            </label>
          ))}
        </div>
      </fieldset>
      <button className="button download-button" onClick={download} disabled={busy}>
        <Icon name="download" />
        {busy ? "Preparing your download…" : "Download Free PDF"}
      </button>
      <a
        className="button secondary print-button"
        href={`/print/${id}?size=${size}`}
        target="_blank"
        rel="noopener"
      >
        <Icon name="print" />
        Print
      </a>
      <p className="fine-print">Free PDF · Small ColorMyIdol watermark · No account needed</p>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
    </div>
  );
}
