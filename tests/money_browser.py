"""Money Tree integration checks in an isolated Chromium profile against Vite preview."""

import os
import shutil

from playwright.sync_api import expect, sync_playwright


def check_money(page):
    def button(text):
        return page.get_by_role("button", name=text, exact=True)

    def submit():
        page.locator('button[type="submit"]:visible').click()

    def entry(kind, note):
        button(kind).click()
        page.fill("#entry-amount", "1000")
        page.fill("#entry-note", note)
        page.fill("#entry-date", "2025-04-15T09:30")
        submit()

    page.goto(os.environ.get("ROOTED_URL", "http://127.0.0.1:4173/"))
    # Force the expense UUID to sort before the income UUID.
    page.evaluate("""() => {
      const ids = ['tree', 'z', 'a'];
      const uuid = crypto.randomUUID.bind(crypto);
      crypto.randomUUID = () => ids.shift() ?? uuid();
    }""")
    button("Plant your Money Tree").click()
    submit()
    balance = page.locator('p[aria-live]:visible')
    stage = page.locator("section").get_by_text("Stage 2 · Sprout", exact=True)
    entry("Income", "earned")
    expect(balance).to_have_text("₹1,000")
    expect(page.get_by_role("status")).to_be_visible()
    assert page.get_by_role("status").bounding_box()["y"] >= balance.evaluate(
        "el => el.getBoundingClientRect().bottom"
    )
    entry("Expense", "spent")
    expect(balance).to_have_text("₹0")
    expect(stage).to_be_visible()
    page.reload()
    expect(stage).to_be_visible()
    button("Open journey history").click()
    assert button("Edit spent").bounding_box()["y"] < button("Edit earned").bounding_box()["y"]
    button("Edit earned").click()
    page.fill("#entry-note", "edited")
    submit()
    expect(page.get_by_role("dialog")).to_have_count(0)
    page.reload()
    expect(stage).to_be_visible()

    button("Income").click()
    page.fill("#entry-amount", "1,2")
    submit()
    expect(page.get_by_role("alert")).to_contain_text("valid positive")
    page.fill("#entry-amount", "250")
    page.fill("#entry-date", "1969-12-30T10:00")
    submit()
    expect(page.get_by_role("alert")).to_contain_text("valid date")
    page.fill("#entry-date", "2025-04-16T10:00")

    # Simulate a failed IndexedDB write and retry the same form.
    page.evaluate("""() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name !== 'activities') return put.apply(this, args);
        IDBObjectStore.prototype.put = put;
        throw new DOMException('Test write failure', 'QuotaExceededError');
      };
    }""")
    submit()
    expect(page.get_by_role("alert")).to_contain_text("not saved")
    expect(balance).to_have_text("₹0")
    expect(page.locator("#entry-amount")).to_have_value("250")
    submit()
    expect(balance).to_have_text("₹250")
    page.reload()
    expect(balance).to_have_text("₹250")
    expect(stage).to_be_visible()

    for width, height in [(360, 800), (390, 844), (430, 932), (768, 1024),
                          (1440, 900), (844, 390), (640, 360)]:
        page.set_viewport_size({"width": width, "height": height})
        for action in ("Income", "Expense"):
            expect(button(action)).to_be_in_viewport(ratio=1)
    button("Open journey history").click()
    button("Delete edited").click()
    button("Confirm delete").click()
    expect(button("Edit edited")).to_have_count(0)
    button("Close Journey").click()
    expect(balance).to_have_text("−₹750")
    expect(page.locator("section").get_by_text("Stage 1 · Seed", exact=True)).to_be_visible()

    # Recreate v1 records in this isolated profile before adding a new entry.
    page.evaluate("""() => new Promise((resolve, reject) => {
      const request = indexedDB.open('rooted_local_db');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction('activities', 'readwrite');
        tx.onabort = () => reject(tx.error);
        tx.oncomplete = () => { db.close(); resolve(); };
        const table = tx.objectStore('activities');
        const records = table.getAll();
        records.onsuccess = () => {
          for (const record of records.result) {
            delete record.sequence;
            table.put(record);
          }
        };
      };
    })""")
    page.reload()
    expect(balance).to_have_text("−₹750")
    entry("Income", "new")
    expect(balance).to_have_text("₹250")
    page.reload()
    expect(balance).to_have_text("₹250")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--disable-webgl"],  # also exercise the tracking fallback
        )
        page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        expect.set_options(timeout=15000)
        check_money(page)
        browser.close()
        print("Money browser checks passed")
