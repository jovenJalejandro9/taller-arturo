export class InputController {
  private readonly down = new Set<string>();
  private readonly justPressed = new Set<string>();
  private readonly virtualDown = new Set<string>();

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.down.has(event.code)) {
      this.justPressed.add(event.code);
    }
    this.down.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.down.delete(event.code);
  };

  private readonly onBlur = (): void => {
    this.down.clear();
    this.virtualDown.clear();
    this.justPressed.clear();
  };

  attach(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  detach(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  setVirtualKey(code: string, active: boolean): void {
    if (active) {
      if (!this.virtualDown.has(code)) {
        this.justPressed.add(code);
      }
      this.virtualDown.add(code);
    } else {
      this.virtualDown.delete(code);
    }
  }

  isDown(...codes: string[]): boolean {
    return codes.some((code) => this.down.has(code) || this.virtualDown.has(code));
  }

  wasJustPressed(...codes: string[]): boolean {
    return codes.some((code) => this.justPressed.has(code));
  }

  endFrame(): void {
    this.justPressed.clear();
  }
}
