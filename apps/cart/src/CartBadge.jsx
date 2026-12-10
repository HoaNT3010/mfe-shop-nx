import { Badge } from '@shop/ui';
import { useCart } from './store';

// Rendered inside the shell's header, but owned by the Cart team.
export default function CartBadge() {
  const count = useCart().reduce((n, i) => n + i.qty, 0);
  if (!count) return null;
  return (
    <Badge tone="count" className="position-absolute top-0 start-100 translate-middle">
      {count}
    </Badge>
  );
}
