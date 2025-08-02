import fetch from 'node-fetch';
import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { API_URL, COOKIE } from './config.js';
import type { Pixel } from './utils.js';

// export async function sendPixels(pixels: Pixel[]): Promise<void> {
//     console.log(`Sending ${pixels.length} pixels to API...`);

//     const colors = pixels.map(p => p.color);
//     const coords = pixels.flatMap(p => [p.x, p.y]);
//     console.log(`Colors: ${colors}`);
//     console.log(`Coords: ${coords}`);
// }

puppeteer.use(StealthPlugin());

export async function sendPixels(pixels: Pixel[]) {
  const colors = pixels.map(p => p.color);
  const coords = pixels.flatMap(p => [p.x, p.y]);
  const payload = JSON.stringify({ colors, coords });

  const browser = await puppeteer.launch({ headless: false });
  const page = await browser.newPage();

  await page.setExtraHTTPHeaders({
    'origin': 'https://wplace.live',
    'referer': 'https://wplace.live/',
    'accept-language': 'en-US,en;q=0.9,pt-BR;q=0.8,pt;q=0.7',
    'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
  });

  await page.setCookie({
    name: 's',
    value: COOKIE.split('=')[1],
    domain: '.wplace.live',
    path: '/',
    httpOnly: true,
    secure: true,
  });

  await page.goto('https://wplace.live', { waitUntil: 'domcontentloaded' });

  const result = await page.evaluate(async (apiUrl, payload) => {
    const res = await fetch(apiUrl, Object.assign({
      method: 'POST',
      headers: {
        'content-type': 'text/plain;charset=UTF-8',
      },
      body: payload,
      credentials: 'include'
    }) as any);
    return {
      status: res.status,
      body: await res.text()
    };
  }, API_URL, payload);

  if (result.status !== 200) {
    console.error(`Failed to send pixels (puppeteer): ${result.status} - ${result.body}`);
  } else {
    console.log(`Successfully painted ${pixels.length} pixels (puppeteer)`);
  }

  console.log(`Sent the payload: ${payload}`);

  await browser.close();
}
