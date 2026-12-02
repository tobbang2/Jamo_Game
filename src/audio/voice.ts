// 음성 안내: 1순위 사전 녹음 음성(audio/pack-*.mp3 묶음, 종류별 5개) → 2순위 iPad 내장 음성.
// 실시간 클라우드 TTS는 쓰지 않는다. (음성 파일은 개발 단계 스크립트로 생성)
import { audio } from './context';
import { norm } from './lines';
import { key } from '../platform/channel';

type Listener = (speaking: boolean) => void;

/** 말 기록(보호자 '소리 시험'): 무엇을, 어디서(녹음/iPad 음성), 끝까지 나왔는지 */
/** delay: 말하라고 한 순간부터 소리가 실제로 시작될 때까지(ms) — 터치 반응이 느린지 iPad에서 확인용 */
export interface SpeechLog { at: number; text: string; source: 'file' | 'tts' | 'none'; status: 'playing' | 'done' | 'cut'; delay?: number }

/** 녹음 묶음 받기 상태(5.1차: 시작 화면에 보여 준다) */
export interface PackState {
  status: 'none' | 'checking' | 'missing' | 'downloading' | 'ready' | 'error';
  loaded: number;    // 받은 바이트(저장돼 있던 것 포함)
  total: number;     // 전체 바이트
  clips: number;     // 녹음 문장 수
  version: string;
}
const VOICE_CACHE = key('voice-');
/** 묶음이 아직 없을 때 이만큼 기다려도 안 오면 그 문장만 iPad 음성으로(아이가 기다리지 않게) */
const PACK_WAIT_MS = 1200;
const wait = (ms: number) => new Promise<null>(r => setTimeout(() => r(null), ms));

/** 누가 말하나: main = 안내 목소리(입은 멍이가 움직임), dog = 멍이 목소리, cat = 냥이 목소리 */
export type Speaker = 'main' | 'dog' | 'cat' | 'story';
export interface SayOpts { queue?: boolean; after?: boolean; rate?: number; who?: Speaker }
/** 녹음이 없을 때 iPad 음성으로 캐릭터 느낌만 살짝(높낮이) */
const TTS_PITCH: Record<Speaker, number> = { main: 1.1, dog: 0.85, cat: 1.45, story: 1 };

const KOREAN_SCORE = (v: SpeechSynthesisVoice) => {
  const n = `${v.name} ${v.voiceURI}`;
  let s = 0;
  if (/premium|프리미엄/i.test(n)) s += 60;
  if (/enhanced|향상/i.test(n)) s += 50;
  if (/natural|neural/i.test(n)) s += 40;
  if (/yuna|유나/i.test(n)) s += 30;
  if (/sora|소라/i.test(n)) s += 26;
  if (/google.*(korean|한국)/i.test(n)) s += 24;
  if (/siri/i.test(n)) s += 20;
  if (/^ko[-_]KR$/i.test(v.lang)) s += 5;
  if (v.default) s += 3;
  if (/compact|eloquence|grandma|grandpa|rocko|shelley|flo|reed|sandy|eddy/i.test(n)) s -= 40;
  return s;
};

