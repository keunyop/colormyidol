"use client";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { DownloadActions } from "./download-actions";
type Props = {
  title: string;
  lineUrl: string;
  coloredUrl?: string;
  originalUrl?: string;
  width: number;
  height: number;
};
function Gallery({
  card,
  priority = false,
  id,
  slug,
  clean,
  signedIn,
  ...props
}: Props & {
  card?: boolean;
  priority?: boolean;
  id?: string;
  slug: string;
  clean?: boolean;
  signedIn?: boolean;
}) {
  const slides = [
    { key: "line", label: "Coloring page", src: props.lineUrl },
    { key: "colored", label: "Colored version", src: props.coloredUrl },
    { key: "original", label: "Original image", src: props.originalUrl },
  ].filter((s) => !!s.src);
  const [index, select] = useState(0),
    [failed, setFailed] = useState(false);
  const slide = slides[index] || slides[0];
  const photo = (
    <img
      src={slide.src}
      alt={props.title + " — " + slide.label}
      width={props.width}
      height={props.height}
      loading={priority ? "eager" : "lazy"}
      onError={() => {
        setFailed(true);
        if (index) select(0);
      }}
    />
  );
  return (
    <>
      <div className={card ? "art-frame" : "detail-art"}>
        {card ? (
          <Link className="art-link" href={"/coloring-pages/" + slug}>
            {photo}
          </Link>
        ) : (
          photo
        )}
      </div>
      {failed && <p role="alert">Image unavailable.</p>}
      <div className="version-dots" role="group" aria-label={"Image versions of " + props.title}>
        {slides.map((s, i) => (
          <button
            key={s.key}
            type="button"
            aria-label={s.label}
            aria-pressed={i === index}
            title={s.label}
            onClick={() => {
              select(i);
              setFailed(false);
            }}
          >
            <span />
          </button>
        ))}
        {!card && <small aria-live="polite">{slide.label}</small>}
      </div>
      {id && (
        <DownloadActions
          id={id}
          slug={slug}
          kind={slide.key}
          label={slide.label}
          initialClean={!!clean}
          signedIn={!!signedIn}
        />
      )}
    </>
  );
}
export function ArtworkCardPreview({
  difficulty,
  ...props
}: Props & { slug: string; difficulty: string; priority?: boolean }) {
  return (
    <article
      className="art-card"
      style={{ "--art-ratio": props.width / props.height } as CSSProperties}
    >
      <Gallery {...props} card />
      <Link href={"/coloring-pages/" + props.slug} className="card-copy">
        <h3>{props.title}</h3>
        <p className="card-bottom">{difficulty} · Free PDF</p>
      </Link>
    </article>
  );
}
export function DetailArtworkPreview(
  props: Props & { id: string; slug: string; clean: boolean; signedIn: boolean },
) {
  return (
    <div className="detail-preview">
      <Gallery {...props} priority />
    </div>
  );
}
