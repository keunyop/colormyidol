"use client";
import Script from "next/script";
import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
declare global {
  interface Window {
    dataLayer: unknown[];
    adsbygoogle?: unknown[];
  }
}
function tag(...args: unknown[]) {
  window.dataLayer ||= [];
  window.dataLayer.push(arguments);
}
export function GoogleServices({
  ga,
  publisher,
  slot,
}: {
  ga?: string;
  publisher?: string;
  slot?: string;
}) {
  const path = usePathname(),
    [choice, setChoice] = useState<string | null>(null),
    [edit, setEdit] = useState(false),
    [loaded, setLoaded] = useState(false);
  const ad = useRef<HTMLModElement>(null);
  useEffect(() => {
    try {
      setChoice(localStorage.getItem("color-privacy") || "ask");
    } catch {
      setChoice("none");
    }
  }, []);
  const analytics = choice === "both" || choice === "analytics",
    ads = choice === "both" || choice === "ads";
  const publicPath =
    path === "/" ||
    path === "/search" ||
    path.startsWith("/collections/") ||
    path.startsWith("/coloring-pages/");
  useEffect(() => {
    if (ga && loaded && analytics && publicPath)
      tag("event", "page_view", {
        page_location: location.origin + path,
        page_title: "ColorMyIdol",
        page_referrer: "",
      });
  }, [ga, loaded, analytics, path, publicPath]);
  function save(value: string) {
    localStorage.setItem("color-privacy", value);
    location.reload();
  }
  function showAd() {
    if (ad.current && !ad.current.dataset.adsbygoogleStatus) (window.adsbygoogle ||= []).push({});
  }
  useEffect(() => {
    if (ads && path === "/" && window.adsbygoogle) showAd();
  }, [path, ads]);
  if (!ga && !publisher) return null;
  return (
    <>
      {choice &&
        (choice === "ask" || edit ? (
          <aside className="privacy-choices">
            <p>Allow optional Google services on public gallery pages?</p>
            <button onClick={() => save("none")}>Decline</button>
            {ga && <button onClick={() => save("analytics")}>Analytics only</button>}
            {publisher && <button onClick={() => save("ads")}>Ads only</button>}
            {ga && publisher && <button onClick={() => save("both")}>Allow both</button>}
          </aside>
        ) : (
          <button onClick={() => setEdit(true)}>Privacy choices</button>
        ))}
      {analytics && ga && publicPath && (
        <Script
          src={"https://www.googletagmanager.com/gtag/js?id=" + ga}
          onReady={() => {
            tag("js", new Date());
            tag("config", ga, { send_page_view: false, allow_google_signals: false });
            setLoaded(true);
          }}
        />
      )}
      {ads && publisher && slot && path === "/" && (
        <aside className="ad-reservation" aria-label="Advertisement">
          <span>Advertisement</span>
          <ins
            ref={ad}
            className="adsbygoogle"
            style={{ display: "block" }}
            data-ad-client={publisher}
            data-ad-slot={slot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
          <Script
            crossOrigin="anonymous"
            src={
              "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + publisher
            }
            onReady={showAd}
          />
        </aside>
      )}
    </>
  );
}
