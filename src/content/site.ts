/*
 * Public marketing content for the VicSmart website.
 * Copy follows the Stitch landing page design (design/stitch/framecraft_landing_page).
 *
 * APPROVAL GATE (PRD §5.1, §22): items marked `approved: false` are design sample
 * content: stats, testimonials and brand logos that have not been verified as real.
 * They render in development (`pnpm dev`) so the page matches the design, and are
 * hidden in production builds until Victor confirms them and sets `approved: true`.
 *
 * Service records here are seed data. From M3 they move to the database and the
 * admin service editor becomes the source of truth.
 */

/** Show unapproved design sample content? Dev: yes. Production: only if explicitly enabled. */
export const showDraftContent =
  process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_SHOW_DRAFT_CONTENT === "true";

export function visible<T extends { approved: boolean }>(items: readonly T[]): T[] {
  return items.filter((i) => i.approved || showDraftContent);
}

export type ServiceCategory = "Production" | "Growth & SEO" | "Management";

export type ServiceIcon =
  | "editing"
  | "thumbnail"
  | "script"
  | "seo"
  | "management"
  | "setup"
  | "monetization"
  | "promotion";

export type ServiceSummary = {
  slug: string;
  title: string;
  category: ServiceCategory;
  /** One-line card copy from the design. */
  tagline: string;
  /** Longer description for the services catalog / detail page. */
  summary: string;
  /** Starting price in cents. Currency pending decision D-01 (assumed USD). */
  startingPriceCents: number;
  /** Shown as-is. Business vs calendar days pending decision D-02. */
  deliveryLabel: string;
  billing: "one-time" | "monthly";
  icon: ServiceIcon;
  /** Cover image (16:9). Null until real artwork is supplied: the card shows a styled placeholder. */
  coverImage: string | null;
  coverAlt: string;
};

export const services: ServiceSummary[] = [
  {
    slug: "youtube-video-editing",
    title: "YouTube Video Editing",
    category: "Production",
    tagline: "Retention pacing, motion graphics & crisp audio.",
    summary:
      "Your raw footage cut into a tight, well-paced edit with captions, music, sound design and on-screen graphics.",
    startingPriceCents: 24000,
    deliveryLabel: "3-day delivery",
    billing: "one-time",
    icon: "editing",
    coverImage: null,
    coverAlt: "YouTube video editing timeline workspace",
  },
  {
    slug: "thumbnail-design",
    title: "Thumbnail Design",
    category: "Production",
    tagline: "High-CTR visual concepts built for feeds.",
    summary:
      "Bold, readable thumbnails designed around your title, your niche and how they look at small sizes.",
    startingPriceCents: 6500,
    deliveryLabel: "24-hour delivery",
    billing: "one-time",
    icon: "thumbnail",
    coverImage: null,
    coverAlt: "YouTube thumbnail design",
  },
  {
    slug: "scriptwriting",
    title: "Scriptwriting",
    category: "Production",
    tagline: "Story-driven hooks, open loops & research.",
    summary:
      "Researched, structured scripts with a strong opening hook and a clear path from intro to end screen.",
    startingPriceCents: 14000,
    deliveryLabel: "2-day delivery",
    billing: "one-time",
    icon: "script",
    coverImage: null,
    coverAlt: "YouTube scriptwriting desk setup",
  },
  {
    slug: "youtube-seo",
    title: "YouTube SEO",
    category: "Growth & SEO",
    tagline: "Clickable titles, tags & search discovery.",
    summary:
      "Titles, descriptions, tags and chapters written so the right viewers can find your videos in search.",
    startingPriceCents: 9500,
    deliveryLabel: "2-day delivery",
    billing: "one-time",
    icon: "seo",
    coverImage: null,
    coverAlt: "YouTube SEO and keyword analytics",
  },
  {
    slug: "channel-management",
    title: "Channel Management",
    category: "Management",
    tagline: "End-to-end ideation, editing & scheduling.",
    summary:
      "Monthly planning, production coordination and optimisation for your channel, handled by one person.",
    startingPriceCents: 120000,
    deliveryLabel: "Billed monthly",
    billing: "monthly",
    icon: "management",
    coverImage: null,
    coverAlt: "YouTube channel management studio",
  },
  {
    slug: "channel-setup-optimization",
    title: "Channel Setup & Optimization",
    category: "Growth & SEO",
    tagline: "Branding, banners, playlists & positioning.",
    summary:
      "Banner, profile, sections, playlists and About page set up so new visitors understand your channel fast.",
    startingPriceCents: 18000,
    deliveryLabel: "3-day delivery",
    billing: "one-time",
    icon: "setup",
    coverImage: null,
    coverAlt: "YouTube channel branding and setup",
  },
  {
    slug: "channel-monetization",
    title: "Channel Monetization",
    category: "Growth & SEO",
    tagline: "Watch-time strategy for Partner Program growth.",
    summary:
      "A review of your channel against YouTube Partner Program requirements, with a practical plan to close the gaps.",
    startingPriceCents: 32000,
    deliveryLabel: "5-day delivery",
    billing: "one-time",
    icon: "monetization",
    coverImage: null,
    coverAlt: "YouTube channel monetization analytics",
  },
  {
    slug: "channel-video-promotion",
    title: "Channel / Video Promotion",
    category: "Growth & SEO",
    tagline: "Targeted outreach for real upload momentum.",
    summary:
      "A promotion plan to put your videos in front of relevant viewers. No bots, no fake views, no guaranteed numbers.",
    startingPriceCents: 19000,
    deliveryLabel: "3-day delivery",
    billing: "one-time",
    icon: "promotion",
    coverImage: null,
    coverAlt: "YouTube video promotion and audience reach",
  },
];

