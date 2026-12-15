import { LogoLoader } from "@/components/ui/LogoLoader";

/** Shown while a route that needs request-time data is being prepared. */
export default function Loading() {
  return <LogoLoader label="Loading" className="min-h-[calc(100svh-190px)]" />;
}
