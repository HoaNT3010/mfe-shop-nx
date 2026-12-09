import { createRoot } from 'react-dom/client';
import ProductSection from './ProductSection';

// Standalone mode: the Products team can develop without the shell.
createRoot(document.getElementById('root')).render(<ProductSection title="Best selling products" />);
