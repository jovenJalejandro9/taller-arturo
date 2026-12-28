import { InputController } from '@arturo/game-core';
import type { RaceInput } from '../physics/Kart';

export class Controller {
  readonly keys = new InputController();
  private lastMenuButton = false;
  private lastAxis = 0;
  private lastMode = 0;
  private lastTrack = 0;
  private lastUse = [false, false];
  private starting = false;
  private pads: (number | undefined)[] = [];

  constructor(private toggle: () => void, private playing: () => boolean,
    private choose: (step: number, row?: 'mode' | 'track') => void) {
    this.keys.attach();
    window.addEventListener('keyup', e => { if (e.code === 'Enter') this.starting = false; });
    window.addEventListener('keydown', e => {
      if (e.repeat) return;
      if (e.code === 'Escape' || e.code === 'KeyP') this.toggle();
      if (this.playing() && ['Enter', 'Space', 'Slash'].includes(e.code)) e.preventDefault();
      if (!this.playing() && e.code === 'Enter') {
        this.starting = true;
        this.keys.endFrame();
        if (!(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) this.toggle();
      }
      if (e.code === 'KeyQ' || e.code === 'KeyE') this.choose(e.code === 'KeyQ' ? -1 : 1, 'mode');
      if (e.code === 'KeyZ' || e.code === 'KeyX') this.choose(e.code === 'KeyZ' ? -1 : 1, 'track');
      if (e.code === 'ArrowLeft') this.choose(-1);
      if (e.code === 'ArrowRight') this.choose(1);
    });
  }

  read(menu: boolean, split: boolean) {
    const pads = Array.from(navigator.getGamepads?.() ?? []);
    // Keep ownership if a controller is disconnected mid-race.
    if (!split) this.pads = [];
    for (let i = 0; i < pads.length; i++) {
      if (!pads[i]?.connected || this.pads.includes(i)) continue;
      const vacant = [0, 1].find(j => !pads[this.pads[j] ?? -1]?.connected);
      if (vacant !== undefined) this.pads[vacant] = i;
    }
    const inputs = (split ? [0, 1] : [0]).map(i => this.player(i, pads[this.pads[i] ?? -1], menu, split));
    this.keys.endFrame();
    return inputs;
  }

  private player(i: number, pad: Gamepad | null, menu: boolean, split: boolean): RaceInput {
    const axis = (i: number) => {
      const x = pad?.axes[i] ?? 0;
      return Math.sign(x) * Math.max(0, (Math.abs(x) - 0.13) / 0.87);
    };
    const button = (i: number) => pad?.buttons[i]?.value ?? 0;
    if (!i) this.navigate(axis, button, menu);
    const down = (...codes: string[]) => Number(this.keys.isDown(...codes));
    const key = (wasd: string, arrow: string) => split ? down(i ? arrow : wasd) : down(wasd, arrow);
    const gas = key('KeyW', 'ArrowUp'), brake = key('KeyS', 'ArrowDown');
    const steer = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
    const jump = i ? (this.starting ? ['KeyM'] : ['KeyM', 'Enter']) : ['Space', 'ShiftLeft', 'ShiftRight'];
    const drift = !!(down(...jump) || this.keys.wasJustPressed(...jump) || button(6) || button(5));
    const fire = i ? ['KeyK', 'Slash', 'NumpadDivide'] : split ? ['KeyE', 'KeyQ'] : ['KeyE', 'KeyQ', 'KeyF', 'Enter'];
    const pressed = !!button(2);
    const use = this.keys.wasJustPressed(...fire) || pressed && !this.lastUse[i];
    this.lastUse[i] = pressed;
    return {
      gas: Math.max(gas, button(7), button(0)),
      tapGas: this.keys.wasJustPressed(...(split ? [i ? 'ArrowUp' : 'KeyW'] : ['ArrowUp', 'KeyW'])),
      rear: !!(down(i ? 'KeyL' : 'KeyR') || button(3)),
      brake: Math.max(brake, button(1)),
      steer: steer || axis(0) || button(15) - button(14),
      pitch: gas - brake || -axis(1),
      drift, use, back: !!(brake || axis(1) > 0.6 || this.keys.wasJustPressed(fire[1])),
    };
  }

  private navigate(axis: (i: number) => number, button: (i: number) => number, menu: boolean) {
    const menuButton = !!(button(9) || menu && button(0));
    if (menuButton && !this.lastMenuButton) this.toggle();
    this.lastMenuButton = menuButton;
    const arrow = Math.round(axis(0) || button(15) - button(14));
    if (arrow && arrow !== this.lastAxis) this.choose(arrow);
    this.lastAxis = arrow;
    const mode = Math.sign(button(13) - button(12)), track = Math.sign(button(5) - button(4));
    if (mode && mode !== this.lastMode) this.choose(mode, 'mode');
    if (track && track !== this.lastTrack) this.choose(track, 'track');
    this.lastMode = mode;
    this.lastTrack = track;
  }
}
