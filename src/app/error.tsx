"use client";
export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="container empty-state page-space">
      <h1>The studio is taking a short break.</h1>
      <p>We couldn’t load this page. Please try again in a moment.</p>
      <button onClick={reset} className="button">
        Try again
      </button>
    </div>
  );
}
