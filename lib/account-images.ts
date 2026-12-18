import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { fetchWoodinRoute, isStoreUpload, lighterCopy, wpImage } from "./wp-image";

/**
 * The photos beside the sign-in and register forms, chosen in WordPress under Shop > Sign in & register
 * (wordpress/woodin-account-images.php) and read from /wp-json/woodin/v1/account-images. A page without one keeps the standard photo.
 */

export interface AuthPhoto {
  src: string;
  alt: string;
  /** object-position crop, e.g. "50% 35%" */
  pos: string;
}

const photo = z.object({ image: wpImage, focus: z.string().regex(/^\d{1,3}% \d{1,3}%$/).catch("50% 35%") }).nullable().catch(null);
const schema = z.object({ signIn: photo, register: photo });

async function fetchRaw(): Promise<unknown | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("account-images");
  return fetchWoodinRoute("account-images");
}

/**
 * The photo panel is about 720 x 800 px on a desktop screen. WordPress keeps resized copies of every upload, so use the lightest one
 * that still fills the panel instead of the full-size original (cached with the photo list).
 */
async function panelCopy(url: string): Promise<string> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("account-images");
  return lighterCopy(url, 760, 800);
}

export async function getAuthPhotos(): Promise<{ signIn: AuthPhoto | null; register: AuthPhoto | null }> {
  const parsed = schema.safeParse(await fetchRaw());
  if (!parsed.success) return { signIn: null, register: null };
  const pick = async (p: z.infer<typeof photo>): Promise<AuthPhoto | null> => (p && isStoreUpload(p.image.url) ? { src: await panelCopy(p.image.url), alt: p.image.alt, pos: p.focus } : null);
  const [signIn, register] = await Promise.all([pick(parsed.data.signIn), pick(parsed.data.register)]);
  return { signIn, register };
}
