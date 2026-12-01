"use client";
import { useState } from "react";
import type { PageSize } from "@/lib/types";
import { Icon } from "./icons";
export function DownloadActions({
  id,
  slug,
  kind,
  label,
  initialClean,
  signedIn,
}: {
  id: string;
  slug: string;
  kind: string;
  label: string;
  initialClean: boolean;
  signedIn: boolean;
}) {
  const [clean, setClean] = useState(initialClean);
  const [size, setSize] = useState<PageSize>("letter");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [downloadedSize, setDownloadedSize] = useState<PageSize | null>(null);
  const endpoint = `/api/downloads/${id}?size=${size}&kind=${kind}`;
  async function download() {
    if (busy) return;
    setBusy(true);
    setError("");
    setDownloadedSize(null);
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
      a.download = `${slug}-${kind}-${size}-colormyidol.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setDownloadedSize(size);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="download-actions">
      <div className="download-heading">
        <h2>Make this page yours</h2>
        <span>{label}</span>
      </div>
      <fieldset disabled={busy}>
        <legend>Choose your paper size</legend>
        <div className="paper-sizes">
          {(["letter", "a4"] as const).map((value) => (
            <label key={value} className={size === value ? "selected" : ""}>
              <input
                type="radio"
                name="paper-size"
                value={value}
                checked={size === value}
                onChange={() => {
                  setSize(value);
                  setDownloadedSize(null);
                  setError("");
                }}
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
      <button
        className="button download-button"
        onClick={download}
        disabled={busy}
        aria-busy={busy}
      >
        <Icon name="download" />
        {busy ? "Preparing your download…" : `Download ${label.toLowerCase()} PDF`}
      </button>
      <a
        className="button secondary print-button"
        href={`/print/${id}?size=${size}&kind=${kind}`}
        target="_blank"
        rel="noopener"
      >
        <Icon name="print" />
        Print<span className="sr-only"> (opens a new tab)</span>
      </a>
      <p className="fine-print">
        {clean ? "Watermark-free PDF" : "Free PDF with ColorMyIdol watermark"}
      </p>
      {!clean &&
        (signedIn ? (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                const result = await fetch("/api/downloads/" + id + "/unlock", { method: "POST" });
                if (!result.ok) throw new Error((await result.json()).error);
                setClean(true);
              } catch (e) {
                setError(e instanceof Error ? e.message : "Unlock failed.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Use 1 point to unlock all versions
          </button>
        ) : (
          <a href="/account">Sign in for watermark-free downloads</a>
        ))}
      <p className="download-status" role="status">
        {busy
          ? "Getting your PDF ready…"
          : downloadedSize
            ? `Your ${downloadedSize === "a4" ? "A4" : "US Letter"} PDF is ready. Check your browser’s downloads to open it.`
            : ""}
      </p>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
    </div>
  );
}
