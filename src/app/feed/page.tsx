import { Feed } from "@/components/Feed";
import { feedPosts, wishlist } from "@/lib/sample-data";

export default function Page() {
  return <Feed posts={feedPosts} wishSlugs={wishlist.map((w) => w.slug)} />;
}
