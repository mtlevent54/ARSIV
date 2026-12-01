import { Fragment } from 'react';
import { CpuPackageType } from '../types/pc';

interface ProductModelTextProps {
  model: string;
  packageOption?: CpuPackageType;
  isFlagshipSerif?: boolean;
  smallClassName?: string;
}

const PACKAGE_TOKEN_REGEX = /(\((?:Kutulu|Kutusuz)\)|\b(?:Kutulu|Kutusuz)\b)/gi;

export function ProductModelText({
  model,
  packageOption,
  isFlagshipSerif = false,
  smallClassName,
}: ProductModelTextProps) {
  let normalized = model.trim();
  if (packageOption) {
    const hasPackageAlready = new RegExp(`\\b${packageOption}\\b`, 'i').test(normalized);
    if (!hasPackageAlready) {
      normalized = `${normalized} (${packageOption})`;
    }
  }

  const parts = normalized.split(PACKAGE_TOKEN_REGEX);
  const smallSizeClass =
    smallClassName ??
    (isFlagshipSerif
      ? 'text-[13px] font-normal text-zinc-600'
      : 'text-[12px] font-normal text-zinc-600');

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        const lower = part.replace(/[()]/g, '').trim().toLowerCase();
        if (lower === 'kutulu' || lower === 'kutusuz') {
          const label = lower === 'kutulu' ? 'Kutulu' : 'Kutusuz';
          return (
            <span key={idx} className={smallSizeClass}>
              ({label})
            </span>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}
