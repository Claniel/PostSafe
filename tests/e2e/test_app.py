"""End-to-end tests: runs PostSafe in a real (headless) Chrome.

    pip install playwright pillow numpy
    python -m playwright install chromium      # or set CHROME=/path/to/chrome
    node scripts/serve.mjs &                    # serves web/ on http://localhost:8080
    python3 tests/e2e/test_app.py
"""
import asyncio
import io
import os
import sys
import tempfile
import traceback
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.async_api import async_playwright

URL = os.environ.get("POSTSAFE_URL", "http://localhost:8080/")
CHROME = os.environ.get("CHROME")
ROOT = Path(__file__).resolve().parents[2]
SAMPLE = ROOT / "web" / "samples" / "street.jpg"
RESULTS = []


def check(cond, msg):
    if not cond:
        raise AssertionError(msg)


async def new_page(browser, **kw):
    ctx = await browser.new_context(accept_downloads=True, **kw)
    page = await ctx.new_page()
    page.errors = []
    page.external = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.on("request", lambda r: page.external.append(r.url) if not r.url.startswith((URL.rstrip("/"), "blob:", "data:")) else None)
    return ctx, page


async def run_sample(page):
    await page.goto(URL)
    await page.click("#sampleBtn")
    await page.wait_for_selector('body[data-state="results"]', timeout=120000)
    return await page.eval_on_selector_all(".finding", "els => els.map(e => e.innerText)")


async def test_sample_findings(browser):
    ctx, page = await new_page(browser)
    found = "\n".join(await run_sample(page))
    for text in ["Exact GPS location", "Manhattan", "MAPLE AVE", "Phone number", "TO: J. MORGAN", "1428", "Jamie Morgan", "serial number"]:
        check(text in found, f"missing finding: {text}")
    check(await page.inner_text("#riskLabel") == "High risk", "risk label should be High risk")
    check(not await page.is_hidden("#mapCard"), "map should be shown for GPS photos")
    check(page.external == [], f"made external requests: {page.external}")
    check(page.errors == [], f"page errors: {page.errors}")
    await ctx.close()


async def test_save_removes_everything(browser):
    ctx, page = await new_page(browser)
    await run_sample(page)
    boxes = await page.query_selector_all(".box")
    check(len(boxes) >= 6, f"expected boxes on the photo, got {len(boxes)}")
    await page.click("#saveBtn")
    await page.wait_for_selector('body[data-state="saved"]', timeout=60000)
    checks = await page.inner_text("#savedChecks")
    check("Checked: the new file has none" in checks, f"self-check message missing: {checks}")
    async with page.expect_download() as dl_info:
        await page.click("#downloadBtn")
    dl = await dl_info.value
    path = await dl.path()
    check(dl.suggested_filename == "sample-street-postsafe.jpg", dl.suggested_filename)
    out = Image.open(path)
    orig = Image.open(SAMPLE)
    check(out.size == orig.size, f"size changed: {out.size} vs {orig.size}")
    check(len(out.getexif()) == 0, f"EXIF left in file: {dict(out.getexif())}")
    raw = Path(path).read_bytes()
    for marker in [b"Exif", b"PixelCam", b"Jamie", b"PCX12", b"http://ns.adobe.com/xap"]:
        check(marker not in raw, f"found {marker!r} in the saved file")
    a = np.asarray(orig.convert("RGB"), dtype=np.int16)
    b = np.asarray(out.convert("RGB"), dtype=np.int16)
    # The street sign (hidden) must be changed a lot; an untouched area (sky) must not.
    sign = np.abs(a[205:280, 1190:1530] - b[205:280, 1190:1530]).mean()
    sky = np.abs(a[20:100, 100:500] - b[20:100, 100:500]).mean()
    check(sign > 25, f"street sign not hidden enough (diff {sign:.1f})")
    check(sky < 4, f"untouched area changed too much (diff {sky:.1f})")
    await ctx.close()


async def test_toggle_and_draw(browser):
    ctx, page = await new_page(browser)
    await run_sample(page)
    first = page.locator(".box").first
    before = await first.get_attribute("aria-pressed")
    await first.click()
    after = await page.locator(".box").first.get_attribute("aria-pressed")
    check(before != after, "tapping a box should toggle it")
    # Draw a box over the license plate
    await page.click("#drawBtn")
    stage = await page.query_selector("#stage")
    bb = await stage.bounding_box()
    sx, sy = bb["width"] / 1600, bb["height"] / 1067
    await page.mouse.move(bb["x"] + 270 * sx, bb["y"] + 915 * sy)
    await page.mouse.down()
    await page.mouse.move(bb["x"] + 480 * sx, bb["y"] + 985 * sy, steps=6)
    await page.mouse.up()
    text = await page.inner_text("#findingList")
    check("1 area you chose to hide" in text, "manual area was not added")
    await ctx.close()


async def test_png_stays_png(browser):
    ctx, page = await new_page(browser)
    await page.goto(URL)
    tmp = Path(tempfile.mkdtemp()) / "screenshot.png"
    Image.open(SAMPLE).convert("RGB").resize((800, 533)).save(tmp)
    await page.set_input_files("#fileInput", str(tmp))
    await page.wait_for_selector('body[data-state="results"]', timeout=120000)
    await page.click("#saveBtn")
    await page.wait_for_selector('body[data-state="saved"]')
    check((await page.get_attribute("#downloadBtn", "download")).endswith(".png"), "PNG should be saved as PNG")
    await ctx.close()


