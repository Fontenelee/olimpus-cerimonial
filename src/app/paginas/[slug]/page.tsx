import { content } from "@/content/site";
import { ContentPage, pageMetadata } from "@/components/ContentPage";
export function generateStaticParams() {
  return content.pages
    .filter((p) => p.published)
    .map((p) => ({ slug: p.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return pageMetadata((await params).slug);
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <ContentPage slug={(await params).slug} />;
}
