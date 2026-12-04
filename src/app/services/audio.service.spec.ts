import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { AudioService } from './audio.service';
import { SettingsService } from './settings.service';

/**
 * ONE audio button per word: the first 3 hearings play at the normal speed, the
 * 4th plays the slow clip, then the cycle starts over. The icon replays its wave animation
 * on every play via `playSeq`, and `playKind` says which speed is sounding.
 */
describe('AudioService hearings and play signals', () => {
  let audio: AudioService;
  /** The rate each hearing was played at (undefined = the normal speed). */
  let rates: Array<number | undefined>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AudioService,
        { provide: HttpClient, useValue: { get: () => of({}) } },
        { provide: SettingsService, useValue: { audioSpeed: () => 1 } },
      ],
    });
    audio = TestBed.inject(AudioService);
    rates = [];
    // No real audio in tests: record the rate the (TTS fallback) path is asked for.
    vi.spyOn(audio, 'playTts').mockImplementation(async (_text: string, _lang: string, rate?: number) => {
      rates.push(rate);
      return { ok: true };
    });
  });

  const hear = async (text: string, times: number) => { for (let i = 0; i < times; i++) await audio.playWord(text, null, 'fr'); };

  it('uses the Slow setting for every hearing and never the extra slowdown', async () => {
    const slowSettings = { audioSpeed: () => 0.75 };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: SettingsService, useValue: slowSettings }] });
    const slowAudio = TestBed.inject(AudioService);
    const slowRates: (number | undefined)[] = [];
    vi.spyOn(slowAudio, 'playTts').mockImplementation(async (_t: string, _l: string, rate?: number) => { slowRates.push(rate); return { ok: true }; });
    for (let i = 0; i < 4; i++) await slowAudio.playWord('bonjour', null, 'fr');
    expect(slowRates).toEqual([undefined, undefined, undefined, undefined]);
  });

  it('plays every hearing at the normal rate (the 4th uses the slow clip, not a multiplier)', async () => {
    await hear('bonjour', 4);
    expect(rates).toEqual([undefined, undefined, undefined, undefined]);
  });

  it('keeps the normal rate for every later hearing of the same word', async () => {
    await hear('bonjour', 8);
    expect(rates).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
  });

  it('counts a page\'s own auto-play as the first hearing', async () => {
    await audio.playWord('merci', null, 'fr');            // auto-play on arrival
    await hear('merci', 2);                                // two taps
    await audio.playWord('merci', null, 'fr');            // the 4th hearing
    expect(rates).toEqual([undefined, undefined, undefined, undefined]);
  });

  it('starts over for a different word, and ignores case / spacing / apostrophe style', async () => {
    await hear('bonjour', 2);
    await hear('merci', 3);                                // new word: 3 normal hearings
    expect(rates).toEqual([undefined, undefined, undefined, undefined, undefined]);
    rates = [];
    await audio.playWord("L’eau", null, 'fr');
    await audio.playWord("  l'EAU ", null, 'fr');         // same word, written differently
    await audio.playWord("l'eau", null, 'fr');
    await audio.playWord("l'eau", null, 'fr');
    expect(rates).toEqual([undefined, undefined, undefined, undefined]);
  });

  it('bumps playSeq on EVERY play, including repeats of the same word', async () => {
    const start = audio.playSeq();
    await hear('bonjour', 4);
    expect(audio.playSeq()).toBe(start + 4);
  });

  it('reports which speed started: normal, then slow on the 4th', () => {
    void audio.playWord('merci', null, 'fr');
    expect(audio.playKind()).toBe('normal');
    void audio.playWord('merci', null, 'fr');
    void audio.playWord('merci', null, 'fr');
    void audio.playWord('merci', null, 'fr');
    expect(audio.playKind()).toBe('slow');
  });
});