async def test_faces(browser):
    """Uses scikit-image's public test picture, only inside this test run."""
    try:
        from skimage import data
    except ImportError:
        print("    (skipped: scikit-image not installed)")
        return
    ctx, page = await new_page(browser)
    await page.goto(URL)
    tmp = Path(tempfile.mkdtemp()) / "face.jpg"
    Image.fromarray(data.astronaut()).save(tmp)
    await page.set_input_files("#fileInput", str(tmp))
    await page.wait_for_selector('body[data-state="results"]', timeout=120000)
    found = await page.inner_text("#findingList")
    check("1 face" in found, f"face not found: {found}")
    check(await page.locator(".box.ellipse").count() == 1, "face box should be an ellipse")
    await ctx.close()


REAL_WORLD = ROOT / "tests" / "fixtures" / "real-world"


async def test_real_world_photos(browser):
    """Photo-realistic pictures (AI-generated, every name and number is made up)."""
    expected = {
        "doorstep.jpg": ("High risk", ["Exact GPS location", "California", "JUNIPER LANE", "Phone number", "Name on a label", "ALEX RIVERA"]),
        "street.jpg": ("High risk", ["Exact GPS location", "Boston", "street names or addresses", "HAWTHORNE ST", "1428"]),
        "cafe.jpg": ("High risk", ["1 face", "Phone number", "555-0199"]),
        "park.jpg": ("Low risk", ["5 faces"]),  # two people in front, three small ones far behind
    }
    for name, (risk, texts) in expected.items():
        ctx, page = await new_page(browser)
        await page.goto(URL)
        await page.set_input_files("#fileInput", str(REAL_WORLD / name))
        await page.wait_for_selector('body[data-state="results"]', timeout=180000)
        found = await page.inner_text("#findingList")
        for text in texts:
            check(text in found, f"{name}: missing finding {text!r} in {found!r}")
        check(await page.inner_text("#riskLabel") == risk, f"{name}: risk should be {risk}")
        check("SHIP TO" not in found, f"{name}: a label heading is not a finding")
        check(page.external == [], f"{name}: made external requests: {page.external}")
        check(page.errors == [], f"{name}: page errors: {page.errors}")
        await ctx.close()


async def test_custom_detector(browser):
    """The plugin API from docs/DETECTORS.md works."""
    ctx, page = await new_page(browser)
    await page.goto(URL)
    await page.wait_for_function("window.PostSafe && PostSafe.version")
    await page.evaluate("""PostSafe.addDetector({
      id: 'demo', label: 'Running a demo check',
      run: async (ctx) => [{ id: 'demo-1', group: 'identity', severity: 'low', title: 'Demo finding',
        detail: 'Added by a plugin.', regions: [{ x: 10, y: 10, w: 100 / ctx.scale, h: 50, shape: 'rect' }] }]
    })""")
    await page.click("#sampleBtn")
    await page.wait_for_selector('body[data-state="results"]', timeout=120000)
    check("Demo finding" in await page.inner_text("#findingList"), "plugin finding missing")
    await ctx.close()


async def test_bad_file(browser):
    ctx, page = await new_page(browser)
    await page.goto(URL)
    tmp = Path(tempfile.mkdtemp()) / "notes.jpg"
    tmp.write_text("this is not a picture")
    await page.set_input_files("#fileInput", str(tmp))
    await page.wait_for_selector("#toast:not([hidden])")
    check("could not be opened" in await page.inner_text("#toast"), "friendly error expected")
    check(await page.get_attribute("body", "data-state") == "start", "should stay on start screen")
    await ctx.close()


async def test_page_cannot_contact_other_servers(browser):
    ctx, page = await new_page(browser)
    await page.goto(URL)
    res = await page.evaluate("fetch('https://example.com/collect', {method: 'POST', body: 'x'}).then(() => 'sent').catch(() => 'blocked')")
    check(res == "blocked", "Content-Security-Policy should block outside connections")
    await ctx.close()


async def test_works_offline(browser):
    ctx, page = await new_page(browser)
    await page.goto(URL)
    await page.wait_for_selector("#offlineChip:not([hidden])", timeout=120000)
    await ctx.set_offline(True)
    await page.reload()
    found = "\n".join(await run_sample(page))
    check("Exact GPS location" in found and "MAPLE AVE" in found, "offline analysis failed")
    await ctx.close()


async def test_mobile_layout(browser):
    ctx, page = await new_page(browser, viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    await page.goto(URL)
    for state in ["start", "results"]:
        if state == "results":
            await page.click("#sampleBtn")
            await page.wait_for_selector('body[data-state="results"]', timeout=120000)
        width = await page.evaluate("document.documentElement.scrollWidth")
        check(width <= 390, f"page wider than the phone screen on {state}: {width}px")
    await ctx.close()


async def main():
    async with async_playwright() as p:
        kw = {"args": ["--no-sandbox"]}
        if CHROME:
            kw["executable_path"] = CHROME
        browser = await p.chromium.launch(**kw)
        tests = [v for k, v in globals().items() if k.startswith("test_")]
        for t in tests:
            try:
                await t(browser)
                RESULTS.append((t.__name__, True))
                print(f"PASS {t.__name__}")
            except Exception:
                RESULTS.append((t.__name__, False))
                print(f"FAIL {t.__name__}")
                traceback.print_exc()
        await browser.close()
    failed = [n for n, ok in RESULTS if not ok]
    print(f"\n{len(RESULTS) - len(failed)} passed, {len(failed)} failed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    asyncio.run(main())
