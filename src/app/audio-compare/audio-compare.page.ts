/**
 * Audio lab (experiment) — compares the bundled recorded/Google clips with
 * Supertonic-3 audio generated on-device from the same French text.
 *
 * The model is not bundled: the learner picks the local `supertonic-3` folder
 * once per session. Nothing here changes lesson content or the audio service.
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
interface BandGroup { band: BandDef; lessons: LessonGroup[] }

const SPEEDS = [0.9, 1, 1.05] as const;
const WASM_DIR = 'assets/ort/';
/** Pinned Supertone/supertonic-3 revision (see local-models notes). */
const MODEL_BASE_URL = 'https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/';
const MODEL_FILES = [
  'onnx/duration_predictor.onnx', 'onnx/text_encoder.onnx', 'onnx/tts.json',
  'onnx/unicode_indexer.json', 'onnx/vector_estimator.onnx', 'onnx/vocoder.onnx',
  'voice_styles/F1.json', 'voice_styles/F2.json', 'voice_styles/M1.json', 'voice_styles/M2.json',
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

  private manifest: Record<string, ManifestEntry> = {};
  private files = new Map<string, Blob>();
  tts: SupertonicTts | null = null;
  private voices = new Map<string, SupertonicVoice>();
  voiceNames: string[] = [];
  voiceName = 'F1';
  speed: number = 1;
  /** Generated WAV object URLs, keyed by speed + text. */
  private clips = new Map<string, string>();
  private audio: HTMLAudioElement | null = null;

  status = 'Download or pick the Supertonic-3 model to enable Supertonic clips.';
  loadingModel = false;
  busyKey: string | null = null;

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

  /** Reads the chosen folder (webkitdirectory) and loads the four ONNX sessions. */
  async onModelPicked(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const picked = Array.from(input.files ?? []);
    this.files = new Map();
    for (const file of picked) {
      const rel = (file as File & { webkitRelativePath: string }).webkitRelativePath;
      const name = rel.split('/').slice(1).join('/');
      if (name.startsWith('onnx/') || name.startsWith('voice_styles/')) this.files.set(name, file);
    }
    await this.loadFromFiles();
  }

  /** Downloads the pinned Supertonic-3 files from Hugging Face (~360 MB). */
  async downloadModel(): Promise<void> {
    this.loadingModel = true;
    this.files = new Map();
    try {
      for (const [i, name] of MODEL_FILES.entries()) {
        this.status = `Downloading ${name} (${i + 1}/${MODEL_FILES.length})…`;
        this.cdr.markForCheck();
        const res = await fetch(MODEL_BASE_URL + name);
        if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
        this.files.set(name, await res.blob());
      }
    } catch (err) {
      this.loadingModel = false;
      this.status = `Download failed: ${(err as Error).message}`;
      this.cdr.markForCheck();
      return;
    }
    await this.loadFromFiles();
  }

  /** Loads the ONNX sessions from `this.files` (picked or downloaded). */
  private async loadFromFiles(): Promise<void> {
    const readFile = async (name: string): Promise<ArrayBuffer> => {
      const file = this.files.get(name);
      if (!file) throw new Error(`Missing ${name} in the selected folder`);
      return file.arrayBuffer();
    };
    this.loadingModel = true;
    this.status = 'Loading Supertonic-3 sessions… (first load can take a while)';
    this.cdr.markForCheck();
    try {
      this.tts = await SupertonicTts.load(readFile, {
        wasmPaths: new URL(WASM_DIR, document.baseURI).href,
      });
      this.voiceNames = [...this.files.keys()]
        .filter(n => n.startsWith('voice_styles/') && n.endsWith('.json'))
        .map(n => n.replace('voice_styles/', '').replace('.json', ''))
        .sort();
      await this.selectVoice(this.voiceNames.includes('F1') ? 'F1' : this.voiceNames[0]);
      this.clips.forEach(url => URL.revokeObjectURL(url));
      this.clips.clear();
      this.status = `Supertonic-3 ready (${this.voiceNames.length} voices).`;
    } catch (err) {
      this.tts = null;
      this.status = `Could not load model: ${(err as Error).message}`;
    } finally {
      this.loadingModel = false;
      this.cdr.markForCheck();
    }
  }

  async selectVoice(name: string): Promise<void> {
    this.voiceName = name;
    if (!this.voices.has(name)) {
      const file = this.files.get(`voice_styles/${name}.json`);
      if (!file || !this.tts) return;
      this.voices.set(name, SupertonicTts.parseVoice(await file.arrayBuffer()));
    }
    this.cdr.markForCheck();
  }

  onSpeedChange(value: string): void {
    this.speed = Number(value);
    this.clips.forEach(url => URL.revokeObjectURL(url));
    this.clips.clear();
  }

  playRecorded(row: Row): void {
    if (row.recordedUrl) this.play(row.recordedUrl);
  }

  /** Generates (once per speed and text) and plays the Supertonic clip. */
  async playSupertonic(row: Row): Promise<void> {
    const voice = this.voices.get(this.voiceName);
    if (!this.tts || !voice) return;
    const cacheKey = `${this.speed}|${row.text}`;
    let url = this.clips.get(cacheKey);
    if (!url) {
      this.busyKey = row.key;
      this.cdr.markForCheck();
      try {
        const samples = await this.tts.synthesize(row.text, 'fr', voice, { steps: 5, speed: this.speed });
        url = URL.createObjectURL(new Blob([encodeWav(samples, this.tts.sampleRate)], { type: 'audio/wav' }));
        this.clips.set(cacheKey, url);
      } catch (err) {
        this.status = `Generation failed: ${(err as Error).message}`;
        return;
      } finally {
        this.busyKey = null;
        this.cdr.markForCheck();
      }
    }
    this.play(url);
  }

  private play(url: string): void {
    this.audio?.pause();
    this.audio = new Audio(url);
    void this.audio.play();
  }
}
