import { AnyComponent } from '../types/pc';

function normalizeBrandSlug(brand: string): string[] {
  const raw = brand
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const variants = [raw];
  if (raw === 'g-skill' || raw === 'gskill') {
    variants.push('g-skill', 'gskill');
  }
  if (raw === 'be-quiet' || raw === 'bequiet') {
    variants.push('be-quiet', 'bequiet');
  }
  if (raw === 'lian-li' || raw === 'lianli') {
    variants.push('lian-li', 'lianli');
  }
  if (raw === 'cooler-master') {
    variants.push('cooler-master');
  }
  return Array.from(new Set(variants));
}

export function getAkakceImageCandidates(item: AnyComponent): string[] {
  const candidates: string[] = [];

  if (item.imageUrl) {
    candidates.push(item.imageUrl);
  }

  if (item.akakceUrl) {
    const match = item.akakceUrl.match(/\/en-ucuz-([^,]+?)(?:-fiyati)?,\d+\.html/);
    if (match?.[1]) {
      const slug = match[1];
      const brandSlugs = normalizeBrandSlug(item.brand);

      const slugVariants = [slug];
      const strippedSuffix = slug.replace(
        /-(anakart|ram|ekran-karti|islemci|ssd|guc-kaynagi|sogutucu|kasa|kutusuz|kutulu|oyuncu-kasasi)$/i,
        ''
      );
      if (strippedSuffix && strippedSuffix !== slug) {
        slugVariants.push(strippedSuffix);
      }

      const wifiNormalized = slug.replace(/-wi-fi-/g, '-wifi-').replace(/-wi-fi$/g, '-wifi');
      if (wifiNormalized !== slug) {
        slugVariants.push(wifiNormalized);
      }

      // Fast small Akakçe CDN thumbnail (/x/) first, then legacy -x.jpg, then full-size (/z/)
      for (const bSlug of brandSlugs) {
        for (const sSlug of slugVariants) {
          candidates.push(`https://cdn.akakce.com/x/${bSlug}/${sSlug}.jpg`);
        }
      }
      for (const bSlug of brandSlugs) {
        for (const sSlug of slugVariants) {
          candidates.push(`https://cdn.akakce.com/${bSlug}/${sSlug}-x.jpg`);
        }
      }
      for (const bSlug of brandSlugs) {
        for (const sSlug of slugVariants) {
          candidates.push(`https://cdn.akakce.com/z/${bSlug}/${sSlug}.jpg`);
        }
      }
    }
  }

  return Array.from(new Set(candidates));
}
