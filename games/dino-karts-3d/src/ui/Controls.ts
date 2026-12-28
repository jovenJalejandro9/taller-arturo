import { InputController } from '@arturo/game-core';
import type { Controls } from '../physics/Kart';

export class Controller {
  readonly keys = new InputController();
  private lastMenuButton = false;
  private lastAxis = 0;
  private lastMode = 0;
  private lastTrack = 0;

  constructor(private toggle: () => void, private choose: (step: number, row?: 'mode' | 'track') => void) {
    this.keys.attach();
    window.addEventListener('keydown', e => {
      if (e.repeat) return;
      if (e.code === 'Escape' || e.code === 'KeyP') this.toggle();
      if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) this.toggle();
      if (e.code === 'KeyQ' || e.code === 'KeyE') this.choose(e.code === 'KeyQ' ? -1 : 1, 'mode');
      if (e.code === 'KeyZ' || e.code === 'KeyX') this.choose(e.code === 'KeyZ' ? -1 : 1, 'track');
      if (e.code === 'ArrowLeft') this.choose(-1);
      if (e.code === 'ArrowRight') this.choose(1);
    });
  }

  read(menu: boolean): Controls {
    const pad = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.connected);
    const axis = (i: number) => {
      const x = pad?.axes[i] ?? 0;
      return Math.sign(x) * Math.max(0, (Math.abs(x) - 0.13) / 0.87);
    };
    const button = (i: number) => pad?.buttons[i]?.value ?? 0;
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
    const down = (...codes: string[]) => Number(this.keys.isDown(...codes));
    const gas = down('KeyW', 'ArrowUp'), brake = down('KeyS', 'ArrowDown');
    const steer = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
    const jump = ['Space', 'ShiftLeft', 'ShiftRight'];
    const drift = !!(down(...jump) || this.keys.wasJustPressed(...jump) || button(6) || button(5));
    this.keys.endFrame();
    return {
      gas: Math.max(gas, button(7), button(0)),
      brake: Math.max(brake, button(1)),
      steer: steer || axis(0) || button(15) - button(14),
      pitch: gas - brake || -axis(1),
      drift,
    };
  }
}