/* ------------------------------------------------------------------ Navigation */

export const primaryNav = [
  { href: "/", label: "Home" },
  { href: "/#services", label: "Services" },
  { href: "/#how-it-works", label: "How It Works" },
] as const;

/* ------------------------------------------------------------------------ Hero */

export const hero = {
  /** Availability pill. Will be driven by the admin "studio availability" toggle (PRD §8.1). */
  availability: "Solo YouTube Automation Studio • Booking Q1",
  title: "Your YouTube Vision. Professionally Executed.",
  body: "From video editing and thumbnails to complete channel management, get the creative support you need to build and manage your YouTube presence.",
  searchLabel: "Search services",
  searchPlaceholder: "What do you need for your channel?",
  /** Slugs of the services shown as "Popular" chips under the search bar. */
  popular: ["youtube-video-editing", "thumbnail-design", "scriptwriting", "channel-management"],
  /**
   * Background clip: Pexels stock video (free commercial use, Pexels licence).
   * Source file: 4625342-hd_1920_1080_25fps.mp4, re-encoded to 1280px, no audio.
   */
  video: {
    mp4: "/videos/home/hero.mp4",
    webm: "/videos/home/hero.webm",
    poster: "/images/home/hero-poster.webp",
  },
};

/** Hero proof strip. Design sample numbers: confirm they're real before approving. */
export const heroStats = [
  { value: "140+", label: "Videos shipped", approved: false },
  { value: "9.8%", label: "Avg. thumbnail CTR", approved: false },
  { value: "48h", label: "Standard turnaround", approved: false },
] as const;

/* ----------------------------------------------------------------- Trust strip */

export const trustSignals = [
  { icon: "verified", title: "Studio Polish", body: "Broadcast pacing & sound", approved: true },
  { icon: "task", title: "Portal Delivery", body: "Organized exports & revisions", approved: true },
  { icon: "forum", title: "Direct With Victor", body: "1-on-1 producer inbox", approved: true },
  // Conflicts with published delivery times (e.g. editing is 3 days). Confirm before approving.
  { icon: "schedule", title: "48h Turnaround", body: "Built for weekly uploads", approved: false },
] as const;

/* -------------------------------------------------------------- Studio section */

