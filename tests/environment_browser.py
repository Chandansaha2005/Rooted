"""Run against the production preview. ROOTED_CAPTURES optionally saves review images."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=[
        "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width": 360, "height": 800}, reduced_motion="reduce")
    p.set_default_timeout(120000)
    expect.set_options(timeout=60000)
    errors, calls = [], []
    p.on("pageerror", lambda e: errors.append(e))
    p.on("request", lambda r: calls.append(r.url) if "api.github.com" in r.url else None)
    target = os.environ.get("ROOTED_CAPTURES")
    p.add_init_script("localStorage.setItem('rooted.quality','Low')")
    p.goto(os.environ.get("ROOTED_URL", "http://127.0.0.1:4173/") + "?demo=1")
    p.wait_for_selector("canvas[data-plants='9']")
    settings = p.get_by_label("Graphics settings")
    live = p.get_by_label("Live time")
    def capture(name):
        if target:
            p.wait_for_timeout(550)
            p.screenshot(path=str(Path(target) / (name+".png")))
        print(name, flush=True)
    settings.click()
    expect(live).to_be_checked()
    p.get_by_role("button", name="Dusk", exact=True).click()
    p.reload()
    p.wait_for_selector("canvas[data-plants='9']")
    for width, height in [(360,800),(390,844),(430,932),(768,1024),(1440,900)]:
        p.set_viewport_size({"width": width, "height": height})
        p.wait_for_timeout(300)
        assert p.locator("main").evaluate("el=>el.scrollWidth<=el.clientWidth")
        assert p.locator("nav").evaluate("""el=>[...el.querySelectorAll(':scope > button')].every(b=>{
            const r=b.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth && r.height>=44})""")
        capture("garden-"+str(width))
        settings.click()
        expect(live).not_to_be_checked()
        assert p.locator(".graphics").evaluate("el=>el.scrollWidth<=el.clientWidth")
        expect(p.get_by_role("button",name="Dusk",exact=True)).to_have_attribute("aria-pressed","true")
        capture("settings-"+str(width))
        p.keyboard.press("Escape")
    p.set_viewport_size({"width":390,"height":844})
    settings.click()
    live.check()
    expect(live).to_be_checked()
    p.get_by_label("Volume").press("ArrowRight")
    p.get_by_label("Garden sounds").uncheck()
    p.keyboard.press("Escape")
    p.reload()
    settings.click()
    expect(live).to_be_checked()
    expect(p.get_by_label("Garden sounds")).not_to_be_checked()
    expect(p.get_by_label("Volume")).to_have_value("33")
    p.keyboard.press("Escape")
    p.get_by_role("button",name="Share garden").click()
    assert p.get_by_label("Garden link").input_value().endswith("/?demo=1")
    with p.expect_download() as dl:
        p.get_by_text("Download garden image").click()
    assert dl.value.path().stat().st_size > 10000
    if target:
        dl.value.save_as(str(Path(target)/"mobile-export.png"))
    assert not errors and not calls, (errors,calls)
    print("Passed responsive dock, settings, overrides, mute, volume, demo isolation and PNG.")
    browser.close()
