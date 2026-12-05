"""Regression for the synthetic demo artifact's search; no API or real records."""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import threading

from playwright.sync_api import expect, sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


with tempfile.TemporaryDirectory() as path, sync_playwright() as pw:
    subprocess.run([sys.executable, ROOT / "scripts/build-demo.py", pathlib.Path(path) / "demo"], check=True)
    serve = functools.partial(QuietHandler, directory=path)
    with ThreadingHTTPServer(("127.0.0.1", 0), serve) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        engine = os.environ.get("DIGI_TEST_BROWSER", "chromium")
        executable = os.environ.get("DIGI_BROWSER_EXECUTABLE")
        if engine == "chromium":
            executable = executable or shutil.which("google-chrome") or shutil.which("chromium")
        browser = getattr(pw, engine).launch(executable_path=executable)
        try:
            for width in (320, 390, 768, 1440):
                page = browser.new_page(viewport={"width": width, "height": 900})
                page.goto(f"http://127.0.0.1:{server.server_port}/demo/")
                select = page.get_by_role("combobox", name="Filtrar por comunidad")
                for section in ("dashboard", "communities"):
                    if section != "dashboard":
                        if width <= 750:
                            page.get_by_role("button", name="Abrir navegación").click()
                        page.locator(".sidebar [data-nav='communities']").click()
                    original = select.element_handle()
                    select.focus()
                    select.select_option("aurora")
                    expect(select).to_be_focused(timeout=1000)
                    assert original.evaluate("el => el === document.activeElement")
                    if section == "dashboard":
                        expect(page.locator(".stat-number").first).to_have_text("1")
                        expect(page.get_by_text("Tendencia global de muestra", exact=True)).to_be_visible()
                    else:
                        expect(page.locator(".community-card")).to_have_count(1)
                        expect(page.locator(".community-card")).to_contain_text("Residencial Aurora")
                    select.select_option("all")
                    assert original.evaluate("el => el === document.activeElement")
                    if section == "dashboard":
                        expect(page.locator(".stat-number").first).to_have_text("3")
                    else:
                        expect(page.locator(".community-card")).to_have_count(3)

                search = page.get_by_role("textbox", name="Buscar registros")
                status = page.get_by_role("status")
                for section, selector, query in (
                    ("units", "tbody tr", "a-101"),
                    ("payments", "tbody tr", "p-1008"),
                    ("announcements", ".notice-card", "mantención programada"),
                    ("documents", ".document-row", "reglamento"),
                ):
                    if width <= 750:
                        page.get_by_role("button", name="Abrir navegación").click()
                    page.locator(f".sidebar [data-nav='{section}']").click()
                    before = page.locator(".topbar").element_handle()
                    search.fill("zzzz")
                    assert before.evaluate("(node) => node.isConnected"), "Search remounted the rest of the page"
                    expect(search).to_be_focused()
                    expect(status).to_have_text("0 resultados")
                    expect(page.get_by_text("No hay resultados")).to_be_visible()
                    search.fill(query)
                    expect(status).to_have_text("1 resultado")
                    expect(page.locator(selector)).to_have_count(1)
                    field = search.element_handle()
                    search.evaluate("""el => {
                      el.dispatchEvent(new CompositionEvent('compositionstart', {bubbles:true}));
                      el.value = 'composición temporal';
                      el.setSelectionRange(1,4,'backward');
                      el.dispatchEvent(new InputEvent('input', {bubbles:true,isComposing:true}));
                    }""")
                    expect(status).to_have_text("1 resultado")
                    assert field.evaluate("(node) => node.isConnected && node.selectionStart === 1 && node.selectionEnd === 4")
                    search.dispatch_event("compositionend", {"data": "composición temporal"})
                    expect(status).to_have_text("0 resultados")
                    search.fill("")
                    assert int(status.inner_text().split()[0]) > 1
                    select = page.get_by_role("combobox", name="Filtrar por comunidad")
                    select.focus()
                    select.select_option("aurora")
                    expect(select).to_be_focused()
                    search.fill(query)
                    expect(status).to_have_text("1 resultado")
                    select.select_option("mirador")
                    expect(status).to_have_text("0 resultados")
                    select.select_option("all")
                    expect(status).to_have_text("1 resultado")
                page.close()
                print(f"{engine} {width}px: seis secciones: foco del filtro, 0/1/múltiples e IME")
        finally:
            browser.close()
            server.shutdown()
