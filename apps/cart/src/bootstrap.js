import { createRoot } from 'react-dom/client';
import CartDrawer from './CartDrawer';
import { publishCartItemAdded } from '@shop/contracts';

// Standalone mode: fire a test event so the Cart team can see the drawer work alone.
createRoot(document.getElementById('root')).render(<CartDrawer />);
setTimeout(() => {
  publishCartItemAdded({ sku: 'TEST', name: 'Test item', price: 9.99, image: '', qty: 1 });
}, 500);
