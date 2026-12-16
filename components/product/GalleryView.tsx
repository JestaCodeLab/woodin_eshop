"use client";

import { useI18n } from "@/components/i18n/I18nProvider";
import { useCallback, useEffect, useRef, useState } from "react";
import { CoverImage } from "@/components/ui/CoverImage";
import { SafeImage } from "@/components/ui/SafeImage";
import { CloseIcon } from "@/components/ui/icons";

export interface GallerySlide {
  src: string;
  alt: string;
}

export interface GalleryTile extends GallerySlide {
  /** Which slide the viewer opens on. */
  slide: number;
  pos: string;
  zoom?: number;
}

const arrow = "absolute top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center border-0 bg-ivory/90 text-brown hover:bg-white";

/** One large picture and three small ones; each opens the viewer (a native modal dialog: Esc closes, focus stays inside). */
export function GalleryView({ main, thumbs, slides, title }: { main: GalleryTile; thumbs: GalleryTile[]; slides: GallerySlide[]; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const many = slides.length > 1;

  const show = (i: number) => {
    setIndex(i);
    setOpen(true);
  };
  const step = useCallback((d: number) => setIndex((i) => (i + d + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open || !many) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, many, step]);

  const tile = (tl: GalleryTile, big: boolean, key: string) => (
    <button
      key={key}
      type="button"
      onClick={() => show(tl.slide)}
      aria-label={t("View {name} larger", { name: tl.alt || title })}
      className={`relative block w-full cursor-zoom-in overflow-hidden border-0 bg-sand p-0 ${big ? "aspect-[4/5]" : "aspect-square"}`}
    >
      <CoverImage src={tl.src} alt={tl.alt} pos={tl.pos} zoom={tl.zoom} sizes={big ? "(min-width: 1024px) 55vw, 100vw" : "(min-width: 1024px) 18vw, 33vw"} priority={big} />
    </button>
  );

  const current = slides[index];

  return (
    <>
      <div className="grid grid-cols-3 gap-2.5">
        <div className="col-span-3">{tile(main, true, "main")}</div>
        {thumbs.map((t, i) => tile(t, false, `t${i}`))}
      </div>

      <dialog
        ref={dialog}
        aria-label={t("{title} photos", { title })}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === dialog.current) setOpen(false); // the dimmed area around the photo
        }}
        className="m-auto h-[min(94dvh,1100px)] w-[min(96vw,1000px)] overflow-hidden border-0 bg-ivory p-0 text-ink backdrop:bg-ink/80"
      >
        {open && current ? (
          <div className="relative h-full w-full">
            <SafeImage key={current.src} src={current.src} alt={current.alt} fill sizes="100vw" className="object-contain" priority />
            <button type="button" onClick={() => setOpen(false)} aria-label={t("Close")} className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center border-0 bg-ivory/90 text-brown hover:bg-white">
              <CloseIcon size={18} />
            </button>
            {many ? (
              <>
                <button type="button" onClick={() => step(-1)} aria-label={t("Previous photo")} className={`${arrow} left-3`}>
                  ‹
                </button>
                <button type="button" onClick={() => step(1)} aria-label={t("Next photo")} className={`${arrow} right-3`}>
                  ›
                </button>
                <span role="status" className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-ivory/90 px-3 py-1 text-[13px]">
                  {index + 1} / {slides.length}
                </span>
              </>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
