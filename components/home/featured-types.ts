/** The "Featured looks" section of the home page (WordPress > Home > Featured looks). */
export interface FeaturedSection {
  eyebrow: string;
  heading: string;
  /** The button beside the heading; null hides it. */
  button: { label: string; href: string } | null;
}

export interface FeaturedTile {
  image: string;
  alt: string;
  /** object-position crop, e.g. "50% 30%" */
  pos: string;
  eyebrow: string;
  title: string;
  /** Text of the button on the tile. */
  label: string;
  /** Where the tile goes; null makes it a plain picture. */
  href: string | null;
}
