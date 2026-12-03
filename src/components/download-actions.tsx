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
  const [operation, setOperation] = useState<"download" | "unlock" | null>(null);
  const busy = operation !== null;
  const [failure, setFailure] = useState({ endpoint: "", message: "" });
  const [downloaded, setDownloaded] = useState("");
  const endpoint = `/api/downloads/${id}?size=${size}&kind=${kind}`;
  const error = failure.endpoint === endpoint ? failure.message : "";
  function setError(message: string) {
    setFailure({ endpoint, message });
  }
  async function download() {
    if (busy) return;
    setOperation("download");
    setError("");
    setDownloaded("");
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
      setDownloaded(endpoint);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download unavailable.");
    } finally {
      setOperation(null);
    }
  }
  return (
    <div className="download-actions">
      <div className="download-heading">
        <h2>Download or print</h2>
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
                  setDownloaded("");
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
        {operation === "download"
          ? "Preparing your download…"
          : `Download ${label.toLowerCase()} PDF`}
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
              setOperation("unlock");
              setError("");
              try {
                const result = await fetch("/api/downloads/" + id + "/unlock", { method: "POST" });
                if (!result.ok) throw new Error((await result.json()).error);
                setClean(true);
              } catch (e) {
                setError(e instanceof Error ? e.message : "Unlock failed.");
              } finally {
                setOperation(null);
              }
            }}
          >
            Use 1 point to unlock all versions
          </button>
        ) : (
          <a href="/account">Sign in for watermark-free downloads</a>
        ))}
      <p className="download-status" role="status">
        {operation === "unlock"
          ? "Unlocking all versions…"
          : downloaded === endpoint
            ? `Your ${size === "a4" ? "A4" : "US Letter"} PDF is ready. Open the ${label.toLowerCase()} from your downloads.`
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
