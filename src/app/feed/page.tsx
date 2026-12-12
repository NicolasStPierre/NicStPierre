import { Feed } from "@/components/Feed";
import { getFeed } from "@/lib/data";

export default async function Page() {
  const { posts, wishFilmIds } = await getFeed();
  return <Feed posts={posts} wishFilmIds={wishFilmIds} />;
}
