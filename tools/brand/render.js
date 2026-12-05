"use strict";
// Renders the social card and favicon.ico from their sources:
//   tools/brand/og.html      -> src/static/og.png       (homepage)
//   tools/brand/og-demo.html -> src/static/og-demo.png  (/demo/)
//   src/static/favicon.svg -> src/static/favicon.ico (32x32, PNG inside ICO)
// Needs Playwright with Chromium available. Run: node tools/brand/render.js
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..", "..");
const STATIC = path.join(ROOT, "src", "static");

function icoFromPng(png, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);      // reserved
  header.writeUInt16LE(1, 2);      // type: icon
  header.writeUInt16LE(1, 4);      // one image
  header.writeUInt8(size, 6);
  header.writeUInt8(size, 7);
  header.writeUInt8(0, 8);         // no palette
  header.writeUInt8(0, 9);
  header.writeUInt16LE(1, 10);     // colour planes
  header.writeUInt16LE(32, 12);    // bits per pixel
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);    // image offset
  return Buffer.concat([header, png]);
}

(async () => {
  const browser = await chromium.launch();
  for (const name of ["og", "og-demo"]) {
    const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await card.goto("file://" + path.join(__dirname, name + ".html"), { waitUntil: "networkidle" });
    await card.evaluate(() => document.fonts.ready);
    await card.screenshot({ path: path.join(STATIC, name + ".png") });
    await card.close();
  }

  const icon = await browser.newPage({ viewport: { width: 32, height: 32 }, deviceScaleFactor: 1 });
  const svg = fs.readFileSync(path.join(STATIC, "favicon.svg"), "utf8");
  await icon.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:32px;height:32px}</style>${svg}`);
  const png = await icon.screenshot({ omitBackground: true });
  fs.writeFileSync(path.join(STATIC, "favicon.ico"), icoFromPng(png, 32));

  await browser.close();
  console.log("Rendered og.png, og-demo.png and favicon.ico");
})();
