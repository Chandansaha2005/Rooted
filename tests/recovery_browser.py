"""Use a synthetic secondary limit, then a second limit cancelled by profile switch."""
import os
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"), args=["--disable-webgl"])
    p = b.new_page()
    p.set_default_timeout(30000)
    expect.set_options(timeout=20000)
    calls = []
    attempts = []
    user = dict(id=76, login="Runner", public_repos=2, type="User", name=None)
    date = "2026-04-01T00:00:00Z"

    def api(route):
        path = urlsplit(route.request.url).path.lower()
        calls.append(path)
        headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "Retry-After"}
        if path.endswith("/repos"):
            data = [dict(owner=user, name="r"+str(i), id=i, private=False, language=None,
                         default_branch="main", description=None, stargazers_count=0, forks_count=0,
                         created_at=date, updated_at=date, pushed_at=None, fork=False, archived=False)
                    for i in (1, 2)]
        elif path.endswith("/commits"):
            if "/2/" in path:
                attempts.append(path)
                if len(attempts) in (1, 3):
                    headers["Retry-After"] = "2"
                    return route.fulfill(status=429, headers=headers, json={})
            data = [dict(sha="a"*40, parents=[])]
        else:
            data = user
        route.fulfill(json=data, headers=headers)

    p.route("https://api.github.com/**", api)
    p.goto(os.environ.get("ROOTED_URL", "http://127.0.0.1:4173/")+"?garden=Runner")
    expect(p.get_by_role("alert")).to_contain_text("Retry after")
    expect(p.locator(".entry")).to_have_count(2)
    expect(p.locator(".entry").first.locator(".metric").last).to_have_text("1")
    expect(p.locator(".entry").last.locator(".metric").last).to_have_text("1")
    assert len(calls) == 5, calls
    p.get_by_role("button", name="Refresh", exact=True).click()
    expect(p.get_by_role("alert")).to_contain_text("Retry after")
    p.get_by_role("button", name="Switch profile").click()
    p.get_by_text("Explore a demo garden").click()
    p.wait_for_timeout(3100)
    assert len(attempts) == 3
    expect(p.locator(".entry")).to_have_count(9)
    print("Passed rate recovery, partial evidence, cancellation and demo isolation")
    b.close()
