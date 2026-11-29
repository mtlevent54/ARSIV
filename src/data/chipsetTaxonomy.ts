import { SocketType } from '../types/pc';

export type PlatformBrand = 'AMD' | 'Intel';

export const SOCKET_BY_PLATFORM: Record<PlatformBrand, SocketType[]> = {
  AMD: ['AM4', 'AM5'],
  Intel: ['LGA1151', 'LGA1200', 'LGA1700', 'LGA1851', 'LGA1954'],
};

export const CHIPSETS_BY_SOCKET: Record<SocketType, string[]> = {
  AM4: ['A320', 'B350', 'X370', 'B450', 'X470', 'A520', 'B550', 'X570'],
  AM5: ['A620', 'B650', 'B650E', 'X670', 'X670E', 'B840', 'B850', 'X870', 'X870E'],
  LGA1151: [
    'H110',
    'B150',
    'Q150',
    'H170',
    'Q170',
    'Z170',
    'B250',
    'Q250',
    'H270',
    'Q270',
    'Z270',
    'H310',
    'B360',
    'H370',
    'Q370',
    'Z370',
    'Z390',
    'C246',
  ],
  LGA1200: [
    'H410',
    'B460',
    'Q470',
    'H470',
    'Z490',
    'H510',
    'B560',
    'H570',
    'Q570',
    'Z590',
    'W580',
  ],
  LGA1700: [
    'H610',
    'B660',
    'H670',
    'Q670',
    'Z690',
    'W680',
    'B760',
    'H770',
    'Z790',
    'W790',
  ],
  LGA1851: ['H810', 'B860', 'Q870', 'Z890', 'W880'],
  LGA1954: ['H910', 'B960', 'Q970', 'Z990'],
};

export function getPlatformBySocket(socket: SocketType): PlatformBrand {
  return SOCKET_BY_PLATFORM.AMD.includes(socket) ? 'AMD' : 'Intel';
}
