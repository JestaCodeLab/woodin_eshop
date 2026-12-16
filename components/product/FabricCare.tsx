import { getI18n } from "@/lib/i18n/server";

/** Wash and iron instructions for Woodin prints (from the Woodin wash-care card), set out as Do / Don't / Ironing. */

const Tick = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[#2f7d4f]">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
const Cross = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="shrink-0 text-[#b3402c]">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

const DO = ["Wash gently", "Rinse with water", "Drip dry or tumble dry"];
const DONT = ["Use bleach", "Wring or squeeze"];

const label = "label-caps m-0 mb-2.5 text-[11px] tracking-[0.18em] text-brown";

function List({ items, icon }: { items: string[]; icon: React.ReactNode }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-2.5">
          {icon}
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export async function FabricCare() {
  const { t } = await getI18n();
  return (
    <div className="flex flex-col gap-5 text-[14px] leading-snug">
      <div className="grid gap-5 sm:grid-cols-2">
        <section aria-labelledby="care-do">
          <h4 id="care-do" className={label}>{t("Do")}</h4>
          <List items={DO.map((x) => t(x))} icon={<Tick />} />
        </section>
        <section aria-labelledby="care-dont">
          <h4 id="care-dont" className={label}>{t("Do not")}</h4>
          <List items={DONT.map((x) => t(x))} icon={<Cross />} />
        </section>
      </div>

      <section aria-labelledby="care-iron" className="border-t border-line pt-4">
        <h4 id="care-iron" className={label}>{t("Ironing")}</h4>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5">
          <dt className="font-medium">{t("Non-metallic")}</dt>
          <dd className="m-0">{t("Steam ironing is fine.")}</dd>
          <dt className="font-medium">{t("Metallic")}</dt>
          <dd className="m-0">{t("Iron on the reverse side. No steam.")}</dd>
        </dl>
      </section>
    </div>
  );
}
