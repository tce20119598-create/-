export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type LaneIndex = 0 | 1 | 2;

export type ExpressionKey =
  | 'hero'
  | 'normal'
  | 'blep'
  | 'wink'
  | 'angry'
  | 'drool'
  | 'chuckle'
  | 'startled'
  | 'happy'
  | 'sparkle'
  | 'speechless'
  | 'pale'
  | 'jump'
  | 'clover'
  | 'puff'
  | 'lick'
  | 'silly'
  | 'side45'
  | 'left'
  | 'right'
  | 'back';

export type ObstacleKind = 'log' | 'hedge' | 'pebble' | 'mushroom' | 'crate' | 'fence';

export type CollectibleKind = 'clover' | 'star' | 'peach' | 'heart';

export interface Obstacle {
  id: number;
  lane: LaneIndex;
  z: number; // 0 = horizon, 1 = bottom foreground
  kind: ObstacleKind;
  isTall: boolean;
  hit: boolean;
  dodged: boolean;
  warned: boolean;
  variant: number;
}

export interface Collectible {
  id: number;
  lane: LaneIndex;
  z: number;
  kind: CollectibleKind;
  collected: boolean;
  bobOffset: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'star' | 'clover' | 'heart' | 'dust';
  rotation: number;
  vRot: number;
}

export interface FloatingPop {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface SideProp {
  side: -1 | 1;
  z: number;
  kind: 'bush' | 'daisy' | 'clover' | 'mushroom' | 'urongi' | 'darongi' | 'tree';
  scale: number;
  offsetX: number;
}

export interface SkyCloud {
  x: number; // 0..1
  y: number; // 0..0.32
  scale: number;
  speed: number;
}

export interface BgStar {
  x: number;
  y: number;
  size: number;
  phase: number;
  rot: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  clovers: number;
  peaches: number;
  hearts: number;
  lives: number;
  maxLives: number;
  isInvincible: boolean;
  jumpsRemaining: number;
  speedLevel: number;
  combo: number;
  expression: ExpressionKey;
  reactionLabel: string;
  muted: boolean;
  distanceMeters: number;
  deathCause: string;
}
