"""Makes the screenshots and the demo GIF used in the README.

    node scripts/serve.mjs &
    pip install playwright pillow
    python3 scripts/make_screenshots.py      # needs ffmpeg for the GIF

Output goes to docs/images/.
"""
import asyncio
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter
from playwright.async_api import async_playwright

URL = os.environ.get("POSTSAFE_URL", "http://localhost:8080/")
CHROME = os.environ.get("CHROME")
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "images"

CURSOR = """
(() => {
  const c = document.createElement('div');
  c.id = 'demoCursor';
  c.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24"><path d="M4 2l15 9.5-6.6 1.3 3.9 7.4-2.7 1.4-3.9-7.4L5 18.6z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  Object.assign(c.style, {position:'fixed', left:'0px', top:'0px', zIndex:99999, pointerEvents:'none', transition:'left .7s cubic-bezier(.4,0,.2,1), top .7s cubic-bezier(.4,0,.2,1), transform .15s', filter:'drop-shadow(0 2px 3px rgba(0,0,0,.3))'});
  document.body.append(c);
})();
"""


class Recorder:
    def __init__(self, page, folder):
        self.page, self.folder, self.frames, self.running = page, folder, [], False

    async def _loop(self):
        loop = asyncio.get_event_loop()
        while self.running:
            t = loop.time()
            path = self.folder / f"f{len(self.frames):05d}.jpg"
            await self.page.screenshot(path=str(path), type="jpeg", quality=92)
            self.frames.append((path, t))
            await asyncio.sleep(max(0, 0.08 - (loop.time() - t)))

    def start(self):
        self.running = True
        self.task = asyncio.create_task(self._loop())

    async def stop(self):
        self.running = False
        await self.task


async def cursor_to(page, selector, click=True, offset=(0.5, 0.5)):
    await page.evaluate(CURSOR) if not await page.query_selector("#demoCursor") else None
    box = await page.locator(selector).first.bounding_box()
    x, y = box["x"] + box["width"] * offset[0], box["y"] + box["height"] * offset[1]
    await page.evaluate(f"Object.assign(document.getElementById('demoCursor').style, {{left: '{x - 4}px', top: '{y - 2}px'}})")
    await page.wait_for_timeout(850)
    if click:
        await page.evaluate("document.getElementById('demoCursor').style.transform = 'scale(.82)'")
        await page.wait_for_timeout(150)
        await page.evaluate("document.getElementById('demoCursor').style.transform = ''")
        await page.locator(selector).first.click()


