/**
 * Feedback Sound Service
 *
 * Plays the short success / buzzer effects that accompany green (correct) and
 * red (incorrect) answer feedback on the practice screens. Clips are bundled in
 * assets, so they play offline. Web/no-audio environments degrade to no-ops.
 *
 * @module app/services
 */

import { Injectable } from '@angular/core';

const SUCCESS_SRC = 'assets/audio/app%20audios/correct_answer.mp3';
const BUZZER_SRC = 'assets/audio/app%20audios/incorrect_answer.mp3';

/** Clips are mastered loud; play them at half volume so they sit under the
 *  word/lesson audio and never startle the learner. */
const FEEDBACK_VOLUME = 0.5;

@Injectable({ providedIn: 'root' })
export class FeedbackSoundService {
  private clips = new Map<string, HTMLAudioElement>();

  /** Green (correct) feedback. */
  playCorrect(): void {
    this.play(SUCCESS_SRC);
  }

  /** Red (incorrect) feedback. */
  playWrong(): void {
    this.play(BUZZER_SRC);
  }

  private play(src: string): void {
    if (typeof Audio === 'undefined') return;
    let el = this.clips.get(src);
    if (!el) {
      el = new Audio(src);
      el.volume = FEEDBACK_VOLUME;
      this.clips.set(src, el);
    }
    el.currentTime = 0;
    el.play().catch(() => { /* autoplay blocked or unsupported: stay silent */ });
  }
}
