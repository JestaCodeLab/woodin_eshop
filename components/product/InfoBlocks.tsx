import { getI18n } from "@/lib/i18n/server";

const ICON = "mt-0.5 shrink-0 text-brown";

/** Delivery / payment reassurance rows. `freeOver` (e.g. "GH₵ 1,500") adds the free-delivery offer; omit it to hide the offer. */
export async function InfoBlocks({ freeOver }: { freeOver?: string }) {
  const { t } = await getI18n();
  return (
    <ul className="m-0 flex list-none flex-col border border-line bg-white p-0 text-sm font-light leading-[1.55]">
      {freeOver ? (
        <li className="flex items-center gap-3.5 border-b border-line bg-gold-btn px-[18px] py-4 text-ink">
          <svg aria-hidden="true" className="shrink-0" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" />
            <circle cx="7" cy="18" r="1.6" fill="currentColor" />
            <circle cx="17" cy="18" r="1.6" fill="currentColor" />
          </svg>
          <span className="text-[15px] leading-[1.35]">
            <span className="block text-[13px] font-semibold uppercase tracking-[0.16em]">{t("Free delivery")}</span>
            <span className="font-medium">{t("on orders over {amount}", { amount: freeOver })}</span>
          </span>
        </li>
      ) : (
        <li className="flex gap-3.5 border-b border-line px-[18px] py-4">
          <svg aria-hidden="true" className={ICON} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" />
          </svg>
          <span>
            <span className="font-medium">{t("Delivery")}</span> — {t("fee shown at checkout.")}
          </span>
        </li>
      )}
      <li className="flex gap-3.5 px-[18px] py-4">
        <svg aria-hidden="true" className={ICON} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
          <rect x="6" y="2" width="12" height="20" rx="2" />
        </svg>
        <span>
          <span className="font-medium">{t("Pay your way")}</span> — {t("MTN MoMo, Telecel Cash, AT Money or card.")}
        </span>
      </li>
    </ul>
  );
}
