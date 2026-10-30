import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container empty-state page-space">
      <p className="eyebrow">PAGE NOT FOUND</p>
      <h1>This page has left the stage.</h1>
      <p>It may have moved or is no longer available. There are more coloring pages to explore.</p>
      <Link href="/search" className="button">
        Find a coloring page
      </Link>
    </div>
  );
}
