import { useCart } from './store';

// Rendered inside the shell's header, but owned by the Cart team.
export default function CartBadge() {
  const count = useCart().reduce((n, i) => n + i.qty, 0);
  if (!count) return null;
  return (
    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-primary">
      {count}
    </span>
  );
}
