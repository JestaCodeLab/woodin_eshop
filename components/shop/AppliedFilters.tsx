import Link from "@/components/i18n/Link";
import { getI18n } from "@/lib/i18n/server";
import { translateLabel } from "@/lib/i18n/translate";
import { FABRIC_TYPE_LABELS, shopQuery, type ShopParams, type TypeFacet } from "@/lib/catalogue";

/** Removable chips for the active filters, plus "Clear all". */
export async function AppliedFilters({ params, types }: { params: ShopParams; types: TypeFacet[] }) {
  const { t } = await getI18n();
  const chips: { label: string; href: string }[] = [];
  const without = (patch: Partial<Record<keyof ShopParams, undefined>>) => `/shop${shopQuery(params, { ...patch, page: 1 })}`;

  if (params.type) chips.push({ label: translateLabel(t, types.find((x) => x.slug === params.type)?.label ?? params.type), href: without({ type: undefined }) });
  if (params.ft) chips.push({ label: t(FABRIC_TYPE_LABELS[params.ft] ?? params.ft), href: without({ ft: undefined }) });
  if (params.q) chips.push({ label: `“${params.q}”`, href: without({ q: undefined }) });
  if (params.min !== undefined) chips.push({ label: t("From GH₵ {amount}", { amount: params.min }), href: without({ min: undefined }) });
  if (params.max !== undefined) chips.push({ label: t("Up to GH₵ {amount}", { amount: params.max }), href: without({ max: undefined }) });
  if (params.stock) chips.push({ label: t("In stock"), href: without({ stock: undefined }) });

  if (chips.length === 0) return <div className="min-h-11" aria-hidden="true" />;

  const clearAll = `/shop${shopQuery({ ...params, type: undefined, ft: undefined, q: undefined, min: undefined, max: undefined, stock: undefined, page: 1 })}`;
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-2">
      {chips.map((c) => (
        <Link key={c.label} href={c.href} aria-label={t("Remove filter {name}", { name: c.label })} className="flex h-10 items-center border border-brown bg-white px-3.5 text-[15px] text-brown no-underline">
          {c.label} <span aria-hidden="true" className="ml-2">✕</span>
        </Link>
      ))}
      <Link href={clearAll} className="flex h-11 items-center px-2 text-[15px] text-ink underline">
        {t("Clear all")}
      </Link>
    </div>
  );
}
