import type { Metadata } from "next";
import { Suspense } from "react";
import { FeaturedPost } from "@/components/insights/FeaturedPost";
import { PostCard } from "@/components/insights/PostCard";
import { TopicTabs } from "@/components/insights/TopicTabs";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { LogoLoader } from "@/components/ui/LogoLoader";
import { Pagination } from "@/components/ui/Pagination";
import { OG_LOCALE, alternatesFor } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { redirect } from "next/navigation";
import { getPosts, getTopics } from "@/lib/journal";
import { getHiddenMenu } from "@/lib/shop-menu";
import { safely } from "@/lib/safely";
import { SITE_NAME } from "@/lib/site";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const parse = (sp: Record<string, string | string[] | undefined>) => ({
  topic: one(sp.topic)?.trim() || undefined,
  page: Math.max(1, Math.floor(Number(one(sp.page))) || 1),
});
const hrefFor = (topic: string | undefined, page: number) => {
  const qs = new URLSearchParams();
  if (topic) qs.set("topic", topic);
  if (page > 1) qs.set("page", String(page));
  const s = qs.toString();
  return s ? `/insights?${s}` : "/insights";
};

const DESCRIPTION = "Collections, culture and style notes from the Woodin studio, plus news from our stores.";

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { topic, page } = parse(await searchParams);
  const { t, locale } = await getI18n();
  const alternates = alternatesFor(hrefFor(topic, page), locale);
  return {
    title: page > 1 ? t("{title} (page {page})", { title: t("Insights"), page }) : t("Insights"),
    description: t(DESCRIPTION),
    alternates,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      title: `${t("Insights")} · Woodin`,
      description: t(DESCRIPTION),
      url: alternates.canonical,
      images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: t("Woodin: prints, ready-to-wear and fabrics") }],
    },
  };
}

async function InsightsContent({ searchParams }: { searchParams: SearchParams }) {
  if ((await getHiddenMenu()).includes("insights")) redirect("/");
  const { topic, page } = parse(await searchParams);
  const { t, locale } = await getI18n();
  const [topics, data] = await Promise.all([safely(() => getTopics(locale)), safely(() => getPosts({ topic, page, locale }))]);

  return (
    <>
      <section className="content-wrap flex flex-wrap items-end justify-between gap-6 pb-8 pt-12 md:pt-[72px]">
        <div className="flex flex-col gap-3.5">
          <Eyebrow className="tracking-[0.28em]">{t("The Woodin journal")}</Eyebrow>
          <h1 className="m-0 font-display text-[clamp(44px,7vw,72px)] font-normal leading-[0.92] text-brown">{t("Insights")}</h1>
        </div>
        <p className="m-0 max-w-[420px] text-[19px] font-light leading-[1.7] text-body">{t(DESCRIPTION)}</p>
      </section>

      {topics && topics.length > 1 ? <TopicTabs topics={topics} active={topic ?? null} /> : null}

      {!data ? (
        <p className="content-wrap py-20 text-center text-body">{t("The journal is unavailable right now. Please try again in a moment.")}</p>
      ) : data.items.length === 0 && !data.featured ? (
        <div className="content-wrap flex flex-col items-center gap-5 py-20 text-center">
          <p className="m-0 text-body">{t("No stories here yet.")}</p>
          <Button href="/insights" variant="outline-brown" className="px-[30px] py-[17px]">
            {t("All stories")}
          </Button>
        </div>
      ) : (
        <>
          {data.featured ? (
            <section className="content-wrap pb-14 pt-10 md:pt-12">
              <FeaturedPost post={data.featured} />
            </section>
          ) : (
            <div className="pt-10 md:pt-12" />
          )}

          {data.items.length > 0 ? (
            <section className="content-wrap pb-16 md:pb-20">
              <div className="grid grid-cols-1 gap-x-7 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                {data.items.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
              <Pagination page={data.page} totalPages={data.totalPages} hrefFor={(n) => hrefFor(topic, n)} />
            </section>
          ) : null}
        </>
      )}

      <section className="bg-sand">
        <div className="content-wrap flex flex-wrap items-center justify-between gap-6 py-14 md:py-16">
          <div className="flex flex-col gap-2">
            <Eyebrow>{t("Shop the collection")}</Eyebrow>
            <p className="m-0 font-display text-[clamp(26px,3.4vw,38px)] leading-[1.1]">
              {t("From the studio")} <span className="italic">{t("to your wardrobe")}</span>
            </p>
          </div>
          <Button href="/shop" variant="outline-brown" className="px-[34px] py-[18px]">
            {t("Start shopping")}
          </Button>
        </div>
      </section>
    </>
  );
}

export default async function InsightsPage(props: { searchParams: SearchParams }) {
  const { t } = await getI18n();
  return (
    <>
      <Header />
      <main>
        <Suspense
          fallback={
            <div className="content-wrap">
              <LogoLoader label={t("Loading stories")} className="min-h-[calc(100svh-190px)]" />
            </div>
          }
        >
          <InsightsContent searchParams={props.searchParams} />
        </Suspense>
      </main>
    </>
  );
}
