/**
 * Audio lab (experiment) — compares the bundled recorded/Google clips with
 * Supertonic-3 audio generated on-device from the same French text.
 *
 * Two Supertonic-3 builds can be compared: the official model and the
 * askurios8 int8 quantisation. Both are downloaded on demand or picked from a
 * local folder; nothing is bundled and nothing here changes lesson content or
 * the audio service.
 *
 * @module app/audio-compare
 */
import {
  ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit, inject,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { BANDS, LESSONS, type BandDef, type Lesson } from '../maps/explore-plus/lessons/lessons';
import { SupertonicTts, encodeWav, type SupertonicVoice } from '../../services/supertonic-tts';

/** One manifest.json entry (scripts/gen-audio.mjs). */
interface ManifestEntry { file: string; source: string; voice?: string }

interface Row {
  key: string;
  text: string;
  en: string;
  kind: 'word' | 'sentence';
  recordedUrl?: string;
  recordedSource?: string;
}

interface LessonGroup { lesson: Lesson; rows: Row[] }

/** Progress and timings of one "Generate lesson" run (one engine, one lesson). */
interface LessonRun {
  lessonId: string;
  engineId: Engine['id'];
  total: number;
  done: number;
  running: boolean;
  items: { text: string; ms: number; cached: boolean }[];
  totalMs: number;
  error?: string;
}
interface BandGroup { band: BandDef; lessons: LessonGroup[] }

/** One on-device TTS build the lab can compare against the recorded clips. */
interface Engine {
  id: 'supertone' | 'askurios';
  label: string;
  /** Pinned Hugging Face base URL. */
  baseUrl: string;
  /** Files the download button fetches (relative to baseUrl). */
  files: string[];
  blobs: Map<string, Blob>;
  tts: SupertonicTts | null;
  voices: Map<string, SupertonicVoice>;
  voiceNames: string[];
  status: string;
  loading: boolean;
}

const SPEEDS = [
  { value: 0.75, label: 'Slow' },
  { value: 1, label: 'Normal' },
] as const; // Matches the app settings: Normal = 1x
const WASM_DIR = 'assets/ort/';
/** Pinned Supertone/supertonic-3 revision (see local-models notes). */
const SUPERTONE_URL = 'https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/';
/** Pinned askurios8/supertonic-3-int8 revision: weight-only int8 `onnx/` set (card lists Korean and English). */
const ASKURIOS_URL = 'https://huggingface.co/askurios8/supertonic-3-int8/resolve/95618f5d61cef4923c3b802a332fd603723718f7/';
const ONNX_FILES = [
  'onnx/duration_predictor.onnx', 'onnx/text_encoder.onnx', 'onnx/tts.json',
  'onnx/unicode_indexer.json', 'onnx/vector_estimator.onnx', 'onnx/vocoder.onnx',
];

@Component({
  selector: 'app-audio-compare',
  templateUrl: './audio-compare.page.html',
  styleUrls: ['./audio-compare.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AudioComparePage implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  readonly speeds = SPEEDS;
  groups: BandGroup[] = [];

  readonly engines: Engine[] = [
    {
      id: 'supertone', label: 'Supertonic-3 (official)', baseUrl: SUPERTONE_URL,
      files: [...ONNX_FILES, 'voice_styles/F1.json', 'voice_styles/F2.json', 'voice_styles/M1.json', 'voice_styles/M2.json'],
      blobs: new Map(), tts: null, voices: new Map(), voiceNames: [], status: 'Not loaded.', loading: false,
    },
    {
      id: 'askurios', label: 'Supertonic-3 int8 (askurios8)', baseUrl: ASKURIOS_URL,
      files: [...ONNX_FILES, 'voice_styles/F1.json', 'voice_styles/M1.json'],
      blobs: new Map(), tts: null, voices: new Map(), voiceNames: [], status: 'Not loaded.', loading: false,
    },
  ];

  private manifest: Record<string, ManifestEntry> = {};
  /** Voice shared by both engines (falls back to each engine's first voice). */
  voiceName = 'F1';
  speed: number = 1;
  /** Generated WAV object URLs, keyed by engine, speed, voice and text. */
  private clips = new Map<string, string>();
  private audio: HTMLAudioElement | null = null;
  busyKey: string | null = null;
  /** The engine tab in view; only its panel and buttons are shown. */
  activeEngine: Engine['id'] = 'supertone';
  lessonRun: LessonRun | null = null;

  get engine(): Engine {
    return this.engines.find(e => e.id === this.activeEngine) ?? this.engines[0];
  }

  selectEngine(id: Engine['id']): void {
    this.activeEngine = id;
    this.cdr.markForCheck();
  }

  /** Formats milliseconds as seconds for the lab summary. */
  fmt(ms: number): string {
    return (ms / 1000).toFixed(2) + ' s';
  }

  jumpTo(id: string): void {
    document.getElementById('band-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async ngOnInit(): Promise<void> {
    this.manifest = await firstValueFrom(
      this.http.get<Record<string, ManifestEntry>>('assets/audio/fr/manifest.json'),
    ).catch(() => ({}));
    this.groups = BANDS.map(band => ({
      band,
      lessons: LESSONS.filter(l => l.band === band.id).map(lesson => ({ lesson, rows: this.rowsFor(lesson) })),
    }));
    this.cdr.markForCheck();
  }

  ngOnDestroy(): void {
    this.audio?.pause();
    this.clips.forEach(url => URL.revokeObjectURL(url));
  }

  /** Words then sentences of a lesson, each with its recorded clip if any. */
  private rowsFor(lesson: Lesson): Row[] {
    const word = (text: string, en: string, i: number): Row => ({
      key: `${lesson.id}:w${i}`, text, en, kind: 'word', ...this.recorded(text),
    });
    const sentence = (text: string, en: string, i: number): Row => ({
      key: `${lesson.id}:s${i}`, text, en, kind: 'sentence', ...this.recorded(text),
    });
    return [
      ...lesson.words.map((w, i) => word(w.fr, w.en, i)),
      ...lesson.sentences.map((s, i) => sentence(s.fr, s.en, i)),
    ];
  }

  private recorded(text: string): { recordedUrl?: string; recordedSource?: string } {
    const entry = this.manifest[this.audioKey(text)];
    if (!entry) return {};
    return { recordedUrl: `assets/audio/fr/${entry.file}`, recordedSource: entry.source };
  }

  /** Mirrors AudioService.audioKey so manifest lookups match. */
  private audioKey(s: string): string {
    return s.normalize('NFC').replace(/[’‘]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim();
  }

  /** Reads a chosen folder (webkitdirectory) into the engine and loads it. */
  async onModelPicked(engine: Engine, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    engine.blobs = new Map();
    for (const file of Array.from(input.files ?? [])) {
      const rel = (file as File & { webkitRelativePath: string }).webkitRelativePath;
      const name = rel.split('/').slice(1).join('/');
      if (name.startsWith('onnx/') || name.startsWith('voice_styles/')) engine.blobs.set(name, file);
    }
    await this.loadEngine(engine);
  }

  /** Downloads the engine's pinned files from Hugging Face. Already-fetched files are kept. */
  async downloadEngine(engine: Engine): Promise<void> {
    engine.loading = true;
    const attempts = 3;
    try {
      for (const [i, name] of engine.files.entries()) {
        if (engine.blobs.has(name)) continue;
        engine.status = `Downloading ${name} (${i + 1}/${engine.files.length})…`;
        this.cdr.markForCheck();
        let lastError: unknown;
        for (let attempt = 1; attempt <= attempts; attempt++) {
          try {
            const res = await fetch(engine.baseUrl + name);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            engine.blobs.set(name, await res.blob());
            lastError = undefined;
            break;
          } catch (err) {
            lastError = err;
            engine.status = `Retrying ${name} (${attempt}/${attempts})…`;
            this.cdr.markForCheck();
            await new Promise(r => setTimeout(r, 2000 * attempt));
          }
        }
        if (lastError) throw lastError;
      }
    } catch (err) {
      engine.loading = false;
      engine.status = `Download failed (${(err as Error).message}). Press the button again to resume.`;
      this.cdr.markForCheck();
      return;
    }
    await this.loadEngine(engine);
  }

  /** Loads the ONNX sessions for one engine from its blobs. */
  private async loadEngine(engine: Engine): Promise<void> {
    const readFile = async (name: string): Promise<ArrayBuffer> => {
      const file = engine.blobs.get(name);
      if (!file) throw new Error(`Missing ${name}`);
      return file.arrayBuffer();
    };
    engine.loading = true;
    engine.status = 'Loading sessions… (first load can take a while)';
    this.cdr.markForCheck();
    try {
      engine.tts = await SupertonicTts.load(readFile, { wasmPaths: new URL(WASM_DIR, document.baseURI).href });
      engine.voices = new Map();
      engine.voiceNames = [...engine.blobs.keys()]
        .filter(n => n.startsWith('voice_styles/') && n.endsWith('.json'))
        .map(n => n.replace('voice_styles/', '').replace('.json', ''))
        .sort();
      await this.parseVoice(engine, this.voiceFor(engine));
      this.clips.forEach(url => URL.revokeObjectURL(url));
      this.clips.clear();
      engine.status = `Ready (${engine.voiceNames.length} voices).`;
    } catch (err) {
      engine.tts = null;
      engine.status = `Could not load: ${(err as Error).message}`;
    } finally {
      engine.loading = false;
      this.cdr.markForCheck();
    }
  }

  /** The shared voice if this engine has it, otherwise its first voice. */
  voiceFor(engine: Engine): string {
    return engine.voiceNames.includes(this.voiceName) ? this.voiceName : (engine.voiceNames[0] ?? '');
  }

  private async parseVoice(engine: Engine, name: string): Promise<void> {
    if (!name || engine.voices.has(name)) return;
    const file = engine.blobs.get(`voice_styles/${name}.json`);
    if (!file) return;
    engine.voices.set(name, SupertonicTts.parseVoice(await file.arrayBuffer()));
  }

  async selectVoice(name: string): Promise<void> {
    this.voiceName = name;
    for (const engine of this.engines) {
      if (engine.tts) await this.parseVoice(engine, this.voiceFor(engine));
    }
    this.cdr.markForCheck();
  }

  /** Voices offered in the picker: the union of voices across engines. */
  get voiceOptions(): string[] {
    const names = new Set<string>();
    for (const e of this.engines) e.voiceNames.forEach(n => names.add(n));
    return [...names].sort();
  }

  /** Speed and voice are locked while a lesson run is generating. */
  get busy(): boolean {
    return this.busyKey !== null || !!this.lessonRun?.running;
  }

  onSpeedChange(value: string): void {
    this.speed = Number(value);
    this.clips.forEach(url => URL.revokeObjectURL(url));
    this.clips.clear();
  }

  playRecorded(row: Row): void {
    if (row.recordedUrl) this.play(row.recordedUrl);
  }

  /** Generates (once per engine, speed, voice and text) and plays the clip. */
  async playEngine(engine: Engine, row: Row): Promise<void> {
    if (!engine.tts || !engine.voices.get(this.voiceFor(engine))) return;
    this.busyKey = `${engine.id}|${row.key}`;
    this.cdr.markForCheck();
    try {
      const clip = await this.clipFor(engine, row.text);
      this.play(clip.url);
    } catch (err) {
      engine.status = `Generation failed: ${(err as Error).message}`;
    } finally {
      this.busyKey = null;
      this.cdr.markForCheck();
    }
  }

  /** Returns the cached clip, or synthesises it and times the synthesis. */
  private async clipFor(engine: Engine, text: string): Promise<{ url: string; ms: number; cached: boolean }> {
    const voiceName = this.voiceFor(engine);
    const voice = engine.voices.get(voiceName);
    if (!engine.tts || !voice) throw new Error('Engine not loaded');
    const cacheKey = `${engine.id}|${this.speed}|${voiceName}|${text}`;
    const cached = this.clips.get(cacheKey);
    if (cached) return { url: cached, ms: 0, cached: true };
    const t0 = performance.now();
    const samples = await engine.tts.synthesize(text, 'fr', voice, { steps: 5, speed: this.speed });
    const ms = performance.now() - t0;
    const url = URL.createObjectURL(new Blob([encodeWav(samples, engine.tts.sampleRate)], { type: 'audio/wav' }));
    this.clips.set(cacheKey, url);
    return { url, ms, cached: false };
  }

  /** Generates every distinct word and sentence of one lesson with the active engine. */
  async generateLesson(lg: LessonGroup): Promise<void> {
    const engine = this.engine;
    if (!engine.tts || this.lessonRun?.running) return;
    const texts = [...new Set(lg.rows.map(r => r.text))];
    const run: LessonRun = {
      lessonId: lg.lesson.id, engineId: engine.id, total: texts.length, done: 0,
      running: true, items: [], totalMs: 0,
    };
    this.lessonRun = run;
    const t0 = performance.now();
    this.cdr.markForCheck();
    try {
      for (const text of texts) {
        const clip = await this.clipFor(engine, text);
        run.items.push({ text, ms: clip.ms, cached: clip.cached });
        run.done++;
        this.cdr.markForCheck();
      }
    } catch (err) {
      run.error = (err as Error).message;
    } finally {
      run.totalMs = performance.now() - t0;
      run.running = false;
      this.cdr.markForCheck();
    }
  }

  private play(url: string): void {
    this.audio?.pause();
    this.audio = new Audio(url);
    void this.audio.play();
  }
}
