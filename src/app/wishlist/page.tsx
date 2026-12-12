import { WishlistListe } from "@/components/WishlistListe";
import { getWishlist } from "@/lib/data";

export default async function Page() {
  return <WishlistListe items={await getWishlist()} />;
}
