import { sound } from './sound';
import { EXPRESSION_LABELS, preloadSprites, type SpriteBank } from './sprites';
import { addTotalClovers, loadBestScore, loadMuted, saveBestScore, saveMuted } from './storage';
import type {
  BgStar,
  Collectible,
  CollectibleKind,
  ExpressionKey,
  FloatingPop,
  GamePhase,
  HudSnapshot,
  LaneIndex,
  Obstacle,
  ObstacleKind,
  Particle,
  SideProp,
  SkyCloud,
} from './types';
import {
  INK,
  depthToScreen,
  drawClover,
  drawCollectible,
  drawHeart,
  drawObstacle,
  drawRoundedStar,
  drawSideProp,
  drawSkyAndHills,
  drawTrack,
  getTrackMetrics,
  laneToX,
} from './worldArt';

const PLAYER_Z = 0.84;
const JUMP_GRAVITY = 2150;
const FIRST_JUMP_VY = 670;
const DOUBLE_JUMP_VY = 610;
const JUMP_CLEAR_HEIGHT = 36;
const JUMP_BUFFER_SEC = 0.15;
const MAX_JUMPS = 2;
const MAX_LIVES = 3;
const INVINCIBLE_DURATION = 1.65;

const POKE_POOL: ExpressionKey[] = ['happy', 'wink', 'blep', 'chuckle', 'silly', 'sparkle', 'clover', 'puff'];
const JUMP_POOL: ExpressionKey[] = ['jump', 'jump', 'sparkle', 'wink', 'clover'];
const DOUBLE_JUMP_POOL: ExpressionKey[] = ['sparkle', 'wink', 'clover', 'chuckle'];
const DODGE_POOL: ExpressionKey[] = ['startled', 'speechless', 'puff', 'chuckle'];
const CLOVER_POOL: ExpressionKey[] = ['sparkle', 'happy', 'clover'];
const STAR_POOL: ExpressionKey[] = ['sparkle', 'wink', 'chuckle'];
const PEACH_POOL: ExpressionKey[] = ['drool', 'lick', 'silly', 'happy'];
const HEART_POOL: ExpressionKey[] = ['happy', 'clover', 'sparkle', 'wink'];
const GAME_OVER_POOL: ExpressionKey[] = ['pale', 'speechless', 'angry', 'startled'];
const TITLE_IDLE_POOL: ExpressionKey[] = ['hero', 'normal', 'wink', 'chuckle', 'clover', 'blep', 'sparkle', 'back'];

function pickDifferent<T>(pool: T[], last: T | null): T {
  if (pool.length <= 1) return pool[0];
  let candidate = pool[Math.floor(Math.random() * pool.length)];
  for (let i = 0; i < 4 && candidate === last; i++) {
    candidate = pool[Math.floor(Math.random() * pool.length)];
  }
  return candidate;
}

