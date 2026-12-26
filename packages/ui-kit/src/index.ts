export interface MenuOverlayOptions {
  title: string;
  subtitle: string;
  buttonLabel: string;
  testId?: string;
  onAction: () => void;
}

export function createOverlayRoot(parent: HTMLElement = document.body): HTMLDivElement {
  const root = document.createElement('div');
  root.className = 'arturo-overlay-root';
  parent.appendChild(root);
  return root;
}

export function createMenuOverlay(options: MenuOverlayOptions): {
  element: HTMLDivElement;
  show: (title?: string, subtitle?: string, buttonLabel?: string) => void;
  hide: () => void;
} {
  const wrapper = document.createElement('div');
  wrapper.className = 'arturo-screen-card';
  wrapper.dataset.testid = options.testId ?? 'game-menu-overlay';

  const box = document.createElement('div');
  box.className = 'arturo-card-box';

  const heading = document.createElement('h1');
  heading.textContent = options.title;

  const sub = document.createElement('p');
  sub.textContent = options.subtitle;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'arturo-btn';
  button.dataset.testid = `${options.testId ?? 'game-menu'}-action`;
  button.textContent = options.buttonLabel;
  button.addEventListener('click', options.onAction);

  box.append(heading, sub, button);
  wrapper.appendChild(box);

  return {
    element: wrapper,
    show(title?: string, subtitle?: string, buttonLabel?: string) {
      if (title !== undefined) heading.textContent = title;
      if (subtitle !== undefined) sub.textContent = subtitle;
      if (buttonLabel !== undefined) button.textContent = buttonLabel;
      wrapper.classList.remove('arturo-hidden');
    },
    hide() {
      wrapper.classList.add('arturo-hidden');
    },
  };
}

export function createHudBar(items: Array<{ id: string; label: string; initialValue: string }>): {
  element: HTMLDivElement;
  setValue: (id: string, value: string) => void;
  setVisible: (visible: boolean) => void;
} {
  const bar = document.createElement('div');
  bar.className = 'arturo-hud-bar';
  bar.dataset.testid = 'game-hud';

  const valueEls = new Map<string, HTMLSpanElement>();
  for (const item of items) {
    const pill = document.createElement('div');
    pill.className = 'arturo-pill';
    pill.dataset.testid = `hud-${item.id}`;
    const labelSpan = document.createElement('span');
    labelSpan.textContent = `${item.label}: `;
    const valSpan = document.createElement('span');
    valSpan.textContent = item.initialValue;
    pill.append(labelSpan, valSpan);
    bar.appendChild(pill);
    valueEls.set(item.id, valSpan);
  }

  return {
    element: bar,
    setValue(id: string, value: string) {
      const target = valueEls.get(id);
      if (target) target.textContent = value;
    },
    setVisible(visible: boolean) {
      bar.classList.toggle('arturo-hidden', !visible);
    },
  };
}

export interface TouchControlSpec {
  label: string;
  code: string;
  group: 'left' | 'right';
}

export function createTouchPad(
  controls: TouchControlSpec[],
  onKeyChange: (code: string, pressed: boolean) => void,
): HTMLDivElement {
  const pad = document.createElement('div');
  pad.className = 'arturo-touch-pad';
  pad.dataset.testid = 'touch-pad';

  const leftGroup = document.createElement('div');
  leftGroup.className = 'arturo-touch-group';
  const rightGroup = document.createElement('div');
  rightGroup.className = 'arturo-touch-group';

  for (const ctrl of controls) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'arturo-touch-btn';
    btn.textContent = ctrl.label;
    btn.dataset.testid = `touch-${ctrl.code}`;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onKeyChange(ctrl.code, true);
    });
    const release = () => onKeyChange(ctrl.code, false);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
    (ctrl.group === 'left' ? leftGroup : rightGroup).appendChild(btn);
  }

  pad.append(leftGroup, rightGroup);
  return pad;
}
