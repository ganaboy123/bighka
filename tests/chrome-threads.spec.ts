import { test, expect, type Page } from '@playwright/test';

const violet = [124, 58, 237];

async function threadPixels(page: Page, area: 'header' | 'footer') {
  const host = page.locator(`.chrome-threads--${area}`);
  await host.scrollIntoViewIfNeeded();
  await expect(host).toBeInViewport();
  await expect.poll(() => host.locator('canvas').evaluate(element => {
    const gl = (element as HTMLCanvasElement).getContext('webgl2');
    const program = gl?.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram | null;
    return Boolean(program && gl!.getProgramParameter(program, gl!.LINK_STATUS));
  }), { timeout: 30_000 }).toBe(true);

  return host.locator('canvas').evaluate(async (element, color) => {
    // Read in the same frame as the renderer, before the compositor clears WebGL's buffer.
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    const canvas = element as HTMLCanvasElement;
    const gl = canvas.getContext('webgl2')!;
    const pixels = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    let colored = 0;
    let wrongColor = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const alpha = pixels[i + 3];
      if (alpha < 16) continue;
      colored++;
      if (color.some((channel, index) => Math.abs(pixels[i + index] - channel * alpha / 255) > 2)) wrongColor++;
    }
    const digest = await crypto.subtle.digest('SHA-256', pixels);
    return {
      hash: [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join(''),
      colored,
      wrongColor
    };
  }, violet);
}

test('navigation and footer retain the exact Threads colour when switching themes', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    localStorage.setItem('hka-background-paused', 'true');
    localStorage.setItem('harrison-theme-cinematic', 'light');
  });
  await page.goto('/signal-study.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.threads-container')).toHaveCount(2, { timeout: 30_000 });
  await expect(page.locator('main .threads-container')).toHaveCount(0);
  await expect(page.locator('.site-background-grid')).toHaveCount(0);
  expect(await page.locator('.site-header').evaluate(element => element.getBoundingClientRect().height)).toBe(testInfo.project.name === 'mobile' ? 78 : 86);
  const light = { header: await threadPixels(page, 'header'), footer: await threadPixels(page, 'footer') };
  for (const frame of Object.values(light)) {
    expect(frame.colored).toBeGreaterThan(100);
    expect(frame.wrongColor).toBe(0);
  }

  await page.evaluate(() => scrollTo(0, 0));
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.locator('.theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  const dark = { header: await threadPixels(page, 'header'), footer: await threadPixels(page, 'footer') };
  for (const area of ['header', 'footer'] as const) {
    expect(dark[area].colored).toBeGreaterThan(100);
    expect(dark[area].wrongColor).toBe(0);
    expect(dark[area].hash).toBe(light[area].hash);
    const geometry = await page.locator(`.chrome-threads--${area}`).evaluate(element => {
      const box = element.getBoundingClientRect();
      const parent = element.parentElement!.getBoundingClientRect();
      const style = getComputedStyle(element);
      return { fits: box.left >= parent.left - 1 && box.right <= parent.right + 1 && box.top >= parent.top - 1 && box.bottom <= parent.bottom + 1, overflow: style.overflow, pointerEvents: style.pointerEvents, filter: style.filter, blend: style.mixBlendMode };
    });
    expect(geometry).toEqual({ fits: true, overflow: 'hidden', pointerEvents: 'none', filter: 'none', blend: 'normal' });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'CONTACT ↗', exact: true }).click();
  await expect(page).toHaveURL(/\/contact\.html$/);
});

test('Threads move, pause and resume after reduced motion is changed', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    localStorage.setItem('hka-background-paused', 'false');
    localStorage.setItem('harrison-theme-cinematic', 'dark');
  });
  await page.goto('/signal-study.html', { waitUntil: 'domcontentloaded' });
  const first = await threadPixels(page, 'header');
  await page.waitForTimeout(400);
  expect((await threadPixels(page, 'header')).hash).not.toBe(first.hash);
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.getByRole('button', { name: 'Pause background animation', exact: true }).click();
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  await expect(page.locator('.threads-container[data-paused="true"]')).toHaveCount(2);
  for (const area of ['header', 'footer'] as const) {
    const paused = await threadPixels(page, area);
    await page.waitForTimeout(300);
    expect((await threadPixels(page, area)).hash).toBe(paused.hash);
  }

  await page.evaluate(() => scrollTo(0, 0));
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.getByRole('button', { name: 'Resume background animation', exact: true }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('button', { name: 'Resume background animation', exact: true })).toBeDisabled();
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  const reduced = await threadPixels(page, 'header');
  await page.waitForTimeout(300);
  expect((await threadPixels(page, 'header')).hash).toBe(reduced.hash);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.threads-container[data-paused="false"]')).toHaveCount(2);
  const resumed = await threadPixels(page, 'header');
  await page.waitForTimeout(400);
  expect((await threadPixels(page, 'header')).hash).not.toBe(resumed.hash);
});

test('phone and tablet navigation opens, closes and adapts to desktop', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    localStorage.setItem('hka-background-paused', 'true');
    localStorage.setItem('harrison-theme-cinematic', 'light');
  });
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/signal-study.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.querySelector<HTMLLinkElement>('link[data-hka-theme]')?.sheet));
    const header = page.locator('.site-header');
    const menu = page.getByRole('button', { name: 'Open menu', exact: true });
    const height = width <= 680 ? 78 : 86;
    await expect(menu).toBeVisible({ timeout: 10_000 });
    await menu.click();
    await expect(header).toHaveClass(/menu-open/);
    await expect(page.locator('.main-nav')).toBeVisible();
    expect(await header.evaluate(element => element.getBoundingClientRect().height)).toBe(900);
    expect(await page.locator('.chrome-threads--header').evaluate(element => element.getBoundingClientRect().height)).toBe(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
    await expect(header).not.toHaveClass(/menu-open/);
    await expect.poll(() => header.evaluate(element => element.getBoundingClientRect().height)).toBe(height);
    await menu.press('Enter');
    await expect(header).toHaveClass(/menu-open/);
    await page.keyboard.press('Escape');
    await expect(header).not.toHaveClass(/menu-open/);
  }
  await page.setViewportSize({ width: 1024, height: 900 });
  await expect(page.locator('.menu-toggle')).toBeHidden();
  await expect(page.locator('.main-nav')).toBeVisible();
  await expect(page.locator('.theme-toggle')).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('.site-header')).not.toHaveClass(/menu-open/);
  await expect(page.locator('.main-nav')).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/nav-locked/);
});
