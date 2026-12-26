import { GameAudio, SeededRng, type AssetManifest } from '@arturo/game-core';
import { Howl } from 'howler';
import type { AssetId } from './assets.generated';
import type { Battle, Event } from './battle';

type Voice = Extract<AssetId, `vo_${string}`>;
const songs = [
  { bpm: 110, root: 262, notes: [0, 2, 4, 7, 9, 12, 16], bass: [0, 7, 9, 5], beat: [1, 0, 1, 1, 0, 1, 1, 0], tone: 'triangle' },
  { bpm: 91, root: 293, notes: [0, 3, 5, 7, 10, 12, 15], bass: [0, 5, 3, 7], beat: [1, 1, 0, 1, 0, 0, 1, 0], tone: 'sine' },
  { bpm: 126, root: 220, notes: [0, 2, 5, 7, 9, 12, 14], bass: [0, 5, 7, 2], beat: [1, 0, 1, 0, 1, 1, 0, 1], tone: 'triangle' },
  { bpm: 84, root: 330, notes: [0, 2, 4, 7, 11, 12, 14], bass: [0, 4, 7, 5], beat: [1, 1, 0, 0, 1, 0, 1, 0], tone: 'sine' },
  { bpm: 117, root: 247, notes: [0, 3, 5, 7, 8, 12, 15], bass: [0, 8, 5, 7], beat: [1, 0, 1, 1, 1, 0, 1, 1], tone: 'triangle' },
] as const;
export class Sound {
  private sfx = new GameAudio();
  private voices = new Map<Voice, Howl>();
  private queue: Voice[] = [];
  private active?: Voice;
  private playback?: number;
  private beat = 0;
  private nextBeat = 0;
  private lastSfx = 0;
  private lastPraise = 0;
  private note = 0;
  private started = false;
  private rng: SeededRng;
  loaded = 0;
  failed = 0;

  constructor(manifest: AssetManifest, muted: boolean, seed: number) {
    this.rng = new SeededRng(seed);
    this.mute(muted);
    for (const entry of manifest.assets) if (entry.kind === 'audio') {
      const id = entry.id as Voice;
      const done = (playback: number) => {
        // A late 'end' after a screen change must not release a new copy of the same line.
        if (this.active !== id || this.playback !== playback) return;
        this.active = undefined;
        this.playback = undefined;
        this.pump();
      };
      this.voices.set(id, new Howl({
        src: [entry.path], volume: .94, preload: true,
        onload: () => { this.loaded++; this.pump(); },
        onloaderror: () => { this.failed++; this.voices.delete(id); this.pump(); },
        onend: done, onplayerror: done,
      }));
    }
  }

  unlock() { this.sfx.unlock(); this.started = true; }
  mute(value: boolean) {
    this.sfx.setMuted(value);
    if (value) this.clear();
    else if (this.started) this.sfx.playPop(4);
  }
  clear() {
    this.queue = [];
    if (this.active) this.voices.get(this.active)?.stop(this.playback);
    this.active = undefined;
    this.playback = undefined;
  }
  say(...ids: Voice[]) {
    if (this.sfx.isMuted()) return;
    for (const id of ids) if (!this.queue.includes(id) && this.active !== id) this.queue.push(id);
    this.pump();
  }
  private pump() {
    if (this.active) return;
    while (this.queue.length) {
      const clip = this.voices.get(this.queue[0]);
      if (!clip) { this.queue.shift(); continue; }
      if (clip.state() !== 'loaded') return;
      this.active = this.queue.shift()!;
      this.playback = clip.play();
      return;
    }
  }

  // Generative eighth notes: a repeating bass walk, independent bell and soft offbeat.
  music(world: number, boss: boolean) {
    if (!this.started || this.sfx.isMuted() || document.hidden) return;
    const now = performance.now();
    if (now < this.nextBeat) return;
    const s = songs[world], b = this.beat++, gain = this.active ? .022 : .062;
    this.nextBeat = now + 30000 / (s.bpm + (boss ? 17 : 0));
    const pitch = (n: number) => s.root * 2 ** (n / 12);
    if (b % 4 === 0) this.sfx.playTone(pitch(s.bass[(b >> 3) % 4]) / 2, .47, 'sine', gain * 1.1);
    if (s.beat[b % 8]) {
      this.note = (this.note + (this.rng.next() < .54 ? 1 : 6) + (b % 16 === 0 ? 2 : 0)) % 7;
      this.sfx.playTone(pitch(s.notes[this.note]), world === 3 ? .64 : .29, s.tone, gain);
      if (world === 3 || world === 1) this.sfx.playTone(pitch(s.notes[this.note]) * 2, .39, 'sine', gain * .42);
    }
    if ((b + 1) % 4 === 0 || boss && b % 2 === 0) this.sfx.playTone(123, .09, 'triangle', gain);
  }
  celebrate() { this.sfx.playFanfare(); }
  event(event: Event, g: Battle) {
    if (this.sfx.isMuted()) return;
    const now = performance.now();
    if (event === 'chapter') {
      if (g.mission === 'rescue') this.say('vo_mision_rescate');
      else if (g.mission === 'crystals') this.say('vo_mision_cristales');
      else if (g.chapter) this.say((['vo_genial', 'vo_muy_bien', 'vo_guau'] as const)[g.chapter % 3]);
    } else if (event === 'boss') { this.clear(); this.say('vo_jefe'); }
    else if (event === 'hint') this.say('vo_como');
    else if (event === 'chest') this.say('vo_pegatina');
    else if (event === 'combo' && now - this.lastPraise > 22500 && !this.active) {
      this.lastPraise = now;
      this.say(g.combo % 2 ? 'vo_super_combo' : 'vo_increible_arturo');
    }
    if (!this.started || (now - this.lastSfx < 85 && (event === 'friend' || event === 'cast'))) return;
    if (['hint', 'chapter', 'combo'].includes(event)) return;
    this.lastSfx = now;
    switch (event) {
      case 'pick': this.sfx.playPop(4 + g.chapterDone % 6); break;
      case 'pop': this.sfx.playPop(4 + ((g.pops - 1) % 3) * 3); break;
      case 'boost': case 'hug': case 'super': this.sfx.playBoing(); break;
      case 'warn': this.sfx.playTone(196, .36, 'sine', .17); break;
      case 'friend': this.sfx.playTone(330 * 2 ** (Math.min(10, g.combo) / 9), .12, 'sine', .075); break;
      case 'cast': this.sfx.playTone(730, .11, 'triangle', .04); break;
      case 'chest': case 'boss': this.celebrate(); break;
    }
  }
}
