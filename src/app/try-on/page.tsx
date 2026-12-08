import type { Metadata } from "next";
import TryOnStudio from "@/components/TryOnStudioLazy";

export const metadata: Metadata = { title: "Thử kính ảo – FITTiFY" };

export default async function TryOnPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const { product } = await searchParams;
  return <TryOnStudio initialId={product} />;
}
