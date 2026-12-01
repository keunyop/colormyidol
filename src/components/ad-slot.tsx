import { site } from "@/lib/config";

// Layout reservation only: no ad scripts or requests.
// Keep placements outside gallery cards and upload/download controls.
export function AdSlot() {
  if (!site.demo && !site.features.ads) return null;
  return (
    <aside className="ad-reservation" aria-label="Advertisement" data-ad-placement="after-gallery">
      <span>Advertisement</span>
    </aside>
  );
}
