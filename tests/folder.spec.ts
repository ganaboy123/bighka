import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const captures = path.resolve('.impeccable/review/project-folder');
mkdirSync(captures, { recursive: true });
const destinations = ['ganadevice', 'anansego', 'techserect', 'echoes'];

test.beforeEach(async ({ page }) => {
  // Keep the site's separate background still while checking folder interactions.
  await page.addInitScript(() => {
    localStorage.setItem('hka-background-paused', 'true');
    localStorage.setItem('harrison-theme-cinematic', 'dark');
  });
});

async function visitFolder(page: Page) {
  await page.goto('/');
  await expect(page.locator('body')).not.toHaveClass(/is-loading/);
  await expect(page.locator('.site-preloader')).toHaveCount(0);
  await expect(page.locator('[data-home-project-folder] .folder-item')).toHaveCount(4);
  await expect(page.locator('.folder-root')).toHaveAttribute('data-mode', 'flap');
  await page.getByRole('region', { name: 'Featured project folder', exact: true }).scrollIntoViewIfNeeded();
}

async function openFolder(page: Page) {
  await page.getByRole('button', { name: 'Open folder', exact: true }).click();
  await expect(page.locator('.folder-front')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('button', { name: 'Close folder', exact: true })).toHaveAttribute('aria-expanded', 'true');
}

async function expectFolderFits(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // Checking page bounds catches clipped previews even when the body hides overflow.
  await expect.poll(() => page.locator('.folder-item').evaluateAll(elements => {
    const heading = document.querySelector('.featured-work .section-heading')!.getBoundingClientRect();
    const controls = document.querySelector('.project-folder-controls')!.getBoundingClientRect();
    return elements.every(element => {
      const rect = element.getBoundingClientRect();
      return rect.left >= -1 && rect.right <= innerWidth + 1 && rect.width >= 44 && rect.height >= 44 &&
        rect.top >= heading.bottom - 1 && rect.bottom <= controls.top + 1;
    });
  })).toBe(true);
}

async function captureFolder(page: Page, filename: string) {
  // Locator screenshots wait for the section box, but its animated children can
  // still be moving. Capture the settled cover and pages for visual review.
  let previous = '';
  let stableSamples = 0;
  await expect.poll(async () => {
    const positions = await page.locator('.folder-item, .folder-front').evaluateAll(elements =>
      elements.map(element => (element as HTMLElement).style.transform).join('|'));
    stableSamples = positions === previous ? stableSamples + 1 : 0;
    previous = positions;
    return stableSamples;
  }, { timeout: 12_000, intervals: [150] }).toBeGreaterThanOrEqual(2);
  await page.locator('.featured-work').screenshot({ path: path.join(captures, filename) });
}

test('the folder opens and closes, keeps every project, and fits both themes', async ({ page }, info) => {
  await visitFolder(page);
  await expect(page.locator('.folder-front')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('button', { name: 'Open folder', exact: true })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.folder-project-index > a')).toHaveCount(4);
  for (let index = 0; index < destinations.length; index++) {
    await expect(page.locator('.folder-project-index > a').nth(index)).toHaveAttribute('href', `${destinations[index]}.html`);
  }
  await expect(page.locator('.featured-work .content-note')).toContainText('Project visuals are editorial imagery');
  await expectFolderFits(page);
  await captureFolder(page, `${info.project.name}-closed.png`);
  await openFolder(page);
  for (const theme of ['dark', 'light']) {
    await page.evaluate(mode => {
      document.documentElement.dataset.theme = mode;
      dispatchEvent(new CustomEvent('portfolio-theme-change', { detail: { theme: mode } }));
    }, theme);
    await expect(page.locator('.folder-root')).toHaveAttribute('data-theme', theme);
    await expectFolderFits(page);
    await captureFolder(page, `${info.project.name}-${theme}-open.png`);
  }
  await page.getByRole('button', { name: 'Close folder', exact: true }).click();
  await expect(page.locator('.folder-front')).toHaveAttribute('aria-expanded', 'false');
});

test('clicking or tapping every folder page opens its project', async ({ page }, info) => {
  test.setTimeout(75_000);
  for (let index = 0; index < destinations.length; index++) {
    await visitFolder(page);
    await openFolder(page);
    const item = page.locator('.folder-item').nth(index);
    await expect(item).toHaveAttribute('role', 'button');
    if (info.project.name === 'mobile') await item.tap();
    else await item.click();
    await expect(page).toHaveURL(new RegExp(`${destinations[index]}\\.html$`));
    await expect(page.locator('h1')).toBeVisible();
  }
});

test('keyboard opening, Escape, outside clicks, and page activation work', async ({ page }) => {
  await visitFolder(page);
  const flap = page.getByRole('button', { name: 'Selected work folder', exact: true });
  await flap.focus();
  await flap.press('Enter');
  await expect(flap).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(flap).toHaveAttribute('aria-expanded', 'false');
  await flap.focus();
  await flap.press('Space');
  await expect(flap).toHaveAttribute('aria-expanded', 'true');
  await page.locator('.featured-work .section-label').click();
  await expect(flap).toHaveAttribute('aria-expanded', 'false');
  await openFolder(page);
  const item = page.locator('.folder-item').first();
  await item.focus();
  await expect(item).toBeFocused();
  await item.press('Enter');
  await expect(page).toHaveURL(/ganadevice\.html$/);
});

test('reduced motion keeps opening and project selection usable', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visitFolder(page);
  await openFolder(page);
  await expectFolderFits(page);
  await captureFolder(page, `${info.project.name}-reduced-open.png`);
  const item = page.locator('.folder-item').nth(1);
  await item.focus();
  await item.press('Space');
  await expect(page).toHaveURL(/anansego\.html$/);
});

test('an open folder stays usable when resized between narrow and wide screens', async ({ page }) => {
  await visitFolder(page);
  await openFolder(page);
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator('.folder-front')).toHaveAttribute('aria-expanded', 'true');
    await expectFolderFits(page);
    await expect(page.locator('.folder-project-index > a').last()).toBeVisible();
  }
});