export class GorongiEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHud: (hud: HudSnapshot) => void;
  private sprites: SpriteBank = {};
  private ready = false;

  private rafId: number | null = null;
  private lastTs = 0;
  private width = 400;
  private height = 720;
  private dpr = 1;

  // Game phase & scoring
  private phase: GamePhase = 'TITLE';
  private score = 0;
  private bestScore = loadBestScore();
  private isNewBest = false;
  private clovers = 0;
  private peaches = 0;
  private hearts = 0;
  private lives = 1;
  private invincibleTimer = 0;
  private combo = 0;
  private comboTimer = 0;
  private distanceMeters = 0;
  private elapsed = 0;
  private runTime = 0;
  private speed = 0.36;
  private speedLevel = 1;
  private scrollOffset = 0;
  private deathCause = '';
  private muted = loadMuted();

  // Player state
  private targetLane: LaneIndex = 1;
  private lanePos = 1; // smooth float 0..2
  private laneVel = 0;
  private laneTurnTimer = 0;
  private laneTurnDir: -1 | 0 | 1 = 0;

  private isJumping = false;
  private jumpY = 0; // height in reference 720p units
  private jumpVy = 0;
  private jumpsRemaining = MAX_JUMPS;
  private doubleJumpSpin = 0;
  private jumpBufferTimer = 0;

  private squashX = 1;
  private squashY = 1;
  private shakeTimer = 0;
  private bonkTime = 0;
  private pokeCount = 0;
  private lastPlayerRect = { x: 0, y: 0, w: 0, h: 0 };

  // Expression state machine
  private expression: ExpressionKey = 'hero';
  private reactionExpr: ExpressionKey | null = null;
  private reactionTimer = 0;
  private reactionLabel = '';
  private bubbleTimer = 0;
  private blinkTimer = 3.1;
  private isBlinking = false;
  private titleIdleTimer = 3.0;
  private lastPokeExpr: ExpressionKey | null = null;
  private lastDodgeExpr: ExpressionKey | null = null;
  private lastJumpExpr: ExpressionKey = 'jump';
  private currentJumpExpr: ExpressionKey = 'jump';
  private lastGameOverExpr: ExpressionKey = 'pale';

  // Spawner & entities
  private nextEntityId = 1;
  private spawnTimer = 0.85;
  private heartCooldown = 8.5;
  private sidePropTimer = 0.2;
  private lastSafeLane: LaneIndex = 1;
  private patternCount = 0;
  private obstacles: Obstacle[] = [];
  private collectibles: Collectible[] = [];
  private particles: Particle[] = [];
  private pops: FloatingPop[] = [];
  private sideProps: SideProp[] = [];
  private clouds: SkyCloud[] = [];
  private stars: BgStar[] = [];

  private hudEmitAccum = 0;

  constructor(canvas: HTMLCanvasElement, onHud: (hud: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.onHud = onHud;
    sound.setMuted(this.muted);

    this.initScenery();
    this.handleResize();
    void preloadSprites().then((bank) => {
      this.sprites = bank;
      this.ready = true;
      this.emitHud(true);
    });
    this.emitHud(true);
  }

  private initScenery() {
    this.stars = [
      { x: 0.11, y: 0.08, size: 12, phase: 0.4, rot: 0.1 },
      { x: 0.28, y: 0.18, size: 9, phase: 1.5, rot: -0.2 },
      { x: 0.51, y: 0.06, size: 10, phase: 2.3, rot: 0.3 },
      { x: 0.72, y: 0.17, size: 11, phase: 3.1, rot: -0.1 },
      { x: 0.89, y: 0.09, size: 13, phase: 4.2, rot: 0.2 },
      { x: 0.15, y: 0.22, size: 8, phase: 5.0, rot: -0.25 },
      { x: 0.85, y: 0.22, size: 8, phase: 0.9, rot: 0.18 },
    ];
    this.clouds = [
      { x: 0.2, y: 0.14, scale: 0.9, speed: 0.012 },
      { x: 0.78, y: 0.11, scale: 1.05, speed: 0.009 },
      { x: 0.52, y: 0.21, scale: 0.7, speed: 0.016 },
    ];
    this.sideProps = [];
    for (let i = 0; i < 12; i++) {
      this.spawnSideProp(i / 12);
    }
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public handleResize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.width = rect.width;
    this.height = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    sound.setMuted(muted);
    saveMuted(muted);
    if (!muted) sound.playClick();
    this.emitHud(true);
  }

  public toggleMute() {
    this.setMuted(!this.muted);
  }

  public startGame() {
    sound.unlock();
    sound.playClick();
    this.phase = 'PLAYING';
    this.score = 0;
    this.isNewBest = false;
    this.clovers = 0;
    this.peaches = 0;
    this.hearts = 0;
    this.lives = 1;
    this.invincibleTimer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.distanceMeters = 0;
    this.runTime = 0;
    this.speed = 0.36;
    this.speedLevel = 1;
    this.targetLane = 1;
    this.lanePos = 1;
    this.laneVel = 0;
    this.laneTurnTimer = 0;
    this.laneTurnDir = 0;
    this.isJumping = false;
    this.jumpY = 0;
    this.jumpVy = 0;
    this.jumpsRemaining = MAX_JUMPS;
    this.doubleJumpSpin = 0;
    this.jumpBufferTimer = 0;
    this.squashX = 1.12;
    this.squashY = 0.9;
    this.shakeTimer = 0;
    this.bonkTime = 0;
    this.deathCause = '';
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.pops = [];
    this.lastSafeLane = 1;
    this.patternCount = 0;
    this.spawnTimer = 0.72;
    this.heartCooldown = 8.5;

    // Spawn an immediate welcoming trail of 3 clovers so the first second feels joyful!
    for (let i = 0; i < 3; i++) {
      this.collectibles.push({
        id: this.nextEntityId++,
        lane: 1,
        z: 0.25 + i * 0.1,
        kind: 'clover',
        collected: false,
        bobOffset: i * 0.9,
      });
    }

    this.triggerReaction('happy', '출발!', 0.95);
    this.emitHud(true);
  }

  public togglePause() {
    sound.unlock();
    if (this.phase === 'PLAYING') {
      sound.playClick();
      this.phase = 'PAUSED';
      this.emitHud(true);
    } else if (this.phase === 'PAUSED') {
      sound.playClick();
      this.phase = 'PLAYING';
      this.lastTs = performance.now();
      this.emitHud(true);
    }
  }

  public returnToTitle() {
    sound.unlock();
    sound.playClick();
    this.phase = 'TITLE';
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.pops = [];
    this.targetLane = 1;
    this.lanePos = 1;
    this.isJumping = false;
    this.jumpY = 0;
    this.jumpVy = 0;
    this.jumpsRemaining = MAX_JUMPS;
    this.doubleJumpSpin = 0;
    this.invincibleTimer = 0;
    this.triggerReaction('hero', '고롱!', 1.2);
    this.emitHud(true);
  }

  public moveLane(dir: -1 | 1) {
    sound.unlock();
    if (this.phase !== 'PLAYING') return;
    const next = Math.max(0, Math.min(2, this.targetLane + dir)) as LaneIndex;
    if (next === this.targetLane) {
      // Cute bump wiggle when trying to move past track edge
      this.squashX = 0.92;
      this.squashY = 1.07;
      return;
    }
    this.targetLane = next;
    this.laneTurnDir = dir;
    this.laneTurnTimer = 0.19;
    this.squashX = 0.88;
    this.squashY = 1.13;
    sound.playLaneHop();

    // Small dust puff at player's feet
    this.spawnDustBurst(this.lastPlayerRect.x + this.lastPlayerRect.w / 2, this.lastPlayerRect.y + this.lastPlayerRect.h - 6, 4);

    // Check if player just narrowly dodged an obstacle in the old lane!
    this.checkCloseDodge();
  }

  public jump() {
    sound.unlock();
    if (this.phase !== 'PLAYING') return;
    if (this.jumpsRemaining > 0) {
      const isDouble = this.isJumping;
      this.executeJump(isDouble);
    } else {
      this.jumpBufferTimer = JUMP_BUFFER_SEC;
    }
  }

  private executeJump(isDouble: boolean) {
    this.isJumping = true;
    this.jumpBufferTimer = 0;
    this.jumpsRemaining = Math.max(0, this.jumpsRemaining - 1);
    this.jumpVy = isDouble ? DOUBLE_JUMP_VY : FIRST_JUMP_VY;
    if (isDouble) {
      this.doubleJumpSpin = 1;
      const expr = pickDifferent(DOUBLE_JUMP_POOL, this.lastJumpExpr);
      this.currentJumpExpr = expr;
      this.lastJumpExpr = expr;
      this.squashX = 0.8;
      this.squashY = 1.24;
      this.showBubble('이단 폴짝!', 0.56);
      sound.playDoubleJump();
      const cx = this.lastPlayerRect.x + this.lastPlayerRect.w / 2;
      const cy = this.lastPlayerRect.y + this.lastPlayerRect.h;
      this.spawnSparkles(cx, cy - 4, 'star', 6);
    } else {
      this.currentJumpExpr = pickDifferent(JUMP_POOL, this.lastJumpExpr);
      this.lastJumpExpr = this.currentJumpExpr;
      this.squashX = 0.84;
      this.squashY = 1.2;
      this.showBubble(EXPRESSION_LABELS[this.currentJumpExpr], 0.52);
      sound.playJump();
      this.spawnDustBurst(this.lastPlayerRect.x + this.lastPlayerRect.w / 2, this.lastPlayerRect.y + this.lastPlayerRect.h - 6, 6);
    }
    this.checkCloseDodge();
    this.emitHud(true);
  }

  public handleCanvasTap(clientX: number, clientY: number) {
    sound.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // During gameplay, tapping ANYWHERE on the screen jumps (or double jumps)!
    if (this.phase === 'PLAYING') {
      const pr = this.lastPlayerRect;
      const pad = 28;
      const hitGorongi = x >= pr.x - pad && x <= pr.x + pr.w + pad && y >= pr.y - pad && y <= pr.y + pr.h + pad;
      this.jump();
      if (hitGorongi) {
        const cx = pr.x + pr.w / 2;
        const cy = pr.y + pr.h * 0.35;
        this.spawnSparkles(cx, cy, 'heart', 4);
      }
      return;
    }

    // Outside gameplay, tapping directly on Gorongi triggers cute poke reactions!
    const pr = this.lastPlayerRect;
    const pad = 28;
    if (x >= pr.x - pad && x <= pr.x + pr.w + pad && y >= pr.y - pad && y <= pr.y + pr.h + pad) {
      this.pokeGorongi();
    }
  }

  public pokeGorongi() {
    sound.unlock();
    this.pokeCount += 1;
    this.squashX = 1.18;
    this.squashY = 0.84;
    sound.playPoke(this.pokeCount);

    const cx = this.lastPlayerRect.x + this.lastPlayerRect.w / 2;
    const cy = this.lastPlayerRect.y + this.lastPlayerRect.h * 0.35;

    if (this.phase === 'GAME_OVER') {
      const expr = pickDifferent<ExpressionKey>(['speechless', 'pale', 'puff', 'clover', 'angry'], this.lastGameOverExpr);
      this.lastGameOverExpr = expr;
      this.triggerReaction(expr, EXPRESSION_LABELS[expr], 1.4);
      this.spawnSparkles(cx, cy, 'star', 5);
    } else {
      const expr = pickDifferent(POKE_POOL, this.lastPokeExpr);
      this.lastPokeExpr = expr;
      this.triggerReaction(expr, EXPRESSION_LABELS[expr], 0.85);
      this.spawnSparkles(cx, cy, expr === 'clover' ? 'clover' : 'heart', 5);
    }
    this.emitHud(true);
  }

  private triggerReaction(expr: ExpressionKey, label: string, duration: number) {
    this.reactionExpr = expr;
    this.reactionTimer = duration;
    this.expression = expr;
    this.showBubble(label, duration);
  }

  private showBubble(label: string, duration: number) {
    this.reactionLabel = label;
    this.bubbleTimer = duration;
  }

  private checkCloseDodge() {
    for (const o of this.obstacles) {
      if (!o.dodged && !o.hit && o.z > 0.56 && o.z < PLAYER_Z + 0.02) {
        const laneDiff = Math.abs(o.lane - this.targetLane);
        if (laneDiff <= 1) {
          o.dodged = true;
          this.score += 5;
          const expr = pickDifferent(DODGE_POOL, this.lastDodgeExpr);
          this.lastDodgeExpr = expr;
          this.triggerReaction(expr, expr === 'speechless' ? '휴!' : '앗!', 0.65);
          sound.playDodge();
          this.spawnPop(this.lastPlayerRect.x + this.lastPlayerRect.w / 2, this.lastPlayerRect.y - 6, '+5', '#46848c', 0.95);
          break;
        }
      }
    }
  }

  private update(dt: number) {
    this.elapsed += dt;

    // Gentle cloud parallax always runs so the world feels alive
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > 1.2) c.x = -0.2;
    }

    // Relax squash & stretch smoothly back to 1
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.bubbleTimer > 0) {
      this.bubbleTimer = Math.max(0, this.bubbleTimer - dt);
      if (this.bubbleTimer === 0) this.reactionLabel = '';
    }
    if (this.reactionTimer > 0) {
      this.reactionTimer = Math.max(0, this.reactionTimer - dt);
      if (this.reactionTimer === 0) this.reactionExpr = null;
    }

    // Update particles & floating text pops always
    this.updateEffects(dt);

    // Blinking clock
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (this.isBlinking) {
        this.isBlinking = false;
        this.blinkTimer = 2.6 + Math.random() * 2.4;
      } else {
        this.isBlinking = true;
        this.blinkTimer = 0.13;
      }
    }

    if (this.phase === 'TITLE') {
      this.scrollOffset = (this.scrollOffset + dt * 0.22) % 1;
      this.updateSideProps(dt, 0.22);
      this.titleIdleTimer -= dt;
      if (this.titleIdleTimer <= 0) {
        const expr = pickDifferent(TITLE_IDLE_POOL, this.expression);
        this.triggerReaction(expr, EXPRESSION_LABELS[expr], 1.5);
        this.titleIdleTimer = 3.2 + Math.random() * 2.0;
        this.emitHud(true);
      }
      this.expression = this.reactionExpr ?? (this.isBlinking ? 'happy' : 'hero');
      return;
    }

    if (this.phase === 'PAUSED') {
      return;
    }

    if (this.phase === 'GAME_OVER') {
      this.bonkTime += dt;
      this.expression = this.reactionExpr ?? this.lastGameOverExpr;
      return;
    }

    // ===== PLAYING =====
    this.runTime += dt;
    this.distanceMeters += this.speed * dt * 28;
    // Progressive score from surviving distance
    this.score += dt * (4 + this.speed * 10);

    // Progressive smooth difficulty curve
    const newSpeed = Math.min(0.96, 0.36 + this.runTime * 0.0085 + Math.sqrt(Math.max(0, this.score)) * 0.011);
    this.speed = newSpeed;
    const newLevel = Math.min(8, 1 + Math.floor((this.speed - 0.36) / 0.08));
    if (newLevel > this.speedLevel) {
      this.speedLevel = newLevel;
      sound.playLevelUp();
      this.triggerReaction('angry', `속도 UP! Lv.${newLevel}`, 1.1);
      this.spawnPop(this.width * 0.5, this.height * 0.34, `SPEED UP!`, '#46848c', 1.25);
    }

    this.scrollOffset = (this.scrollOffset + dt * this.speed * 2.1) % 1;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Smooth lane spring movement
    const laneDiff = this.targetLane - this.lanePos;
    const lerpSpeed = 16.5;
    this.laneVel = laneDiff * lerpSpeed;
    this.lanePos += this.laneVel * dt;
    if (Math.abs(laneDiff) < 0.008) {
      this.lanePos = this.targetLane;
      this.laneVel = 0;
    }
    if (this.laneTurnTimer > 0) {
      this.laneTurnTimer = Math.max(0, this.laneTurnTimer - dt);
      if (this.laneTurnTimer === 0) this.laneTurnDir = 0;
    }

    // Invincibility countdown after life-saving bump
    if (this.invincibleTimer > 0) {
      this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
    }
    if (this.heartCooldown > 0) {
      this.heartCooldown = Math.max(0, this.heartCooldown - dt);
    }

    // Jump & double-jump physics
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
    if (this.doubleJumpSpin > 0) {
      this.doubleJumpSpin = Math.max(0, this.doubleJumpSpin - dt * 3.1);
    }
    if (this.isJumping) {
      this.jumpY += this.jumpVy * dt;
      this.jumpVy -= JUMP_GRAVITY * dt;
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVy = 0;
        this.isJumping = false;
        this.jumpsRemaining = MAX_JUMPS;
        this.doubleJumpSpin = 0;
        this.squashX = 1.16;
        this.squashY = 0.85;
        this.spawnDustBurst(this.lastPlayerRect.x + this.lastPlayerRect.w / 2, this.lastPlayerRect.y + this.lastPlayerRect.h - 4, 5);
        if (this.jumpBufferTimer > 0) {
          this.executeJump(false);
        } else {
          this.emitHud(true);
        }
      }
    }

    // Spawn side scenery + occasional cheering friends Urongi & Darongi!
    this.sidePropTimer -= dt * this.speed;
    if (this.sidePropTimer <= 0) {
      this.spawnSideProp(0.01);
      this.sidePropTimer = 0.08 + Math.random() * 0.09;
    }
    this.updateSideProps(dt, this.speed);

    // Spawn fair obstacle & collectible patterns
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnWave();
      // Smoothly shrink reaction time as speed grows, while staying physically fair
      const baseGap = Math.max(0.72, 1.55 - (this.speed - 0.36) * 1.18);
      this.spawnTimer = baseGap + Math.random() * 0.24;
    }

    // Advance obstacles & detect approaching danger + collisions
    const isHighEnoughForLow = this.jumpY >= JUMP_CLEAR_HEIGHT;
    let dangerApproaching = false;

    for (const o of this.obstacles) {
      o.z += this.speed * dt;
      if (o.hit) continue;

      const sameLane = Math.abs(o.lane - this.lanePos) < 0.42;

      // Approaching warning anticipation for cute startled expression
      if (sameLane && o.z > 0.44 && o.z < PLAYER_Z - 0.08) {
        if (!o.isTall && isHighEnoughForLow) {
          // safely jumping over!
        } else {
          dangerApproaching = true;
          o.warned = true;
        }
      }

      // Collision window (forgiving inner hitbox!)
      if (sameLane && Math.abs(o.z - PLAYER_Z) < 0.048) {
        if (!o.isTall && isHighEnoughForLow) {
          if (!o.dodged) {
            o.dodged = true;
            this.score += 5;
            this.spawnPop(this.lastPlayerRect.x + this.lastPlayerRect.w / 2, this.lastPlayerRect.y - 8, '폴짝 +5', '#46848c', 0.9);
          }
        } else if (this.invincibleTimer > 0) {
          // Safe pass while briefly invincible after losing a heart
          o.hit = true;
        } else if (this.lives > 1) {
          // Use one extra life heart to save Gorongi!
          o.hit = true;
          this.useExtraLife();
        } else {
          // BONK!
          o.hit = true;
          this.handleGameOver(o.kind);
          return;
        }
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.z < 1.18);

    // Advance collectibles & check pickup
    for (const c of this.collectibles) {
      c.z += this.speed * dt;
      if (c.collected) continue;
      const laneClose = Math.abs(c.lane - this.lanePos) < 0.56;
      if (laneClose && Math.abs(c.z - PLAYER_Z) < 0.072) {
        c.collected = true;
        this.collectItem(c);
      }
    }
    this.collectibles = this.collectibles.filter((c) => !c.collected && c.z < 1.18);

    // Choose current Gorongi expression cleanly
    if (this.reactionExpr) {
      this.expression = this.reactionExpr;
    } else if (this.laneTurnTimer > 0.05 && this.laneTurnDir !== 0) {
      // Original turnaround side profiles when switching lanes!
      this.expression = this.laneTurnDir < 0 ? 'right' : 'left';
    } else if (this.isJumping) {
      this.expression = this.currentJumpExpr;
    } else if (dangerApproaching) {
      this.expression = this.elapsed % 0.6 < 0.3 ? 'startled' : 'pale';
    } else if (this.isBlinking) {
      this.expression = 'happy';
    } else {
      // Playful running stride alternating front & 45' slight bob
      this.expression = Math.floor(this.runTime * 4.5) % 4 === 3 ? 'side45' : 'normal';
    }

    // Track live best score flag
    const rounded = Math.floor(this.score);
    if (rounded > this.bestScore) {
      this.bestScore = rounded;
      this.isNewBest = true;
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud(false);
    }
  }

  private updateSideProps(dt: number, spd: number) {
    for (const p of this.sideProps) {
      p.z += spd * dt;
    }
    this.sideProps = this.sideProps.filter((p) => p.z < 1.25);
  }

  private spawnSideProp(z = 0.01) {
    const side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
    const roll = Math.random();
    let kind: SideProp['kind'] = 'bush';
    let scale = 0.85 + Math.random() * 0.45;
    if (roll < 0.065) {
      kind = 'urongi';
      scale = 1.05;
    } else if (roll < 0.13) {
      kind = 'darongi';
      scale = 1.05;
    } else if (roll < 0.34) {
      kind = 'tree';
      scale = 0.9 + Math.random() * 0.35;
    } else if (roll < 0.56) {
      kind = 'bush';
    } else if (roll < 0.74) {
      kind = 'daisy';
    } else if (roll < 0.88) {
      kind = 'clover';
    } else {
      kind = 'mushroom';
    }
    this.sideProps.push({
      side,
      z,
      kind,
      scale,
      offsetX: Math.random(),
    });
  }

  private spawnWave() {
    this.patternCount += 1;
    const s = Math.floor(this.score);
    const lowKinds: ObstacleKind[] = ['log', 'hedge', 'pebble'];
    const tallKinds: ObstacleKind[] = ['mushroom', 'crate', 'fence'];

    const pickLow = () => lowKinds[Math.floor(Math.random() * lowKinds.length)];
    const pickTall = () => tallKinds[Math.floor(Math.random() * tallKinds.length)];

    // Choose a guaranteed safe lane within at most 1 step of previous safe lane
    const reachableSafe: LaneIndex[] = ([0, 1, 2] as LaneIndex[]).filter(
      (l) => Math.abs(l - this.lastSafeLane) <= 1
    );
    const safeLane = reachableSafe[Math.floor(Math.random() * reachableSafe.length)];
    const otherLanes = ([0, 1, 2] as LaneIndex[]).filter((l) => l !== safeLane);

    let patternType: 'singleLow' | 'singleTall' | 'pairMixed' | 'pairTall' | 'lowRow' = 'singleLow';
    const r = Math.random();

    if (s < 55) {
      patternType = r < 0.62 ? 'singleLow' : 'singleTall';
    } else if (s < 160) {
      if (r < 0.25) patternType = 'singleLow';
      else if (r < 0.5) patternType = 'singleTall';
      else if (r < 0.82) patternType = 'pairMixed';
      else patternType = 'pairTall';
    } else if (s < 320) {
      if (r < 0.16) patternType = 'singleLow';
      else if (r < 0.34) patternType = 'pairMixed';
      else if (r < 0.72) patternType = 'pairTall';
      else patternType = 'lowRow';
    } else {
      if (r < 0.22) patternType = 'pairMixed';
      else if (r < 0.74) patternType = 'pairTall';
      else patternType = 'lowRow';
    }

    if (patternType === 'singleLow') {
      const obsLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
      this.addObstacle(obsLane, pickLow(), false);
      this.spawnCollectibleLine(safeLane, 'clover', 3, 0.02);
    } else if (patternType === 'singleTall') {
      const obsLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
      this.addObstacle(obsLane, pickTall(), true);
      this.spawnCollectibleLine(safeLane, Math.random() < 0.28 ? 'star' : 'clover', 3, 0.02);
    } else if (patternType === 'pairMixed') {
      const [a, b] = otherLanes;
      this.addObstacle(a, pickTall(), true);
      this.addObstacle(b, pickLow(), false);
      this.spawnCollectibleLine(safeLane, 'clover', 2, 0.03);
      if (Math.random() < 0.35) {
        this.collectibles.push({
          id: this.nextEntityId++,
          lane: b,
          z: 0.01,
          kind: 'star',
          collected: false,
          bobOffset: Math.random() * 6,
        });
      }
    } else if (patternType === 'pairTall') {
      for (const l of otherLanes) {
        this.addObstacle(l, pickTall(), true);
      }
      // Rewarding rare peach or sparkle star in the exact safe gap!
      const roll = Math.random();
      if (roll < 0.22) {
        this.collectibles.push({
          id: this.nextEntityId++,
          lane: safeLane,
          z: 0.01,
          kind: 'peach',
          collected: false,
          bobOffset: Math.random() * 6,
        });
      } else if (roll < 0.56) {
        this.spawnCollectibleLine(safeLane, 'star', 2, 0.01);
      } else {
        this.spawnCollectibleLine(safeLane, 'clover', 3, 0.01);
      }
    } else {
      // Full-width low jump row — always jumpable!
      const kind = pickLow();
      for (const l of [0, 1, 2] as LaneIndex[]) {
        this.addObstacle(l, kind, false);
      }
      this.collectibles.push({
        id: this.nextEntityId++,
        lane: safeLane,
        z: 0.01,
        kind: Math.random() < 0.45 ? 'peach' : 'star',
        collected: false,
        bobOffset: Math.random() * 6,
      });
    }

    // Periodically spawn an extra-life heart item in the safe lane without overlapping other items!
    if (this.heartCooldown <= 0) {
      const hasNearInLane = this.collectibles.some((c) => !c.collected && c.lane === safeLane && c.z < 0.08);
      this.collectibles.push({
        id: this.nextEntityId++,
        lane: safeLane,
        z: hasNearInLane ? -0.14 : 0.015,
        kind: 'heart',
        collected: false,
        bobOffset: Math.random() * 6,
      });
      this.heartCooldown = this.lives === 1 ? 13 + Math.random() * 5 : 21 + Math.random() * 7;
    }

    this.lastSafeLane = safeLane;
  }

  private addObstacle(lane: LaneIndex, kind: ObstacleKind, isTall: boolean) {
    this.obstacles.push({
      id: this.nextEntityId++,
      lane,
      z: 0.005,
      kind,
      isTall,
      hit: false,
      dodged: false,
      warned: false,
      variant: this.nextEntityId,
    });
  }

  private spawnCollectibleLine(lane: LaneIndex, kind: CollectibleKind, count: number, startZ: number) {
    for (let i = 0; i < count; i++) {
      this.collectibles.push({
        id: this.nextEntityId++,
        lane,
        z: startZ - i * 0.068,
        kind,
        collected: false,
        bobOffset: i * 0.7,
      });
    }
  }

  private collectItem(c: Collectible) {
    const cx = this.lastPlayerRect.x + this.lastPlayerRect.w / 2;
    const cy = this.lastPlayerRect.y + this.lastPlayerRect.h * 0.3;
    this.combo += 1;
    this.comboTimer = 2.6;
    sound.playCollect(c.kind);

    this.squashX = 1.1;
    this.squashY = 0.92;

    if (c.kind === 'clover') {
      this.clovers += 1;
      const pts = 10 + Math.min(10, Math.floor(this.combo / 4) * 2);
      this.score += pts;
      const expr = pickDifferent(CLOVER_POOL, this.reactionExpr);
      this.triggerReaction(expr, EXPRESSION_LABELS[expr], 0.55);
      this.spawnSparkles(cx, cy, 'clover', 5);
      this.spawnPop(cx, cy - 18, `+${pts}`, '#6fa24f', 0.95);
    } else if (c.kind === 'star') {
      this.score += 25;
      const expr = pickDifferent(STAR_POOL, this.reactionExpr);
      this.triggerReaction(expr, '반짝!', 0.65);
      this.spawnSparkles(cx, cy, 'star', 7);
      this.spawnPop(cx, cy - 20, '+25', '#d99a26', 1.12);
    } else if (c.kind === 'peach') {
      this.peaches += 1;
      this.score += 50;
      const expr = pickDifferent(PEACH_POOL, this.reactionExpr);
      this.triggerReaction(expr, expr === 'drool' ? '츄릅~' : '냠냠!', 0.85);
      this.spawnSparkles(cx, cy, 'heart', 9);
      this.spawnPop(cx, cy - 24, '+50', '#df6d7b', 1.25);
    } else {
      // Extra-life heart collectible!
      this.hearts += 1;
      const expr = pickDifferent(HEART_POOL, this.reactionExpr);
      if (this.lives < MAX_LIVES) {
        this.lives += 1;
        this.triggerReaction(expr, '생명 +1!', 0.95);
        this.spawnPop(cx, cy - 26, '하트 +1', '#e25c79', 1.28);
      } else {
        this.score += 100;
        this.triggerReaction(expr, '하트 가득!', 0.95);
        this.spawnPop(cx, cy - 26, '+100', '#e25c79', 1.28);
      }
      this.spawnSparkles(cx, cy, 'heart', 12);
      this.emitHud(true);
    }
  }

  private useExtraLife() {
    this.lives = Math.max(1, this.lives - 1);
    this.invincibleTimer = INVINCIBLE_DURATION;
    this.shakeTimer = 0.25;
    this.squashX = 1.2;
    this.squashY = 0.82;
    sound.playLifeSaved();
    this.triggerReaction('puff', '휴, 살았다!', 1.05);
    const cx = this.lastPlayerRect.x + this.lastPlayerRect.w / 2;
    const cy = this.lastPlayerRect.y + this.lastPlayerRect.h * 0.4;
    this.spawnSparkles(cx, cy, 'heart', 8);
    this.spawnPop(cx, cy - 22, '하트 -1', '#e25c79', 1.15);
    this.emitHud(true);
  }

  private handleGameOver(cause: ObstacleKind) {
    this.phase = 'GAME_OVER';
    this.bonkTime = 0;
    this.shakeTimer = 0.35;
    this.squashX = 1.25;
    this.squashY = 0.78;
    const causeNames: Record<ObstacleKind, string> = {
      log: '통나무에 쿵!',
      hedge: '덤불에 쿵!',
      pebble: '돌멩이에 쿵!',
      mushroom: '버섯에 쿵!',
      crate: '상자에 쿵!',
      fence: '울타리에 쿵!',
    };
    this.deathCause = causeNames[cause];
    this.lastGameOverExpr = pickDifferent(GAME_OVER_POOL, null);
    this.triggerReaction(this.lastGameOverExpr, this.lastGameOverExpr === 'pale' ? '어억!' : '아야...', 1.8);
    sound.playBonk();

    const finalScore = Math.floor(this.score);
    if (finalScore >= this.bestScore) {
      this.bestScore = finalScore;
      saveBestScore(finalScore);
    }
    addTotalClovers(this.clovers);

    const cx = this.lastPlayerRect.x + this.lastPlayerRect.w / 2;
    const cy = this.lastPlayerRect.y + this.lastPlayerRect.h * 0.4;
    this.spawnSparkles(cx, cy, 'star', 10);
    this.emitHud(true);
  }

  private spawnDustBurst(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.PI + (Math.random() - 0.5) * Math.PI;
      const spd = 28 + Math.random() * 60;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.45 - 12,
        size: 5 + Math.random() * 6,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.2,
        color: '#f0ead8',
        shape: 'dust',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  private spawnSparkles(x: number, y: number, shape: Particle['shape'], count: number) {
    const colors: Record<Particle['shape'], string[]> = {
      star: ['#ffe58f', '#b9e4f0', '#ffffff'],
      clover: ['#a5cf7e', '#c6e8a6', '#ffe58f'],
      heart: ['#f6a8b2', '#fbd2d7', '#ffe58f'],
      circle: ['#fff', '#ffe58f'],
      dust: ['#f0ead8'],
    };
    const palette = colors[shape];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 65 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        size: 7 + Math.random() * 7,
        life: 0,
        maxLife: 0.52 + Math.random() * 0.28,
        color: palette[i % palette.length],
        shape,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
      });
    }
  }

  private spawnPop(x: number, y: number, text: string, color: string, scale = 1) {
    this.pops.push({
      id: this.nextEntityId++,
      x,
      y,
      vy: -54,
      text,
      color,
      life: 0,
      maxLife: 0.72,
      scale,
    });
  }

  private updateEffects(dt: number) {
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.shape === 'dust' ? 30 : 210) * dt;
      p.rotation += p.vRot * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);

    for (const pop of this.pops) {
      pop.life += dt;
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }
    this.pops = this.pops.filter((pop) => pop.life < pop.maxLife);
  }

  private render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const m = getTrackMetrics(w, h);

    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = (this.shakeTimer / 0.35) * 7;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // 1. Sky, pastel stars, dashed clouds, rolling hills
    drawSkyAndHills(ctx, w, h, m.horizonY, this.elapsed, this.stars, this.clouds);

    // 2. Meadow & 3-lane track
    drawTrack(ctx, w, h, m, this.scrollOffset);

    // 3. Collect all depth-sorted render items (side props, collectibles, obstacles, player!)
    const drawList: { z: number; draw: () => void }[] = [];

    for (const p of this.sideProps) {
      drawList.push({
        z: p.z,
        draw: () => drawSideProp(ctx, p, m, w, this.sprites, this.elapsed),
      });
    }
    for (const c of this.collectibles) {
      if (!c.collected && c.z >= 0.005) {
        drawList.push({
          z: c.z,
          draw: () => drawCollectible(ctx, c, m, this.elapsed),
        });
      }
    }
    for (const o of this.obstacles) {
      drawList.push({
        z: o.z,
        draw: () => drawObstacle(ctx, o, m, this.elapsed),
      });
    }

    // Player sits at PLAYER_Z
    drawList.push({
      z: PLAYER_Z + 0.001,
      draw: () => this.drawPlayer(ctx, m),
    });

    drawList.sort((a, b) => a.z - b.z);
    for (const item of drawList) {
      item.draw();
    }

    // 4. Particles & floating score pops
    this.drawParticles(ctx);
    this.drawPops(ctx);

    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, m: ReturnType<typeof getTrackMetrics>) {
    const { y, halfW, scale } = depthToScreen(PLAYER_Z, m);
    const x = laneToX(this.lanePos, halfW, m.centerX);

    // Jump offset scaled cleanly to viewport
    const jumpNorm = Math.min(1.5, this.jumpY / 104);
    const jumpPx = this.jumpY * (this.height / 720);

    // Cute bouncy running hop cycle
    const runBounce =
      this.phase === 'PLAYING' && !this.isJumping
        ? Math.abs(Math.sin(this.runTime * (9 + this.speed * 6))) * 10 * scale
        : this.phase === 'TITLE'
        ? Math.abs(Math.sin(this.elapsed * 3.2)) * 6 * scale
        : 0;

    // Ground shadow shrinks smoothly when jumping (and even more on double jump!)
    const shadowScale = Math.max(0.32, 1 - jumpNorm * 0.42);
    ctx.save();
    ctx.fillStyle = 'rgba(92, 64, 51, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4 * scale, 48 * scale * shadowScale, 12 * scale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Pick original extracted sprite image (fallback to normal/hero if loading)
    const img = this.sprites[this.expression] || this.sprites.normal || this.sprites.hero;
    const baseW = Math.min(this.width * 0.275, 118) * (scale / 1.05);

    let targetW = baseW;
    let targetH = baseW * 0.8;
    if (img && img.naturalWidth > 0) {
      // Preserve exact original aspect ratio — NEVER stretch or distort!
      targetH = targetW * (img.naturalHeight / img.naturalWidth);
      // Slight balance so tall poses (clover/silly) match normal body mass
      const maxH = baseW * 0.96;
      if (targetH > maxH) {
        const k = maxH / targetH;
        targetW *= k;
        targetH = maxH;
      }
    }

    const spinTilt = this.doubleJumpSpin > 0 ? Math.sin(this.doubleJumpSpin * Math.PI * 2) * 0.22 : 0;
    const tilt =
      this.phase === 'PLAYING'
        ? this.laneVel * 0.032 + spinTilt + (this.isJumping ? Math.sin(this.elapsed * 9) * 0.045 : 0)
        : this.phase === 'GAME_OVER'
        ? Math.sin(this.bonkTime * 10) * Math.exp(-this.bonkTime * 2.5) * 0.24
        : Math.sin(this.elapsed * 2.4) * 0.025;

    const drawY = y - jumpPx - runBounce;
    this.lastPlayerRect = {
      x: x - targetW / 2,
      y: drawY - targetH,
      w: targetW,
      h: targetH,
    };

    ctx.save();
    // Soft blink while temporarily invincible after using an extra life
    if (this.invincibleTimer > 0 && Math.floor(this.invincibleTimer * 12) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    ctx.translate(x, drawY);
    ctx.rotate(tilt);
    ctx.scale(this.squashX, this.squashY);

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -targetW / 2, -targetH, targetW, targetH);
    }
    ctx.restore();

    // Cute orbiting bonk stars when game over!
    if (this.phase === 'GAME_OVER') {
      for (let i = 0; i < 3; i++) {
        const angle = this.elapsed * 3.8 + (i * Math.PI * 2) / 3;
        const sx = x + Math.cos(angle) * targetW * 0.45;
        const sy = drawY - targetH - 12 + Math.sin(angle) * 9;
        drawRoundedStar(ctx, sx, sy, 9, '#ffe58f', INK, 2, angle);
      }
    }

    // Soft dashed-white speech puff bubble right above Gorongi (exact Sheet 3 aesthetic!)
    if (this.bubbleTimer > 0 && this.reactionLabel && this.phase === 'PLAYING') {
      const alpha = Math.min(1, this.bubbleTimer * 4);
      ctx.save();
      ctx.globalAlpha = alpha;
      const bx = Math.min(this.width - 54, Math.max(54, x + (this.targetLane === 2 ? -24 : this.targetLane === 0 ? 24 : 0)));
      const by = Math.max(m.horizonY - 12, drawY - targetH - 22);
      ctx.font = '700 15px Jua, Nunito, sans-serif';
      const tw = ctx.measureText(this.reactionLabel).width;
      const bw = Math.max(48, tw + 22);
      const bh = 28;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = '#c2dce4';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 14);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.reactionLabel, bx, by + 1);
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t * t);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.shape === 'dust' || p.shape === 'circle') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'star') {
        drawRoundedStar(ctx, p.x, p.y, p.size * (1 - t * 0.3), p.color, INK, 1.5, p.rotation);
      } else if (p.shape === 'clover') {
        drawClover(ctx, p.x, p.y, p.size * 1.15 * (1 - t * 0.2), false, p.color);
      } else if (p.shape === 'heart') {
        drawHeart(ctx, p.x, p.y, p.size * 1.1 * (1 - t * 0.2), p.color);
      }
      ctx.restore();
    }
  }

  private drawPops(ctx: CanvasRenderingContext2D) {
    for (const pop of this.pops) {
      const t = pop.life / pop.maxLife;
      const alpha = Math.max(0, 1 - Math.pow(t, 1.6));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(18 * pop.scale)}px Jua, Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  private emitHud(force: boolean) {
    if (!force && !this.ready) return;
    this.onHud({
      phase: this.phase,
      score: Math.floor(this.score),
      bestScore: this.bestScore,
      isNewBest: this.isNewBest,
      clovers: this.clovers,
      peaches: this.peaches,
      hearts: this.hearts,
      lives: this.lives,
      maxLives: MAX_LIVES,
      isInvincible: this.invincibleTimer > 0,
      jumpsRemaining: this.jumpsRemaining,
      speedLevel: this.speedLevel,
      combo: this.combo,
      expression: this.expression,
      reactionLabel: this.reactionLabel,
      muted: this.muted,
      distanceMeters: Math.floor(this.distanceMeters),
      deathCause: this.deathCause,
    });
  }
}