describe('AudioService when nothing can play', () => {
  it('does not leave the icon "playing" when there is no clip and no voice', async () => {
    TestBed.configureTestingModule({
      providers: [
        AudioService,
        { provide: HttpClient, useValue: { get: () => of({}) } },
        { provide: SettingsService, useValue: { audioSpeed: () => 1 } },
      ],
    });
    const audio = TestBed.inject(AudioService);
    await audio.playWord('inconnu', null, 'fr');
    expect(audio.playKind()).toBeNull();
  });

  it('fails silently (no reason, so no toast) when there is no clip and no voice', async () => {
    TestBed.configureTestingModule({
      providers: [
        AudioService,
        { provide: HttpClient, useValue: { get: () => of({}) } },
        { provide: SettingsService, useValue: { audioSpeed: () => 1 } },
      ],
    });
    const audio = TestBed.inject(AudioService);
    const res = await audio.playWord('inconnu', null, 'fr');
    expect(res.ok).toBe(false);
    expect(res.reason).toBeUndefined();
  });
});

describe('AudioService slow clip', () => {
  it('plays the bundled slow clip from the 4th hearing, with no playback-rate change', async () => {
    const manifest = { bonjour: { file: 'bonjour.mp3', source: 'tts', slow: true } };
    TestBed.configureTestingModule({
      providers: [
        AudioService,
        { provide: HttpClient, useValue: { get: () => of(manifest) } },
        { provide: SettingsService, useValue: { audioSpeed: () => 1 } },
      ],
    });
    const audio = TestBed.inject(AudioService);
    const calls: Array<{ url: string | null | undefined; rate: number | undefined }> = [];
    vi.spyOn(audio, 'playRecorded').mockImplementation(async (url, rate) => {
      calls.push({ url, rate });
      return true;
    });
    for (let i = 0; i < 4; i++) await audio.playWord('bonjour', null, 'fr');
    expect(calls.map(c => c.url)).toEqual([
      'assets/audio/fr/bonjour.mp3',
      'assets/audio/fr/bonjour.mp3',
      'assets/audio/fr/bonjour.mp3',
      'assets/audio/fr/slow/bonjour.mp3',
    ]);
    expect(calls.every(c => c.rate === 1)).toBe(true);
  });

  it('plays the slow clip on every hearing when Settings is Slow, at 1x', async () => {
    const manifest = { bonjour: { file: 'bonjour.mp3', source: 'tts', slow: true } };
    TestBed.configureTestingModule({
      providers: [
        AudioService,
        { provide: HttpClient, useValue: { get: () => of(manifest) } },
        { provide: SettingsService, useValue: { audioSpeed: () => 0.75 } },
      ],
    });
    const audio = TestBed.inject(AudioService);
    const calls: Array<{ url: string | null | undefined; rate: number | undefined }> = [];
    vi.spyOn(audio, 'playRecorded').mockImplementation(async (url, rate) => {
      calls.push({ url, rate });
      return true;
    });
    for (let i = 0; i < 2; i++) await audio.playWord('bonjour', null, 'fr');
    expect(calls).toEqual([
      { url: 'assets/audio/fr/slow/bonjour.mp3', rate: 1 },
      { url: 'assets/audio/fr/slow/bonjour.mp3', rate: 1 },
    ]);
  });

  it('slows the normal clip with the Slow rate only when no slow clip exists', async () => {
    const manifest = { bonjour: { file: 'bonjour.mp3', source: 'tts' } };
    TestBed.configureTestingModule({
      providers: [
        AudioService,
        { provide: HttpClient, useValue: { get: () => of(manifest) } },
        { provide: SettingsService, useValue: { audioSpeed: () => 0.75 } },
      ],
    });
    const audio = TestBed.inject(AudioService);
    const calls: Array<{ url: string | null | undefined; rate: number | undefined }> = [];
    vi.spyOn(audio, 'playRecorded').mockImplementation(async (url, rate) => {
      calls.push({ url, rate });
      return true;
    });
    await audio.playWord('bonjour', null, 'fr');
    expect(calls).toEqual([{ url: 'assets/audio/fr/bonjour.mp3', rate: 0.75 }]);
  });
});
