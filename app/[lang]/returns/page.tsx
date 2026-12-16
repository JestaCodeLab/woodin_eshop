import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Eyebrow } from "@/components/ui/Eyebrow";

export const metadata: Metadata = {
  title: "Returns policy",
  description: "How returns and exchanges work at Woodin: 30 days to exchange, what counts as a manufacturing defect, and what we replace.",
  alternates: { canonical: "/returns" },
};

const DEFECTS = ["Discoloration", "Holes or cuts in the fabric", "Weak fabric", "Bleeding", "Colour off-shade"];

const REPLACEMENTS = [
  { returned: "Ready-to-wear shirt or dress", replacement: "Ready-to-wear shirt or dress" },
  { returned: "Fabric (not sewn)", replacement: "The same quantity returned" },
  { returned: "Fabric (sewn)", replacement: "Double the yardage returned, to make up the cost of sewing" },
];

const h2 = "m-0 mb-4 font-display text-[clamp(26px,3vw,34px)] font-normal leading-tight";
const p = "m-0 text-[17px] font-light leading-[1.75] text-body";

export default function ReturnsPage() {
  return (
    <>
      <Header />
      <main>
        <article className="content-wrap mx-auto flex max-w-[980px] flex-col gap-10 py-14 md:py-20">
          <header className="flex flex-col items-center gap-4 text-center">
            <Eyebrow>Help</Eyebrow>
            <h1 className="m-0 font-display text-[clamp(38px,5.5vw,60px)] font-normal leading-none">Returns policy</h1>
            <p className={p}>Customer returns for retail purchases.</p>
          </header>

          <section aria-labelledby="returns-30">
            <h2 id="returns-30" className={h2}>Returns and exchanges</h2>
            <p className={p}>
              Goods you buy can be returned within <strong className="font-medium">30 days of purchase</strong> for an item of the same value.
              Bring the item with a copy of your receipt.
            </p>
            <p className={`${p} mt-4`}>
              There is <strong className="font-medium">no cash refund</strong>. You can exchange the item for one of equivalent value within
              30 days of purchase.
            </p>
          </section>

          <section aria-labelledby="returns-replace">
            <h2 id="returns-replace" className={h2}>Full replacement</h2>
            <p className={p}>We replace a product in full when both of these apply:</p>
            <ul className={`${p} mt-4 flex list-disc flex-col gap-2 pl-6`}>
              <li>
                It has a serious manufacturing defect, such as:
                <ul className="mt-2 flex list-[circle] flex-col gap-1 pl-6">
                  {DEFECTS.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </li>
              <li>It is still in its original state, with labels or stickers attached (if they are not sewn into the garment).</li>
            </ul>
          </section>

          <section aria-labelledby="returns-table">
            <h2 id="returns-table" className={h2}>What you get in exchange</h2>
            <div className="overflow-x-auto border border-line">
              <table className="w-full min-w-[420px] border-collapse text-left text-[16px]">
                <thead className="bg-sand">
                  <tr>
                    <th scope="col" className="label-caps px-4 py-3 font-medium tracking-[0.14em]">Item returned</th>
                    <th scope="col" className="label-caps px-4 py-3 font-medium tracking-[0.14em]">Replacement</th>
                  </tr>
                </thead>
                <tbody>
                  {REPLACEMENTS.map((r) => (
                    <tr key={r.returned} className="border-t border-line align-top font-light">
                      <th scope="row" className="px-4 py-3.5 font-normal">{r.returned}</th>
                      <td className="px-4 py-3.5">{r.replacement}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="returns-other">
            <h2 id="returns-other" className={h2}>Other defects</h2>
            <p className={p}>
              Defects caused by how an item was used or kept do not qualify for a replacement. Examples are exposure to chemicals or
              detergents, storage conditions and auxiliary products. We still investigate these, and we decide based on what we find.
            </p>
            <p className={`${p} mt-4`}>A replacement is made only after checks and approval from our Quality department.</p>
          </section>

          <p className="m-0 border-t border-line pt-6 text-sm font-light text-muted">
            This policy is subject to change based on macroeconomic or business conditions.
          </p>
        </article>
      </main>
    </>
  );
}
