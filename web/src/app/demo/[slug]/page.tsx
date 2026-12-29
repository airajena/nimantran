import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { designBySlug, designs } from "@/content/designs";
import { Demo } from "@/features/invitation/demo";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => designs.map((d) => ({ slug: d.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const d = designBySlug((await params).slug); return { title: `${d?.name}, a sample invitation`, robots: { index: false } }; }
export default async function Page({ params }: Props) { const design = designBySlug((await params).slug); if (!design) notFound(); return <Demo design={design} />; }
