import Link from "@/components/i18n/Link";
import { getI18n } from "@/lib/i18n/server";
import type { Topic } from "@/lib/journal";

/** "All" plus one tab per topic that has posts. Link based, so it works without JS and is indexable. */
export async function TopicTabs({ topics, active }: { topics: Topic[]; active: string | null }) {
  const { t } = await getI18n();
  const tabs = [{ slug: null as string | null, name: t("All") }, ...topics.map((topic) => ({ slug: topic.slug as string | null, name: topic.name }))];
  return (
    <nav aria-label={t("Topics")} className="content-wrap">
      {/* Scrolls sideways on narrow screens rather than wrapping into rows. */}
      <ul className="m-0 flex list-none gap-7 overflow-x-auto border-y border-line p-0">
        {tabs.map((tab) => {
          const on = tab.slug === active;
          return (
            <li key={tab.slug ?? "all"} className="shrink-0">
              <Link
                href={tab.slug ? `/insights?topic=${tab.slug}` : "/insights"}
                aria-current={on ? "page" : undefined}
                className={`label-caps flex h-14 items-center border-b tracking-[0.18em] no-underline ${on ? "border-brown text-brown" : "border-transparent text-ink hover:text-brown"}`}
              >
                {tab.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
