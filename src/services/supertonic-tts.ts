/**
 * Supertonic 3 text-to-speech engine (experimental).
 *
 * Framework-free port of the reference browser helper from the Supertonic
 * project (MIT). Runs the four ONNX stages (duration predictor, text encoder,
 * vector estimator / denoiser, vocoder) with ONNX Runtime Web on WASM.
 *
 * Model bytes are supplied by the caller through a `readFile` callback, so the
 * engine does not depend on where the weights live (picked folder, cache, URL).
 * Weights are OpenRAIL-M licensed; see the Supertonic model card before shipping.
 *
 * @module services/supertonic-tts
 */
import * as ort from 'onnxruntime-web/wasm';

/** Languages supported by Supertonic 3. The app uses `fr` and `nl`. */
export const SUPERTONIC_LANGS = [
  'en', 'ko', 'ja', 'ar', 'bg', 'cs', 'da', 'de', 'el', 'es', 'et', 'fi', 'fr', 'hi',
  'hr', 'hu', 'id', 'it', 'lt', 'lv', 'nl', 'pl', 'pt', 'ro', 'ru', 'sk', 'sl', 'sv',
  'tr', 'uk', 'vi', 'na',
] as const;

/** Reads one model file (by its relative name, e.g. `onnx/tts.json`) as bytes. */
export type ReadFile = (name: string) => Promise<ArrayBuffer>;

interface TtsConfig {
  ae: { sample_rate: number; base_chunk_size: number };
  ttl: { chunk_compress_factor: number; latent_dim: number };
}

/** Voice style tensors (TTL for the vector field, DP for duration). */
export interface SupertonicVoice {
  ttl: ort.Tensor;
  dp: ort.Tensor;
}

const EMOJI = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu;

const SYMBOL_REPLACEMENTS: [string, string][] = [
  ['–', '-'], ['‑', '-'], ['—', '-'], ['_', ' '],
  ['\u201C', '"'], ['\u201D', '"'], ['\u2018', "'"], ['\u2019', "'"],
  ['´', "'"], ['`', "'"], ['[', ' '], [']', ' '], ['|', ' '], ['/', ' '],
  ['#', ' '], ['→', ' '], ['←', ' '],
];

/** Normalises text for the model and wraps it in its language tag. */
export function preprocessText(text: string, lang: string): string {
  if (!(SUPERTONIC_LANGS as readonly string[]).includes(lang)) {
    throw new Error(`Unsupported Supertonic language: ${lang}`);
  }
  let t = text.normalize('NFKD').replace(EMOJI, '');
  for (const [from, to] of SYMBOL_REPLACEMENTS) t = t.replaceAll(from, to);
  t = t.replace(/[♥☆♡©\\]/g, '');
  t = t.replaceAll('@', ' at ').replaceAll('e.g.,', 'for example, ').replaceAll('i.e.,', 'that is, ');
  t = t.replace(/ ,/g, ',').replace(/ \./g, '.').replace(/ !/g, '!').replace(/ \?/g, '?')
    .replace(/ ;/g, ';').replace(/ :/g, ':').replace(/ '/g, "'");
  while (t.includes('""')) t = t.replace('""', '"');
  while (t.includes("''")) t = t.replace("''", "'");
  while (t.includes('``')) t = t.replace('``', '`');
  t = t.replace(/\s+/g, ' ').trim();
  if (!/[.!?;:,'"')\]}…。」』】〉》›»]$/.test(t)) t += '.';
  return `<${lang}>${t}</${lang}>`;
}

/** Splits long text into sentence-sized chunks the model handles well. */
export function chunkText(text: string, maxLen = 300): string[] {
  const chunks: string[] = [];
  const paragraphs = text.trim().split(/\n\s*\n+/).filter((p) => p.trim());
  for (const paragraph of paragraphs) {
    const sentences = paragraph.trim().split(/(?<=[.!?])\s+/);
    let current = '';
    for (const sentence of sentences) {
      if (current.length + sentence.length + 1 <= maxLen) {
        current += (current ? ' ' : '') + sentence;
      } else {
        if (current) chunks.push(current.trim());
        current = sentence;
      }
    }
    if (current) chunks.push(current.trim());
  }
  return chunks;
}

/** Encodes mono float samples in [-1, 1] as a 16-bit PCM WAV file. */
export function encodeWav(samples: ArrayLike<number>, sampleRate: number): ArrayBuffer {
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const str = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  str(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  str(36, 'data');
  view.setUint32(40, dataSize, true);
  for (let i = 0; i < samples.length; i++) {
    const c = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, Math.floor(c * 32767), true);
  }
  return buffer;
}

export class SupertonicTts {
  readonly sampleRate: number;

  constructor(
    private readonly cfg: TtsConfig,
    private readonly indexer: number[],
    private readonly dp: ort.InferenceSession,
    private readonly textEnc: ort.InferenceSession,
    private readonly vectorEst: ort.InferenceSession,
    private readonly vocoder: ort.InferenceSession,
  ) {
    this.sampleRate = cfg.ae.sample_rate;
  }

