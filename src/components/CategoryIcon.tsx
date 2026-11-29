import {
  Box,
  CircuitBoard,
  Cpu,
  Fan,
  HardDrive,
  Layers,
  MemoryStick,
  Zap,
} from 'lucide-react';
import { ComponentCategory } from '../types/pc';

interface CategoryIconProps {
  category: ComponentCategory;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (category) {
    case 'cpu':
      return <Cpu className={className} strokeWidth={1.75} />;
    case 'motherboard':
      return <CircuitBoard className={className} strokeWidth={1.75} />;
    case 'ram':
      return <MemoryStick className={className} strokeWidth={1.75} />;
    case 'gpu':
      return <Layers className={className} strokeWidth={1.75} />;
    case 'storage':
      return <HardDrive className={className} strokeWidth={1.75} />;
    case 'psu':
      return <Zap className={className} strokeWidth={1.75} />;
    case 'cooler':
      return <Fan className={className} strokeWidth={1.75} />;
    case 'case':
      return <Box className={className} strokeWidth={1.75} />;
  }
}