export const studio = {
  title: "Inside VicSmart Studio",
  body: "One dedicated producer from brief to upload—orders, chat, and files in one portal.",
  points: [
    "Direct 1-on-1 inbox with Victor",
    "Fixed packages or custom chat offers",
    "Organized exports & 1-click approvals",
  ],
  /** Real studio photo of Victor. Null shows a styled placeholder. */
  photo: null as string | null,
  photoAlt: "Victor working in the VicSmart YouTube production studio",
  producerName: "Victor",
  producerRole: "Lead Producer · VicSmart",
  producerAvatar: null as string | null,
  badge: "4K 60fps Studio",
};

export const howItWorks = [
  { title: "Explore Services", body: "Compare packages & turnaround times." },
  { title: "Book or Request", body: "Order upfront or get a custom offer." },
  { title: "Share Footage", body: "Send assets & track live progress." },
  { title: "Approve Delivery", body: "Download exports or request revisions." },
] as const;

/* --------------------------------------------------------------- Testimonials */

/**
 * Verified, permissioned testimonials only in production (PRD §5.1.7).
 * The three below are design placeholders: invented people and channels.
 */
export const testimonials = [
  {
    quote:
      "Victor cut our editing turnaround in half while doubling retention past the first three minutes. Having all orders and revisions in one portal makes weekly publishing effortless.",
    name: "Maya Lin",
    role: "Host, Circuit & Signal (210K subs)",
    rating: 5,
    avatar: null as string | null,
    approved: false,
  },
  {
    quote:
      "The thumbnail packages alone paid for the retainer. Every concept arrives with clean typography and a clear hook—no cluttered templates.",
    name: "David Kowalski",
    role: "Founder, PlainLedger (145K subs)",
    rating: 5,
    avatar: null as string | null,
    approved: false,
  },
  {
    quote:
      "I started with a single channel setup audit and moved to full monthly management. Communication is fast, direct, and completely transparent.",
    name: "Samir Patel",
    role: "Creator, Modern Atlas (88K subs)",
    rating: 5,
    avatar: null as string | null,
    approved: false,
  },
];

/* --------------------------------------------------------------- Brand slider */

/**
 * "Trusted by creators & teams working with". Only show brands Victor actually works
 * with or uses, and never imply endorsement (PRD §5.1.8). The design's 15 names are
 * placeholders until confirmed.
 */
export const brandSlides: { name: string; approved: boolean }[][] = [
  ["PayPal", "Figma", "Mastercard", "Stripe", "YouTube"],
  ["Adobe", "ElevenLabs", "CapCut", "Grok", "Muse AI"],
  ["Notion", "Slack", "Shopify", "Vimeo", "Dropbox"],
].map((slide) => slide.map((name) => ({ name, approved: false })));

/* ------------------------------------------------------------------------ FAQ */

export const homeFaqs = [
  {
    q: "How do I place an order or request a custom offer?",
    a: "Pick any fixed package in Services or message Victor in your Inbox for a 1-click Custom Offer.",
  },
  {
    q: "What is included in a delivery, and how do revisions work?",
    // Depends on decisions D-05/D-06 (revision rounds) and per-package deliverables.
    a: "Every order includes 4K/1080p exports or source files plus two revision rounds before final approval.",
  },
  {
    q: "How are payments and receipts handled?",
    a: "Payments are processed at checkout with instant PDF receipts archived in your portal.",
  },
  {
    q: "Are you an agency or a solo freelancer?",
    a: "VicSmart is Victor’s solo studio—you work directly with him from brief to upload.",
  },
] as const;

/* -------------------------------------------------------------------- Final CTA */

export const finalCta = {
  title: "Ready to Take Your YouTube Content Further?",
  body: "Create your client account to browse fixed-scope packages or start a direct conversation.",
};

/* ----------------------------------------------------------------------- Footer */

export const footer = {
  blurb:
    "Solo YouTube Automation & channel production studio. Built for creators who value retention, craft, and direct collaboration.",
  navigation: [
    { href: "/", label: "Home" },
    { href: "/#services", label: "Services" },
    { href: "/#how-it-works", label: "How It Works" },
  ],
  /** Required by PRD §5.1.11, not in the design: shown in the footer's bottom bar. */
  legal: [
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
    { href: "/refund-policy", label: "Refunds" },
  ],
  tagline: "Solo Freelance Production Platform",
};
