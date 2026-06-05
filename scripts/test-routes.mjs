import { chromium } from 'playwright';

const BASE = 'http://localhost:3000';
const EMAIL = process.env.TEST_EMAIL || 'admin@zenith.com';
const PASSWORDS = [
  process.env.TEST_PASSWORD,
  'GymZenith2026!',
  'Admin123!',
  'admin123',
  'Zenith2026!',
  'password',
  '12345678',
].filter(Boolean);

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

    const widgets = [...document.querySelectorAll('[class*="card"], [class*="Card"], [class*="widget"], [class*="stat"], [class*="chart"], table, canvas, svg.recharts-surface')]
      .length;

    const hasErrorBoundary = !!document.querySelector('[class*="error"], [data-error]');
    const bodyText = document.body?.innerText?.slice(0, 500) || '';

    return { buttons: [...new Set(buttons)], headings: [...new Set(headings)], widgetCount: widgets, hasErrorBoundary, bodyPreview: bodyText.slice(0, 200) };
  });
}

async function tryLogin(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);

  const loginPage = {
    url: page.url(),
    title: await page.title(),
    elements: await getVisibleElements(page),
  };

  for (const pwd of PASSWORDS) {
    await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    const emailInput = page.locator('input[type="email"], input[name="email"], input[placeholder*="zenith"], input[placeholder*="admin"]').first();
    const passInput = page.locator('input[type="password"]').first();

    if (await emailInput.count() === 0 || await passInput.count() === 0) {
      return { loginPage, success: false, reason: 'No se encontraron campos de login', triedPassword: null };
    }

    await emailInput.fill(EMAIL);
    await passInput.fill(pwd);

    const submitBtn = page.locator('button[type="submit"], button:has-text("Ingresar"), button:has-text("ACCEDER"), button:has-text("Login")').first();
    if (await submitBtn.count() > 0) {
      await submitBtn.click();
    } else {
      await passInput.press('Enter');
    }

    await page.waitForTimeout(4000);
    const url = page.url();
    const toastText = await page.locator('[data-sonner-toast], [role="status"], .toast').allTextContents().catch(() => []);

    if (!url.includes('/login') && !url.includes('/register')) {
      return { loginPage, success: true, password: pwd, redirectUrl: url, toast: toastText };
    }
  }

  const finalToast = await page.locator('[data-sonner-toast], [role="status"]').allTextContents().catch(() => []);
  return { loginPage, success: false, reason: 'Todas las contraseñas fallaron', toast: finalToast, finalUrl: page.url() };
}

async function testRoute(page, route, authenticated) {
  const consoleErrors = [];
  const pageErrors = [];

  const onConsole = msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  };
  const onPageError = err => pageErrors.push(err.message);

  page.on('console', onConsole);
  page.on('pageerror', onPageError);

  const startUrl = `${BASE}${route.url}`;
  let response;
  try {
    response = await page.goto(startUrl, { waitUntil: 'networkidle', timeout: 45000 });
  } catch (e) {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
    return {
      ...route,
      status: 'ERROR',
      finalUrl: page.url(),
      httpStatus: null,
      widgets: [],
      buttons: [],
      headings: [],
      issues: [`Timeout o error de carga: ${e.message}`],
      consoleErrors: [],
      pageErrors: [],
    };
  }

  await page.waitForTimeout(2500);
  const finalUrl = page.url();
  const elements = await getVisibleElements(page);

  page.off('console', onConsole);
  page.off('pageerror', onPageError);

  const issues = [];
  const httpStatus = response?.status() ?? null;

  if (finalUrl.includes('/login')) {
    return {
      ...route,
      status: 'BLOCKED',
      finalUrl,
      httpStatus,
      widgets: elements.widgetCount,
      buttons: elements.buttons,
      headings: elements.headings,
      issues: ['Redirigido a login — requiere autenticación'],
      consoleErrors: consoleErrors.slice(0, 5),
      pageErrors: pageErrors.slice(0, 5),
    };
  }

  if (httpStatus && httpStatus >= 400) {
    issues.push(`HTTP ${httpStatus}`);
  }

  if (elements.hasErrorBoundary) {
    issues.push('Posible error boundary visible');
  }

  const criticalConsole = consoleErrors.filter(e =>
    !e.includes('favicon') &&
    !e.includes('DevTools') &&
    !e.includes('Download the React DevTools') &&
    !e.includes('Auth session missing')
  );

  if (criticalConsole.length) {
    issues.push(...criticalConsole.slice(0, 3).map(e => `Console: ${e.slice(0, 120)}`));
  }

  if (pageErrors.length) {
    issues.push(...pageErrors.slice(0, 3).map(e => `JS Error: ${e.slice(0, 120)}`));
  }

  if (finalUrl.includes('error=unauthorized')) {
    issues.push('RBAC: acceso no autorizado para este rol');
  }

  const bodyLower = elements.bodyPreview.toLowerCase();
  if (bodyLower.includes('application error') || bodyLower.includes('something went wrong') || bodyLower.includes('unhandled')) {
    issues.push('Mensaje de error de aplicación detectado');
  }

  const status = issues.some(i => i.startsWith('HTTP 5') || i.startsWith('JS Error') || i.includes('application error'))
    ? 'ERROR'
    : 'OK';

  return {
    ...route,
    status,
    finalUrl,
    httpStatus,
    widgets: elements.widgetCount,
    buttons: elements.buttons,
    headings: elements.headings,
    issues,
    consoleErrors: criticalConsole.slice(0, 5),
    pageErrors: pageErrors.slice(0, 5),
  };
}

async function testDemo(page) {
  const consoleErrors = [];
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });

  await page.goto(`${BASE}/demo`, { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(3000);

  const finalUrl = page.url();
  const elements = await getVisibleElements(page);

  return {
    url: '/demo',
    finalUrl,
    blocked: finalUrl.includes('/login'),
    elements,
    consoleErrors: consoleErrors.filter(e => !e.includes('Auth session missing')).slice(0, 5),
  };
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const loginResult = await tryLogin(page);
  console.log('===LOGIN_RESULT===');
  console.log(JSON.stringify(loginResult, null, 2));

  let demoResult = null;
  if (!loginResult.success) {
    demoResult = await testDemo(page);
    console.log('===DEMO_RESULT===');
    console.log(JSON.stringify(demoResult, null, 2));
  }

  const routeResults = [];
  for (const route of ROUTES) {
    const result = await testRoute(page, route, loginResult.success);
    routeResults.push(result);
    console.log(`TESTED: ${route.url} => ${result.status}`);
  }

  console.log('===ROUTE_RESULTS===');
  console.log(JSON.stringify(routeResults, null, 2));

  await browser.close();
}

main().catch(err => {
  console.error('FATAL:', err);
  process.exit(1);
});