async def demo_gif(browser):
    ctx = await browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1, color_scheme="light")
    page = await ctx.new_page()
    await page.goto(URL)
    await page.wait_for_timeout(800)
    await page.evaluate(CURSOR)
    await page.evaluate("document.getElementById('demoCursor').style.cssText += ';left:900px;top:700px'")
    folder = Path(tempfile.mkdtemp())
    rec = Recorder(page, folder)
    rec.start()
    await page.wait_for_timeout(900)
    await cursor_to(page, "#sampleBtn")
    t_work = asyncio.get_event_loop().time()
    await page.wait_for_selector('body[data-state="results"]', timeout=120000)
    t_done = asyncio.get_event_loop().time()
    await page.evaluate("Object.assign(document.getElementById('demoCursor').style, {left: '700px', top: '600px'})")
    await page.wait_for_timeout(1600)
    # Show a box being un-hidden and hidden again
    await cursor_to(page, ".box.sev-high >> nth=0")
    await page.wait_for_timeout(700)
    await cursor_to(page, ".box.sev-high >> nth=0")
    await page.wait_for_timeout(500)
    # Hide the license plate by hand
    await cursor_to(page, "#drawBtn")
    stage = await page.locator("#stage").bounding_box()
    sx, sy = stage["width"] / 1600, stage["height"] / 1067
    x0, y0, x1, y1 = stage["x"] + 262 * sx, stage["y"] + 910 * sy, stage["x"] + 488 * sx, stage["y"] + 988 * sy
    await page.evaluate(f"Object.assign(document.getElementById('demoCursor').style, {{left: '{x0}px', top: '{y0}px'}})")
    await page.wait_for_timeout(850)
    await page.mouse.move(x0, y0)
    await page.mouse.down()
    await page.evaluate("document.getElementById('demoCursor').style.transition = 'none'")
    for i in range(1, 11):
        x, y = x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10
        await page.mouse.move(x, y)
        await page.evaluate(f"Object.assign(document.getElementById('demoCursor').style, {{left: '{x}px', top: '{y}px'}})")
        await page.wait_for_timeout(60)
    await page.mouse.up()
    await page.evaluate("document.getElementById('demoCursor').style.transition = 'left .7s cubic-bezier(.4,0,.2,1), top .7s cubic-bezier(.4,0,.2,1), transform .15s'")
    await page.wait_for_timeout(600)
    await cursor_to(page, "#drawBtn")
    await page.wait_for_timeout(300)
    await cursor_to(page, "#saveBtn")
    await page.wait_for_selector('body[data-state="saved"]')
    await page.wait_for_timeout(500)
    for v in list(range(50, 92, 3)) + list(range(92, 8, -3)) + list(range(8, 51, 3)):
        await page.evaluate(f"document.getElementById('compareRange').value={v};document.getElementById('compareRange').dispatchEvent(new Event('input'))")
        await page.wait_for_timeout(45)
    await page.wait_for_timeout(1600)
    await rec.stop()
    await ctx.close()

    # Turn the frames into a GIF with real timing (a bit faster while the AI works)
    concat = folder / "frames.txt"
    lines = []
    for (path, t), nxt in zip(rec.frames, rec.frames[1:] + [(None, rec.frames[-1][1] + 1.5)]):
        d = nxt[1] - t
        if t_work + 0.6 < t < t_done:  # the AI checks: play faster in the demo
            d *= 0.35
        lines.append(f"file '{path}'\nduration {max(0.04, d):.3f}\n")
    lines.append(f"file '{rec.frames[-1][0]}'\n")
    concat.write_text("".join(lines))
    gif = OUT / "demo.gif"
    vf = "fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(concat), "-vf", vf, "-loop", "0", str(gif)], check=True)
    shutil.rmtree(folder)
    print(f"demo.gif: {gif.stat().st_size / 1e6:.1f} MB, {len(rec.frames)} frames")


async def screenshots(browser):
    shots = {}
    for theme in ("light", "dark"):
        ctx = await browser.new_context(viewport={"width": 1360, "height": 860}, device_scale_factor=1, color_scheme=theme)
        page = await ctx.new_page()
        await page.goto(URL)
        await page.wait_for_timeout(600)
        if theme == "light":
            await page.screenshot(path=str(OUT / "screenshot-start.png"))
        await page.click("#sampleBtn")
        await page.wait_for_selector('body[data-state="results"]', timeout=120000)
        await page.wait_for_timeout(1200)
        await page.screenshot(path=str(OUT / f"screenshot-results-{theme}.png"))
        if theme == "light":
            await page.click("#saveBtn")
            await page.wait_for_selector('body[data-state="saved"]')
            await page.evaluate("document.getElementById('compareRange').value=62;document.getElementById('compareRange').dispatchEvent(new Event('input'))")
            await page.wait_for_timeout(400)
            await page.screenshot(path=str(OUT / "screenshot-saved.png"))
        await ctx.close()

    # Two phone screens side by side
    phones = []
    for step in ("start", "results"):
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme="dark")
        page = await ctx.new_page()
        await page.goto(URL)
        await page.wait_for_timeout(500)
        if step == "results":
            await page.click("#sampleBtn")
            await page.wait_for_selector('body[data-state="results"]', timeout=120000)
            await page.wait_for_timeout(1000)
        p = Path(tempfile.mkdtemp()) / f"{step}.png"
        await page.screenshot(path=str(p))
        phones.append(Image.open(p).convert("RGB"))
        await ctx.close()
    pad, gap = 60, 60
    w, h = phones[0].size
    canvas = Image.new("RGB", (pad * 2 + w * 2 + gap, pad * 2 + h), (240, 240, 250))
    grad = Image.linear_gradient("L").rotate(-45, expand=True).resize(canvas.size)
    canvas = Image.composite(Image.new("RGB", canvas.size, (108, 92, 255)), Image.new("RGB", canvas.size, (31, 195, 166)), grad)
    for i, ph in enumerate(phones):
        x = pad + i * (w + gap)
        mask = Image.new("L", ph.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=70, fill=255)
        shadow = Image.new("L", canvas.size, 0)
        ImageDraw.Draw(shadow).rounded_rectangle([x + 10, pad + 24, x + w + 10, pad + h + 24], radius=70, fill=110)
        canvas.paste((10, 10, 30), (0, 0), shadow.filter(ImageFilter.GaussianBlur(26)))
        canvas.paste(ph, (x, pad), mask)
    canvas.thumbnail((1400, 1400))
    canvas.save(OUT / "screenshot-mobile.png")
    print("screenshots done")


