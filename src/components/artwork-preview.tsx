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
  initialVersion?: string;
};
function Gallery({
  card,
  difficulty,
  priority = false,
  id,
  slug,
  clean,
  signedIn,
  ...props
}: Props & {
  card?: boolean;
  difficulty?: string;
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
  const [index, select] = useState(() =>
      Math.max(
        0,
        slides.findIndex((s) => s.key === props.initialVersion),
      ),
    ),
    [failed, setFailed] = useState(false);
  const slide = slides[index] || slides[0];
  const detailUrl = "/coloring-pages/" + slug + (index ? "?version=" + slide.key : "");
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
          <Link className="art-link" href={detailUrl}>
            {photo}
          </Link>
        ) : (
          photo
        )}
      </div>
      {failed && (
        <p className="preview-error" role="alert">
          Preview unavailable. Select a version to try again.
        </p>
      )}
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
            {!card && <small>{s.label}</small>}
          </button>
        ))}
      </div>
      {card && (
        <Link href={detailUrl} className="card-copy">
          <h3>{props.title}</h3>
          <p className="card-bottom">{difficulty} · Free PDF</p>
        </Link>
      )}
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
      <Gallery {...props} difficulty={difficulty} card />
    </article>
  );
}
export function DetailArtworkPreview(
  props: Props & { id: string; slug: string; clean: boolean; signedIn: boolean },
) {
  return (
    <div className="detail-preview">
      <Gallery key={props.id + (props.initialVersion || "line")} {...props} priority />
    </div>
  );
}
