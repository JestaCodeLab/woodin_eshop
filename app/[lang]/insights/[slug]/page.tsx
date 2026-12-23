import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostCard } from "@/components/insights/PostCard";
import { Header } from "@/components/layout/Header";
import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { LogoLoader } from "@/components/ui/LogoLoader";
import { DATE_LOCALE, OG_LOCALE, alternatesFor, localizeHref } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { formatPostDate, getMorePosts, getPost } from "@/lib/journal";
import { safely } from "@/lib/safely";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const { t, locale } = await getI18n();
  const post = await safely(() => getPost(slug, locale));
  if (!post) return { title: t("Story not found"), robots: { index: false } };

  const canonical = `/insights/${post.slug}`;
  const images = post.image ? [{ url: post.image.wide, width: post.image.width, height: post.image.height, alt: post.title }] : undefined;
  return {
    title: post.title,
    description: post.dek || undefined,
    alternates: alternatesFor(canonical, locale),
    openGraph: { type: "article", siteName: SITE_NAME, locale: OG_LOCALE[locale], title: `${post.title} · Woodin`, description: post.dek || undefined, url: localizeHref(canonical, locale), publishedTime: post.date, authors: [SITE_NAME], images },
    twitter: { card: "summary_large_image", title: `${post.title} · Woodin`, description: post.dek || undefined, images: images?.map((i) => i.url) },
  };
}

async function More({ slug }: { slug: string }) {
  const { t, locale } = await getI18n();
  const more = await safely(() => getMorePosts(slug, 3, locale));
  if (!more || more.length === 0) return null;
  return (
    <section className="content-wrap border-t border-line pb-20 pt-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h2 className="m-0 font-display text-[clamp(28px,3.6vw,40px)] font-normal leading-[1.1]">{t("More from Insights")}</h2>
        <Link href="/insights" className="label-caps text-ink underline underline-offset-[6px] hover:text-brown">
          {t("All stories")}
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {more.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </div>
    </section>
  );
}

async function ArticleContent({ params }: { params: Params }) {
  const { slug } = await params;
  const { t, locale } = await getI18n();
  const post = await getPost(slug, locale);
  if (!post) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          datePublished: post.date,
          description: post.dek || undefined,
          image: post.image ? [post.image.wide] : undefined,
          mainEntityOfPage: absoluteUrl(localizeHref(`/insights/${post.slug}`, locale)),
          author: { "@id": absoluteUrl("/#organization") },
          publisher: { "@id": absoluteUrl("/#organization") },
          inLanguage: "en-GH",
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: "Insights", item: absoluteUrl("/insights") },
            { "@type": "ListItem", position: 3, name: post.title, item: absoluteUrl(`/insights/${post.slug}`) },
          ],
        }}
      />
      <article>
        <header className="content-wrap mx-auto flex max-w-[1000px] flex-col items-center gap-5 pb-10 pt-12 text-center md:pt-[72px]">
          <Link href="/insights" className="label-caps text-muted no-underline hover:text-brown">
            ← {t("Insights")}
          </Link>
          <Eyebrow>{[post.topic, formatPostDate(post.date, DATE_LOCALE[locale]), t("{n} min read", { n: post.readMins })].filter(Boolean).join(" · ")}</Eyebrow>
          <h1 className="m-0 font-display text-[clamp(32px,5vw,56px)] font-normal leading-[1.08] text-brown">{post.title}</h1>
          {post.dek ? <p className="m-0 max-w-[780px] text-[19px] font-light leading-[1.7] text-body">{post.dek}</p> : null}
        </header>

        {post.image ? (
          <div className="content-wrap mx-auto max-w-[1200px]">
            <Image
              src={post.image.wide}
              alt={post.image.alt}
              width={post.image.width}
              height={post.image.height}
              sizes="(min-width: 1280px) 1200px, 100vw"
              priority
              className="h-auto max-h-[640px] w-full bg-sand object-cover"
              style={{ objectPosition: "50% 30%" }}
            />
          </div>
        ) : null}

        <div className="content-wrap mx-auto max-w-[980px] py-12 md:py-16">
          {/* post.html is rebuilt from an allowlist in lib/journal-html.ts; it never contains raw WordPress markup. */}
          <div className="journal-body" dangerouslySetInnerHTML={{ __html: post.html }} />
        </div>
      </article>

      <section className="bg-sand">
        <div className="content-wrap flex flex-wrap items-center justify-between gap-6 py-12">
          <p className="m-0 font-display text-[clamp(24px,3vw,34px)] leading-[1.1]">
            {t("Wear the story")} <span className="italic">{t("in Woodin")}</span>
          </p>
          <Button href="/shop" variant="outline-brown" className="px-[34px] py-[18px]">
            {t("Shop the collection")}
          </Button>
        </div>
      </section>

      <Suspense fallback={null}>
        <More slug={post.slug} />
      </Suspense>
    </>
  );
}

export default async function ArticlePage(props: { params: Params }) {
  const { t } = await getI18n();
  return (
    <>
      <Header />
      <main>
        <Suspense
          fallback={
            <div className="content-wrap">
              <LogoLoader label={t("Loading story")} className="min-h-[calc(100svh-190px)]" />
            </div>
          }
        >
          <ArticleContent params={props.params} />
        </Suspense>
      </main>
    </>
  );
}
