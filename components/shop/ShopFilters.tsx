import Link from "@/components/i18n/Link";
import { SORTS, shopQuery, type FabricTypeFacet, type ShopParams, type TypeFacet } from "@/lib/catalogue";
import { getI18n } from "@/lib/i18n/server";
import { localizeHref } from "@/lib/i18n/config";
import { translateLabel } from "@/lib/i18n/translate";
import { SHOP_SECTIONS } from "@/lib/links";
import type { MenuKey } from "@/lib/shop-menu";

interface Props {
  params: ShopParams;
  types: TypeFacet[];
  fabricTypes: FabricTypeFacet[];
  /** Product counts per section from the WooCommerce category tree. */
  sectionCounts: Record<string, number>;
  allCount: number;
  /** Sections staff hid in WordPress (Shop menu). */
  hidden?: MenuKey[];
  /** Unique prefix so the filter panel can be rendered twice (desktop + mobile) without duplicate ids. */
  idPrefix: string;
}

const heading = "label-caps tracking-[0.2em]";
const block = "flex flex-col gap-2.5 border-b border-line py-5";

/** Filter panel: plain links and a GET form, so it works without JavaScript. */
export async function ShopFilters({ params, types, fabricTypes, sectionCounts, allCount, idPrefix, hidden = [] }: Props) {
  const { t, locale } = await getI18n();
  const link = (active: boolean) =>
    `flex min-h-8 items-center justify-between gap-3 text-[17px] no-underline ${active ? "font-medium text-brown" : "font-light text-ink"}`;

  return (
    <div className="flex flex-col border-t border-line">
      <div className={block}>
        <span id={`${idPrefix}-sec`} className={heading}>
          {t("Shop")}
        </span>
        <ul aria-labelledby={`${idPrefix}-sec`} className="m-0 flex list-none flex-col p-0">
          <li>
            <Link href="/shop" aria-current={!params.cat ? "true" : undefined} className={link(!params.cat)}>
              {t("All")} <span className="text-[13px] text-muted">{allCount}</span>
            </Link>
          </li>
          {SHOP_SECTIONS.filter((s) => !hidden.includes(s.key)).map((s) => (
            <li key={s.key}>
              <Link
                href={`/shop${shopQuery({ ...params, cat: s.key }, { type: undefined, ft: undefined, page: 1 })}`}
                aria-current={params.cat === s.key ? "true" : undefined}
                className={link(params.cat === s.key)}
              >
                {t(s.label)} <span className="text-[13px] text-muted">{sectionCounts[s.wcSlug] ?? ""}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {types.length > 1 ? (
        <div className={block}>
          <span id={`${idPrefix}-type`} className={heading}>
            {t(params.cat === "fabrics" ? "Collections" : "Type")}
          </span>
          <ul aria-labelledby={`${idPrefix}-type`} className="m-0 flex max-h-72 list-none flex-col overflow-y-auto p-0">
            {types.map((type) => {
              const active = params.type === type.slug;
              return (
                <li key={type.slug}>
                  <Link
                    href={`/shop${shopQuery(params, { type: active ? undefined : type.slug, page: 1 })}`}
                    aria-current={active ? "true" : undefined}
                    className={link(active)}
                  >
                    {translateLabel(t, type.label)} <span className="text-[13px] text-muted">{type.count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {params.cat === "fabrics" ? (
        <div className={block}>
          <span id={`${idPrefix}-fabric-type`} className={heading}>
            {t("Types")}
          </span>
          <ul aria-labelledby={`${idPrefix}-fabric-type`} className="m-0 flex list-none flex-col p-0">
            {fabricTypes.map((f) => {
              const active = params.ft === f.key;
              return (
                <li key={f.key}>
                  {f.count === 0 && !active ? (
                    // Nothing in this type yet: shown, but not a dead link.
                    <span className="flex min-h-8 items-center justify-between gap-3 text-[17px] font-light text-muted">
                      {t(f.label)} <span className="text-[13px]">0</span>
                    </span>
                  ) : (
                    <Link
                      href={`/shop${shopQuery(params, { ft: active ? undefined : f.key, page: 1 })}`}
                      aria-current={active ? "true" : undefined}
                      className={link(active)}
                    >
                      {t(f.label)} <span className="text-[13px] text-muted">{f.count}</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <form action={localizeHref("/shop", locale)} method="get" className="flex flex-col">
        {params.cat ? <input type="hidden" name="cat" value={params.cat} /> : null}
        {params.type ? <input type="hidden" name="type" value={params.type} /> : null}
        {params.ft ? <input type="hidden" name="ft" value={params.ft} /> : null}
        {params.sort !== "featured" ? <input type="hidden" name="sort" value={params.sort} /> : null}

        <div className={block}>
          <label htmlFor={`${idPrefix}-search`} className={heading}>
            {t("Search")}
          </label>
          <input
            id={`${idPrefix}-search`}
            type="search"
            name="q"
            defaultValue={params.q ?? ""}
            placeholder={t("Name or code")}
            className="h-11 border border-line-strong bg-white px-2.5 text-[15px]"
          />
        </div>

        <fieldset className={`${block} m-0 min-w-0 p-0 pb-5 pt-5`}>
          <legend className={`${heading} mb-2.5 p-0`}>{t("Price (GH₵)")}</legend>
          <div className="flex items-center gap-2">
            <label htmlFor={`${idPrefix}-min`} className="sr-only">
              {t("Minimum price")}
            </label>
            <input id={`${idPrefix}-min`} type="number" name="min" min={0} inputMode="numeric" defaultValue={params.min ?? ""} placeholder={t("Min")} className="h-11 w-full min-w-0 border border-line-strong bg-white px-2.5 text-[15px]" />
            <span aria-hidden="true">–</span>
            <label htmlFor={`${idPrefix}-max`} className="sr-only">
              {t("Maximum price")}
            </label>
            <input id={`${idPrefix}-max`} type="number" name="max" min={0} inputMode="numeric" defaultValue={params.max ?? ""} placeholder={t("Max")} className="h-11 w-full min-w-0 border border-line-strong bg-white px-2.5 text-[15px]" />
          </div>
        </fieldset>

        <div className={block}>
          <span className={heading}>{t("Availability")}</span>
          <label className="flex min-h-8 items-center gap-3 text-[17px] font-light">
            <input type="checkbox" name="stock" value="1" defaultChecked={params.stock === "1"} className="h-[18px] w-[18px] accent-brown" />
            {t("In stock online")}
          </label>
        </div>

        <button type="submit" className="label-caps mt-5 h-12 bg-gold-btn font-semibold tracking-[0.18em] text-ink transition hover:brightness-105 hover:saturate-150">
          {t("Apply filters")}
        </button>
      </form>
    </div>
  );
}

export { SORTS };
