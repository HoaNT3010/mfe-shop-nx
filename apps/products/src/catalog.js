// The Products team owns its catalog data and its images.
// Images are bundled by webpack, so they are always served from this MFE's own URL.
import product_thumb_1 from './images/product-thumb-1.png';
import product_thumb_2 from './images/product-thumb-2.png';
import product_thumb_3 from './images/product-thumb-3.png';
import product_thumb_4 from './images/product-thumb-4.png';
import product_thumb_5 from './images/product-thumb-5.png';
import product_thumb_6 from './images/product-thumb-6.png';
import product_thumb_7 from './images/product-thumb-7.png';
import product_thumb_8 from './images/product-thumb-8.png';
import product_thumb_9 from './images/product-thumb-9.png';
import product_thumb_10 from './images/product-thumb-10.png';
import product_thumb_11 from './images/product-thumb-11.png';
import product_thumb_12 from './images/product-thumb-12.png';
import product_thumb_13 from './images/product-thumb-13.png';
import product_thumb_14 from './images/product-thumb-14.png';
import product_thumb_15 from './images/product-thumb-15.png';
import product_thumb_16 from './images/product-thumb-16.png';
import product_thumb_17 from './images/product-thumb-17.png';
import product_thumb_18 from './images/product-thumb-18.png';
import product_thumb_19 from './images/product-thumb-19.png';
import product_thumb_20 from './images/product-thumb-20.png';
import product_thumb_21 from './images/product-thumb-21.png';
import product_thumb_22 from './images/product-thumb-22.png';
import product_thumb_23 from './images/product-thumb-23.png';

export const CATALOG = [
  { sku: 'P1', category: 'bakery', name: "Whole Wheat Sandwich Bread", image: product_thumb_1, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P2', category: 'pantry', name: "Whole Grain Oatmeal", image: product_thumb_2, reviews: 41, oldPrice: 54.00, price: 50.00 },
  { sku: 'P3', category: 'dairy', name: "Sharp Cheddar Cheese Block", image: product_thumb_3, reviews: 32, oldPrice: 14.00, price: 12.00 },
  { sku: 'P4', category: 'fruits', name: "Organic Baby Spinach", image: product_thumb_4, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P5', category: 'fruits', name: "Organic Spinach Leaves (Fresh Produce)", image: product_thumb_5, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P6', category: 'meat-fish', name: "Fresh Salmon", image: product_thumb_6, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P7', category: 'pantry', name: "Imported Italian Spaghetti Pasta", image: product_thumb_7, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P8', category: 'fruits', name: "Granny Smith Apples", image: product_thumb_8, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P9', category: 'dairy', name: "Organic 2% Reduced Fat Milk", image: product_thumb_9, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P10', category: 'dairy', name: "Greek Style Plain Yogurt", image: product_thumb_10, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P11', category: 'drinks', name: "Pure Squeezed No Pulp Orange Juice", image: product_thumb_11, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P12', category: 'fruits', name: "Fresh Oranges", image: product_thumb_12, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P13', category: 'pantry', name: "Gourmet Dark Chocolate Bars", image: product_thumb_13, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P14', category: 'fruits', name: "Fresh Green Celery", image: product_thumb_14, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P15', category: 'bakery', name: "Sandwich Bread", image: product_thumb_15, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P16', category: 'fruits', name: "Honeycrisp Apples", image: product_thumb_16, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P17', category: 'bakery', name: "Whole Wheat Sandwich Bread", image: product_thumb_17, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P18', category: 'fruits', name: "Honeycrisp Apples", image: product_thumb_18, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P19', category: 'drinks', name: "Sunstar Fresh Melon Juice", image: product_thumb_19, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P20', category: 'drinks', name: "Sunstar Fresh Melon Juice", image: product_thumb_20, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P21', category: 'drinks', name: "Sunstar Fresh Melon Juice", image: product_thumb_21, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P22', category: 'pantry', name: "Gourmet Dark Chocolate", image: product_thumb_22, reviews: 222, oldPrice: 24.00, price: 18.00 },
  { sku: 'P23', category: 'drinks', name: "Sunstar Fresh Melon Juice", image: product_thumb_23, reviews: 222, oldPrice: 24.00, price: 18.00 },
];

export const LISTS = {
  best: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10'],
  featured: ['P11', 'P12', 'P13', 'P14', 'P15', 'P16', 'P17', 'P18', 'P19', 'P20'],
  latest: ['P20', 'P21', 'P22', 'P23', 'P1', 'P5', 'P8', 'P12', 'P15', 'P18'],
};
