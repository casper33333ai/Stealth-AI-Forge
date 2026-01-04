const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

puppeteer.use(StealthPlugin());

async function runForgeScraper() {
  const url = process.env.AI_URL || "https://aistudio.google.com/u/1/apps/drive/1C95LlT34ylBJSzh30JU2J1ZlwMZSIQrx?showPreview=true&showAssistant=true";
  const rawCookies = process.env.SESSION_COOKIES || '[]';
  
  console.log('🚀 [HYPER-FORGE] Initializing Stealth Engine...');
  const browser = await puppeteer.launch({ 
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });
  
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    
    if (rawCookies && rawCookies.length > 10) {
      console.log('🍪 [AUTH] Injecting secure session vault...');
      const cookies = JSON.parse(rawCookies);
      await page.setCookie(...cookies.map(c => ({
        ...c, 
        domain: c.domain || '.google.com',
        secure: true,
        sameSite: 'None'
      })));
    }

    console.log('🌐 [NAVIGATE] Connecting to: ' + url);
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 120000 });
    
    // Wachten tot de zware Google UI geladen is
    console.log('⏳ [RENDER] Waiting for AI Workspace to stabilize...');
    await new Promise(r => setTimeout(r, 45000));

    const content = await page.evaluate(() => {
      // Probeer de hoofd-app te pakken, anders de hele body
      const root = document.querySelector('app-root') || document.body;
      const html = root.innerHTML;
      return {
        html,
        head: document.head.innerHTML,
        origin: window.location.origin
      };
    });

    // Injecteer een BASE tag zodat resources van de originele server geladen worden
    const finalHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <base href="${content.origin}/">
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
  <title>Stealth AI Native</title>
  ${content.head}
  <style>
    body { background: #000 !important; color: #fff !important; margin: 0; padding: 0; }
    /* Fix voor scrolling in WebViews */
    html, body { overflow: auto !important; height: 100% !important; -webkit-overflow-scrolling: touch; }
  </style>
</head>
<body class="native-mode">
  <div id="forge-root">${content.html}</div>
</body>
</html>`;

    if (!fs.existsSync('www')) fs.mkdirSync('www', { recursive: true });
    fs.writeFileSync(path.join('www', 'index.html'), finalHtml);
    console.log('✨ [SUCCESS] Native interface manifest created.');
  } catch (err) {
    console.error('💥 [CRASH] Scraper failed:', err.message);
    process.exit(1);
  } finally {
    await browser.close();
  }
}
runForgeScraper();