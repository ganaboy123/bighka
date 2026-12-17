import { test, expect, type Locator, type CDPSession } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const captures = path.resolve('.impeccable/review/antigravity');
mkdirSync(captures, { recursive: true });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('harrison-theme-cinematic', 'dark');
    localStorage.setItem('hka-background-paused', 'false');
  });
});

async function frame(canvas: Locator) {
  return canvas.evaluate(async element => {
    // Wake one frame so a paused WebGL buffer can be inspected after composition.
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    const canvas = element as HTMLCanvasElement;
    const gl = canvas.getContext('webgl2')!;
    const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
    const pixels = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    let visiblePixels = 0;
    for (let index = 3; index < pixels.length; index += 4) if (pixels[index] > 8) visiblePixels++;
    const particles = new Float32Array(gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE) / 4);
    gl.getBufferSubData(gl.ARRAY_BUFFER, 0, particles);
    let maxSpeed = 0;
    for (let index = 0; index < particles.length; index += 4) {
      maxSpeed = Math.max(maxSpeed, Math.hypot(particles[index + 2], particles[index + 3]));
    }
    const digest = await crypto.subtle.digest('SHA-256', pixels);
    return {
      hash: [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join(''),
      visiblePixels, maxSpeed, count: particles.length / 4,
      cursor: Array.from(gl.getUniform(program, gl.getUniformLocation(program, 'uCursor')) as Float32Array),
      ring: gl.getUniform(program, gl.getUniformLocation(program, 'uRing')) as number
    };
  });
}

test('About particles follow the pointer, burst on click or touch, and pause completely', async ({ page }, info) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/about.html');
  const field = page.locator('.antigravity');
  const canvas = field.locator('canvas');
  await expect(field).toHaveAttribute('data-render-state', 'ready');
  await expect(page.locator('body')).toHaveAttribute('data-background-effect', 'antigravity');
  const initial = await frame(canvas);
  expect(initial.visiblePixels).toBeGreaterThan(500);
  expect(initial.count).toBe(info.project.name === 'mobile' ? 1000 : 1500);
  await page.waitForTimeout(400);
  expect((await frame(canvas)).hash).not.toBe(initial.hash);

  const viewport = page.viewportSize()!;
  const x = viewport.width * .68, y = viewport.height * .62;
  let touch: CDPSession | undefined;
  if (info.project.name === 'mobile') {
    touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await page.waitForTimeout(600);
  } else {
    await page.mouse.move(x, y);
    await page.waitForTimeout(1400);
  }
  const beforeBurst = await frame(canvas);
  expect(Math.hypot(beforeBurst.cursor[0] - x, beforeBurst.cursor[1] - y)).toBeLessThan(30);
  expect(beforeBurst.ring).toBeGreaterThan(100);
  if (touch) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.detach();
  } else {
    await page.mouse.down();
    await page.waitForTimeout(80);
    await page.mouse.up();
  }
  expect((await frame(canvas)).maxSpeed).toBeGreaterThan(beforeBurst.maxSpeed * 1.2);

  if (info.project.name === 'mobile') await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.getByRole('button', { name: 'Pause background animation', exact: true }).click();
  await expect(field).toHaveAttribute('data-paused', 'true');
  const frozen = await frame(canvas);
  await page.waitForTimeout(400);
  expect((await frame(canvas)).hash).toBe(frozen.hash);
  await page.getByRole('button', { name: 'Resume background animation', exact: true }).press('Enter');
  await expect(field).toHaveAttribute('data-paused', 'false');
  await page.waitForTimeout(300);
  expect((await frame(canvas)).hash).not.toBe(frozen.hash);
  const closeNavigation = page.getByRole('button', { name: 'Close navigation', exact: true });
  if (await closeNavigation.isVisible()) await closeNavigation.click();

  for (const theme of ['dark', 'light']) {
    await page.evaluate(mode => document.documentElement.dataset.theme = mode, theme);
    await page.mouse.move(viewport.width * .7, viewport.height * .55);
    await page.waitForTimeout(1400);
    expect((await frame(canvas)).visiblePixels).toBeGreaterThan(500);
    await page.screenshot({ path: path.join(captures, `${info.project.name}-${theme}.png`) });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.locator('.about-end').scrollIntoViewIfNeeded();
  expect(await field.evaluate(element => element.getBoundingClientRect().top)).toBe(0);
  await expect(page.locator('.page-bottom-cta a')).toHaveAttribute('href', 'contact.html');
  expect(errors).toEqual([]);
});

test('reduced motion stays visible at 320 pixels and can return to normal motion', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/about.html');
  const field = page.locator('.antigravity');
  const canvas = field.locator('canvas');
  await expect(field).toHaveAttribute('data-render-state', 'ready');
  await expect(field).toHaveAttribute('data-paused', 'true');
  const still = await frame(canvas);
  expect(still.visiblePixels).toBeGreaterThan(500);
  await page.waitForTimeout(350);
  expect((await frame(canvas)).hash).toBe(still.hash);
  await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume background animation', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  await page.screenshot({ path: path.join(captures, `${info.project.name}-320-reduced.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(field).toHaveAttribute('data-paused', 'false');
  await page.waitForTimeout(350);
  expect((await frame(canvas)).hash).not.toBe(still.hash);
});

test('other page backgrounds keep their existing effects', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hka-background-paused', 'true'));
  for (const [route, effect] of [['index', 'grid'], ['journey', 'waves'], ['projects', 'galaxy']]) {
    await page.goto(`/${route}.html`);
    await expect(page.locator('body')).toHaveAttribute('data-background-effect', effect);
    await expect(page.locator('.antigravity')).toHaveCount(0);
    await expect(page.locator('.site-background canvas').first()).toBeVisible();
  }
});
