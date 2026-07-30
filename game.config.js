/**
 * game.config.js — Central configuration for this game.
 *
 * Edit this file to set up a new game. Everything here cascades
 * through the application automatically:
 *
 *   gameName / gameEyebrow / gameTagline / jamName / jamDuration
 *     → Applied to all matching DOM elements on startup.
 *
 *   gameMode
 *     → '3d' loads GameScreen.js   (Three.js / WebGL)
 *     → '2d' loads GameScreen2D.js (Canvas 2D API, no Three.js)
 *
 *   feedback
 *     → Controls the post-game questionnaire.
 *     → IMPORTANT: keep feedback.emailTo in sync with the
 *       $config['to'] value at the top of send_feedback.php.
 */

export const GAME_CONFIG = {

  // ------------------------------------------------------------------
  // Identity
  // ------------------------------------------------------------------
  gameName:    'GAME TITLE',
  gameEyebrow: 'Game Jam Game',
  gameTagline: 'A short tagline goes here',
  jamName:     'XX Game Jam',
  jamDuration: 'XX hours',

  // ------------------------------------------------------------------
  // Renderer mode
  //   '3d' — Three.js WebGL renderer  (GameScreen.js)
  //   '2d' — Canvas 2D API renderer   (GameScreen2D.js)
  // ------------------------------------------------------------------
  gameMode: '3d',

  // ------------------------------------------------------------------
  // Post-game feedback questionnaire
  // ------------------------------------------------------------------
  feedback: {
    enabled:     true,

    /**
     * Where submitted feedback is emailed.
     * Must also be updated in send_feedback.php → $config['to'].
     */
    emailTo:     'you@example.com',

    /**
     * Cookie that prevents the modal from appearing more than once.
     * Use a unique name per game so cookies across games do not clash.
     */
    cookieName:  'feedback_submitted',
    cookieDays:  365,

    heading:     'How was the game?',
    subheading:  'Your feedback helps us improve. It takes less than a minute.',
    submitLabel: 'Send Feedback',
    skipLabel:   'Skip',

    /**
     * Question types:
     *
     *   rating   — numbered button row    { min, max }
     *   radio    — pill button group      { options: string[] }
     *   textarea — multi-line text field  { placeholder }
     *   text     — single-line text field { placeholder }
     *
     * Set required: true to block submission until answered.
     */
    questions: [
      {
        id:       'overall',
        type:     'rating',
        label:    'Overall, how would you rate the game?',
        min:      1,
        max:      5,
        required: true,
      },
      {
        id:          'enjoyed',
        type:        'textarea',
        label:       'What did you enjoy most?',
        placeholder: 'The art, the puzzles, the music...',
        required:    false,
      },
      {
        id:          'improve',
        type:        'textarea',
        label:       'What would you change or improve?',
        placeholder: 'Anything at all...',
        required:    false,
      },
      {
        id:       'play_again',
        type:     'radio',
        label:    'Would you play more games by this developer?',
        options:  ['Definitely', 'Maybe', 'Probably not'],
        required: false,
      },
    ],
  },
};
