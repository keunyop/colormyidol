export const difficulties = ["Easy", "Medium", "Detailed"] as const;
export const styles = ["Chibi", "Portrait", "Stage Scene"] as const;
export type Difficulty = (typeof difficulties)[number];
export type ArtStyle = (typeof styles)[number];
export type PageSize = "letter" | "a4";
export type PageStatus = "draft" | "approved" | "published" | "archived";
export interface Artwork {
  id: string;
  slug: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  style: ArtStyle;
  tags: string[];
  aliases: string[];
  member: string;
  collectionSlugs: string[];
  published_at: string;
  asset_version: string;
  status: PageStatus;
  attribution: string;
  previewWidth?: number;
  previewHeight?: number;
  hasColoredPreview?: boolean;
  hasOriginalPreview?: boolean;
  creation?: boolean;
  sourceCredit?: { author: string; url: string; license: string; licenseUrl: string };
}
export interface Collection {
  id: string;
  slug: string;
  title: string;
  category: "kpop" | "pop" | "sports" | "babies" | "pets" | "animals";
  description: string;
  aliases: string[];
}
export interface Catalog {
  pages: Artwork[];
  collections: Collection[];
}
export interface AssetManifest {
  version: string;
  width: number;
  height: number;
  sourceHash: string;
  dpi: Record<PageSize, number>;
  files: Record<string, string>;
  hashes: Record<string, string>;
}
