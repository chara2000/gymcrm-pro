import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
await page.locator('input[type="email"]').first().fill('admin@zenith-hq.com');
await page.locator('input[type="password"]').first().fill('GymZenith2026!');
await page.locator('button:has-text("ACCEDER")').first().click();
await page.waitForTimeout(5000);
console.log(JSON.stringify({
  url: page.url(),
  toast: await page.locator('[data-sonner-toast]').allTextContents().catch(() => []),
}));
await browser.close();
