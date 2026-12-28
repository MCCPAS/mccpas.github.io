import { url } from '../site';
const icon = (name: string, size: string, purpose = 'any') => ({ src: url(`icons/${name}.png`), sizes: size, type: 'image/png', purpose });
export const GET = () => new Response(JSON.stringify({
  id: url(), start_url: url(), scope: url(),
  name: 'Physics Alumni Society, MCC', short_name: 'MCC Physics',
  description: 'Alumni meets, lectures, giving and stories from the Physics Alumni Society, Madras Christian College.',
  display: 'standalone', background_color: '#0b1716', theme_color: '#0b1716', lang: 'en', categories: ['education'],
  icons: [icon('icon-192', '192x192'), icon('icon-512', '512x512'), icon('maskable-512', '512x512', 'maskable')],
  shortcuts: [['Alumni Meet', 'meet-2027'], ['Lectures', 'events'], ['Give', 'contributions']].map(([name, page]) => ({ name, url: url(page), icons: [icon('icon-192', '192x192')] })),
}), { headers: { 'Content-Type': 'application/manifest+json' } });
