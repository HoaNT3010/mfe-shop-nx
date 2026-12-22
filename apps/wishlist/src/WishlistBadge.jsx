import { Badge } from '@shop/ui';
import { useWishlist } from './store'

const WishlistBadge = () => {
  const items = useWishlist();

  return (
    <span data-testid="wishlist-badge">
      <Badge tone="count">{items.length}</Badge>
    </span>
  );
};

export default WishlistBadge;
