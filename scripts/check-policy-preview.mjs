// Exercise the production Hydrogen bundle and styles. Shopify supplies a local
// fixture so this review check also runs on pull requests without credentials.
import assert from 'node:assert/strict';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {Miniflare} from 'miniflare';
import {chromium} from 'playwright-core';

const origin = 'https://preview.example';
const warranty = '/pages/10-year-limited-cabinetry-warranty';
const standards = '/pages/our-cosmetic-standards';
const client = path.resolve('dist/client');
const terms = {id: 'terms', handle: 'terms-of-service', title: 'Terms and Conditions', body: '<p>Terms fixture.</p>'};
const shop = {id: 'gid://shopify/Shop/1', name: 'From Trees', primaryDomain: {url: origin}, termsOfService: terms};
const shopifyPage = {handle: 'our-cosmetic-standards', title: 'Our Cosmetic Standards', body: '<p>Existing Shopify page.</p>'};
const menu = {id: 'menu', items: [{id: 'terms', title: 'Terms', url: '/policies/terms-of-service'}]};
const currency = {isoCode: 'USD'};
const data = {shop, menu, page: shopifyPage, localization: {country: {isoCode: 'US', currency}, language: {isoCode: 'EN'}}};

const normalize = (text) => text.replace(/\s+/g, ' ').trim();
async function approvedText(file) {
  const text = await readFile('docs/sources/' + file, 'utf8');
  return normalize(text.replace(/^from trees\s+/i, ''));
}
const warrantyText = await approvedText('cabinetry-warranty.canva.txt');
// The companion standards change replaces the Shopify body with approved
// repository copy. Check either state across the independently reviewed changes.
const standardsText = await approvedText('cosmetic-standards.canva.txt').catch((error) => {
  if (error.code !== 'ENOENT') throw error;
  return null;
});
const worker = new Miniflare({
  cf: false,
  modules: [{type: 'ESModule', path: 'worker.js', contents: await readFile('dist/server/index.js', 'utf8')}],
  compatibilityDate: '2025-04-01',
  compatibilityFlags: ['nodejs_compat'],
  bindings: {
    SESSION_SECRET: 'local-policy-preview', PUBLIC_STORE_DOMAIN: 'preview-store.myshopify.com',
    PUBLIC_STOREFRONT_API_TOKEN: 'fixture', PUBLIC_STOREFRONT_ID: '1',
    PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID: 'fixture', SHOP_ID: '123',
  },
  outboundService: (request) => request.method === 'POST' &&
    new URL(request.url).hostname === 'preview-store.myshopify.com'
    ? Response.json({data}) : new Response(null, {status: 404}),
});

async function serve(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const file = path.resolve(client, '.' + url.pathname);
  if (file.startsWith(client + path.sep) && (await stat(file).catch(() => null))?.isFile()) {
    return route.fulfill({path: file});
  }
  const response = await worker.dispatchFetch(url.href, {headers: {'user-agent': 'Mozilla/5.0'}});
  const headers = Object.fromEntries(response.headers);
  delete headers['content-encoding'];
  delete headers['content-length'];
  delete headers['transfer-encoding'];
  return route.fulfill({status: response.status, headers, body: await response.text()});
}

async function checkPolicy(page, pathname, approved) {
  assert.equal(new URL(page.url()).pathname, pathname);
  const article = page.locator('article');
  const body = article.locator('div.studio-policy-body');
  const text = normalize(await article.locator('h1').innerText() + ' ' + await body.innerText());
  assert.equal(text, approved ?? 'Our Cosmetic Standards Existing Shopify page.');
  if (approved) {
    assert.equal(await body.locator('h2').count(), 8);
    assert.ok(await body.locator('h2').first().evaluate((el) => getComputedStyle(el).fontFamily.includes('Courier')));
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

let browser;
try {
  browser = await chromium.launch({executablePath: process.env.CHROME_BIN});
  for (const width of [390, 1440]) {
    const context = await browser.newContext({viewport: {width, height: 900}, javaScriptEnabled: false});
    try {
      await context.route('**/*', serve);
      const page = await context.newPage();
      assert.equal((await page.goto(origin + '/policies')).status(), 200);
      await page.locator('section').getByRole('link', {name: '10-Year Limited Cabinetry Warranty'}).click();
      await checkPolicy(page, warranty, warrantyText);
      await page.locator('article nav').getByRole('link', {name: 'Our Cosmetic Standards'}).click();
      await checkPolicy(page, standards, standardsText);
      await page.locator('article nav').getByRole('link', {name: '10-Year Limited Cabinetry Warranty'}).click();
      await checkPolicy(page, warranty, warrantyText);
      process.stdout.write('Policy copy and reciprocal links verified at ' + width + 'px.\n');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await worker.dispose();
}