class VoiceSystem {
  enabled = true;
  rate = 0.9;            // 유아 친화 속도
  pitch = 1.1;
  useFiles = true;       // 보호자 설정: 끄면 내장 음성만
  voice: SpeechSynthesisVoice | null = null;
  private synth: SpeechSynthesis | null = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  private files: string[] = [];
  private sizes: number[] = [];
  private index: Record<string, [number, number, number]> = {};   // 문장 → [묶음 번호, 시작, 길이]
  private packs = new Map<number, Promise<ArrayBuffer>>();
  private packDone = new Set<number>();          // 메모리에 다 올라온 묶음
  private got = new Map<number, number>();       // 묶음별 받은 바이트(진행 표시)
  private version = '';
  private packListeners = new Set<(s: PackState) => void>();
  packState: PackState = { status: 'checking', loaded: 0, total: 0, clips: 0, version: '' };
  private manifest: Promise<void> = Promise.resolve();
  /** 해석한 소리(최근 것만 기억: iPad 메모리 보호. 전부 해석하면 1GB가 넘는다) */
  private buffers = new Map<string, Promise<AudioBuffer>>();
  static MAX_BUFFERS = 150;
  private gen = 0;
  private src: AudioBufferSourceNode | null = null;
  private srcGain: GainNode | null = null;
  private tail: Promise<unknown> = Promise.resolve();
  private current: { key: string; at: number; done: Promise<void> } | null = null;
  private listeners = new Set<Listener>();
  private speaking = false;
  /** 지금(또는 마지막으로) 말하는 쪽: 캐릭터 입·손짓이 이것을 보고 움직인다 */
  speaker: Speaker = 'main';
  /** 마지막으로 낸 소리의 출처(시험·보호자 확인용) */
  lastSource: 'file' | 'tts' | null = null;
  /** 최근 말 기록(30개) */
  log: SpeechLog[] = [];
  private logListeners = new Set<(e: SpeechLog) => void>();
  onLog(fn: (e: SpeechLog) => void) { this.logListeners.add(fn); return () => { this.logListeners.delete(fn); }; }
  private logStart(text: string, source: SpeechLog['source'], t0?: number): SpeechLog {
    const e: SpeechLog = { at: Date.now(), text, source, status: 'playing', ...(t0 ? { delay: Math.round(performance.now() - t0) } : {}) };
    this.log = [...this.log, e].slice(-30);
    this.logListeners.forEach(f => f(e));
    return e;
  }

  private inited = false;
  init() {
    if (this.inited) return;
    this.inited = true;
    if (this.synth) {
      const pick = () => this.pickVoice();
      try { this.synth.addEventListener('voiceschanged', pick); } catch { /* 구형 */ }
      let tries = 0;
      const poll = () => { if (this.pickVoice() || ++tries > 20) return; setTimeout(poll, 250); };
      poll();
    }
    this.manifest = fetch('./audio/pack.json').then(r => (r.ok ? r.json() : {}))
      .then((m: { version?: string; files?: string[]; sizes?: number[]; clips?: Record<string, [number, number, number]> }) => {
        this.files = m?.files ?? []; this.index = m?.clips ?? {}; this.sizes = m?.sizes ?? []; this.version = m?.version ?? 'v0';
        // 아직 녹음이 없는 놀이별 묶음(0바이트)은 받을 것이 없다
        this.sizes.forEach((n, i) => { if (n === 0) { this.packDone.add(i); this.packs.set(i, Promise.resolve(new ArrayBuffer(0))); } });
      })
      .catch(() => {})
      .then(() => this.checkPacks());
  }

