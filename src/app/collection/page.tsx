import type { Metadata } from "next";
import { CollectionClient } from "./CollectionClient";

export const metadata: Metadata = { title: "Bộ sưu tập – FITTiFY" };

export default async function Collection({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  return <CollectionClient initialType={type} />;
}
