/**
 * GameScreen2D
 *
 * 2D canvas renderer — a drop-in alternative to GameScreen.js for
 * games that do not need Three.js. Uses the native Canvas 2D API.
 *
 * Public API is identical to GameScreen (3D) so main.js can swap
 * between them transparently based on GAME_CONFIG.gameMode.
 *
 * How to signal game completion:
 *   When your game logic determines the run is over, call:
 *     this.onGameComplete?.();
 *   main.js will then open the feedback modal (if enabled).
 *
 * Replace _buildScene() with your actual game initialization and
 * update() with your per-frame logic.
 */

export class GameScreen2D {
  constructor(audioManager) {
    this.audioManager = audioManager;

    this.canvas = document.getElementById('game-canvas');
    this.ctx    = this.canvas.getContext('2d');

    this._animFrameId = null;
    this._running     = false;
    this._lastTime    = 0;
    this._elapsed     = 0;

    // Callbacks — assigned by main.js
    this.onOpenSettings = null;
    this.onMainMenu     = null;
    this.onGameComplete = null;

    this._resize();
    this._buildScene();
    this._bindHUD();
    this._bindResize();
  }

  // ------------------------------------------------------------------
  // Lifecycle
  // ------------------------------------------------------------------

  start() {
    if (this._running) return;
    this._running  = true;
    this._lastTime = performance.now();
    this._loop(this._lastTime);
  }

  stop() {
    this._running = false;
    if (this._animFrameId) {
      cancelAnimationFrame(this._animFrameId);
      this._animFrameId = null;
    }
  }

  // ------------------------------------------------------------------
  // Game loop
  // ------------------------------------------------------------------

  _loop(timestamp) {
    if (!this._running) return;
    this._animFrameId = requestAnimationFrame(t => this._loop(t));

    const delta = Math.min((timestamp - this._lastTime) / 1000, 0.1);
    this._lastTime = timestamp;
    this._elapsed += delta;

    this.update(delta, this._elapsed);
    this._render();
  }

  /**
   * Override this with your game logic.
   * @param {number} delta   - Seconds since last frame
   * @param {number} elapsed - Total seconds since start()
   */
  update(delta, elapsed) {
    // Animate placeholder shapes
    if (this._shapes) {
      for (const s of this._shapes) {
        s.x  += s.vx * delta;
        s.y  += s.vy * delta;
        s.rot += s.vr * delta;

        if (s.x - s.r < 0 || s.x + s.r > this.canvas.width)  s.vx *= -1;
        if (s.y - s.r < 0 || s.y + s.r > this.canvas.height) s.vy *= -1;
      }
    }
  }

  // ------------------------------------------------------------------
  // Scene setup
  // ------------------------------------------------------------------

  /**
   * Initialize your game world here.
   * Replace the placeholder content below with your actual assets.
   */
  _buildScene() {
    const W = this.canvas.width;
    const H = this.canvas.height;

    const palette = ['#6c63ff', '#a89aff', '#4fdfaa', '#ff6c6c', '#ffcc6c'];

    this._shapes = Array.from({ length: 7 }, (_, i) => ({
      x:   Math.random() * W,
      y:   Math.random() * H,
      r:   24 + Math.random() * 32,
      rot: Math.random() * Math.PI * 2,
      vx:  (Math.random() - 0.5) * 120,
      vy:  (Math.random() - 0.5) * 120,
      vr:  (Math.random() - 0.5) * 2,
      col: palette[i % palette.length],
      sides: 3 + (i % 5),
    }));
  }

  _render() {
    const ctx = this.ctx;
    const W   = this.canvas.width;
    const H   = this.canvas.height;

    // Background
    ctx.fillStyle = '#07070f';
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = '#18182a';
    ctx.lineWidth   = 1;
    const step = 48;
    for (let x = 0; x < W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Placeholder polygon shapes
    for (const s of this._shapes) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);

      ctx.shadowColor = s.col;
      ctx.shadowBlur  = 18;
      ctx.strokeStyle = s.col;
      ctx.lineWidth   = 2.5;
      ctx.beginPath();

      for (let i = 0; i < s.sides; i++) {
        const angle = (i / s.sides) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(angle) * s.r;
        const py = Math.sin(angle) * s.r;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }

      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------
  // HUD wiring
  // ------------------------------------------------------------------

  _bindHUD() {
    document.getElementById('btn-game-settings')?.addEventListener('click', () => {
      this.onOpenSettings?.();
    });

    document.getElementById('btn-main-menu')?.addEventListener('click', () => {
      this.stop();
      this.onMainMenu?.();
    });
  }

  // ------------------------------------------------------------------
  // Resize
  // ------------------------------------------------------------------

  _bindResize() {
    window.addEventListener('resize', () => this._resize());
  }

  _resize() {
    this.canvas.width  = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }
}
