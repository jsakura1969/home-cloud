const { chromium } = require('playwright');
(async () => {
  const [,, html, out] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  await p.goto('file://' + html, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const s = await p.$$('section.slide');
  for (let i = 0; i < s.length; i++) await s[i].screenshot({ path: `${out}/s${String(i+1).padStart(2,'0')}.png` });
  console.log(s.length); await b.close();
})();
