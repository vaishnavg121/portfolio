import type { Metadata } from "next";

export const portfolioUrl = "https://vaishnav-gadamsetty.vercel.app";
export const portfolioName = "Vaishnav Gadamsetty";
export const portfolioDescription = "Computer Science and Finance student at BITS Pilani Hyderabad building across AI/ML, RAG & agentic systems, quantitative finance, systems and robotics.";

export function sharingMetadata({ title, description, pathname, artwork, artworkVersion = 1, alt }: {
  title: string;
  description: string;
  pathname: string;
  artwork: string;
  artworkVersion?: number;
  alt: string;
}): Metadata {
  const url = new URL(pathname, portfolioUrl).href;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: portfolioName,
      title,
      description,
      url,
      images: [{ url: `/social/${artwork}-og-v${artworkVersion}.jpg`, width: 1200, height: 630, type: "image/jpeg", alt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: `/social/${artwork}-x-v${artworkVersion}.jpg`, alt }],
    },
  };
}
