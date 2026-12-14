import { WishlistListe } from "@/components/WishlistListe";
import { getSuggestionsAchat, getWishlist } from "@/lib/data";

export default async function Page() {
  const [items, achats] = await Promise.all([getWishlist(), getSuggestionsAchat()]);
  return <WishlistListe items={items} achats={achats} />;
}
