/** The editable fabrics section of the home page (WordPress > Home > Fabrics). */
export interface FabricsContent {
  eyebrow: string;
  heading: string;
  /** Part of the heading shown in gold italics, if any. */
  highlight: string;
  text: string;
  button: { label: string; href: string };
}

export interface FabricTile {
  image: string;
  alt: string;
  eyebrow: string;
  title: string;
  /** Text of the button on the tile. */
  label: string;
  /** Where the tile goes; null makes it a plain picture. */
  href: string | null;
}
