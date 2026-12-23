import type { ExpressionKey } from './types';

export const SPRITE_URLS: Record<ExpressionKey | 'urongi' | 'darongi' | 'logo', string> = {
  hero: '/assets/sprites/gorongi_hero.png',
  normal: '/assets/sprites/gorongi_normal.png',
  blep: '/assets/sprites/gorongi_blep.png',
  wink: '/assets/sprites/gorongi_wink.png',
  angry: '/assets/sprites/gorongi_angry.png',
  drool: '/assets/sprites/gorongi_drool.png',
  chuckle: '/assets/sprites/gorongi_chuckle.png',
  startled: '/assets/sprites/gorongi_startled.png',
  happy: '/assets/sprites/gorongi_happy.png',
  sparkle: '/assets/sprites/gorongi_sparkle.png',
  speechless: '/assets/sprites/gorongi_speechless.png',
  pale: '/assets/sprites/gorongi_pale.png',
  jump: '/assets/sprites/gorongi_jump.png',
  clover: '/assets/sprites/gorongi_clover.png',
  puff: '/assets/sprites/gorongi_puff.png',
  lick: '/assets/sprites/gorongi_lick.png',
  silly: '/assets/sprites/gorongi_silly.png',
  side45: '/assets/sprites/gorongi_side45.png',
  left: '/assets/sprites/gorongi_left.png',
  right: '/assets/sprites/gorongi_right.png',
  back: '/assets/sprites/gorongi_back.png',
  urongi: '/assets/sprites/urongi.png',
  darongi: '/assets/sprites/darongi.png',
  logo: '/assets/sprites/gorongi_logo.png',
};

export const EXPRESSION_LABELS: Record<ExpressionKey, string> = {
  hero: '고롱!',
  normal: '총총!',
  blep: '메롱~',
  wink: '찡긋!',
  angry: '으쌰!',
  drool: '츄릅~',
  chuckle: '낄낄!',
  startled: '앗!',
  happy: '흐뭇~',
  sparkle: '반짝!',
  speechless: '...',
  pale: '어억!',
  jump: '폴짝!',
  clover: '행운!',
  puff: '깨굴!',
  lick: '냠냠!',
  silly: '넬롱~',
  side45: '영차!',
  left: '휙→',
  right: '←휙',
  back: '씰룩!',
};

export type SpriteBank = Partial<Record<keyof typeof SPRITE_URLS, HTMLImageElement>>;

export function preloadSprites(onProgress?: (loaded: number, total: number) => void): Promise<SpriteBank> {
  const entries = Object.entries(SPRITE_URLS) as [keyof typeof SPRITE_URLS, string][];
  const bank: SpriteBank = {};
  let loaded = 0;

  return new Promise((resolve) => {
    const done = () => {
      loaded += 1;
      onProgress?.(loaded, entries.length);
      if (loaded >= entries.length) {
        resolve(bank);
      }
    };

    for (const [key, url] of entries) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        bank[key] = img;
        done();
      };
      img.onerror = () => {
        done();
      };
      img.src = url;
    }
  });
}
