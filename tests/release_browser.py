"""Check the production shell, actual media playback and demo with Chromium."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.environ.get("ROOTED_URL", "http://127.0.0.1:4173/")
captures = os.environ.get("ROOTED_CAPTURES")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=[
        "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width": 780, "height": 580}, reduced_motion="reduce")
    p.set_default_timeout(120000)
    errors = []
    p.on("pageerror", lambda e: errors.append(e))
    p.add_init_script("""localStorage.setItem('rooted.light','Morning');
        localStorage.setItem('rooted.quality','Low');
        window.heard=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
          const src=decodeURIComponent(this.src);
          return play.call(this).then(()=>{heard.push(src)});
        };""")

    def listen(name):
        p.wait_for_function("name=>heard.some(src=>src.includes(name))", arg=name)
        print("Played", name, flush=True)

    def capture(name):
        if captures:
            p.screenshot(path=str(Path(captures)/(name+".png")))

    p.goto(base)
    assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('/three-'))")
    p.get_by_text("Explore a demo garden").click()
    p.wait_for_selector("canvas[data-plants='9']")
    listen("birds_env")
    for label in ["Dawn", "Day", "Dusk", "Night"]:
        p.get_by_label("Graphics settings").click()
        p.get_by_role("button", name=label, exact=True).click()
        p.wait_for_timeout(1200)
        capture(label)
    listen("night cricket")
    assert p.evaluate("heard.filter(src=>src.includes('birds_env')).length") == 1
    for number in range(1, 4):
        p.locator(".browse").click()
        p.get_by_role("searchbox").fill("Sunroom")
        p.keyboard.press("Enter")
        p.locator(".focus-panel").wait_for()
        listen("tree "+str(number))
        p.wait_for_timeout(1000)
        p.keyboard.press("Escape")
    p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    p.context.set_offline(True)
    p.goto(base+"?demo=1")
    p.wait_for_selector("canvas[data-plants='9']")
    assert not errors, errors
    print("Passed offline demo reload")
    browser.close()
