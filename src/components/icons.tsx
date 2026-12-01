export function Icon({
  name,
  size = 18,
}: {
  name:
    | "search"
    | "arrow"
    | "download"
    | "print"
    | "star"
    | "check"
    | "music"
    | "spark"
    | "upload"
    | "close";
  size?: number;
}) {
  const paths = {
    upload: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M12 15V2m-4 4 4-4 4 4M7 17h10" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4 4" />
      </>
    ),
    arrow: (
      <>
        <path d="M4 12h16m-6-6 6 6-6 6" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />
      </>
    ),
    print: (
      <>
        <path d="M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7z" />
        <path d="M17 11h1" />
      </>
    ),
    star: <path d="m12 2 3 6.3 7 .9-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-.9z" />,
    check: <path d="m5 12 4 4L19 6" />,
    music: (
      <>
        <path d="M9 17V5l11-2v12M9 9l11-2" />
        <ellipse cx="6" cy="18" rx="3" ry="2" />
        <ellipse cx="17" cy="16" rx="3" ry="2" />
      </>
    ),
    spark: (
      <>
        <path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
