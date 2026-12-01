// DEMODAY=<plugin dir> BRAND_AVATAR=<avatar png> node thumb.mjs: writes the YouTube (16:9) and Devpost (3:2) thumbnails next to this file.
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
const { chromium } = createRequire(process.env.DEMODAY + '/package.json')('playwright')
const avatar = 'data:image/png;base64,' + fs.readFileSync(process.env.BRAND_AVATAR).toString('base64')
const out = fileURLToPath(new URL('.', import.meta.url))
const sq = (x, y, s, c) => `<i style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:${c};border-radius:3px"></i>`
const html = (h) => `<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
<style>*{margin:0;box-sizing:border-box}body{background:#0e1420;height:${h}px;overflow:hidden;font-family:Inter}
#s{position:absolute;left:0;top:${(h - 720) / 2}px;width:1280px;height:720px}#s>*{position:absolute;white-space:nowrap}
.card{left:724px;top:206px;width:484px;border:1px solid #2a3446;border-radius:20px;background:#fff;box-shadow:0 20px 60px #0008;padding:26px 28px;color:#292a2e}
.card *{white-space:normal}.l{font:500 15px/20px Inter;color:#6b6e76}.q{font:700 28px/36px Inter;letter-spacing:-.8px;margin:4px 0 18px}
.t{border:1px solid #d5d8dd;border-radius:10px;padding:12px 16px;font:500 19px/26px Inter;margin:6px 0 18px}.t b{color:#1868db;font-weight:600;display:block}
.r{background:#ffd5d2;border:1px solid #f87168;color:#5d1f1a;border-radius:6px;font:700 22px/34px Inter;padding:0 12px;display:inline-block;margin-bottom:10px}
.p{font:400 18px/26px Inter}</style><div id="s">
<img src="${avatar}" style="left:60px;top:52px;width:80px">
<div style="left:144px;top:75px;font:600 27px/34px Inter;letter-spacing:-1.1px;color:#f6f3ee">Penny for Your <span style="color:#c8743f">Bots</span></div>
${sq(1172, 62, 22, '#4f362b')}${sq(1136, 92, 22, '#744931')}${sq(1208, 96, 24, '#5fb4d4')}
<div style="left:72px;top:262px;font:500 28px/36px 'JetBrains Mono';letter-spacing:5.6px;color:#c8743f">BUILD #03</div>
<div id="name" style="left:66px;top:312px;font:700 124px/140px Inter;letter-spacing:-6px;color:#f6f3ee">Overheard</div>
<div style="left:72px;top:466px;font:500 38px/50px Inter;letter-spacing:-1.5px;color:#9aa3b2">Atlassian Codegeist 2026</div>
<i style="left:72px;top:650px;width:180px;height:6px;border-radius:3px;background:#c8743f"></i>
<div class="card"><div class="l">What players say</div><div class="q">“The falling parcel bug is back.”</div>
<div class="l">What your team knows</div><div class="t"><b>HOLC-5</b>Parcels fall through collapsing floors</div>
<div class="r">Regression?</div><div class="p">We fixed this in 1.1, so it shouldn't be happening again. We're looking into it now.</div></div></div>`
const b = await chromium.launch()
for (const [name, h] of [['overheard-thumbnail.png', 720], ['overheard-thumbnail-3x2.png', 854]]) {
  const p = await b.newPage({ viewport: { width: 1280, height: h }, deviceScaleFactor: 1.5 })
  await p.setContent(html(h)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800)
  console.log(name, await p.evaluate(() => ['#name', '.card'].map((s) => JSON.stringify(document.querySelector(s).getBoundingClientRect()))))
  await p.screenshot({ path: out + name })
}
await b.close()
