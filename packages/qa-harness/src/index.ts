import { expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { GameDebugState } from '@arturo/game-core';

export interface ErrorGuard {
  assertNoErrors: () => void;
  errors: string[];
}

/** Collects uncaught exceptions, console.error calls, and 4xx/5xx asset responses. */
export function attachErrorGuards(page: Page): ErrorGuard {
  const errors: string[] = [];

  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });

  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
      errors.push(`http ${res.status()}: ${res.url()}`);
    }
  });

  return {
    errors,
    assertNoErrors() {
      expect(errors, `Unexpected runtime/console/network errors:\n${errors.join('\n')}`).toEqual([]);
    },
  };
}

export async function waitForGameReady(page: Page): Promise<void> {
  await page.waitForSelector('canvas', { state: 'visible' });
  await page.waitForFunction(() => typeof window.__GAME_DEBUG__?.getState === 'function');
}

export async function getGameState(page: Page): Promise<GameDebugState> {
  return await page.evaluate(() => {
    if (!window.__GAME_DEBUG__) {
      throw new Error('window.__GAME_DEBUG__ is not registered');
    }
    return window.__GAME_DEBUG__.getState();
  });
}

export async function advanceGameTime(page: Page, ms: number): Promise<void> {
  await page.evaluate((deltaMs) => {
    if (!window.__GAME_DEBUG__) {
      throw new Error('window.__GAME_DEBUG__ is not registered');
    }
    window.__GAME_DEBUG__.advanceTime(deltaMs);
  }, ms);
}

export async function triggerGameAction(page: Page, action: string, payload?: unknown): Promise<void> {
  await page.evaluate(
    ({ act, data }) => {
      if (!window.__GAME_DEBUG__?.triggerAction) {
        throw new Error('window.__GAME_DEBUG__.triggerAction is not implemented');
      }
      window.__GAME_DEBUG__.triggerAction(act, data);
    },
    { act: action, data: payload },
  );
}

export async function captureScreenshot(page: Page, outputPath: string): Promise<void> {
  mkdirSync(dirname(outputPath), { recursive: true });
  await page.screenshot({ path: outputPath, fullPage: false });
}
