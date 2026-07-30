/**
 * FeedbackModal
 *
 * Post-game feedback questionnaire driven entirely by game.config.js.
 *
 * Usage (wired in main.js):
 *
 *   const feedback = new FeedbackModal();
 *   feedback.onDismiss = () => screens.show('menu');
 *
 *   // Call this when the game finishes its first playthrough:
 *   game.onGameComplete = () => feedback.open();
 *
 * The modal is cookie-gated: once the player submits or skips, the
 * cookie is written and open() becomes a no-op for future visits.
 *
 * Submits answers as JSON to send_feedback.php.
 */

import { GAME_CONFIG } from '../game.config.js';

const cfg = GAME_CONFIG.feedback;

// ------------------------------------------------------------------
// Cookie helpers
// ------------------------------------------------------------------

function getCookie(name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp('(?:^|; )' + escaped + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

function setCookie(name, value, days) {
  const expires = days > 0
    ? `; expires=${new Date(Date.now() + days * 864e5).toUTCString()}`
    : '';
  document.cookie = `${name}=${encodeURIComponent(value)}${expires}; path=/; SameSite=Lax`;
}

// ------------------------------------------------------------------
// FeedbackModal
// ------------------------------------------------------------------

export class FeedbackModal {
  constructor() {
    this.onDismiss = null;

    this._overlay   = document.getElementById('feedback-modal');
    this._submitBtn = document.getElementById('btn-feedback-submit');
    this._skipBtn   = document.getElementById('btn-feedback-skip');
    this._errorEl   = document.getElementById('feedback-error');

    // Tracks selected values for rating and radio questions
    this._values = {};

    if (!cfg.enabled || !this._overlay) return;

    this._applyConfigText();
    this._buildQuestions();
    this._bindEvents();
  }

  // ------------------------------------------------------------------
  // Public API
  // ------------------------------------------------------------------

  /**
   * Opens the modal. No-ops if:
   *   - feedback is disabled in config
   *   - the cookie has already been set
   */
  open() {
    if (!cfg.enabled || !this._overlay) {
      this.onDismiss?.();
      return;
    }

    if (getCookie(cfg.cookieName)) {
      this.onDismiss?.();
      return;
    }

    this._overlay.classList.remove('hidden');
  }

  close() {
    setCookie(cfg.cookieName, '1', cfg.cookieDays);
    this._overlay.classList.add('hidden');
    this.onDismiss?.();
  }

  // ------------------------------------------------------------------
  // Setup
  // ------------------------------------------------------------------

  _applyConfigText() {
    const heading    = document.getElementById('feedback-heading');
    const subheading = document.getElementById('feedback-subheading');

    if (heading)    heading.textContent    = cfg.heading;
    if (subheading) subheading.textContent = cfg.subheading;
    if (this._submitBtn) this._submitBtn.textContent = cfg.submitLabel;
    if (this._skipBtn)   this._skipBtn.textContent   = cfg.skipLabel;
  }

  _buildQuestions() {
    const container = document.getElementById('feedback-questions');
    if (!container) return;

    container.innerHTML = '';

    for (const q of cfg.questions) {
      const group = document.createElement('div');
      group.className   = 'fb-question';
      group.dataset.qid = q.id;

      const label = document.createElement('p');
      label.className = 'fb-question-label';
      label.textContent = q.label;

      if (q.required) {
        const marker = document.createElement('span');
        marker.className   = 'fb-required';
        marker.textContent = ' *';
        label.appendChild(marker);
      }

      group.appendChild(label);
      group.appendChild(this._buildField(q));
      container.appendChild(group);
    }
  }

  _buildField(q) {
    switch (q.type) {

      case 'rating': {
        const row = document.createElement('div');
        row.className = 'fb-rating';

        for (let i = q.min; i <= q.max; i++) {
          const btn = document.createElement('button');
          btn.type        = 'button';
          btn.className   = 'fb-rating-btn';
          btn.textContent = String(i);
          btn.dataset.val = String(i);
          btn.addEventListener('click', () => {
            this._values[q.id] = i;
            row.querySelectorAll('.fb-rating-btn').forEach(b => {
              const v = Number(b.dataset.val);
              b.classList.toggle('selected', v <= i);
              b.classList.toggle('active',   v === i);
            });
          });
          row.appendChild(btn);
        }

        return row;
      }

      case 'radio': {
        const row = document.createElement('div');
        row.className = 'fb-radio-group';

        for (const option of q.options) {
          const btn = document.createElement('button');
          btn.type        = 'button';
          btn.className   = 'fb-radio-btn';
          btn.textContent = option;
          btn.addEventListener('click', () => {
            this._values[q.id] = option;
            row.querySelectorAll('.fb-radio-btn').forEach(b => {
              b.classList.toggle('selected', b.textContent === option);
            });
          });
          row.appendChild(btn);
        }

        return row;
      }

      case 'textarea': {
        const ta = document.createElement('textarea');
        ta.className   = 'fb-textarea';
        ta.dataset.qid = q.id;
        ta.placeholder = q.placeholder || '';
        ta.rows        = 3;
        return ta;
      }

      case 'text':
      default: {
        const input = document.createElement('input');
        input.type        = 'text';
        input.className   = 'fb-input';
        input.dataset.qid = q.id;
        input.placeholder = q.placeholder || '';
        return input;
      }
    }
  }

  // ------------------------------------------------------------------
  // Form handling
  // ------------------------------------------------------------------

  _bindEvents() {
    this._submitBtn?.addEventListener('click', () => this._submit());
    this._skipBtn?.addEventListener('click',   () => this.close());
  }

  async _submit() {
    const answers = this._collectAnswers();

    // Validate required questions
    const missing = cfg.questions.filter(q => {
      if (!q.required) return false;
      const a = answers.find(a => a.questionId === q.id);
      return !a?.value;
    });

    if (missing.length > 0) {
      this._showError('Please answer all required questions before submitting.');
      return;
    }

    this._showError('');
    this._setSubmitting(true);

    try {
      const res = await fetch('send_feedback.php', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          gameName: GAME_CONFIG.gameName,
          answers,
        }),
      });

      const data = await res.json().catch(() => ({ success: false, error: 'Invalid server response' }));

      if (!data.success) throw new Error(data.error || 'Unknown server error');

      this._showThanks();

    } catch (err) {
      console.error('[FeedbackModal] Submission failed:', err);
      this._showError('Could not send feedback right now. You can skip if you like.');
      this._setSubmitting(false);
    }
  }

  _collectAnswers() {
    const container = document.getElementById('feedback-questions');
    const answers   = [];

    for (const q of cfg.questions) {
      let value = null;

      if (q.type === 'rating' || q.type === 'radio') {
        value = this._values[q.id] ?? null;
      } else if (q.type === 'textarea') {
        value = container?.querySelector(`textarea[data-qid="${q.id}"]`)?.value.trim() || null;
      } else {
        value = container?.querySelector(`input[data-qid="${q.id}"]`)?.value.trim() || null;
      }

      answers.push({ questionId: q.id, label: q.label, value });
    }

    return answers;
  }

  _setSubmitting(submitting) {
    if (!this._submitBtn) return;
    this._submitBtn.disabled    = submitting;
    this._submitBtn.textContent = submitting ? 'Sending...' : cfg.submitLabel;
  }

  _showError(msg) {
    if (!this._errorEl) return;
    this._errorEl.textContent = msg;
    this._errorEl.classList.toggle('hidden', !msg);
  }

  _showThanks() {
    const body = document.getElementById('feedback-body');
    if (body) {
      body.innerHTML = `
        <div class="fb-thanks">
          <div class="fb-thanks-icon">&#10003;</div>
          <p class="fb-thanks-text">Thank you for your feedback!</p>
        </div>
      `;
    }
    setTimeout(() => this.close(), 2200);
  }
}
