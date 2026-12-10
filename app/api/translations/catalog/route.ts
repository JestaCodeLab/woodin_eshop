import fr from "@/messages/fr.json";

/**
 * GET /api/translations/catalog: every piece of text in the shop with its built-in English and French, grouped by
 * page. The WordPress "Translations" screen reads this, so new text shows up there after a deploy with nothing to
 * upload. Public on purpose: it is the same wording visitors see.
 */
export function GET() {
  return Response.json({
    pages: Object.entries(fr).map(([title, strings]) => ({
      title,
      strings: Object.entries(strings).map(([en, french]) => ({ en, fr: french })),
    })),
  });
}
