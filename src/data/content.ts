export type TabId = "about" | "projects" | "notes" | "focus";

export interface NavItem {
  id: TabId;
  label: string;
}

export interface TimelineItem {
  id: string;
  role: string;
  year: string;
  description: string;
}

export interface SocialLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  summary: string;
  tags: string[];
  githubUrl?: string;
  demoUrl?: string;
}

export interface NoteItem {
  id: string;
  title: string;
  date: string;
  category: string;
  takeaway: string;
  body: string[];
}

export type FocusTrackSource = "stream" | "youtube" | "file";

export interface FocusTrack {
  id: string;
  source: FocusTrackSource;
  title: string;
  channel: string;
  tag?: string;
  /** Direct HTTPS audio stream or object URL (used when source is "stream" or "file") */
  streamUrl?: string;
  /** YouTube video ID (used only when source is "youtube") */
  videoId?: string;
  /** Fetch live song metadata from Nightwave Plaza API */
  plazaLive?: boolean;
}

/**
 * Single source of truth for all labels and placeholder content.
 * Edit the values below to personalize "About P".
 */
export const SITE_CONFIG = {
  brand: "About P",
  metaTitle: "About P",
  metaDescription: "Minimalist personal site.",
  landing: {
    line1: "Welcome",
    line2: "to About P",
    ctaLabel: "Let's Start",
  },
} as const;

/**
 * Rename any of the navigation words here without touching component code.
 */
export const NAV_ITEMS: NavItem[] = [
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "notes", label: "Notes" },
  { id: "focus", label: "Focus" },
];

export const ABOUT_CONTENT = {
  heading: "About",
  bio: "[Short bio goes here]",
  timelineHeading: "Experience & Education",
  timeline: [
    {
      id: "timeline-1",
      role: "[Role / School]",
      year: "[Year]",
      description: "[1-line description]",
    },
    {
      id: "timeline-2",
      role: "[Role / School]",
      year: "[Year]",
      description: "[1-line description]",
    },
    {
      id: "timeline-3",
      role: "[Role / School]",
      year: "[Year]",
      description: "[1-line description]",
    },
  ] satisfies TimelineItem[],
  linksHeading: "Links",
  links: [
    {
      label: "GitHub",
      href: "https://github.com",
      external: true,
    },
    {
      label: "Email",
      href: "mailto:hello@example.com",
      external: false,
    },
    {
      label: "Resume",
      href: "#resume",
      external: false,
    },
  ] satisfies SocialLink[],
};

export const PROJECTS_CONTENT = {
  heading: "Projects",
  items: [
    {
      id: "project-1",
      title: "[Project Title]",
      summary: "[Short summary]",
      tags: ["[Tech tag]", "[Tech tag]"],
      githubUrl: "https://github.com",
      demoUrl: "https://example.com",
    },
    {
      id: "project-2",
      title: "[Project Title]",
      summary: "[Short summary]",
      tags: ["[Tech tag]", "[Tech tag]"],
      githubUrl: "https://github.com",
      demoUrl: "https://example.com",
    },
    {
      id: "project-3",
      title: "[Project Title]",
      summary: "[Short summary]",
      tags: ["[Tech tag]", "[Tech tag]"],
      githubUrl: "https://github.com",
      demoUrl: "https://example.com",
    },
  ] satisfies ProjectItem[],
};

export const NOTES_CONTENT = {
  heading: "Notes",
  items: [
    {
      id: "note-1",
      title: "[Topic Title]",
      date: "[Date]",
      category: "[Category tag]",
      takeaway: "[Brief takeaway]",
      body: [
        "[Expanded note content goes here. Replace this placeholder text with your own summary, reflections, or key takeaways from what you learned.]",
        "[You can add as many paragraphs as you want inside the body array in src/data/content.ts.]",
      ],
    },
    {
      id: "note-2",
      title: "[Topic Title]",
      date: "[Date]",
      category: "[Category tag]",
      takeaway: "[Brief takeaway]",
      body: [
        "[Expanded note content goes here. Replace this placeholder text with your own summary, reflections, or key takeaways from what you learned.]",
        "[You can add as many paragraphs as you want inside the body array in src/data/content.ts.]",
      ],
    },
    {
      id: "note-3",
      title: "[Topic Title]",
      date: "[Date]",
      category: "[Category tag]",
      takeaway: "[Brief takeaway]",
      body: [
        "[Expanded note content goes here. Replace this placeholder text with your own summary, reflections, or key takeaways from what you learned.]",
        "[You can add as many paragraphs as you want inside the body array in src/data/content.ts.]",
      ],
    },
  ] satisfies NoteItem[],
};

export const FOCUS_CONTENT = {
  heading: "Focus",
  subtitle: "Click the monitor for ad-free study radio or your own audio.",
  defaultTrackId: "nightwave-plaza",
  presets: [
    {
      id: "nightwave-plaza",
      source: "stream",
      streamUrl: "https://radio.plaza.one/mp3",
      plazaLive: true,
      title: "Nightwave Plaza — 24/7 Chillwave",
      channel: "Plaza One",
      tag: "ad-free",
    },
    {
      id: "box-lofi",
      source: "stream",
      streamUrl: "https://play.streamafrica.net/lofiradio",
      title: "Box Lofi — Study Beats Radio",
      channel: "Lofi Radio",
      tag: "ad-free",
    },
    {
      id: "nightride-chillsynth",
      source: "stream",
      streamUrl: "https://stream.nightride.fm/chillsynth.mp3",
      title: "Chillsynth — Late Night Synthwave",
      channel: "Nightride FM",
      tag: "ad-free",
    },
    {
      id: "nightride-spacesynth",
      source: "stream",
      streamUrl: "https://stream.nightride.fm/spacesynth.mp3",
      title: "Spacesynth — Deep Ambient Focus",
      channel: "Nightride FM",
      tag: "ad-free",
    },
    {
      id: "radioparadise-mellow",
      source: "stream",
      streamUrl: "https://stream.radioparadise.com/mellow-128",
      title: "Mellow Mix — Listener-Supported Radio",
      channel: "Radio Paradise",
      tag: "ad-free",
    },
  ] satisfies FocusTrack[],
};
