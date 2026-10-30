import { site } from "@/lib/config";
// Internal extension point only. Phase 1 never renders ads or empty ad boxes.
export function AdSlot() {
  if (!site.features.ads) return null;
  return null;
}
