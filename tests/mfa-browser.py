"""Browser regression for two-step verification in connected mode, with synthetic users only.

Activates MFA from the Seguridad page, then signs in again with a TOTP code and with a
recovery code. Requires Google Chrome or Chromium on PATH (or DIGI_BROWSER_EXECUTABLE).
"""
import base64
import hashlib
import hmac
import os
import shutil
import socket
import struct
import subprocess
import tempfile
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 43127
EMAIL = 'admin@example.test'
PASSWORD = 'VeryStrongPassword#2026'


def totp(secret, offset=0):
    key = base64.b32decode(secret.replace(' ', '') + '=' * (-len(secret.replace(' ', '')) % 8))
    step = int(time.time() // 30) + offset
    mac = hmac.new(key, struct.pack('>Q', step), hashlib.sha1).digest()
    pos = mac[-1] & 15
    return str((struct.unpack('>I', mac[pos:pos + 4])[0] & 0x7fffffff) % 1_000_000).zfill(6)


def open_security(page):
    # Navigation clicks are ignored while the private context is still loading (slower CI runners).
    expect(page.locator('.live-view')).not_to_contain_text('Cargando', timeout=15000)
    page.get_by_role('button', name='Seguridad').click()


def sign_in(page):
    page.get_by_label('Correo electrónico').fill(EMAIL)
    page.get_by_label('Contraseña').fill(PASSWORD)
    page.get_by_role('button', name='Ingresar al espacio privado').click()


with tempfile.TemporaryDirectory() as td:
    env = {**os.environ, 'DIGI_DB_PATH': f'{td}/test.sqlite', 'DIGI_ADMIN_EMAIL': EMAIL, 'DIGI_ADMIN_PASSWORD': PASSWORD,
           'DIGI_COMMUNITY_NAME': 'Comunidad demostración', 'PORT': str(PORT)}
    boot = subprocess.run(['node', 'server/bootstrap.js'], cwd=ROOT, env=env, capture_output=True, text=True)
    assert boot.returncode == 0, boot.stderr
    server = subprocess.Popen(['node', 'server/start.js'], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    try:
        for _ in range(80):
            try:
                with socket.create_connection(('127.0.0.1', PORT), .1):
                    break
            except OSError:
                time.sleep(.06)
        else:
            raise RuntimeError('Node no inició')
        executable = os.environ.get('DIGI_BROWSER_EXECUTABLE') or shutil.which('google-chrome') or shutil.which('google-chrome-stable') or shutil.which('chromium')
        assert executable, 'Se necesita Google Chrome o Chromium preinstalado'
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=executable, headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
            page = browser.new_page(viewport={'width': 1440, 'height': 900})
            errors = []
            page.on('pageerror', lambda err: errors.append(str(err)))
            page.goto(f'http://127.0.0.1:{PORT}/', wait_until='domcontentloaded')

            sign_in(page)
            open_security(page)
            expect(page.get_by_text('Inactiva.')).to_be_visible()
            page.get_by_label('Contraseña actual').fill(PASSWORD)
            page.get_by_role('button', name='Configurar verificación en dos pasos').click()
            secret = page.locator('.mfa-secret').inner_text()
            page.get_by_label('Código de 6 dígitos que muestra la aplicación').fill('000000')
            page.get_by_role('button', name='Activar').click()
            expect(page.get_by_role('alert')).to_contain_text('Código no válido')
            page.get_by_label('Código de 6 dígitos que muestra la aplicación').fill(totp(secret))
            page.get_by_role('button', name='Activar').click()
            expect(page.get_by_role('status')).to_contain_text('Verificación en dos pasos activada')
            codes = page.locator('.mfa-codes code').all_inner_texts()
            assert len(codes) == 10, codes
            page.get_by_role('button', name='Ya los guardé').click()
            expect(page.locator('.mfa-codes')).to_have_count(0)
            expect(page.get_by_text('Te quedan 10 códigos de recuperación.', exact=False)).to_be_visible()
            page.get_by_role('button', name='Salir de la sesión').click()

            # Password alone now leads to the second step, not to the private space.
            sign_in(page)
            expect(page.get_by_role('heading', name='Ingresa tu código')).to_be_visible()
            page.get_by_label('Código').fill('000000')
            page.get_by_role('button', name='Verificar').click()
            expect(page.get_by_role('alert')).to_contain_text('Código no válido')
            page.get_by_label('Código').fill(totp(secret, 1))
            page.get_by_role('button', name='Verificar').click()
            expect(page.get_by_role('button', name='Salir de la sesión')).to_be_visible()
            page.get_by_role('button', name='Salir de la sesión').click()

            # A recovery code works once, and "Volver" abandons the challenge.
            sign_in(page)
            page.get_by_role('button', name='Volver').click()
            expect(page.get_by_role('button', name='Ingresar al espacio privado')).to_be_visible()
            sign_in(page)
            page.get_by_label('Código').fill(codes[0])
            page.get_by_role('button', name='Verificar').click()
            open_security(page)
            expect(page.get_by_text('Te quedan 9 códigos de recuperación.', exact=False)).to_be_visible()

            page.set_viewport_size({'width': 390, 'height': 844})
            expect(page.locator('#mfa-disable-form')).to_be_visible()
            assert not errors, errors
            browser.close()
            print('MFA en navegador: activación, segundo paso con TOTP, código de recuperación y vista móvil.')
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()
