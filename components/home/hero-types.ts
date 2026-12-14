/** One slide of the home banner. `layout` picks the design (chosen per slide in WordPress > Home banners). */
export interface HeroLink {
  label: string;
  href: string;
}

interface SlideBase {
  id: string;
}

/** Centered title near the bottom, with a row of links (the first one is a yellow button). */
export interface CenteredSlide extends SlideBase {
  layout: "centered";
  image: string;
  alt: string;
  /** object-position crop, e.g. "50% 30%" */
  pos: string;
  eyebrow: string;
  title: string;
  links: HeroLink[];
}

/** Full-bleed photo, caption on the left, one button on the right. */
export interface CaptionSlide extends SlideBase {
  layout: "caption";
  image: string;
  alt: string;
  pos: string;
  eyebrow: string;
  title: string;
  text: string;
  cta: HeroLink | null;
}

export interface HeroPanel {
  image: string;
  alt: string;
  pos: string;
  sub: string;
  caption: string;
  link: HeroLink | null;
}

/** Two photos side by side (stacked on phones), each with its own text and link. */
export interface SplitSlide extends SlideBase {
  layout: "split";
  panels: [HeroPanel, HeroPanel];
}

export type HeroSlide = CenteredSlide | CaptionSlide | SplitSlide;
