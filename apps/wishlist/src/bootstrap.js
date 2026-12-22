import { createRoot } from 'react-dom/client';
import WishlistBadge from './WishlistBadge';
import WishlistPanel from './WishlistPanel';

createRoot(document.getElementById('root')).render(
  <main>
    <WishlistBadge />
    <WishlistPanel />
  </main>
);