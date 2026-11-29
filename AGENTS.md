# AGENTS.md — Digi-Condominio

Instrucciones para asistentes y desarrolladores que continúan este proyecto. Repositorio: `medinacaj/digi-condominio`.
No importes reglas, datos ni decisiones de otros productos: este repositorio y sus propios documentos son la fuente de verdad.

## Dónde está cada cosa

| Necesidad | Archivo |
|---|---|
| Memoria operativa (estado verificado, bloqueos, siguiente acción) | `ESTADO_ACTUAL.md` — la **primera sección** es la vigente |
| Decisiones y cambios (fecha, motivo, alternativas, impacto, validación) | `DECISIONES_Y_CAMBIOS.md` — el bloque más reciente al final |
| Producto, requisitos SaaS | `README.md`, `docs/REQUISITOS_SAAS.md`, `docs/SAAS_BASE.md` |
| Seguridad y aislamiento entre clientes | `SECURITY.md`, `docs/AISLAMIENTO_CLIENTES.md` |

`docs/MEMORIA_OPERATIVA.md` y `docs/DECISIONES.md` no existen: sus equivalentes son los dos primeros archivos de la tabla.
No los dupliques; actualiza esos.

## Al reanudar

1. Lee `ESTADO_ACTUAL.md` y el final de `DECISIONES_Y_CAMBIOS.md`.
2. **Contrasta con GitHub, no con la memoria:** `main`, ramas, PR (hay un stack apilado), issues y CI del SHA concreto.
3. Ejecuta `npm run check` antes de afirmar nada sobre pruebas.

## Reglas

- Solo datos sintéticos. Nada de secretos, `.env`, SQLite ni documentos de residentes en Git; el repositorio es público.
- Sin cambiar visibilidad, permisos, protección de ramas, despliegues, cobros ni correo real sin autorización del propietario.
- Trabajo por rama y PR. No fusiones sin autorización. No cierres un issue sin evidencia enlazada.
- Distingue siempre **implementado → probado localmente → CI remoto → integrado en `main` → desplegado**.
- Toda ruta nueva con `communityId`, `accountId` o identificadores hijos se añade a las listas de rutas de
  `tests/tenant-isolation-matrix.test.js` (control positivo + ataque cruzado).
- Al terminar cada tarea actualiza `ESTADO_ACTUAL.md` y `DECISIONES_Y_CAMBIOS.md`: cambios, pruebas, commits, bloqueos y siguiente acción.

## Comandos

```bash
npm run check                                   # sintaxis + todas las pruebas Node (Node >= 22.16)
node --test tests/tenant-isolation-matrix.test.js
```

Recorridos de navegador (los ejecuta el CI con Python 3.12 y `playwright==1.56.0`; no descargan navegador):

```bash
python3 -m venv /ruta/fuera/del/repo/venv && /ruta/fuera/del/repo/venv/bin/pip install playwright==1.56.0
export DIGI_E2E_MODE=direct DIGI_E2E_SCREENSHOT_DIR=/ruta/fuera/del/repo/artifacts   # requiere google-chrome o chromium en PATH
for s in browser-e2e local-launcher-browser accounts-browser online-browser; do /ruta/fuera/del/repo/venv/bin/python tests/$s.py; done
```

Los jobs `windows-local` y `container-pilot` (Docker/TLS) solo se pueden verificar en GitHub Actions; el workflow corre en
`pull_request` y en push a `main`, así que una rama sin PR no obtiene CI.
