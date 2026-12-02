import sweetsIndex from "../../../public/sweets/sweets.json";

export type SweetEntry = {
    src: string;
    miniPreviewSrc?: string;
    alt: string;
    title: string;
    loading: "eager" | "lazy";
    blurhash: string;
};

// Load sweets metadata from app/public/sweets/sweets.json via static JSON import.
export const sweets: readonly SweetEntry[] = sweetsIndex.sweets as SweetEntry[];
