import type { ReactNode } from "react";
import { Header } from "@/components/layout/Header";
import { Eyebrow } from "@/components/ui/Eyebrow";

export interface LegalSection {
  heading: string;
  /** Paragraphs and short lists, in order. */
  body: (string | { list: string[] } | { node: ReactNode })[];
}

const h2 = "m-0 mb-3 font-display text-[clamp(22px,2.6vw,28px)] font-normal leading-tight text-brown";
const p = "m-0 text-[17px] font-light leading-[1.75] text-body";

/** A plain, readable page for terms and policies: centred title, numbered-style sections, a short footnote. */
export function LegalPage({ eyebrow, title, intro, sections, note }: { eyebrow: string; title: string; intro?: string; sections: LegalSection[]; note?: string }) {
  return (
    <>
      <Header />
      <main>
        <article className="content-wrap mx-auto flex max-w-[900px] flex-col gap-10 py-14 md:py-20">
          <header className="flex flex-col items-center gap-4 text-center">
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="m-0 font-display text-[clamp(34px,5vw,56px)] font-normal leading-[1.05]">{title}</h1>
            {intro ? <p className={`${p} max-w-[680px]`}>{intro}</p> : null}
          </header>

          {sections.map((s, i) => (
            <section key={s.heading} aria-labelledby={`legal-${i}`}>
              <h2 id={`legal-${i}`} className={h2}>
                {s.heading}
              </h2>
              <div className="flex flex-col gap-4">
                {s.body.map((b, k) =>
                  typeof b === "string" ? (
                    <p key={k} className={p}>
                      {b}
                    </p>
                  ) : "list" in b ? (
                    <ul key={k} className={`${p} m-0 flex list-disc flex-col gap-2 pl-6`}>
                      {b.list.map((li) => (
                        <li key={li}>{li}</li>
                      ))}
                    </ul>
                  ) : (
                    <div key={k} className={p}>
                      {b.node}
                    </div>
                  ),
                )}
              </div>
            </section>
          ))}

          {note ? <p className="m-0 border-t border-line pt-6 text-sm font-light text-muted">{note}</p> : null}
        </article>
      </main>
    </>
  );
}
