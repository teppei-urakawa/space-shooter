// ゲームループ・状態管理・衝突判定（Controller + Model状態保持）
import { DIFFICULTY, POWERUP_DEFS } from '../data/powerups.js';
import { ALIEN_TYPES, SHIP_COLORS }  from '../data/ships.js';
import { StarField }                 from '../models/StarField.js';
import { Particle }                  from '../models/Particle.js';
import { saveScore }                 from '../models/RankingModel.js';
import { GameRenderer }              from '../views/GameRenderer.js';
import { InputController }           from './InputController.js';

const ALIEN_POOL = ['drone', 'drone', 'drone', 'zigzag', 'zigzag', 'bomber', 'spinner'];

export class GameController {
  constructor({ canvas, hudView, screenManager, soundManager }) {
    this.canvas        = canvas;
    this.hudView       = hudView;
    this.screenManager = screenManager;
    this.soundManager  = soundManager;
    this.renderer      = new GameRenderer(canvas);

    this.selectedColor = SHIP_COLORS[0];
    this.selectedDiff  = 'normal';
    this.state         = this._createEmptyState();
    this.rafId         = null;

    this._resizeCanvas();
    window.addEventListener('resize', () => this._resizeCanvas());

    new InputController(canvas, {
      onMove: x => { if (this.state.player) this.state.player.targetX = x; },
      onDown: () => {},
      onUp:   () => {},
    });

    document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
    document.addEventListener('keydown', e => {
      if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && this.state.gameRunning) {
        this.togglePause();
      }
    });
  }

  _createEmptyState() {
    return {
      player: null,
      bullets: [], alienBullets: [], aliens: [],
      particles: [], powerupItems: [], starField: null,
      score: 0, level: 1, frameCount: 0, lives: 3,
      gameRunning: false, paused: false, mouseIsDown: false,
      screenFlash: { alpha: 0, color: '#ffffff', decay: 0.04 },
      bossWarning: { text: '', frames: 0, color: '#ff4400' },
      diffConfig: null,
    };
  }

  _resizeCanvas() {
    this.canvas.width  = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  initGame() {
    const { canvas } = this;
    const s = this.state;

    s.diffConfig = DIFFICULTY[this.selectedDiff];
    s.player = {
      x: canvas.width / 2, y: canvas.height - 80,
      targetX: canvas.width / 2,
      w: 72, h: 80,
      color: this.selectedColor.hex,
      glow:  this.selectedColor.glow,
      invincible: 0, shootCooldown: 0,
      activeItems: { twin: 0, spread: 0, rapid: 0, shield: false, laser: 0, freeze: 0 },
    };
    s.bullets      = [];
    s.alienBullets = [];
    s.aliens       = [];
    s.particles    = [];
    s.powerupItems = [];
    s.starField    = new StarField(canvas);
    s.score        = 0;
    s.level        = 1;
    s.frameCount   = 0;
    s.lives        = 3;
    s.gameRunning  = true;
    s.mouseIsDown  = false;
    s.screenFlash  = { alpha: 0, color: '#ffffff', decay: 0.04 };
    s.bossWarning  = { text: '', frames: 0, color: '#ff4400' };

    this.hudView.updateHUD(s.score, s.level, s.lives);
    this.hudView.updatePowerupHUD(s.player.activeItems);
    document.getElementById('game-overlay').style.display = 'none';
  }

  startGame() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.initGame();
    document.getElementById('pause-overlay').style.display = 'none';
    document.getElementById('btn-pause').textContent = '⏸';
    this.screenManager.show('game');
    this.soundManager.startBgm('game');
    this.rafId = requestAnimationFrame(() => this._loop());
  }

  togglePause() {
    const s = this.state;
    if (!s.gameRunning) return;
    s.paused = !s.paused;
    document.getElementById('pause-overlay').style.display = s.paused ? 'flex' : 'none';
    document.getElementById('btn-pause').textContent = s.paused ? '▶' : '⏸';
    if (s.paused) {
      s.mouseIsDown = false;
      this.soundManager.stopBgm();
    } else {
      this.soundManager.startBgm('game');
    }
  }

  // ── ゲームループ ────────────────────────────────────────

  _loop() {
    const s = this.state;
    if (s.gameRunning) {
      if (!s.paused) this._update();
      this.renderer.render(s);
      this.rafId = requestAnimationFrame(() => this._loop());
    } else {
      this.renderer.render(s);
    }
  }

  // ── 更新ロジック ────────────────────────────────────────

  _update() {
    const { state: s, canvas } = this;
    s.frameCount++;

    this._fireBullet();

    // プレイヤー移動
    const p = s.player;
    p.x += (p.targetX - p.x) * 0.12;
    p.x = Math.max(p.w / 2, Math.min(canvas.width - p.w / 2, p.x));
    if (p.invincible    > 0) p.invincible--;
    if (p.shootCooldown > 0) p.shootCooldown--;

    // パワーアップタイマー減少
    ['twin', 'spread', 'rapid', 'laser', 'freeze'].forEach(key => {
      if (p.activeItems[key] > 0) {
        p.activeItems[key]--;
        if (p.activeItems[key] === 0) this.hudView.updatePowerupHUD(p.activeItems);
      }
    });
    if (s.frameCount % 60 === 0) this.hudView.updatePowerupHUD(p.activeItems);

    // エフェクト減衰
    if (s.screenFlash.alpha > 0) s.screenFlash.alpha = Math.max(0, s.screenFlash.alpha - s.screenFlash.decay);
    if (s.bossWarning.frames > 0) s.bossWarning.frames--;

    // レベルアップ
    const newLevel = 1 + Math.floor(s.score / 500);
    if (newLevel !== s.level) {
      s.level = newLevel;
      this.hudView.updateHUD(s.score, s.level, s.lives);
    }

    // スポーン
    if (s.frameCount % Math.max(s.diffConfig.spawnRate - s.level * 3, 20) === 0) this._spawnAlien();

    // ボスフェーズ移行
    s.aliens.forEach(a => {
      if (!a.type.startsWith('boss')) return;
      if (a.bossPhase === 1 && a.hp <= a.maxHp * 0.55) {
        a.bossPhase    = 2;
        s.screenFlash  = { alpha: 0.65, color: a.color, decay: 0.022 };
        s.bossWarning  = { text: '⚡ PHASE 2 ⚡', frames: 120, color: a.color };
      }
      if (a.type === 'boss_hard' && a.bossPhase === 2 && a.hp <= a.maxHp * 0.28) {
        a.bossPhase    = 3;
        s.screenFlash  = { alpha: 0.95, color: '#ff2200', decay: 0.025 };
        s.bossWarning  = { text: '☠ BERSERK MODE ☠', frames: 160, color: '#ff2200' };
      }
    });

    // 自弾移動（ホーミング含む）
    s.bullets.forEach(b => {
      if (b.homing && b.target && !b.target.dead) {
        const dx   = b.target.cx - b.x;
        const dy   = b.target.cy - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 5) {
          const spd = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 7;
          b.vx += (dx / dist * spd - b.vx) * 0.13;
          b.vy += (dy / dist * spd - b.vy) * 0.13;
        }
        b.trail = b.trail || [];
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 8) b.trail.shift();
      }
      b.x += b.vx;
      b.y += b.vy;
    });
    s.bullets = s.bullets.filter(b => b.y > -20 && b.y < canvas.height + 20 && b.x > -30 && b.x < canvas.width + 30);

    const frozen = p.activeItems.freeze > 0;

    if (!frozen) s.alienBullets.forEach(b => { b.x += b.vx; b.y += b.vy; });
    s.alienBullets = s.alienBullets.filter(b => b.y < canvas.height + 20 && b.y > -30 && b.x > -30 && b.x < canvas.width + 30);

    s.powerupItems.forEach(item => { item.y += item.speed; item.angle += 0.04; });
    s.powerupItems = s.powerupItems.filter(item => item.y < canvas.height + 30);

    if (!frozen) s.aliens.forEach(a => this._updateAlienMovement(a));

    // LASERダメージ（4フレームごと）
    if (p.activeItems.laser > 0 && s.frameCount % 4 === 0) {
      s.aliens.forEach(a => {
        if (Math.abs(a.cx - p.x) < a.w / 2 + 8) {
          a.hp--;
          if (a.hp <= 0) this._killAlien(a);
        }
      });
      s.aliens = s.aliens.filter(a => !a.dead);
    }

    // 衝突：自弾 vs 宇宙人
    s.bullets.forEach(b => {
      s.aliens.forEach(a => {
        if (a.dead) return;
        if (this._rectOverlap(b.x - 4, b.y - 8, 8, 16, a.cx - a.w / 2, a.cy - a.h / 2, a.w, a.h)) {
          b.hit  = true;
          a.hp  -= (b.dmg || 1);
          if (a.hp <= 0) this._killAlien(a);
        }
      });
    });
    s.bullets = s.bullets.filter(b => !b.hit);
    s.aliens  = s.aliens.filter(a => !a.dead && a.cy < canvas.height + 80);

    // パワーアップ取得
    s.powerupItems = s.powerupItems.filter(item => {
      if (this._rectOverlap(item.x - 16, item.y - 16, 32, 32, p.x - 30, p.y - 40, 60, 80)) {
        this._applyPowerup(item);
        this._spawnExplosion(item.x, item.y, item.color, 10);
        return false;
      }
      return true;
    });

    // 衝突：宇宙人弾 / 宇宙人 vs プレイヤー
    if (p.invincible === 0) {
      s.alienBullets.forEach(b => {
        if (this._pointInRect(b.x, b.y, p.x - 20, p.y - 30, 40, 60)) {
          b.hit = true;
          this._takeDamage();
        }
      });
      s.alienBullets = s.alienBullets.filter(b => !b.hit);

      s.aliens.forEach(a => {
        if (this._rectOverlap(a.cx - a.w / 2, a.cy - a.h / 2, a.w, a.h, p.x - 24, p.y - 30, 48, 60)) {
          a.dead = true;
          this._spawnExplosion(a.cx, a.cy, a.color, 15);
          this._takeDamage();
        }
      });
      s.aliens = s.aliens.filter(a => !a.dead);
    }

    s.particles.forEach(pt => pt.update());
    s.particles = s.particles.filter(pt => !pt.isDead());
    s.starField.update();
  }

  // ── 射撃 ────────────────────────────────────────────────

  _fireBullet() {
    const { state: s } = this;
    const p = s.player;
    if (!p || p.shootCooldown > 0) return;
    p.shootCooldown = p.activeItems.rapid > 0 ? 5 : 12;

    this.soundManager.playShoot();
    const spd       = 14;
    const hasTwin   = p.activeItems.twin   > 0;
    const hasSpread = p.activeItems.spread > 0;

    if (hasSpread && hasTwin) {
      const angles = [-0.35, -0.18, 0, 0.18, 0.35];
      [0, -55, 55].forEach((off, i) => {
        const s2   = i === 0 ? spd : spd * 0.85;
        const yOff = i === 0 ? -40 : -28;
        angles.forEach(a => s.bullets.push({ x: p.x + off, y: p.y + yOff, vx: Math.sin(a) * s2, vy: -Math.cos(a) * s2 }));
      });
    } else if (hasSpread) {
      [-0.35, -0.18, 0, 0.18, 0.35].forEach(a => s.bullets.push({ x: p.x, y: p.y - 40, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd }));
    } else if (hasTwin) {
      s.bullets.push({ x: p.x,      y: p.y - 40, vx: 0, vy: -spd });
      s.bullets.push({ x: p.x - 55, y: p.y - 28, vx: 0, vy: -spd });
      s.bullets.push({ x: p.x + 55, y: p.y - 28, vx: 0, vy: -spd });
    } else {
      s.bullets.push({ x: p.x, y: p.y - 40, vx: 0, vy: -spd });
    }
  }

  // ── 宇宙人スポーン ────────────────────────────────────────

  _getBossType() {
    return this.selectedDiff === 'easy' ? 'boss_easy' : this.selectedDiff === 'hard' ? 'boss_hard' : 'boss';
  }

  _spawnAlien() {
    const { state: s, canvas } = this;
    const bossInterval = s.diffConfig.spawnRate * 55;
    const isBoss = s.frameCount > 0 && s.frameCount % bossInterval === 0;
    const typeId = isBoss ? this._getBossType() : ALIEN_POOL[Math.floor(Math.random() * ALIEN_POOL.length)];
    const tDef   = ALIEN_TYPES.find(t => t.id === typeId);

    s.aliens.push({
      type:  typeId,
      cx:    tDef.w / 2 + Math.random() * (canvas.width - tDef.w),
      cy:    -tDef.h / 2,
      w: tDef.w, h: tDef.h,
      hp: tDef.hp, maxHp: tDef.hp,
      score: tDef.score,
      color: tDef.color, glow: tDef.glow, label: tDef.label,
      speed: tDef.speedBase * s.diffConfig.speedMult * (1 + s.level * 0.08),
      phase: Math.random() * Math.PI * 2,
      angle: 0, shootTimer: 0, bossPhase: 1, yPhase: 0, spiralAngle: 0,
    });

    if (isBoss) {
      s.bossWarning = { text: `⚠ ${tDef.label} ⚠`, frames: 150, color: tDef.color };
      s.screenFlash = { alpha: 0.45, color: tDef.color, decay: 0.012 };
    }
  }

  // ── 宇宙人移動ロジック ────────────────────────────────────

  _updateAlienMovement(a) {
    const { state: s, canvas } = this;
    switch (a.type) {
      case 'drone':
        a.cy += a.speed;
        break;
      case 'zigzag':
        a.cy += a.speed * 0.7;
        a.phase += 0.04;
        a.cx = Math.max(a.w / 2, Math.min(canvas.width - a.w / 2, a.cx + Math.sin(a.phase) * 3));
        break;
      case 'bomber':
        a.speed = Math.min(a.speed + 0.015 * s.diffConfig.speedMult, 4);
        a.cy += a.speed;
        break;
      case 'spinner':
        a.cy += a.speed * 0.5;
        a.phase += 0.03;
        a.cx = Math.max(a.w / 2, Math.min(canvas.width - a.w / 2, a.cx + Math.cos(a.phase) * 2.5));
        a.angle += 0.06;
        break;
      case 'boss_easy': this._updateBossEasy(a);   break;
      case 'boss':      this._updateBossNormal(a); break;
      case 'boss_hard': this._updateBossHard(a);   break;
    }
  }

  _updateBossEasy(a) {
    const { state: s, canvas } = this;
    a.phase += 0.01 + (a.bossPhase >= 2 ? 0.006 : 0);
    a.cx = canvas.width / 2 + Math.sin(a.phase) * (canvas.width * 0.30);
    a.cy = Math.min(a.cy + 0.6, 135);
    a.shootTimer++;
    const interval = a.bossPhase >= 2 ? 50 : 78;
    if (a.shootTimer % interval === 0) {
      const count = a.bossPhase >= 2 ? 5 : 3;
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * 0.22;
        s.alienBullets.push({ x: a.cx, y: a.cy + a.h / 2, vx: Math.sin(off) * 2.8, vy: 2.8, color: a.color });
      }
      if (a.bossPhase >= 2) {
        const ang = Math.atan2(s.player.y - a.cy, s.player.x - a.cx);
        s.alienBullets.push({ x: a.cx, y: a.cy + a.h / 2, vx: Math.cos(ang) * 3.5, vy: Math.sin(ang) * 3.5, color: '#ffffff' });
      }
    }
  }

  _updateBossNormal(a) {
    const { state: s, canvas } = this;
    a.phase += 0.012;
    a.cx = canvas.width / 2 + Math.sin(a.phase) * (canvas.width * 0.35);
    a.cy = Math.min(a.cy + a.speed * 0.3, 120);
    a.shootTimer++;
    if (a.bossPhase >= 2) {
      if (a.shootTimer % 42 === 0) {
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI * 2) / 8;
          s.alienBullets.push({ x: a.cx, y: a.cy, vx: Math.cos(ang) * 3.5, vy: Math.sin(ang) * 3.5, color: '#ffdd00' });
        }
      }
    } else {
      if (a.shootTimer % 70 === 0) {
        const ang = Math.atan2(s.player.y - a.cy, s.player.x - a.cx);
        [-0.25, 0, 0.25].forEach(off => s.alienBullets.push({ x: a.cx, y: a.cy + a.h / 2, vx: Math.cos(ang + off) * 3, vy: Math.sin(ang + off) * 3, color: '#ffdd00' }));
      }
    }
  }

  _updateBossHard(a) {
    const { state: s, canvas } = this;
    const speedBonus = (a.bossPhase >= 2 ? 0.008 : 0) + (a.bossPhase >= 3 ? 0.01 : 0);
    a.phase  += 0.015 + speedBonus;
    a.yPhase += 0.008;
    a.cx = canvas.width / 2 + Math.sin(a.phase) * (canvas.width * 0.38);
    a.cy += (110 + Math.sin(a.yPhase) * 55 - a.cy) * 0.03;
    a.shootTimer++;

    if (a.bossPhase >= 3 && a.shootTimer % 18 === 0) {
      for (let i = 0; i < 12; i++) {
        const ang = (i * Math.PI * 2) / 12 + a.shootTimer * 0.04;
        s.alienBullets.push({ x: a.cx, y: a.cy, vx: Math.cos(ang) * 4.2, vy: Math.sin(ang) * 4.2, color: '#ff2244' });
      }
    }
    if (a.bossPhase >= 2 && a.shootTimer % 35 === 0) {
      for (let i = 0; i < 4; i++) {
        const ang = a.spiralAngle + (i * Math.PI / 2);
        s.alienBullets.push({ x: a.cx, y: a.cy, vx: Math.cos(ang) * 3.5, vy: Math.sin(ang) * 3.5, color: '#ff8800' });
      }
      a.spiralAngle += 0.4;
    }
    const aimInterval = a.bossPhase >= 2 ? 38 : 52;
    if (a.shootTimer % aimInterval === 0) {
      const ang = Math.atan2(s.player.y - a.cy, s.player.x - a.cx);
      [-0.18, 0.18].forEach(off => s.alienBullets.push({ x: a.cx, y: a.cy, vx: Math.cos(ang + off) * 4.8, vy: Math.sin(ang + off) * 4.8, color: '#ff2244' }));
    }
  }

  // ── パワーアップ・戦闘処理 ────────────────────────────────

  _spawnExplosion(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) this.state.particles.push(new Particle(x, y, color));
  }

  _spawnPowerup(x, y) {
    const def = POWERUP_DEFS[Math.floor(Math.random() * POWERUP_DEFS.length)];
    this.state.powerupItems.push({ x, y, type: def.id, color: def.color, glow: def.glow, label: def.label, duration: def.duration, speed: 1.8, angle: 0 });
  }

  _applyPowerup(item) {
    const { state: s } = this;
    this.soundManager.playPowerup();
    switch (item.type) {
      case 'nova':    this._applyNovaBomb();      return;
      case 'missile': this._applyMissileStrike(); return;
      case 'shield':  s.player.activeItems.shield = true; break;
      default: {
        const def = POWERUP_DEFS.find(d => d.id === item.type);
        if (def) s.player.activeItems[item.type] = def.duration;
      }
    }
    this.hudView.updatePowerupHUD(s.player.activeItems);
  }

  _applyNovaBomb() {
    const { state: s } = this;
    s.aliens.forEach(a => {
      const isBoss = a.type.startsWith('boss');
      a.hp -= isBoss ? 10 : a.maxHp + 1;
      this._spawnExplosion(a.cx, a.cy, a.color, isBoss ? 30 : 12);
      if (a.hp <= 0) { a.dead = true; s.score += a.score * (this.selectedDiff === 'hard' ? 2 : 1); }
    });
    s.aliens       = s.aliens.filter(a => !a.dead);
    s.alienBullets = [];
    s.screenFlash  = { alpha: 0.9, color: '#ff5500', decay: 0.03 };
    s.bossWarning  = { text: '⚡ NOVA BLAST ⚡', frames: 100, color: '#ff8800' };
    this.hudView.updateHUD(s.score, s.level, s.lives);
    this.hudView.updatePowerupHUD(s.player.activeItems);
  }

  _applyMissileStrike() {
    const { state: s } = this;
    s.aliens.forEach(target => {
      s.bullets.push({ x: s.player.x + (Math.random() - 0.5) * 24, y: s.player.y - 40, vx: (Math.random() - 0.5) * 2, vy: -7, target, homing: true, dmg: 3, trail: [] });
    });
    s.bossWarning = { text: '🚀 MISSILE STRIKE', frames: 90, color: '#ff9900' };
    this.hudView.updatePowerupHUD(s.player.activeItems);
  }

  _killAlien(a) {
    const { state: s } = this;
    const isBoss = a.type.startsWith('boss');
    a.dead   = true;
    s.score += a.score * (this.selectedDiff === 'hard' ? 2 : 1);
    this._spawnExplosion(a.cx, a.cy, a.color, isBoss ? 60 : 20);
    if (isBoss) {
      this.soundManager.playBossExplosion();
      for (let i = 0; i < 3; i++) this._spawnPowerup(a.cx + (Math.random() - 0.5) * 80, a.cy + (Math.random() - 0.5) * 40);
      s.screenFlash = { alpha: 1.0, color: '#ffffff', decay: 0.028 };
      s.bossWarning = { text: '★ BOSS DEFEATED ★', frames: 200, color: '#ffd700' };
    } else {
      this.soundManager.playExplosion();
      if (Math.random() < 0.3) this._spawnPowerup(a.cx, a.cy);
    }
    this.hudView.updateHUD(s.score, s.level, s.lives);
  }

  _takeDamage() {
    const { state: s } = this;
    if (s.player.activeItems.shield) {
      s.player.activeItems.shield = false;
      s.player.invincible = 60;
      this._spawnExplosion(s.player.x, s.player.y, '#ffd700', 10);
      this.hudView.updatePowerupHUD(s.player.activeItems);
      this.soundManager.playDamage();
      return;
    }
    s.lives--;
    s.player.invincible = 120;
    this._spawnExplosion(s.player.x, s.player.y, s.player.glow, 12);
    this.soundManager.playDamage();
    this.hudView.updateHUD(s.score, s.level, s.lives);
    if (s.lives <= 0) this._endGame();
  }

  _endGame() {
    const { state: s } = this;
    s.gameRunning = false;
    s.mouseIsDown = false;
    this.soundManager.stopBgm();
    this.soundManager.playGameOver();
    saveScore(s.score, this.selectedColor.id, this.selectedDiff);
    document.getElementById('overlay-score').textContent = s.score.toLocaleString();
    document.getElementById('game-overlay').style.display = 'flex';
  }

  // ── ユーティリティ ────────────────────────────────────────

  _rectOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  _pointInRect(px, py, rx, ry, rw, rh) {
    return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
  }
}
