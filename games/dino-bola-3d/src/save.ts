export const saveKey = 'arturo_dino_bola_v2';
export class Book {
  cleared = Array<boolean>(20).fill(false);
  stars = Array<number>(20).fill(0);
  skin = 0;
  muted = false;

  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(saveKey) ?? 'null');
      if (!raw) return;
      this.cleared = this.cleared.map((_, i) => Array.isArray(raw.cleared) && raw.cleared[i] === true);
      this.stars = this.stars.map((_, i) => this.cleared[i] ? 3 :
        Array.isArray(raw.stars) && [1, 2].includes(raw.stars[i]) ? raw.stars[i] : 0);
      if (Number.isInteger(raw.skin) && raw.skin >= 0 && raw.skin <= 5 && this.owns(raw.skin)) this.skin = raw.skin;
      this.muted = raw.muted === true;
    } catch { /* No storage, or a truncated save. */ }
  }

  get stickers() { return this.cleared.flatMap((done, i) => done ? [i * 2, i * 2 + 1] : []); }
  clearProgress() {
    this.cleared.fill(false);
    this.stars.fill(0);
    this.skin = 0;
  }
  owns(skin: number) { return skin === 0 || this.cleared[skin * 4 - 1]; }
  open(level: number) { return level === 1 || this.cleared[level - 2] || this.cleared[level - 1]; }
  save() {
    try { localStorage.setItem(saveKey, JSON.stringify(this)); } catch { /* Session only. */ }
  }
}
