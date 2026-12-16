import { useState } from 'react';

const fallbacks: Array<[RegExp, string, string]> = [
  [/starter|snack|tandoor/i, '🥘', '#f6e6d8'],
  [/south|dosa|idli/i, '🥞', '#f4ead1'],
  [/rice|biryani/i, '🍚', '#eee8d8'],
  [/bread|roti|naan/i, '🫓', '#f3e8c8'],
  [/beverage|drink|coffee/i, '🥤', '#e3eee8'],
  [/dessert|sweet/i, '🍰', '#f4e4e5'],
  [/non.?veg|chicken|meat/i, '🍗', '#f1e0d8'],
];

function fallbackImage(category: string) {
  const [emoji, color] = fallbacks.find(([pattern]) => pattern.test(category))?.slice(1) ?? ['🍛', '#eee9dc'];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="${color}"/><circle cx="320" cy="240" r="130" fill="#fff" fill-opacity=".74"/><text x="320" y="275" text-anchor="middle" font-size="156">${emoji}</text><text x="320" y="425" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" fill="#57534e">Freshly made</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function ProductImage({ src, category = '', name, className = '' }: { src?: string; category?: string; name: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  const actual = src && !broken ? src : fallbackImage(category);
  return <img className={`product-image ${className}`} src={actual} alt={name} loading="lazy" decoding="async" onError={() => setBroken(true)} />;
}
