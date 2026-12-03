"use client";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
export function PhotoUploader({ signedIn }: { signedIn: boolean }) {
  const [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState(""),
    [sharing, setSharing] = useState("private"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const requestId = useRef("");
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  function choose(f?: File) {
    setError("");
    if (!f) return;
    if (f.size > 4194304 || !["image/png", "image/webp", "image/jpeg"].includes(f.type)) {
      setError("Choose a JPG, PNG or WebP photo under 4 MB.");
      return;
    }
    setFile(f);
    requestId.current = "";
  }
  return (
    <form
      className="creator-form"
      onChange={() => {
        requestId.current = "";
      }}
      onSubmit={async (event) => {
        event.preventDefault();
        if (!file || busy) return;
        const form = new FormData(event.currentTarget);
        form.set("photo", file);
        form.set("requestId", (requestId.current ||= crypto.randomUUID()));
        setBusy(true);
        setError("");
        try {
          const response = await fetch("/api/creations", { method: "POST", body: form });
          const result = await response.json();
          if (!response.ok) {
            if (response.status === 503) requestId.current = "";
            throw new Error(result.error || "Conversion unavailable.");
          }
          location.assign(result.url);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Check My account for the result.");
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>
        <label
          className="upload-choice"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            choose(e.dataTransfer.files[0]);
          }}
        >
          {preview && <img src={preview} alt="Your selected photo" />}
          <strong>{file ? file.name : "Choose or drop a photo"}</strong>
          <small>JPG, PNG or WebP · Up to 4 MB</small>
          <input
            aria-label="Choose a photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {file && (
          <button
            type="button"
            onClick={() => {
              setFile(null);
              requestId.current = "";
            }}
          >
            Remove photo
          </button>
        )}
        {signedIn && (
          <>
            <label>
              Title
              <input name="title" required maxLength={100} placeholder="My coloring page" />
            </label>
            <label>
              What would you like to draw?
              <textarea
                name="prompt"
                required
                maxLength={800}
                placeholder="Keep my dog's floppy ears and add a meadow of daisies."
              />
            </label>
            <label>
              Save to
              <select
                name="visibility"
                value={sharing}
                onChange={(e) => setSharing(e.target.value)}
              >
                <option value="private">Private library</option>
                <option value="public">Public gallery</option>
              </select>
            </label>
            {sharing === "public" && (
              <label className="consent">
                <input type="checkbox" name="publicConsent" value="yes" required />
                Anyone can view and download all three versions, including the original photo.
                Publishing may infringe copyright or likeness rights. I have permission to share
                them, including consent for anyone pictured.
              </label>
            )}
          </>
        )}
      </fieldset>
      {signedIn ? (
        <button className="button" disabled={!file || busy}>
          {busy ? "Creating your page…" : "Create coloring page"}
        </button>
      ) : (
        <Link className="button" href="/account">
          Sign in to create
        </Link>
      )}
      <small>
        {!signedIn &&
          file &&
          "This preview stays on this device. Choose your photo again after signing in. "}
        First conversion free. Each additional conversion uses one point or an active subscription.
      </small>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
