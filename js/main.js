/**
 * main.js — Entry Point
 *
 * Boots the application, wires all modules together, and drives
 * the top-level flow:  Loading -> Menu -> Game -> [Feedback] -> Menu
 *
 * GameScreen is selected at runtime based on GAME_CONFIG.gameMode:
 *   '3d' → GameScreen.js   (Three.js / WebGL)
 *   '2d' → GameScreen2D.js (Canvas 2D API)
 */

import { GAME_CONFIG }  from '../game.config.js';
import { AudioManager } from './AudioManager.js';
import { ScreenManager } from './ScreenManager.js';
import { LoadingScreen } from './LoadingScreen.js';
import { MenuScreen }    from './MenuScreen.js';
import { SettingsModal } from './SettingsModal.js';
import { FeedbackModal } from './FeedbackModal.js';

// ------------------------------------------------------------------
// Apply game metadata from config to the DOM
// ------------------------------------------------------------------

function applyGameConfig() {
  document.title = GAME_CONFIG.gameName;

  const setText = (selector, value, all = false) => {
    const targets = all
      ? document.querySelectorAll(selector)
      : [document.querySelector(selector)];
    targets.forEach(el => { if (el) el.textContent = value; });
  };

  setText('.game-title',   GAME_CONFIG.gameName,    true);
  setText('.game-eyebrow', GAME_CONFIG.gameEyebrow, true);
  setText('.game-tagline', GAME_CONFIG.gameTagline, true);
  setText('.menu-footer p',
    `Made in ${GAME_CONFIG.jamDuration} for ${GAME_CONFIG.jamName}`
  );
}

// ------------------------------------------------------------------
// Bootstrap
// ------------------------------------------------------------------

async function main() {
  applyGameConfig();

  // Core services
  const audio   = new AudioManager();
  const screens = new ScreenManager();

  // UI modules
  const loading  = new LoadingScreen();
  const menu     = new MenuScreen();
  const settings = new SettingsModal(audio);
  const feedback = new FeedbackModal();

  // After feedback is dismissed (submitted or skipped), return to menu
  feedback.onDismiss = () => screens.show('menu');

  // GameScreen is created lazily on first play. The class is chosen
  // dynamically so Three.js is never loaded in 2D mode.
  let game = null;

  // ------------------------------------------------------------------
  // Loading -> Menu
  // ------------------------------------------------------------------

  screens.current = 'loading';

  await loading.run();
  await screens.show('menu');

  // ------------------------------------------------------------------
  // Menu wiring
  // ------------------------------------------------------------------

  menu.onStartGame = async () => {
    audio.init();

    if (!game) {
      // Dynamic import keeps unused renderer out of the bundle
      const mod = GAME_CONFIG.gameMode === '2d'
        ? await import('./GameScreen2D.js')
        : await import('./GameScreen.js');

      const GameScreenClass = GAME_CONFIG.gameMode === '2d'
        ? mod.GameScreen2D
        : mod.GameScreen;

      game = new GameScreenClass(audio);

      game.onOpenSettings = () => settings.open();

      game.onMainMenu = async () => {
        game.stop();
        await screens.show('menu');
      };

      /**
       * onGameComplete fires when the developer calls
       *   this.onGameComplete?.()
       * inside their GameScreen logic. The feedback modal opens
       * once; subsequent completions skip straight to menu.
       */
      game.onGameComplete = async () => {
        game.stop();
        feedback.open();
        // onDismiss above handles the transition to menu
      };
    }

    await screens.show('game');
    game.start();
  };

  menu.onOpenSettings = () => {
    audio.init();
    settings.open();
  };
}

main().catch(err => {
  console.error('[main] Unhandled error during startup:', err);
});
