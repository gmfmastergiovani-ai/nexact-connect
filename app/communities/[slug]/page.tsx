import { CommunityDetailPage } from "@/app/components/communities/CommunityDetailPage";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CommunityDetailPage slug={slug} />;
}

