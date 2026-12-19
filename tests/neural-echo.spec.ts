import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const captures = path.resolve('.impeccable/review/neural-echo');
mkdirSync(captures, { recursive: true });
const filmAsset = /\/assets\/neural-echo\/neural-echo\.(webm|mp4)$/;

test('home embeds the muted looping film in the GridScan wall and pauses/resumes with the background', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('harrison-theme-cinematic', 'dark');
    localStorage.setItem('hka-background-paused', 'false');
    const original = WebGL2RenderingContext.prototype.texImage2D;
    let videoUploads = 0;
    Object.defineProperty(window, '__neuralVideoUploads', { get: () => videoUploads });
    WebGL2RenderingContext.prototype.texImage2D = function (...args: unknown[]) {
      if (args[args.length - 1] instanceof HTMLVideoElement) videoUploads++;
      return (original as (...rest: unknown[]) => unknown).apply(this, args);
    };
  });
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('body')).not.toHaveClass(/is-loading/, { timeout: 20_000 });
  const video = page.locator('.grid-scan-surface-source');
  await expect(video).toHaveCount(1);
  await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).readyState), { timeout: 30_000 }).toBeGreaterThanOrEqual(2);
  await expect.poll(() => video.evaluate(element => !(element as HTMLVideoElement).paused), { timeout: 15_000 }).toBe(true);
  const meta = await video.evaluate(element => {
    const film = element as HTMLVideoElement;
    return { muted: film.muted, loop: film.loop, playsInline: film.playsInline, src: film.currentSrc };
  });
  expect(meta).toMatchObject({ muted: true, loop: true, playsInline: true });
  expect(meta.src).toMatch(filmAsset);
  // The DOM source stays a hidden texture source: not an overlay and never intercepts input.
  const box = (await video.boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(2);
  expect(box.height).toBeLessThanOrEqual(2);
  expect(await video.evaluate(element => getComputedStyle(element).pointerEvents)).toBe('none');
  // The film is uploaded into the room's WebGL texture and keeps its own clock.
  await expect.poll(() => page.evaluate(() => (window as { __neuralVideoUploads?: number }).__neuralVideoUploads), { timeout: 20_000 }).toBeGreaterThan(0);
  const firstTime = await video.evaluate(element => (element as HTMLVideoElement).currentTime);
  await page.waitForTimeout(700);
  expect(await video.evaluate(element => (element as HTMLVideoElement).currentTime)).not.toBe(firstTime);
  await page.screenshot({ path: path.join(captures, `${testInfo.project.name}-home-${testInfo.project.name === 'mobile' ? 'dark' : 'desktop'}.png`) });

  // Pausing the background freezes the film; resuming restarts it.
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.getByRole('button', { name: 'Pause background animation', exact: true }).click();
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-background-state', 'paused');
  await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).paused), { timeout: 10_000 }).toBe(true);
  const pausedAt = await video.evaluate(element => (element as HTMLVideoElement).currentTime);
  await page.waitForTimeout(450);
  expect(await video.evaluate(element => (element as HTMLVideoElement).currentTime)).toBe(pausedAt);
  await page.screenshot({ path: path.join(captures, `${testInfo.project.name}-paused.png`) });

  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.getByRole('button', { name: 'Resume background animation', exact: true }).click();
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  await expect.poll(() => video.evaluate(element => !(element as HTMLVideoElement).paused), { timeout: 10_000 }).toBe(true);
  await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).currentTime), { timeout: 10_000 }).not.toBe(pausedAt);
  expect(errors).toEqual([]);
});

test('the film is exclusive to the homepage', async ({ page }) => {
  test.setTimeout(60_000);
  const filmRequests: string[] = [];
  const errors: string[] = [];
  page.on('request', request => { if (request.url().includes('/assets/neural-echo/')) filmRequests.push(request.url()); });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/technologies.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('body')).not.toHaveClass(/is-loading/, { timeout: 20_000 });
  await page.waitForTimeout(1000);
  await expect(page.locator('.grid-scan-surface-source')).toHaveCount(0);
  await expect(page.locator('.site-background-grid')).toHaveCount(0);
  await expect(page.locator('.site-background video')).toHaveCount(0);
  expect(filmRequests).toEqual([]);
  expect(errors).toEqual([]);
});

test('reduced motion keeps the wall on its static poster and never fetches the film', async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  const filmRequests: string[] = [];
  page.on('request', request => { if (request.url().includes('/assets/neural-echo/')) filmRequests.push(request.url().split('/').pop()!); });
  await page.addInitScript(() => {
    localStorage.setItem('harrison-theme-cinematic', 'dark');
    const original = WebGL2RenderingContext.prototype.texImage2D;
    let posterUploads = 0;
    Object.defineProperty(window, '__neuralPosterUploads', { get: () => posterUploads });
    WebGL2RenderingContext.prototype.texImage2D = function (...args: unknown[]) {
      const source = args[args.length - 1];
      if (source instanceof HTMLImageElement && source.src.includes('neural-echo')) posterUploads++;
      return (original as (...rest: unknown[]) => unknown).apply(this, args);
    };
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('body')).toHaveAttribute('data-background-state', 'paused');
  await expect(page.locator('.site-background-grid canvas')).toBeVisible();
  await expect(page.locator('.grid-scan-surface-source')).toHaveCount(0);
  await expect(page.locator('video')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as { __neuralPosterUploads?: number }).__neuralPosterUploads), { timeout: 20_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  expect(filmRequests).not.toContain('neural-echo.webm');
  expect(filmRequests).not.toContain('neural-echo.mp4');
  expect(filmRequests).toContain('neural-echo-poster.jpg');
  await page.screenshot({ path: path.join(captures, `${testInfo.project.name}-reduced.png`) });
});

test('failed film playback keeps the poster frame on the wall without errors', async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(filmAsset, route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('hka-background-paused', 'false');
    localStorage.setItem('harrison-theme-cinematic', 'dark');
  });
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.site-background-grid canvas')).toBeVisible();
  const video = page.locator('.grid-scan-surface-source');
  await expect(video).toHaveCount(1);
  await expect.poll(() => video.evaluate(element => {
    const film = element as HTMLVideoElement;
    return film.paused && film.networkState === 3;
  }), { timeout: 20_000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => performance.getEntriesByType('resource').some(entry => entry.name.includes('neural-echo-poster.jpg'))), { timeout: 15_000 }).toBe(true);
  await expect(page.locator('body')).toHaveAttribute('data-background-state', 'animated');
  expect(errors).toEqual([]);
});