  /** Loads all sessions. `readFile` resolves names such as `onnx/tts.json`. */
  static async load(readFile: ReadFile, opts: { wasmPaths?: string } = {}): Promise<SupertonicTts> {
    if (opts.wasmPaths) ort.env.wasm.wasmPaths = opts.wasmPaths;
    ort.env.wasm.numThreads = 1;
    const json = async <T>(name: string): Promise<T> =>
      JSON.parse(new TextDecoder().decode(await readFile(name))) as T;
    const session = async (name: string) =>
      ort.InferenceSession.create(new Uint8Array(await readFile(name)), {
        executionProviders: ['wasm'],
      });
    const cfg = await json<TtsConfig>('onnx/tts.json');
    const indexer = await json<number[]>('onnx/unicode_indexer.json');
    const dp = await session('onnx/duration_predictor.onnx');
    const textEnc = await session('onnx/text_encoder.onnx');
    const vectorEst = await session('onnx/vector_estimator.onnx');
    const vocoder = await session('onnx/vocoder.onnx');
    return new SupertonicTts(cfg, indexer, dp, textEnc, vectorEst, vocoder);
  }

  /** Parses a voice style JSON (e.g. `voice_styles/F1.json`) into tensors. */
  static parseVoice(bytes: ArrayBuffer): SupertonicVoice {
    const style = JSON.parse(new TextDecoder().decode(bytes)) as {
      style_ttl: { dims: number[]; data: unknown };
      style_dp: { dims: number[]; data: unknown };
    };
    const ttlShape = style.style_ttl.dims.slice(0, 3);
    const dpShape = style.style_dp.dims.slice(0, 3);
    return {
      ttl: new ort.Tensor('float32', Float32Array.from((style.style_ttl.data as number[][][]).flat(Infinity) as number[]), ttlShape),
      dp: new ort.Tensor('float32', Float32Array.from((style.style_dp.data as number[][][]).flat(Infinity) as number[]), dpShape),
    };
  }

  /**
   * Synthesises `text` in `lang` as mono float samples at `sampleRate`.
   * `steps` trades quality for speed (the reference default is 5).
   * `speed` > 1 is faster; values below 1 slow the speech down.
   */
  async synthesize(
    text: string,
    lang: string,
    voice: SupertonicVoice,
    opts: { steps?: number; speed?: number; silenceSeconds?: number } = {},
  ): Promise<Float32Array> {
    const steps = opts.steps ?? 5;
    const speed = opts.speed ?? 1.05;
    const silence = opts.silenceSeconds ?? 0.3;
    const parts: Float32Array[] = [];
    for (const chunk of chunkText(text)) {
      parts.push(await this.inferOne(preprocessText(chunk, lang), voice, steps, speed));
    }
    const gap = new Float32Array(Math.floor(silence * this.sampleRate));
    const out: Float32Array[] = [];
    parts.forEach((p, i) => {
      if (i > 0) out.push(gap);
      out.push(p);
    });
    const total = out.reduce((n, p) => n + p.length, 0);
    const merged = new Float32Array(total);
    let offset = 0;
    for (const p of out) {
      merged.set(p, offset);
      offset += p.length;
    }
    return merged;
  }

  private async inferOne(
    processed: string,
    voice: SupertonicVoice,
    steps: number,
    speed: number,
  ): Promise<Float32Array> {
    const ids = new BigInt64Array(processed.length);
    for (let j = 0; j < processed.length; j++) {
      const cp = processed.codePointAt(j) ?? 0;
      ids[j] = BigInt(cp < this.indexer.length ? (this.indexer[cp] ?? -1) : -1);
    }
    const len = processed.length;
    const textIds = new ort.Tensor('int64', ids, [1, len]);
    const textMask = new ort.Tensor('float32', new Float32Array(len).fill(1), [1, 1, len]);

    const dpOut = await this.dp.run({ text_ids: textIds, style_dp: voice.dp, text_mask: textMask });
    const duration = (dpOut['duration'].data as Float32Array)[0] / speed;

    const encOut = await this.textEnc.run({ text_ids: textIds, style_ttl: voice.ttl, text_mask: textMask });
    const textEmb = encOut['text_emb'];

    const { sampleRate } = this;
    const chunkSize = this.cfg.ae.base_chunk_size * this.cfg.ttl.chunk_compress_factor;
    const latentDim = this.cfg.ttl.latent_dim * this.cfg.ttl.chunk_compress_factor;
    const wavLen = Math.floor(duration * sampleRate);
    const latentLen = Math.floor((wavLen + chunkSize - 1) / chunkSize);
    const latent = new Float32Array(latentDim * latentLen);
    for (let i = 0; i < latent.length; i++) {
      const u1 = Math.max(0.0001, Math.random());
      const u2 = Math.random();
      latent[i] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    const latentMaskTensor = new ort.Tensor('float32', new Float32Array(latentLen).fill(1), [1, 1, latentLen]);

    const totalStep = new ort.Tensor('float32', new Float32Array([steps]), [1]);
    let xt = latent;
    for (let step = 0; step < steps; step++) {
      const out = await this.vectorEst.run({
        noisy_latent: new ort.Tensor('float32', xt, [1, latentDim, latentLen]),
        text_emb: textEmb,
        style_ttl: voice.ttl,
        latent_mask: latentMaskTensor,
        text_mask: textMask,
        current_step: new ort.Tensor('float32', new Float32Array([step]), [1]),
        total_step: totalStep,
      });
      xt = Float32Array.from(out['denoised_latent'].data as Float32Array);
    }

    const voc = await this.vocoder.run({
      latent: new ort.Tensor('float32', xt, [1, latentDim, latentLen]),
    });
    return Float32Array.from(voc['wav_tts'].data as Float32Array);
  }
}
