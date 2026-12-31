"""Production-preview integration with Chromium software WebGL and fixture GitHub pages."""
import os
import shutil
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

origin = "https://api.github.com"
url = os.environ.get("ROOTED_URL", "http://127.0.0.1:4173/")
languages = ["JavaScript", "Rust", "TypeScript", "C++", "Java", "CSS", "HTML", "Python", "Go"]
names = ["Sundial", "Compass", "Moonlight", "Muse", "Cinder", "Vellum", "Sakura", "Brook", "Hearth"]
date = "2026-01-01T00:00:00Z"


def check(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(error))
    page.set_default_timeout(90000)
    expect.set_options(timeout=60000)
    count = 9
    updated = False

    def fixture(route):
        request = urlsplit(route.request.url)
        headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "Link"}
        profile = dict(id=411, login="Orchard", name="Orchard", type="User", public_repos=count)
        if request.path.endswith("/repos"):
            number = int(parse_qs(request.query).get("page", ["1"])[0])
            result = [dict(id=i + 1, name=names[i % 9] + str(i // 9 or ""), owner=profile,
                           description=None, private=False, default_branch="main", language=languages[i % 9],
                           stargazers_count=100 if updated else i, forks_count=i, fork=False, archived=False,
                           created_at=date, updated_at=date, pushed_at='2026-10-01T00:00:00Z' if updated else date)
                      for i in range((number - 1) * 100, min(number * 100, count))]
            if number * 100 < count:
                headers["Link"] = f'<{origin}/users/Orchard/repos?page={number + 1}>; rel="next"'
            if updated:
                result.reverse()
        elif request.path.endswith("/commits"):
            i = int(request.path.split("/")[2]) - 1
            if i == 8:
                return route.fulfill(json=[], headers=headers)
            if i == 9:
                return route.fulfill(status=409, json={"message": "Git Repository is empty."}, headers=headers)
            total = 251 if updated else [239, 67, 330, 64, 155, 55, 98, 345, 55][i % 9]
            result = [dict(sha=("3" if updated else "1") * 40, parents=[dict(sha="2" * 40)])]
            headers["Link"] = f'<{route.request.url}&page={total}>; rel="last"'
        else:
            result = profile
        route.fulfill(json=result, headers=headers)

    def saved():
        return page.evaluate("""async () => {
          const request = indexedDB.open('rooted_public_gardens');
          const db = await new Promise(resolve => request.onsuccess = () => resolve(request.result));
          const get = db.transaction('gardens').objectStore('gardens').get(411);
          const slots = await new Promise(resolve => get.onsuccess = () => resolve(get.result.layout.slots));
          db.close();
          return slots;
        }""")

    canvas = page.locator("canvas")

    def rendered():
        expect(page.locator('.garden-head button[aria-label="Refresh"]')).to_be_visible()
        expect(canvas).to_have_count(1)
        expect(canvas).to_have_attribute("data-plants", str(count))
        page.wait_for_timeout(500)
        print(count, "plants", canvas.get_attribute("data-render"), flush=True)

    def focus(name):
        page.locator(".browse").click()
        page.get_by_role("searchbox").fill(name)
        page.locator("summary").last.click()
        page.get_by_text("Focus tree").last.click()
        expect(page.locator(".focus-panel")).to_contain_text(name)

    page.route(origin + "/**", fixture)
    page.goto(url)
    page.fill("#login", "Orchard")
    page.keyboard.press("Enter")
    rendered()
    positions = saved()
    assert len(positions) == count
    # The lower camera puts the cherry crown over the former ginkgo hit point.
    page.mouse.click(410, 181)
    panel = page.locator(".focus-panel")
    expect(panel).to_contain_text("Golden Ginkgo")
    expect(panel).to_contain_text("Flourishing Tree")
    page.keyboard.press("Escape")
    expect(panel).to_have_count(0)
    page.mouse.click(358, 269)
    expect(panel).to_contain_text("Cherry Blossom")
    page.keyboard.press("Escape")
    expect(panel).to_have_count(0)
    page.get_by_role("button",name="Share garden").click()
    expect(page.get_by_label("Garden link")).to_have_value(url.rstrip("/") + "/?garden=Orchard")
    page.keyboard.press("Escape")
    # Pixel comparisons use the same reduced-motion frame, without ambient wind.
    def pixels():
        page.wait_for_timeout(500)
        return page.screenshot(clip={"x": 220, "y": 140, "width": 360, "height": 220})
    before = pixels()
    for button in ("left", "right"):
        page.mouse.move(400, 228)
        page.mouse.down(button=button)
        page.mouse.move(465, 271, steps=2)
        page.mouse.up(button=button)
        expect(panel).to_have_count(0)
        after = pixels()
        assert before != after, button
        before = after
    page.mouse.wheel(0, -290)
    assert before != pixels()
    page.get_by_role("button", name="Reset view").click()
    page.locator(".browse").click()
    page.get_by_role("searchbox").fill("Hearth")
    page.keyboard.press("Enter")
    expect(panel).to_contain_text("Unknown")
    page.keyboard.press("Escape")
    updated = True
    count = 10
    page.locator(".garden-head .round").click()
    rendered()
    assert saved()[:9] == positions
    focus("Sundial1")
    expect(panel).to_contain_text("Seed")
    page.reload()
    rendered()
    expect(page.locator(".world-status")).to_contain_text("Cached")
    assert saved()[:9] == positions
    focus("Sundial")
    expect(panel).to_contain_text("Ancient Tree")
    expect(panel).to_contain_text("100 stars")
    page.keyboard.press("Escape")
    page.get_by_label("Graphics settings").click()
    page.locator("button[aria-pressed]").filter(has_text="Low").click()
    expect(canvas).to_have_attribute("data-quality", "Low")
    count = 1000
    page.locator(".garden-head .round").click()
    rendered()
    assert saved()[:9] == positions and len(saved()) == count
    expect(canvas).to_have_attribute("data-quality", "Low")
    assert canvas.evaluate("c => Math.abs(c.width / c.clientWidth - .85) < .01")
    focus("Sundial111")
    expect(panel).to_contain_text("Unknown")
    page.keyboard.press("Escape")
    count = 0
    page.locator(".garden-head .round").click()
    rendered()
    expect(page.locator(".empty")).to_contain_text("no public repositories")
    assert len(saved()) == 1000
    canvas.evaluate("el => el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
    expect(page.locator(".no-webgl")).to_be_visible()
    expect(canvas).to_have_count(0)
    page.get_by_text("Retry 3D").click()
    rendered()
    assert not errors, errors
    print("Passed WebGL, interaction, layout persistence, inventory changes, LOD focus and context recovery.")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which("chromium"), args=[
        "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    check(browser.new_page(viewport={"width": 800, "height": 500}, reduced_motion="reduce"))
    browser.close()
