import { notFound } from "next/navigation";
import { Suspense } from "react";

/** Any address that matches no page shows the translated "not found" page (app/[lang]/not-found.tsx). */
function Missing(): never {
  notFound();
}

export default function CatchAll() {
  return (
    <Suspense fallback={null}>
      <Missing />
    </Suspense>
  );
}
