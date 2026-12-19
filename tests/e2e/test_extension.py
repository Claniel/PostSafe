"""Loads the built Chrome extension and checks that it works inside the extension.

    node scripts/build-extension.mjs
    node scripts/serve.mjs &
    python3 tests/e2e/test_extension.py      # needs Chrome for Testing or Chromium (CHROME=/path)
"""
import asyncio
import base64
import os
import sys
import tempfile
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
EXT = ROOT / "dist" / "chrome"
CHROME = os.environ.get("CHROME")


async def main():
    ok = True
    async with async_playwright() as p:
        kw = dict(headless=True, args=["--no-sandbox", f"--disable-extensions-except={EXT}", f"--load-extension={EXT}"])
        if CHROME:
            kw["executable_path"] = CHROME
        else:
            kw["channel"] = "chromium"  # Playwright's headless shell cannot load extensions
        ctx = await p.chromium.launch_persistent_context(tempfile.mkdtemp(), **kw)
        sw = ctx.service_workers[0] if ctx.service_workers else await ctx.wait_for_event("serviceworker", timeout=15000)
        ext_id = sw.url.split("/")[2]
        print("extension loaded:", ext_id)

        page = await ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        await page.goto(f"chrome-extension://{ext_id}/index.html")
        await page.click("#sampleBtn")
        await page.wait_for_selector('body[data-state="results"]', timeout=120000)
        found = await page.inner_text("#findingList")
        if "Exact GPS location" in found and "MAPLE AVE" in found:
            print("PASS analysis runs inside the extension")
        else:
            ok = False
            print("FAIL analysis inside the extension:", found[:300])

        # Right-click flow with an image the extension may load without asking (data: URL)
        data = base64.b64encode((ROOT / "web" / "samples" / "street.jpg").read_bytes()).decode()
        await page.goto(f"chrome-extension://{ext_id}/index.html?src=" + "data:image/jpeg;base64," + data.replace("+", "%2B").replace("/", "%2F").replace("=", "%3D"))
        await page.wait_for_selector('body[data-state="results"]', timeout=120000)
        print("PASS opening an image passed by the right-click menu")

        # An image from a website: PostSafe asks before it loads anything
        await page.goto(f"chrome-extension://{ext_id}/index.html?src=http%3A%2F%2Flocalhost%3A8080%2Fsamples%2Fstreet.jpg")
        await page.wait_for_selector("text=Allow PostSafe to load this image?")
        print("PASS asks for permission for one website only")

        if errors:
            ok = False
            print("FAIL page errors:", errors)
        await ctx.close()
    sys.exit(0 if ok else 1)


asyncio.run(main())