async def banner(browser):
    shot = (OUT / "screenshot-results-light.png").resolve()
    logo = (ROOT / "web" / "icons" / "logo.svg").read_text()
    import base64
    img = base64.b64encode(shot.read_bytes()).decode()
    html = f"""<html><body style="margin:0;width:1280px;height:640px;overflow:hidden;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
      background:radial-gradient(800px 500px at 0% 0%,rgba(108,92,255,.55),transparent 60%),radial-gradient(700px 500px at 100% 100%,rgba(31,195,166,.45),transparent 60%),#0c0c16;color:#fff">
      <div style="position:absolute;left:70px;top:92px;width:560px">
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:28px"><div style="width:64px;height:64px">{logo.replace('<svg ', '<svg width=64 height=64 ')}</div>
        <span style="font-size:44px;font-weight:850;letter-spacing:-.02em">PostSafe</span></div>
        <div style="font-size:52px;line-height:1.06;font-weight:850;letter-spacing:-.035em">See what your photo<br><span style="background:linear-gradient(120deg,#8d80ff,#3d8bff 50%,#2ee0bf);-webkit-background-clip:text;color:transparent">gives away</span><br>before you post it.</div>
        <div style="margin-top:26px;font-size:21px;color:#c9c9de;line-height:1.45">Finds hidden GPS data, addresses, street signs and faces. Blurs them in one tap.</div>
        <div style="display:flex;gap:10px;margin-top:30px;flex-wrap:wrap">
          {''.join(f'<span style="padding:9px 15px;border-radius:999px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);font-weight:700;font-size:16px">{t}</span>' for t in ['🔒 100% on your device', '✈️ Works offline', '👀 Open source'])}
        </div>
      </div>
      <img src="data:image/png;base64,{img}" style="position:absolute;left:690px;top:70px;width:820px;border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.6);transform:perspective(1600px) rotateY(-12deg) rotateX(4deg);transform-origin:left center">
    </body></html>"""
    ctx = await browser.new_context(viewport={"width": 1280, "height": 640})
    page = await ctx.new_page()
    await page.set_content(html)
    await page.wait_for_timeout(300)
    await page.screenshot(path=str(OUT / "banner.png"))
    shutil.copy(OUT / "banner.png", ROOT / "web" / "icons" / "social-preview.png")
    await ctx.close()
    print("banner done")


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        kw = {"args": ["--no-sandbox"]}
        if CHROME:
            kw["executable_path"] = CHROME
        browser = await p.chromium.launch(**kw)
        import sys
        only = sys.argv[1:] or ["screenshots", "banner", "gif"]
        if "screenshots" in only:
            await screenshots(browser)
        if "banner" in only:
            await banner(browser)
        if "gif" in only:
            await demo_gif(browser)
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
