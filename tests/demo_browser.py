"""Keyboard regression on the static synthetic DigiCondominio artifact."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import sys
import tempfile
from threading import Thread

ROOT = Path(__file__).resolve().parents[1]


def check_demo(browser, direct=True):
    with tempfile.TemporaryDirectory() as temp:
        artifact = Path(temp) / 'demo'
        subprocess.run([sys.executable, str(ROOT / 'scripts/build-demo.py'), str(artifact)], check=True)
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=temp))
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            url = f"http://127.0.0.1:{server.server_port}/demo/" if direct else 'https://digi-demo.invalid/demo/'
            for width in (320, 390, 768, 1440):
                page = browser.new_page(viewport={'width': width, 'height': 840}, reduced_motion='reduce')
                try:
                    if not direct:
                        def serve(route):
                            rel = route.request.url.removeprefix(url)
                            candidates = ('index.html', 'src/main.js', 'src/ui.js', 'src/domain.js',
                                          'src/demo-data.js', 'src/styles.css', 'assets/brand/condominio-mark.svg')
                            name = rel or 'index.html'
                            if name in candidates and (artifact / name).is_file():
                                route.fulfill(path=artifact / name)
                            else:
                                route.fulfill(status=404)
                        page.route(f'{url}**', serve)
                    errors = []
                    page.on('pageerror', lambda error: errors.append(str(error)))
                    page.goto(url)
                    page.get_by_role('heading', level=1).wait_for()
                    opener = page.get_by_role('button', name='Abrir navegación', exact=True)
                    if width <= 750:
                        page.keyboard.press('Tab')
                        assert opener.evaluate("el => el === document.activeElement"), 'Menú cerrado sigue capturando Tab'
                        page.keyboard.press('Enter')
                        dialog = page.get_by_role('dialog', name='Navegación principal', exact=True)
                        closer = dialog.get_by_role('button', name='Cerrar navegación', exact=True)
                        assert closer.evaluate("el => el === document.activeElement")
                        page.keyboard.press('Shift+Tab')
                        assert dialog.locator('[data-nav=settings]').evaluate("el => el === document.activeElement")
                        page.keyboard.press('Tab')
                        assert closer.evaluate("el => el === document.activeElement")
                        page.keyboard.press('Escape')
                        assert opener.evaluate("el => el === document.activeElement")
                        page.keyboard.press('Enter')
                        dialog.locator('[data-nav=units]').focus()
                        page.keyboard.press('Enter')
                        assert page.locator('#main-content').evaluate("el => el === document.activeElement")
                        page.set_viewport_size({'width': 1440, 'height': 840})
                        page.locator('aside [data-nav=dashboard]').click()
                        page.set_viewport_size({'width': width, 'height': 840})
                    else:
                        assert not opener.is_visible()
                        page.keyboard.press('Tab')
                        assert page.locator('aside [data-nav=dashboard]').evaluate("el => el === document.activeElement")
                    trigger = page.get_by_role('button', name='Nuevo comunicado', exact=True)
                    trigger.focus()
                    page.keyboard.press('Enter')
                    popup = page.get_by_role('dialog', name='Nuevo comunicado demo', exact=True)
                    assert popup.locator('[name=title]').evaluate("el => el === document.activeElement")
                    page.keyboard.press('Escape')
                    assert trigger.evaluate("el => el === document.activeElement")
                    page.keyboard.press('Enter')
                    popup.get_by_role('button', name='Cancelar', exact=True).click()
                    assert trigger.evaluate("el => el === document.activeElement")
                    assert page.locator('.brand-mark-image').evaluate("el => el.complete && el.naturalWidth > 0"), 'Marca ausente del artefacto'
                    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                    assert not errors, errors
                finally:
                    page.close()
                print(f'DEMO teclado {width}px OK')
        finally:
            server.shutdown()
            server.server_close()
            worker.join(timeout=5)
