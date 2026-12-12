import { WishlistListe } from "@/components/WishlistListe";
import { wishlist } from "@/lib/sample-data";

export default function Page() {
  return <WishlistListe items={wishlist} />;
}
