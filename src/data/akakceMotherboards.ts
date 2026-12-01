import type { MotherboardComponent } from '../types/pc';
import { AKAKCE_SEED_MOTHERBOARDS_1 } from './akakceMotherboards1';
import { AKAKCE_SEED_MOTHERBOARDS_2 } from './akakceMotherboards2';
import { AKAKCE_SEED_MOTHERBOARDS_3 } from './akakceMotherboards3';

export const AKAKCE_SEED_MOTHERBOARDS: MotherboardComponent[] = [
  ...AKAKCE_SEED_MOTHERBOARDS_1,
  ...AKAKCE_SEED_MOTHERBOARDS_2,
  ...AKAKCE_SEED_MOTHERBOARDS_3,
];