  /* ---------- 녹음 묶음 받기(5.1차) ---------- */
  onPacks(fn: (s: PackState) => void) { this.packListeners.add(fn); fn(this.packState); return () => { this.packListeners.delete(fn); }; }
  private setPacks(p: Partial<PackState>) {
    this.packState = { ...this.packState, ...p };
    this.packListeners.forEach(f => f(this.packState));
  }
  private progress() {
    const total = this.sizes.reduce((a, b) => a + b, 0);
    const loaded = this.files.reduce((a, _, i) => a + (this.packDone.has(i) ? this.sizes[i] ?? 0 : Math.min(this.got.get(i) ?? 0, this.sizes[i] ?? 0)), 0);
    this.setPacks({ loaded, total, clips: Object.keys(this.index).length, version: this.version });
  }
  private cacheName() { return VOICE_CACHE + this.version; }
  private async cache(): Promise<Cache | null> {
    try { return typeof caches === 'undefined' ? null : await caches.open(this.cacheName()); } catch { return null; }
  }
  /** 기기에 이미 받아 둔 묶음이 다 있는가 */
  async checkPacks() {
    if (!this.files.length) { this.setPacks({ status: 'none' }); return; }
    this.setPacks({ status: 'checking' });
    const c = await this.cache();
    let all = !!c;
    if (c) for (let i = 0; i < this.files.length; i++) {
      if (this.packDone.has(i)) continue;
      if (await c.match(`./audio/${this.files[i]}`)) this.got.set(i, this.sizes[i] ?? 0); else all = false;
    }
    this.progress();
    if (all) {
      this.setPacks({ status: 'ready' });
      // 기기에 저장된 묶음을 미리 메모리로 올려 둔다(처음 누를 때 저장소에서 읽느라 늦지 않게). 작은 것부터.
      const order = this.files.map((_, i) => i).sort((x, y) => (this.sizes[x] ?? 0) - (this.sizes[y] ?? 0));
      void (async () => { for (const i of order) await this.pack(i).catch(() => {}); })();
      return;
    }
    if (this.packState.status === 'downloading') return;
    this.setPacks({ status: 'missing' });
    // 아직 안 받은 녹음이 있으면 곧바로 받기 시작(시작 화면에 진행이 보인다)
    if (this.autoDownload) void this.downloadPacks();
  }
  /** 시험·특수 환경에서 자동 받기를 끌 수 있게 */
  autoDownload = true;
  /** 녹음 묶음을 모두 받아 기기에 저장하고 바로 쓸 수 있게 올린다(작은 것부터). */
  async downloadPacks(force = false) {
    await this.manifest;
    if (!this.files.length || this.packState.status === 'downloading') return;
    if (force) {
      try { for (const k of await caches.keys()) if (k.startsWith(VOICE_CACHE)) await caches.delete(k); } catch { /* 무시 */ }
      this.packs.clear(); this.packDone.clear(); this.got.clear(); this.buffers.clear();
    }
    this.setPacks({ status: 'downloading' });
    this.progress();
    const order = this.files.map((_, i) => i).filter(i => (this.sizes[i] ?? 1) > 0).sort((a, b) => (this.sizes[a] ?? 0) - (this.sizes[b] ?? 0));
    try {
      for (const i of order) await this.pack(i);
      // 옛 녹음 버전의 캐시 정리
      try { for (const k of await caches.keys()) if (k.startsWith(VOICE_CACHE) && k !== this.cacheName()) await caches.delete(k); } catch { /* 무시 */ }
      this.progress();
      this.setPacks({ status: 'ready' });
    } catch {
      this.progress();
      this.setPacks({ status: 'error' });
    }
  }
  /** 묶음 하나: 메모리 → 기기 저장소 → 인터넷 순. 인터넷에서 받으면 진행을 알리고 저장해 둔다. */
  private pack(i: number): Promise<ArrayBuffer> {
    let p = this.packs.get(i);
    if (p) return p;
    p = (async () => {
      const url = `./audio/${this.files[i]}`;
      const c = await this.cache();
      const hit = await c?.match(url);
      if (hit) return hit.arrayBuffer();
      const r = await fetch(url, { cache: 'no-cache' });
      if (!r.ok || !r.body) throw new Error('pack');
      const reader = r.body.getReader(), chunks: Uint8Array[] = [];
      let n = 0, last = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); n += value.length; this.got.set(i, n);
        if (n - last > 256 * 1024) { last = n; this.progress(); }
      }
      const out = new Uint8Array(n);
      let o = 0; for (const ch of chunks) { out.set(ch, o); o += ch.length; }
      try { await c?.put(url, new Response(out, { headers: { 'Content-Type': 'audio/mpeg' } })); } catch { /* 저장 공간 부족: 이번에는 메모리로만 */ }
      return out.buffer;
    })();
    p.then(() => { this.packDone.add(i); this.got.set(i, this.sizes[i] ?? 0); this.progress(); }, () => { this.packs.delete(i); });
    this.packs.set(i, p);
    return p;
  }

  koreanVoices(): SpeechSynthesisVoice[] {
    try { return (this.synth?.getVoices() ?? []).filter(v => /^ko([-_]|$)/i.test(v.lang) || /korean|한국/i.test(v.name)); } catch { return []; }
  }

  private pickVoice(): boolean {
    const ko = this.koreanVoices();
    if (!ko.length) return false;
    this.voice = ko.sort((a, b) => KOREAN_SCORE(b) - KOREAN_SCORE(a))[0];
    return true;
  }

  hasFile(text: string) { return this.useFiles && !!this.index[norm(text)]; }
  /** 녹음 묶음에 이 문장이 있는가(소리 설정과 상관없이) */
  recorded(text: string) { return !!this.index[norm(text)]; }
  fileCount() { return Object.keys(this.index).length; }

  /** 녹음 묶음에서 한 문장을 꺼내 해석한다(한 번 해석한 것은 기억). */
  private buffer(key: string): Promise<AudioBuffer> | null {
    const a = audio(), at = this.index[key];
    if (!a || !at) return null;
    let p = this.buffers.get(key);
    if (p) { this.buffers.delete(key); this.buffers.set(key, p); return p; }   // 최근에 쓴 것으로 옮김
    const [f, off, len] = at;
    p = this.pack(f).then(buf => a.ctx.decodeAudioData(buf.slice(off, off + len)));
    p.catch(() => this.buffers.delete(key));
    this.buffers.set(key, p);
    while (this.buffers.size > VoiceSystem.MAX_BUFFERS) this.buffers.delete(this.buffers.keys().next().value!);
    return p;
  }

  /** 곧 쓸 문장들을 미리 해석해 둔다(첫 재생 지연 줄이기). */
  preload(texts: string[]) {
    if (!this.useFiles) return;
    for (const t of texts) this.buffer(norm(t))?.catch(() => {});
  }

  onSpeaking(fn: Listener) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private setSpeaking(v: boolean) { if (v === this.speaking) return; this.speaking = v; this.listeners.forEach(f => f(v)); }

  /** 지금 소리와 대기 중인 소리를 모두 멈춘다(짧게 줄여 끄므로 '툭' 끊기는 소리가 나지 않는다). */
  stop() {
    this.gen++;
    this.tail = Promise.resolve();
    this.fadeOut();
    try { if (this.synth && (this.synth.speaking || this.synth.pending)) this.synth.cancel(); } catch { /* 무시 */ }
    this.current = null;
    this.setSpeaking(false);
  }
  private fadeOut() {
    const a = audio(), s = this.src, g = this.srcGain;
    this.src = null; this.srcGain = null;
    if (!s) return;
    try {
      const t = a ? a.ctx.currentTime : 0;
      if (g && a) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + 0.06); }
      s.stop(a ? t + 0.07 : 0);
    } catch { /* 이미 끝남 */ }
  }

  /**
   * 한 문장 말하기.
   * - 기본: 아이가 누른 것에 대한 소리 → 지금 소리를 끊고 바로 말한다(가장 최근 터치가 이김).
   *   같은 문장을 0.6초 안에 다시 부르면(두 번 눌림·이벤트 중복) 새로 시작하지 않는다.
   * - after: 화면이 스스로 하는 말(안내·칭찬) → 지금 말이 끝난 뒤 이어서 말한다(끊지 않음).
   *   그 사이 아이가 무언가를 누르면 기다리던 말은 취소된다.
   * - queue: 예전 이름(after와 같음)
   */
  say(text: string, o: SayOpts = {}): Promise<void> {
    if (!this.enabled || !text) return Promise.resolve();
    const key = norm(text);
    if (o.after || o.queue) {
      const my = this.gen;
      const run = this.tail.then(() => (my === this.gen ? this.play(text, key, my, o) : undefined));
      this.tail = run.catch(() => undefined);
      return run;
    }
    const cur = this.current;
    if (cur && cur.key === key && performance.now() - cur.at < 600) return cur.done;
    this.stop();
    const my = this.gen;
    const done = this.play(text, key, my, o);
    this.tail = done.catch(() => undefined);
    return done;
  }

  /** 여러 문장을 차례로(기본은 지금 소리를 끊고 시작, after면 지금 말이 끝난 뒤) */
  async seq(list: string[], gap = 180, o: { after?: boolean } = {}) {
    const items = list.filter(Boolean);
    if (!items.length) return;
    if (!o.after) this.stop();
    const my = this.gen;
    for (let i = 0; i < items.length; i++) {
      if (my !== this.gen) return;
      await this.say(items[i], { after: true });
      if (my !== this.gen) return;
      if (i < items.length - 1) await new Promise(r => setTimeout(r, gap));
    }
  }

  /** 한 문장 재생(녹음 → 없으면 iPad 음성). 끝나면 풀린다. */
  private play(text: string, key: string, my: number, o: SayOpts): Promise<void> {
    if (my !== this.gen) return Promise.resolve();
    const t0 = performance.now();
    this.speaker = o.who ?? 'main';
    const done = (async () => {
      let entry: SpeechLog | null = null;
      try {
        const buf = this.useFiles ? this.buffer(key) : null;
        if (buf) {
          // 묶음이 아직 안 왔으면 조금만 기다리고, 그래도 없으면 이 문장은 iPad 음성으로(늦게 와서 엉뚱한 때 나오지 않게)
          const inMemory = this.packDone.has(this.index[key][0]);
          const b = await (inMemory ? buf : Promise.race([buf, wait(PACK_WAIT_MS)])).catch(() => null);
          if (my !== this.gen) return;
          if (b) { await this.playBuffer(b, my, () => { entry = this.logStart(text, 'file', t0); }); return; }
        }
        entry = this.logStart(text, this.synth ? 'tts' : 'none', t0);
        await this.tts(text, my, o);
      } finally {
        if (entry) entry.status = my === this.gen ? 'done' : 'cut';
      }
    })().finally(() => { if (my === this.gen) { this.setSpeaking(false); if (this.current?.done === done) this.current = null; } });
    this.current = { key, at: performance.now(), done };
    return done;
  }

  private async playBuffer(buf: AudioBuffer, my: number, onStart?: () => void) {
    const a = audio();
    if (!a) throw new Error('no audio');
    // iOS는 다른 소리(iPad 음성, 전화, 백그라운드) 뒤에 오디오가 멈춰 있을 수 있다: 깨운 뒤 재생
    if (a.ctx.state !== 'running') { try { await Promise.race([a.ctx.resume(), wait(400)]); } catch { /* 무시 */ } }
    if (my !== this.gen) return;
    await new Promise<void>(res => {
      const s = a.ctx.createBufferSource(), g = a.ctx.createGain();
      s.buffer = buf;
      const t = a.ctx.currentTime;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 0.012);
      s.connect(g); g.connect(a.out);
      let ended = false;
      const fin = () => { if (!ended) { ended = true; clearTimeout(guard); res(); } };
      s.onended = fin;
      // onended가 오지 않는 경우(오디오가 멈춰 있음)에도 다음 말로 넘어가게
      const guard = setTimeout(fin, buf.duration * 1000 + 800);
      this.src = s; this.srcGain = g; this.lastSource = 'file';
      this.setSpeaking(true);
      s.start(t);
      onStart?.();
    });
  }

  private tts(text: string, my: number, o: SayOpts): Promise<void> {
    const synth = this.synth;
    if (!synth) return Promise.resolve();
    return new Promise(res => {
      let done = false;
      const fin = () => { if (!done) { done = true; clearTimeout(tm); res(); } };
      const clean = text.replace(/\s+/g, ' ').trim();
      const tm = setTimeout(fin, 1800 + clean.length * 450); // 음성이 막혀도 앱은 계속
      const go = () => {
        if (my !== this.gen) { fin(); return; }
        try {
          const u = new SpeechSynthesisUtterance(clean);
          u.lang = this.voice?.lang ?? 'ko-KR';
          if (this.voice) u.voice = this.voice;
          u.rate = o.rate ?? this.rate; u.pitch = o.who ? TTS_PITCH[o.who] : this.pitch; u.volume = 1;
          u.onstart = () => { if (my === this.gen) this.setSpeaking(true); };
          this.lastSource = 'tts';
          u.onend = fin; u.onerror = fin;
          synth.speak(u);
          if (synth.paused) synth.resume();
        } catch { fin(); }
      };
      // iOS: cancel 직후 바로 speak 하면 소리가 씹히는 경우가 있어 잠깐 쉬고 재생
      if (synth.speaking || synth.pending) setTimeout(go, 70); else go();
    });
  }
}

export const Voice = new VoiceSystem();
// 브라우저 시험에서 상태를 읽을 수 있게(앱 동작에는 영향 없음)
if (typeof window !== 'undefined') (window as unknown as { __voice?: VoiceSystem }).__voice = Voice;
