import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const BASE = 'http://localhost:3000';
const EMAIL = 'admin@zenith.com';
const PASSWORD = 'TestAudit2026!Secure';

const ROUTES = [
  { module: 'Dashboard', url: '/dashboard' },
  { module: 'Miembros', url: '/miembros' },
  { module: 'Nuevo Miembro', url: '/miembros/nuevo' },
  { module: 'Leads', url: '/leads' },
  { module: 'Asistencia Terminal', url: '/asistencia/terminal' },
  { module: 'Asistencia Panel', url: '/asistencia/panel' },
  { module: 'Asistencia Gestión', url: '/asistencia/gestion' },
  { module: 'Clases', url: '/clases' },
  { module: 'Entrenadores', url: '/entrenadores' },
  { module: 'Entrenamiento', url: '/entrenamiento' },
  { module: 'Ejercicios', url: '/entrenamiento/ejercicios' },
  { module: 'Pagos', url: '/pagos' },
  { module: 'Planes de Pago', url: '/pagos/planes' },
  { module: 'Caja', url: '/pagos/caja' },
  { module: 'Finanzas', url: '/finanzas' },
  { module: 'Gastos', url: '/gastos' },
  { module: 'Inventario', url: '/inventario' },
  { module: 'POS Inventario', url: '/inventario/pos' },
  { module: 'Reportes', url: '/reportes' },
  { module: 'Reportes Finanzas', url: '/reportes/finanzas' },
  { module: 'Facturas', url: '/facturas' },
  { module: 'Comunicaciones', url: '/comunicaciones' },
  { module: 'Cumpleaños', url: '/cumpleanos' },
  { module: 'Notificaciones', url: '/notificaciones' },
  { module: 'Configuración', url: '/configuracion' },
  { module: 'Perfiles', url: '/perfiles' },
];

function getProjectRef(url) {
  const m = url.match(/https:\/\/([^.]+)\.supabase\.co/);
  return m?.[1] || 'project';
}

async function getSession() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const { data, error } = await supabase.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
  if (error) throw error;
  return data.session;
}

async function getVisibleElements(page) {
  return page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button, a[role="button"], [type="submit"]')]
      .map(el => (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' '))
      .filter(t => t.length > 0 && t.length < 80)
      .slice(0, 20);
    const headings = [...document.querySelectorAll('h1,h2,h3')]
      .map(el => el.textContent?.trim().replace(/\s+/g, ' ') || '')
      .filter(Boolean)
      .slice(0, 10);
    const widgetCount = [...document.querySelectorAll('[class*="card"], [class*="Card"], table, canvas, svg.recharts-surface')].length;
    const bodyText = document.body?.innerText?.slice(0, 300) || '';
    return { buttons: [...new Set(buttons)], headings: [...new Set(headings)], widgetCount, bodyPreview: bodyText };
  });
}

async function testLoginForm(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.locator('input[type="email"], input[placeholder*="zenith"]').first().fill(EMAIL);
  await page.locator('input[type="password"]').first().fill(PASSWORD);
  await page.locator('button[type="submit"], button:has-text("ACCEDER")').first().click();
  await page.waitForTimeout(5000);
  return { finalUrl: page.url(), toast: await page.locator('[data-sonner-toast]').allTextContents().catch(() => []) };
}

async function testRoute(page, route) {
  const consoleErrors = [];
  const pageErrors = [];
  const onConsole = msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); };
  const onPageError = err => pageErrors.push(err.message);
  page.on('console', onConsole);
  page.on('pageerror', onPageError);

  let response;
  try {
    response = await page.goto(`${BASE}${route.url}`, { waitUntil: 'networkidle', timeout: 45000 });
  } catch (e) {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
    return { ...route, status: 'ERROR', issues: [e.message], finalUrl: page.url() };
  }

  await page.waitForTimeout(2000);
  const finalUrl = page.url();
  const elements = await getVisibleElements(page);
  page.off('console', onConsole);
  page.off('pageerror', onPageError);

  const issues = [];
  if (finalUrl.includes('/login')) issues.push('Redirigido a login');
  if (response?.status() >= 400) issues.push(`HTTP ${response.status()}`);
  const critical = consoleErrors.filter(e => !e.includes('favicon') && !e.includes('DevTools') && !e.includes('Auth session missing'));
  if (critical.length) issues.push(...critical.slice(0, 2).map(e => `Console: ${e.slice(0, 100)}`));
  if (pageErrors.length) issues.push(...pageErrors.slice(0, 2).map(e => `JS: ${e.slice(0, 100)}`));
  if (elements.bodyPreview.toLowerCase().includes('application error')) issues.push('Error de aplicación visible');

  const status = finalUrl.includes('/login') ? 'BLOCKED' : issues.some(i => i.startsWith('JS:') || i.startsWith('HTTP 5') || i.includes('application error')) ? 'ERROR' : 'OK';

  return { ...route, status, finalUrl, httpStatus: response?.status(), widgets: elements.widgetCount, buttons: elements.buttons, headings: elements.headings, issues };
}

async function main() {
  const session = await getSession();
  const projectRef = getProjectRef(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const cookieName = `sb-${projectRef}-auth-token`;

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

  const sessionPayload = JSON.stringify({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_at: session.expires_at,
    expires_in: session.expires_in,
    token_type: session.token_type,
    user: session.user,
  });

  await context.addCookies([
    {
      name: cookieName,
      value: encodeURIComponent(sessionPayload),
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    },
  ]);

  const page = await context.newPage();

  const loginForm = await testLoginForm(await context.newPage());
  console.log('===LOGIN_FORM===', JSON.stringify(loginForm));

  const demoPage = await context.newPage();
  await demoPage.goto(`${BASE}/demo`, { waitUntil: 'networkidle', timeout: 45000 });
  await demoPage.waitForTimeout(2000);
  const demo = { url: '/demo', finalUrl: demoPage.url(), elements: await getVisibleElements(demoPage) };
  console.log('===DEMO===', JSON.stringify({ ...demo, buttons: demo.elements.buttons.slice(0, 10) }));

  const results = [];
  for (const route of ROUTES) {
    results.push(await testRoute(page, route));
    console.log(`${route.url} => ${results.at(-1).status}`);
  }

  console.log('===RESULTS===', JSON.stringify(results, null, 2));
  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
