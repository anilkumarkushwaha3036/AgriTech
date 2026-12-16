import type { ImageSourcePropType } from 'react-native';
import { API_ORIGIN } from '../config';

// Exact URL matches only. A changed listing must never inherit another photo.
const originals = new Map<string, ImageSourcePropType>([
  [
    'https://www.mahindratractor.com/sites/default/files/2024-09/mahindra-475-di-ms-sp-plus-tractor-web.webp',
    require('../assets/equipment/mahindra-475.webp'),
  ],
  [
    'https://ksagrotech.org/wp-content/uploads/2021/09/ks8500.jpg',
    require('../assets/equipment/ksa-8500.webp'),
  ],
  [
    'https://hesupipe.com/wp-content/uploads/2025/09/irrigation-pipes.jpg',
    require('../assets/equipment/irrigation-pipes.jpg'),
  ],
  [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSuF_sWmWrDn1jwH2KzwkFJV0FtKJei4zg9YAZg0VDm_gEiMhEPJ9uQiOA&s=10',
    require('../assets/equipment/motor-pump.jpg'),
  ],
  [
    'https://m.media-amazon.com/images/I/61167GAButL._AC_UF1000,1000_QL80_.jpg',
    require('../assets/equipment/sprayer.jpg'),
  ],
  [
    'https://www.deere.co.in/assets/images/region-1/products/implements/Cultivator_Greensystem_implement_large_963708a0da8407469b82f5f2147e821f7b95a118.png',
    require('../assets/equipment/deere-cultivator.png'),
  ],
  [
    'https://ksagrotech.org/wp-content/uploads/2022/01/Zero-Seed-Drill.jpg',
    require('../assets/equipment/seed-drill.webp'),
  ],
]);

export function photoSources(links: string[] = []): ImageSourcePropType[] {
  const sources: ImageSourcePropType[] = [];
  for (const link of links) {
    if (typeof link !== 'string') continue;
    const path = link.trim().replace(/&amp;/gi, '&');
    let uri = path;
    if (/^\/?uploads\//i.test(path)) {
      uri = API_ORIGIN + '/' + path.replace(/^\//, '');
    } else if (path.startsWith('//')) {
      uri = 'https:' + path;
    }
    if (!/^https?:\/\/[^\s/?#]+/i.test(uri)) continue;
    const original = originals.get(uri);
    if (original !== undefined) sources.push(original);
    sources.push({ uri: uri.replace(/ /g, '%20') });
  }
  return sources;
}
