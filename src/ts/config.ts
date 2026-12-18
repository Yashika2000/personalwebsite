/* ==========================================================================
   Site content you will edit most often: store links, projects, photographs.
   Keep it here so the HTML stays clean.
   ========================================================================== */

export type RegionId = "jp" | "in" | "us" | "uk" | "au";

export interface StoreLink {
  /** Shown under the buttons, e.g. "Amazon.co.jp". */
  store: string;
  /** Leave null while a format isn't available yet in that region. */
  url: string | null;
}

export interface Region {
  id: RegionId;
  label: string;
  paperback: StoreLink;
  ebook: StoreLink;
}

/** TODO: replace every "#" with your real product links. */
export const REGIONS: Region[] = [
  {
    id: "jp",
    label: "Japan",
    paperback: { store: "Amazon.co.jp", url: "https://www.amazon.co.jp/dp/B0HSLN6996" },
    ebook: { store: "Kindle Japan", url: "#" },
  },
  {
    id: "in",
    label: "India",
    paperback: { store: "Pothi.com", url: null }, // coming soon: add the link once it's live
    ebook: { store: "Kindle India", url: "#" },
  },
  {
    id: "us",
    label: "United States",
    paperback: { store: "Amazon.com", url: "https://www.amazon.com/dp/B0HSLN6996" },
    ebook: { store: "Kindle US", url: "#" },
  },
  {
    id: "uk",
    label: "United Kingdom",
    paperback: { store: "Amazon.co.uk", url: "https://www.amazon.co.uk/dp/B0HSLN6996" },
    ebook: { store: "Kindle UK", url: "#" },
  },
  {
    id: "au",
    label: "Australia",
    paperback: { store: "Amazon", url: "https://www.amazon.com.au/dp/B0HSLN6996" },
    ebook: { store: "Kindle", url: "#" },
  },
];

export interface Project {
  id: string;
  kind: string;
  title: string;
  description: string;
  stack: string[];
  demoUrl?: string;
  sourceUrl?: string;
  /** True for work in progress: shows "Coming soon" instead of links. */
  comingSoon?: boolean;
  /** Screenshot path, when available. */
  image?: string;
  imageAlt?: string;
}

export const PROJECTS: Record<string, Project> = {
  shigoto: {
    id: "shigoto",
    kind: "AI assistant",
    title: "ShigotoJP",
    description:
      "An AI-powered assistant for foreign engineers working in Japan. Translate daily reports, understand Slack messages, and pick up survival Japanese while you work.",
    stack: ["Node.js", "Express", "Handlebars"],
    demoUrl: "https://shigotojp.onrender.com",
    sourceUrl: "https://github.com/Yashika2000/shigotoJP",
    image: "/images/shigotoJP.png",
  },
  journal: {
    id: "journal",
    kind: "Web app",
    title: "Writer’s Journal",
    description: "A quiet place to write, with daily prompts, focus timers, saved drafts, and themes.",
    stack: ["HTML", "CSS", "JavaScript"],
    demoUrl: "https://writersjournal.onrender.com/",
    image: "/images/writersJournal.png",
  },
  wallet: {
    id: "wallet",
    kind: "Web App",
    title: "Shinrai Bank",
    description: "Shinrai Bank is a full-stack banking simulation featuring secure authentication, reliable transfers, transaction tracking, and a responsive interface.",
    demoUrl: "https://shinraibank-exko.onrender.com/",
    sourceUrl: "https://github.com/Yashika2000/bank",
    stack: ["React", "TypeScript", "SQLite"],
    image: "/images/bank.png",
  },
};
