"""Run against Vite preview. GitHub is intercepted, IndexedDB and the UI are real."""
import os
import shutil
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright


def check_connection(page):
    mode = "normal"
    calls = []
    held = []
    errors = []
    page.on("pageerror", lambda error: errors.append(error))
    origin = "https://api.github.com"
    user = dict(id=41, login="Garden", name="Garden Owner", type="User", public_repos=2)
    empty = dict(id=42, login="Empty", name=None, type="User", public_repos=0)
    date = "2026-01-01T00:00:00Z"
    project = dict(id=11, name="First", description="A public project", owner=user,
                   private=False, default_branch="main", language=None,
                   stargazers_count=55, forks_count=2, fork=True, archived=False,
                   created_at=date, updated_at=date, pushed_at=None)

    def api(route):
        url = urlsplit(route.request.url)
        path = url.path.lower()
        calls.append(path)
        headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "Link"}
        if mode == "offline":
            return route.abort("internetdisconnected")
        if path == "/users/empty":
            body = empty
        elif path == "/users/empty/repos":
            body = []
        elif path == "/users/garden":
            body = user
        elif path == "/users/garden/repos":
            if "page" in parse_qs(url.query):
                if mode == "partial":
                    return route.abort("failed")
                body = [dict(project, name="Second", id=12, archived=True)]
            else:
                headers["Link"] = f'<{origin}/users/Garden/repos?type=owner&per_page=100&page=2>; rel="next"'
                body = [dict(project, name="Renamed" if mode == "rename" else "First")]
        elif path == "/repositories/11/commits":
            if mode == "hold":
                held.append(route)
                return
            if mode == "history-failure":
                return route.abort("failed")
            body = [dict(sha="1" * 40, parents=[])]
        elif path == "/repositories/12/commits":
            return route.fulfill(status=409, headers=headers, json={"message": "Git Repository is empty."})
        else:
            return route.fulfill(status=404, headers=headers, json={})
        route.fulfill(json=body, headers=headers)

    def press(name):
        page.get_by_role("button", name=name, exact=True).click()

    def connect(name):
        page.fill("#login", name)
        press("Find repositories")

    def fits():
        assert page.locator("main").evaluate("el => el.scrollWidth <= el.clientWidth")

    page.route(origin + "/**", api)
    page.goto(os.environ.get("ROOTED_URL", "http://127.0.0.1:4173/"))
    expect(page.locator("#login")).to_be_visible()
    sizes = [(320, 568), (360, 800), (390, 844), (430, 932), (768, 1024), (1440, 900), (740, 360)]
    for width, height in sizes:
        page.set_viewport_size({"width": width, "height": height})
        fits()
    press("How it works")
    expect(page.get_by_role("dialog")).to_be_visible()
    page.keyboard.press("Escape")
    press("Explore a demo garden")
    expect(page.locator(".sync")).to_contain_text("Simulated")
    expect(page.locator(".entry")).to_have_count(9)
    expect(page.locator(".collection a")).to_have_count(0)
    assert not calls
    page.reload()
    expect(page.locator("#login")).to_be_visible()
    connect("not--valid")
    alert = page.get_by_role("alert")
    expect(alert).to_contain_text("single hyphens")
    assert not calls
    connect("missing")
    expect(alert).to_contain_text("could not find")
    connect("garden")
    sync = page.locator(".sync")
    entries = page.locator(".entry")
    expect(sync).to_contain_text("Live")
    expect(entries).to_have_count(2)
    expect(entries.first.locator(".metric").last).to_have_text("1")
    expect(entries.last.locator(".metric").last).to_have_text("0")
    for width, height in sizes:
        page.set_viewport_size({"width": width, "height": height})
        fits()
    page.get_by_role("searchbox").fill("sec")
    expect(entries).to_have_count(1)
    entries.first.locator("summary").click()
    expect(entries.first.get_by_role("link")).to_have_attribute("href", "https://github.com/Garden/Second")
    page.reload()
    expect(sync).to_contain_text("Cached")
    mode = "partial"
    press("Refresh")
    expect(alert).to_contain_text("previous snapshot")
    expect(entries).to_have_count(2)
    page.reload()
    expect(entries).to_have_count(2)
    mode = "history-failure"
    press("Refresh")
    expect(sync).to_contain_text("Incomplete")
    expect(entries.first.locator(".metric").last).to_have_text("1 (cached)")
    mode = "rename"
    press("Refresh")
    expect(entries.first).to_contain_text("Renamed")
    expect(sync).to_contain_text("Live")
    press("Switch profile")
    connect("empty")
    expect(page.locator(".no-webgl").get_by_text("This profile has no public repositories.")).to_be_visible()
    page.reload()
    expect(page.locator(".no-webgl h1")).to_have_text("Empty")
    mode = "offline"
    press("Switch profile")
    connect("garden")
    expect(alert).to_contain_text("reach GitHub")
    expect(sync).to_contain_text("Cached")
    expect(entries.first).to_contain_text("Renamed")
    page.reload()
    expect(entries).to_have_count(2)
    press("Refresh")
    expect(alert).to_contain_text("reach GitHub")
    expect(sync).to_contain_text("Cached")
    mode = "hold"
    press("Refresh")
    expect(sync).to_contain_text("Checking history")
    page.wait_for_timeout(100)
    assert held
    press("Cancel")
    expect(sync).to_contain_text("Incomplete")
    press("Switch profile")
    connect("Empty")
    expect(page.locator(".no-webgl h1")).to_have_text("Empty")
    held[0].fulfill(json=[], headers={"Access-Control-Allow-Origin": "*"})
    page.reload()
    expect(page.locator(".no-webgl h1")).to_have_text("Empty")
    base = page.url.split("?")[0]
    mode = "normal"
    page.goto(base+"?garden=Garden")
    expect(page.locator(".no-webgl h1")).to_have_text("Garden Owner")
    page.goto(base+"?garden=bad--name")
    expect(page.get_by_role("alert")).to_contain_text("single hyphens")
    page.goto(base+"?demo=1")
    expect(sync).to_contain_text("Simulated")
    page.goto(base)
    expect(page.locator(".no-webgl h1")).to_have_text("Garden Owner")
    assert not errors, errors
    print("Passed connection, layout, history, pagination, persistence, offline, switch and cancellation checks.")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which("chromium"), args=["--disable-webgl"])
    check_connection(browser.new_page())
    browser.close()
