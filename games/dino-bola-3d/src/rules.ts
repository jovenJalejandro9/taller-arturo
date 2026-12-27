export const rules = {
  peque: { label: 'Peque', age: '3–4 años', extra: 0, push: 1, flee: 0, pace: 1.65, goal: 3 },
  aventurero: { label: 'Aventurero', age: '5–7 años', extra: 1, push: 1.16, flee: 0.36, pace: 2.65, goal: 3.6 },
  maestro: { label: 'Maestro', age: 'Reto', extra: 2, push: 1.55, flee: 0.55, pace: 3.7, goal: 4.2 },
};
export type Difficulty = keyof typeof rules;
export const difficulties = Object.keys(rules) as Difficulty[];
export const modes = ['campaign', 'free', 'duel', 'timeAttack'] as const;
export type Mode = typeof modes[number];
export const arena = (mode: Mode) => mode === 'duel' || mode === 'timeAttack';
export const metres = (size: number) => size.toFixed(1).replace('.', ',') + ' m';
export const stopwatch = (seconds: number) =>
  Math.floor(seconds / 60) + '∶' + String(seconds % 60).padStart(2, '0');
