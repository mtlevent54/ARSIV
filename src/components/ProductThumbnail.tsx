import { useEffect, useMemo, useState } from 'react';
import { AnyComponent } from '../types/pc';
import { getAkakceImageCandidates } from '../utils/akakceImages';
import { CategoryLogo } from './CategoryLogo';

interface ProductThumbnailProps {
  item: AnyComponent;
  size?: 'xs' | 'sm' | 'md' | '2xl';
  frameless?: boolean;
  className?: string;
}

export function ProductThumbnail({
  item,
  size = 'md',
  frameless = false,
  className = '',
}: ProductThumbnailProps) {
  const candidates = useMemo(() => getAkakceImageCandidates(item), [item]);
  const [attemptIdx, setAttemptIdx] = useState(0);

  useEffect(() => {
    setAttemptIdx(0);
  }, [item.id, item.akakceUrl, item.imageUrl]);

  const currentSrc = candidates[attemptIdx];

  const boxSizeClass =
    size === 'xs'
      ? `w-7 h-7 rounded-md ${frameless ? 'p-0' : 'p-0.5'}`
      : size === 'sm'
        ? `w-10 h-10 rounded-lg ${frameless ? 'p-0' : 'p-1'}`
        : size === '2xl'
          ? `w-24 h-24 sm:w-28 sm:h-28 ${frameless ? 'p-0' : 'rounded-lg p-1'}`
          : `w-12 h-12 sm:w-14 sm:h-14 rounded-lg ${frameless ? 'p-0' : 'p-1'}`;

  const fallbackLogoClass =
    size === 'xs'
      ? 'w-5 h-5'
      : size === 'sm'
        ? 'w-6 h-6'
        : size === '2xl'
          ? 'w-14 h-14'
          : 'w-8 h-8';

  const imgDimension = size === 'xs' ? 28 : size === 'sm' ? 40 : size === '2xl' ? 112 : 56;

  return (
    <div
      className={`${boxSizeClass} ${
        frameless ? 'bg-transparent border-0' : 'bg-white border border-zinc-200/90'
      } flex items-center justify-center shrink-0 overflow-hidden ${className}`}
    >
      {currentSrc ? (
        <img
          src={currentSrc}
          alt={`${item.brand} ${item.model}`}
          width={imgDimension}
          height={imgDimension}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setAttemptIdx((prev) => prev + 1)}
          className={`w-full h-full object-contain ${frameless ? 'mix-blend-multiply' : ''}`}
        />
      ) : (
        <CategoryLogo category={item.category} className={fallbackLogoClass} />
      )}
    </div>
  );
}
