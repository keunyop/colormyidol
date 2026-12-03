"use client";
import { useEffect, useRef, useState } from "react";
export function PrintViewer({ url, label }: { url: string; label: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [attempt, retry] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [source, setSource] = useState<string>();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    setError("");
    setSource(undefined);
    setLoaded(false);
    setMessage("");
    const controller = new AbortController();
    let objectUrl: string | undefined;
    async function load() {
      try {
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        if (!response.ok || !response.headers.get("content-type")?.includes("application/pdf")) {
          throw new Error("The PDF could not be loaded. Try again or open it in a new tab.");
        }
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setSource(objectUrl);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : "PDF unavailable.");
      }
    }
    void load();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, attempt]);
  function print() {
    if (!loaded) {
      window.open(source || url, "_blank", "noopener");
      setMessage(
        "Your browser's PDF viewer has been opened. Use its print control, or Open PDF below if the new tab was blocked.",
      );
      return;
    }
    try {
      frame.current?.contentWindow?.focus();
      frame.current?.contentWindow?.print();
      setMessage(
        "If the print dialog did not open, use Open PDF below and print from your browser's PDF viewer.",
      );
    } catch {
      setMessage("Direct printing is unavailable in this browser. Open the PDF below to print.");
    }
  }
  return (
    <>
      <div className="print-toolbar">
        <button className="button" onClick={print} disabled={Boolean(error)}>
          Print this PDF
        </button>
        <a className="button secondary" href={url} target="_blank" rel="noopener">
          Open PDF
        </a>
      </div>
      <p role="status">{message || (!source && !error ? "Loading PDF…" : "")}</p>
      {error && (
        <p className="error-message" role="alert">
          {error}{" "}
          <button className="button secondary" onClick={() => retry(attempt + 1)}>
            Retry PDF
          </button>
        </p>
      )}
      {source && (
        <iframe
          ref={frame}
          onLoad={() => setLoaded(true)}
          src={source}
          title={label + " PDF preview"}
          className="pdf-viewer"
        />
      )}
      <p>
        Match your printer’s paper size to the PDF. Choose “Fit to printable area” if the edges are
        clipped.
      </p>
    </>
  );
}
