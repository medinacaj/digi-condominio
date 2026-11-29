# Reanudar Digi-Condominio

> **Actualización 29-11-2026.** Leer primero [AGENTS.md](AGENTS.md) y la sección vigente de [ESTADO_ACTUAL.md](ESTADO_ACTUAL.md).
> El repositorio hoy es `medinacaj/digi-condominio` y es **público** (demo sintética en GitHub Pages; issue #8, PR #40).
> Lo que sigue en este archivo es **histórico del 25-10-2026**: las menciones a «privado», al HEAD `5e81640`, a «40 pruebas» o a
> PR abiertos ya no describen el estado actual.

**Proyecto GitHub:** [medinacaj/app-web-digi-condominio](https://github.com/medinacaj/app-web-digi-condominio) — repositorio privado, `main`.

## Fuente de verdad
El historial **fusionado en `main`**, issues, código y pruebas son los registros verificables. El estado de otros PR o conversaciones no sustituye una comprobación de GitHub en tiempo real.

## Leer en este orden
1. `README.md` y `ESTADO_ACTUAL.md`.
2. `CONTEXTO_MAESTRO.md` y `DECISIONES_Y_CAMBIOS.md`.
3. `docs/MVP_LOCAL.md`, `SECURITY.md` y `docs/BACKLOG_MVP.md`.
4. `INVENTARIO_ARCHIVOS.json` y `PROMPT_REANUDACION.md`.
5. Últimos commits, PRs, issues y comprobaciones CI en GitHub.

## Estado ya integrado
Los PR [#1](https://github.com/medinacaj/app-web-digi-condominio/pull/1), [#9](https://github.com/medinacaj/app-web-digi-condominio/pull/9) y [#10](https://github.com/medinacaj/app-web-digi-condominio/pull/10) se fusionaron a `main` el 25-10-2026, último de los tres en `547e4b193d999994e4ed2f1cce8289d8f86c6926`. La versión 0.4.1 agrega endurecimiento de `.gitignore` y transacciones que vinculan los cambios con su auditoría; comprobar su propio merge y CI vigente.

## Ejecutar y verificar
Con Node 22.16+, `npm run check` ejecuta sintaxis y pruebas; última comprobación local del desarrollo v0.4.1: 29/29. Para uso de **demostración local** leer primero `docs/MVP_LOCAL.md`, establecer variables de entorno con credenciales propias, usar `npm run bootstrap` y `npm start`. Escucha solo `127.0.0.1:4173`; no hay despliegue de producción.

## Reglas innegociables
- **No** usar datos personales reales, **no** subir .env, SQLite ni documentos de residentes a Git.
- **No** cambiar la visibilidad privada, permisos, integraciones o despliegues sin autorización.
- Distinguir implementación, tests locales, CI, aprobación legal y publicación.
- No declarar país, marca o modelo contable aprobados mientras los issues de definición sigan abiertos.
- En cada PR actualizar pruebas, documentación, riesgos y decisión de integración.

## Rama de incidencias v0.5.0

Inspeccionar [PR #17](https://github.com/medinacaj/app-web-digi-condominio/pull/17) contra `main` y [issue #16](https://github.com/medinacaj/app-web-digi-condominio/issues/16). Leer `docs/INCIDENCIAS.md`; pruebas `npm run check` (32 casos locales) y `python3 tests/browser-e2e.py`. La prueba local de navegador usa un puente por política de acceso a localhost; el modo directo en GitHub CI se activa con `DIGI_E2E_MODE=direct`. Solo declarar éxito tras revisar el job remoto y el merge.

## PR #19 · v0.6.0

Continuar revisando [PR #19](https://github.com/medinacaj/app-web-digi-condominio/pull/19) y [issue #18](https://github.com/medinacaj/app-web-digi-condominio/issues/18), validar que el E2E directo de GitHub CI esté verde, y consultar `docs/ASIGNACIONES.md`. Esta función vincula usuarios existentes de CLI con unidades mediante un control administrativo de la web; **no** permite alta pública, verificación jurídica de identidad ni despliegue.

## Continuidad tras v0.6.0

Los PR #1, #9, #10, #11, #17 y #19 fueron fusionados. Revisar [PR #21](https://github.com/medinacaj/app-web-digi-condominio/pull/21) antes de atribuir v0.7.0 a `main`. Ejecutar `npm run check` y revisar `docs/RESPALDOS_CIFRADOS.md` para riesgos de copias y restauración. No use datos reales ni almacene una frase de cifrado en GitHub.

## Estado confirmado de `main` al 25-10-2026

Los PR #1, #9, #10, #11, #17, #19 y #21 fueron fusionados. Versión `package.json` **0.7.0**, 40/40 tests Node y GitHub Actions [40231797604](https://github.com/medinacaj/app-web-digi-condominio/actions/runs/40231797604) exitosa. Consulte `ESTADO_ACTUAL.md` como resumen vigente. El producto sigue siendo local y experimental; los issues legales y de seguridad no están resueltos.
