import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { IMG } from "@/lib/images";
import { shopHref } from "@/lib/links";

export const metadata: Metadata = {
  title: "About Woodin",
  description: "Woodin is the fashion breath of Africa: over 35 years of prints, ready-to-wear and accessories that celebrate African culture, sold in 22 stores across the continent.",
  alternates: { canonical: "/about" },
};

const body = "m-0 text-[16px] font-light leading-[1.8] text-body";
const h2 = "m-0 font-display text-[clamp(30px,3.6vw,44px)] font-normal leading-[1.05] text-brown";

/** An image in a fixed shape, filled edge to edge. */
function Photo({ src, alt, pos = "50% 30%", className = "" }: { src: string; alt: string; pos?: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-sand ${className}`}>
      <CoverImage src={src} alt={alt} pos={pos} sizes="(min-width: 1024px) 50vw, 100vw" />
    </div>
  );
}

export default function AboutPage() {
  return (
    <>
      <Header />
      <main>
        {/* Opening */}
        <section className="content-wrap grid gap-8 pb-10 pt-12 md:grid-cols-2 md:gap-14 md:pb-14 md:pt-20">
          <div className="flex flex-col gap-4">
            <Eyebrow>We are Woodin</Eyebrow>
            <h1 className="m-0 font-display text-[clamp(44px,6.5vw,84px)] font-normal leading-[0.98] text-brown">
              the fashion
              <br />
              breath of Africa
            </h1>
            <p className={`${body} max-w-[420px]`}>Over 35 years ago Woodin began its fashion bid by introducing fabrics inspired by African arts and culture.</p>
          </div>
          <p className={`${body} self-end`}>
            These modern interpretations have been adopted by Africans and other fashion consumers for many years. Woodin continues to be relevant to generations by constantly inspiring fashion
            styles as well as being the fashion voice for Africans. Woodin is the first African brand to start mainstream fashion and retail across various African countries, and has contributed to
            the contemporary African fashion scene and the ready-to-wear evolution in Africa.
          </p>
        </section>

        <section className="content-wrap grid gap-3 pb-16 md:grid-cols-[1fr_0.34fr] md:gap-4 md:pb-24" aria-label="Woodin campaign">
          <Photo src={IMG.exclusiveLongDresses} alt="Three models in long Woodin print dresses and a printed shirt" pos="50% 35%" className="aspect-[16/9] md:aspect-[2/1]" />
          <Photo src={IMG.exclusiveCouple} alt="Two models in Woodin prints walking together" pos="50% 25%" className="hidden aspect-[3/4] md:block md:aspect-auto" />
        </section>

        {/* Our story */}
        <section className="content-wrap mx-auto flex max-w-[940px] flex-col items-center gap-6 pb-16 text-center md:pb-24">
          <Eyebrow>Our story</Eyebrow>
          <h2 className={h2}>
            the true definition of
            <br />
            African fashion
          </h2>
          <span aria-hidden="true" className="block h-[2px] w-14 bg-gold" />
          <div className="flex flex-col gap-5 text-left">
            <p className={body}>
              We are Woodin, the true definition of African fashion. Our goal is to have African fabrics with modern designs, tailored to suit people from all walks of life. Our designs are a bold
              reflection of the contemporary African identity, and our symbolism places the continent in the eyes of the globe. This has been the vision of Woodin: designing Africa and representing
              it through fashion. As a brand, we focus on translating our heritage, symbols, art, colour, energy, sound, language and the textures of Africa, combined with a global appeal, into
              alluring works of art. With our exquisite fabrics, ready-to-wear clothing and fashionable accessories, we take pride in leading the ever-evolving landscape of African fashion.
            </p>
            <p className={body}>
              Woodin is refreshingly uncompromising when projecting the African identity, always bringing a new wave of fashion that screams &ldquo;Africa&rdquo; to the world. We are
              Afrocentric, inspired by African culture, and made for Africa and beyond. We seek to unleash the pride that lies within you. It is a feeling. It is in the rhythm that makes your
              heart thrill. Patterns that connect you to the roots of African originality and ingenuity.
            </p>
            <p className={body}>
              A statement that speaks without words. It is a way of life. A beautiful expression of culture through fashion. It is a tribe. It is a movement. The Woodin Nation, we call it, where
              all belong as ambassadors of African fashion.
            </p>
            <p className={body}>We inspire the world. We are Woodin, Le Créateur.</p>
          </div>
        </section>

        {/* A truly African brand */}
        <section className="content-wrap pb-12 md:pb-16">
          <div className="grid border border-line bg-white md:grid-cols-2">
            <div className="flex flex-col justify-center gap-5 p-7 md:p-12">
              <h2 className="m-0 font-display text-[clamp(26px,2.8vw,34px)] font-normal leading-tight text-brown">A truly African brand</h2>
              <p className={body}>
                Woodin, born and raised in Africa, vibrates with the cultural diversity of its continent. We are loved by our consumers for our contemporary designs, which are crafted in tandem
                with their symbols and drawings. Whilst inspired by Western influences and contemporaries, our textiles and fashion fully embrace African culture and translate it into a modern
                style.
              </p>
              <p className={body}>
                As a brand we focus on all things that unite Africa: the heritage and cultural identity of the African lifestyle. These ingredients form the basis of our design expression, which
                inspires our consumers across Africa and the world. Our designs exhibit bold and exotic colours to reflect the latest fashion inspiration. We capture the smell of calabash, the heat
                of the sun, the rustling of the jungle and the vibe of the urban jungle that are our bustling cities today. No brand expresses Africa the way we do. We are wholly African. Africa is
                in us, and we bring out Africa in style.
              </p>
            </div>
            <Photo src={IMG.exclusiveSolo} alt="A model in a printed shirt and trousers, striking a pose" pos="50% 30%" className="min-h-[360px] md:min-h-[520px]" />
          </div>
        </section>

        {/* Retail is our poster */}
        <section className="bg-[#c99f5b] py-12 text-ink md:py-16">
          <div className="content-wrap grid items-center gap-8 md:grid-cols-2 md:gap-14">
            <Photo src={IMG.exclusiveTrio} alt="Three models in Woodin prints against an orange studio backdrop" pos="50% 40%" className="aspect-[16/10]" />
            <div className="flex flex-col gap-5">
              <h2 className="m-0 font-display text-[clamp(26px,2.8vw,34px)] font-normal leading-tight text-brown">Retail is our poster</h2>
              <p className="m-0 text-[16px] font-light leading-[1.8] text-ink">
                Woodin is a market leader in African fashion retail, with 22 stores across the continent. We believe our stores are much more than just shops. They are inspiring spaces designed to
                create a positive ambiance for all who enter them. Woodin stores offer much more than shopping: this is shopping in comfort, with professional advice and fashion inspiration. The
                Woodin retail experience merges a modern retail experience with an open-market buzz and an upbeat vibe.
              </p>
              <p className="m-0 text-[16px] font-light leading-[1.8] text-ink">
                Our retail concept is inspired not only by our own identity but by that of our consumers and followers. Our stores and fashion ranges reflect African confidence and versatility in a
                creative, young-spirited atmosphere. They act as a mirror of Africa today: vibrant, creative, diverse and versatile. And just as Africa is the number one emerging market, Woodin is
                the number one Pan-African fashion retailer.
              </p>
              <div>
                <Button href="/stores" variant="outline-brown">
                  Find a store
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Contemporary African fashion */}
        <section className="content-wrap py-12 md:py-16">
          <div className="grid border border-line bg-white md:grid-cols-2">
            <div className="flex flex-col justify-center gap-5 p-7 md:p-12">
              <h2 className="m-0 font-display text-[clamp(26px,2.8vw,34px)] font-normal leading-tight text-brown">Contemporary African fashion</h2>
              <p className={body}>
                Woodin is the first African brand offering a contemporary fashion range. Our limited-edition fabrics, ready-to-wear outfits and fashionable accessories, which are constantly evolving,
                have become part of the new African fashion identity. Woodin turns beautiful African prints into accessible, easy-going garments that appeal to consumers.
              </p>
              <p className={body}>
                We take pride in spearheading the ready-to-wear evolution that embraces African fabric and translates it into fashion statements. We lead by staying ahead of the trends and bringing
                inspiration to our Afrocentric consumers. Through continuous innovation in new fabric designs and creative interpretations of the latest trends, we surprise our consumers with unique
                fashion statements that make them feel unique. African fashion that is affordable, on trend and accessible. African fashion that is inspiring the world at large.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button href={shopHref("fabrics")}>Shop fabrics</Button>
                <Button href="/shop" variant="outline-brown">
                  Shop all
                </Button>
              </div>
            </div>
            <Photo src={IMG.exclusivePair} alt="Two models in printed Woodin outfits" pos="62% 40%" className="min-h-[360px] md:min-h-[520px]" />
          </div>
        </section>
      </main>
    </>
  );
}
