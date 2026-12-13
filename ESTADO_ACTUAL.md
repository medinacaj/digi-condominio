# Estado verificado — 13 de diciembre de 2026

**Repositorio:** [medinacaj/digi-condominio](https://github.com/medinacaj/digi-condominio). Público por decisión del propietario para conservar la demo sintética en GitHub Pages (#8, #40). Sin despliegue productivo ni datos reales.
Fuentes de verdad: `main`, PR/issues/CI en GitHub y este archivo. Leer también `AGENTS.md`.
Se distingue siempre **implementado → probado localmente → CI remoto → integrado en `main` → desplegado**.

## 1. Lo que está en `main`

`main` = `b769305`: v0.7.0 + identidad residencial (#30) + respaldo acotado (#38) + demo pública (#40) + **piloto SaaS integrado por #42** (`2a25396`, incluye #24 y #32–#37, la corrección de inscripción por UUID `f4ae0f7`, la matriz de aislamiento entre clientes y la corrección de Windows `c6f4f91`) + formulario de actualizaciones para Codex (#43).
CI de `main` en `b769305`: `verify`, `windows-local`, `browser-e2e` y `container-pilot` **success**. CI de #42 (run [46225357716](https://github.com/medinacaj/digi-condominio/actions/runs/46225357716)): 4/4 success.
Los PR #24 y #32–#37 están cerrados: su contenido entró con #42. No volver a fusionarlos. Issue #25 cerrado el 13-12 con esa evidencia.

## 2. Integración del 13-12-2026 (rama `claude/project-thread-g7pdck`, pendiente de fusión)

Reúne en un solo PR los candidatos abiertos del 4 y 5 de diciembre, que tenían CI 4/4 en verde por separado pero chocaban entre sí en `src/styles.css`, `ESTADO_ACTUAL.md` y `DECISIONES_Y_CAMBIOS.md`:

| PR | Contenido |
|---|---|
| [#49](https://github.com/medinacaj/digi-condominio/pull/49) | Respaldo y restauración rechazan bases con relaciones inválidas (`PRAGMA foreign_key_check`) |
| [#50](https://github.com/medinacaj/digi-condominio/pull/50) (sobre #49) | La restauración rechaza esquemas más recientes; `STORE_SCHEMA_VERSION=11` compartido entre `Store` y respaldo |
| [#45](https://github.com/medinacaj/digi-condominio/pull/45) | Demo: foco de teclado del menú móvil y del diálogo; el generador empaqueta la marca SVG |
| [#46](https://github.com/medinacaj/digi-condominio/pull/46) | Demo: la búsqueda conserva el campo y anuncia el número de resultados |
| [#47](https://github.com/medinacaj/digi-condominio/pull/47) (sobre #46) | Demo: el filtro de comunidad actualiza Resumen y Comunidades sin perder el foco |
| [#48](https://github.com/medinacaj/digi-condominio/pull/48) | Piloto conectado: búsqueda estable con composición de teclado, sin tildes ni mayúsculas |

- Conflictos resueltos conservando ambos lados (solo eran adiciones al final de cada archivo). Revisado a mano que `src/main.js` combina bien #45 (`closeOverlay`) con #46/#47 (actualización parcial de resultados).
- `tests/demo-search-browser.py` (de #46/#47) no lo ejecutaba ningún job de CI; se añade al job `browser-e2e`.
- Local (Node 22.23.5): `npm run check` → **142 pruebas, 141 OK, 0 fallos, 1 omitida** (la exclusiva de Windows). Playwright 1.56.0 con Chrome del sistema: `browser-e2e`, `local-launcher-browser`, `accounts-browser`, `online-browser`, `demo-search-browser` y `demo_browser` **OK**.
- Al fusionar el PR de integración con *merge commit*, GitHub marca #45–#50 como fusionados.

## 2b. Verificación en dos pasos (rama `claude/mfa-sesiones`, apilada sobre la anterior, pendiente de fusión)

- TOTP sin dependencias, 10 códigos de recuperación, inicio de sesión en dos pasos con desafío limitado, anti-repetición, cierre de otras sesiones, pantalla «Seguridad» y política opcional `DIGI_REQUIRE_ADMIN_MFA` para administradores. Esquema SQLite **v12**. Detalle y límites en [docs/VERIFICACION_DOS_PASOS.md](docs/VERIFICACION_DOS_PASOS.md).
- Local: `npm run check` → **150 pruebas, 149 OK, 0 fallos, 1 omitida** (Windows), incluidas 8 nuevas de MFA; `tests/mfa-browser.py` y los 5 recorridos anteriores OK. Se añade `mfa-browser.py` al job `browser-e2e`.
- Avanza #13, sin cerrarlo: falta cifrar el secreto TOTP con una clave del entorno, código QR, passkeys, cierre por inactividad y la revisión independiente.

## 3. Otros PR

- 13-12, con autorización del propietario: cerrados #44 (duplicaba la plantilla de #43), #41 (continuidad ya cubierta por `AGENTS.md`), #26 (README ya cubierto por #40) y #27 (paleta ya aplicada por #30; el nombre es Digi Condominio). La corrección pendiente de #26 está en [#52](https://github.com/medinacaj/digi-condominio/pull/52) (`SECURITY.md` decía «privado»).

## 4. Bloqueos y decisiones del propietario

1. **Protección de `main` (#8):** sin protección; solo el propietario puede activarla en Settings.
2. **Pagos reales (`docs/PAGOS_REALES.md`):** pasarela, país, moneda y precios sin definir.
3. **Jurisdicción, privacidad y marca (#2, #3).** El propietario aclaró el 29-11 que el producto es Digi Condominio; «URBIORA» es una denominación histórica.
4. **Hosting y correo del piloto HTTPS:** sin proveedor ni correo real.

## 5. Siguiente acción concreta

1. El propietario fusiona #51 (con *merge commit*), #52 y luego el PR de MFA.
2. Al desplegar el piloto con clientes reales: `DIGI_REQUIRE_ADMIN_MFA=1`.
3. Brechas técnicas: cifrado del secreto TOTP y resto de #13, adjuntos privados (#15), accesibilidad y regresión visual (#12), auditoría (#39), y una prueba explícita de que restaurar un respaldo conserva el aislamiento de cuentas.

**No** declarar software de producción, cumplimiento jurídico ni pruebas no ejecutadas.

---

## Histórico: actualizaciones de los PR integrados (04-12 y 05-12-2026)

### Actualización 04-12-2026 — teclado y navegación de la demo sintética

- #39 / #12: la navegación móvil cerrada no participa en tabulación; al abrir se enfoca «Cerrar navegación» y la página de fondo queda inactiva. Escape y la acción de cierre devuelven el foco al botón. El diálogo de nuevo comunicado también devuelve el foco al control vigente tras repintar.
- El generador de demo incluye la marca oficial ya versionada, antes omitida (SVG 404 en el artefacto generado). Chromium navegó por HTTP en un subdirectorio a 320/390/768/1440 px; prueba de regresión invocada desde el control de navegador actual.
- Candidato en rama, no fusionado ni publicado. No cambia la rama Pages, el modo conectado, los permisos ni los datos. Siguiente acción: revisión y CI del PR; luego, solo con la autorización correspondiente, revisar el artefacto de Pages.

### Actualización 04-12-2026 — búsqueda estable de la demo (#39)

- La búsqueda de Unidades, Finanzas, Comunicados y Documentos ahora conserva el campo y el foco mientras actualiza únicamente los resultados. No filtra texto provisional durante una composición de teclado. El contador visible y anunciado se calcula con la misma lista filtrada y también considera la comunidad seleccionada.
- Se reprodujo el reemplazo de la página en la versión anterior. En Chromium por HTTP sobre el artefacto de demo, pasaron 320/390/768/1440 px, con resultados cero/uno/varios y composición simulada. `npm run check`: 138 aprobadas, 1 omitida (Windows).
- Independiente de #45. Candidato sin integrar ni publicar. Siguiente acción: revisión humana y CI; queda sin comprobar la locución con lector de pantalla físico.

### 05-12-2026 — Búsqueda del piloto conectado (#39 / #12)

- El buscador privado conserva el foco y no oculta registros mientras el teclado está componiendo texto. Al confirmar filtra por coincidencia parcial, sin depender de mayúsculas, tildes vocálicas ni espacios exteriores. «ñ» conserva su identidad. Unidades distingue colección vacía de búsqueda sin coincidencias.
- Reproducción confirmada antes de corregir; navegador Chromium con API y SQLite temporales a 390 y 1440 px, y `npm run check`: 138 aprobadas, una omitida (Windows). No usa registros reales ni modifica la demo. Candidato sin integrar ni publicar; sigue CI y revisión.

## Histórico: estado del 29-11-2026 (superado por la sección 1)

### Actualización 29-11-2026 — integración del piloto SaaS

- El propietario autorizó integrar el PR #42 y conservar el proyecto como Digi Condominio. GitHub confirmó la fusión `2a25396843ebb3d7cba901965717699f62f044ce` de HEAD `c7cca629653f0ada95c5ca84ee6f92391a730abb`, con CI 46225357716: verify, windows-local, browser-e2e y container-pilot success. El stack #24 y #32–#37 quedó integrado por merge; no volver a fusionarlo. Los estados anteriores del stack se conservan como históricos.
- No se ejecutaron nuevas pruebas locales, ni se verificó CI del commit de fusión, ni se desplegó el piloto. La demo sintética `demo/github-pages` no se modificó. No autoriza correo, cobros ni datos reales.
- Siguiente acción: confirmar CI posterior de main, revisar si los PR apilados quedaron cerrados por GitHub, retomar #13 (identidad), #15 (adjuntos), #12 (E2E/accesibilidad) y #39 (auditoría). #43 incorpora también el formulario de registro de actualizaciones para Codex.


**Repositorio:** [medinacaj/digi-condominio](https://github.com/medinacaj/digi-condominio) (los documentos históricos y varios enlaces usan el nombre anterior `app-web-digi-condominio`; la API de GitHub devuelve hoy `medinacaj/digi-condominio` con la misma numeración de PR e issues).
Es **público** por decisión del propietario para conservar la demo sintética en GitHub Pages (issues #8, PR #40). Sin despliegue productivo ni datos reales.
Fuentes de verdad: `main`, PR/issues/CI en GitHub y este archivo. Leer también `AGENTS.md`.

Se distingue siempre **implementado → probado localmente → CI remoto → integrado en `main` → desplegado**.

### 1. Lo que está en `main` (integrado)

`main` = `6d0578c`: v0.7.0 + identidad residencial (#30) + respaldo acotado y atómico (#38) + aclaración de demo pública (#40).
CI de `main`: run [43688207906](https://github.com/medinacaj/digi-condominio/actions/runs/43688207906) **success** (push).
Pruebas locales de `main` el 29-11-2026: **44/44** (Node 22.23.5).
Demo Pages: despliegue [45838923422](https://github.com/medinacaj/digi-condominio/actions/runs/45838923422) **success** el 26-11-2026, desde `demo/github-pages`, datos sintéticos.

### 2. Lo implementado que **no** está en `main` (stack de PR apilados, sin fusionar)

Cada PR tiene como base el anterior; ninguno está fusionado. #24 es borrador y declara «No fusionar como entrega productiva».
CI = jobs del workflow en el SHA indicado (en #24: windows-local, verify, browser-e2e y container-pilot).

| PR | Contenido | Base | SHA de la cabeza | CI remoto |
|---|---|---|---|---|
| [#24](https://github.com/medinacaj/digi-condominio/pull/24) (borrador) | Base SaaS multi-cliente, piloto HTTPS, invitaciones, recuperación, suscripción asistida | `main` | `6e877a3` | 4/4 success ([43163626940](https://github.com/medinacaj/digi-condominio/actions/runs/43163626940)) |
| [#32](https://github.com/medinacaj/digi-condominio/pull/32) | Bandeja privada por unidad y avisos automáticos | #24 | `e1a16d4` | success ([43171847549](https://github.com/medinacaj/digi-condominio/actions/runs/43171847549)) |
| [#33](https://github.com/medinacaj/digi-condominio/pull/33) | Directorio privado por unidad | #32 | `d4bbcd3` | success ([43174309477](https://github.com/medinacaj/digi-condominio/actions/runs/43174309477)) |
| [#34](https://github.com/medinacaj/digi-condominio/pull/34) | Vencimientos y recordatorios internos | #33 | `3236cd9` | success ([43178314079](https://github.com/medinacaj/digi-condominio/actions/runs/43178314079)) |
| [#35](https://github.com/medinacaj/digi-condominio/pull/35) | Consentimiento de comunicaciones revocable | #34 | `4c7e2a3` | success ([43180012654](https://github.com/medinacaj/digi-condominio/actions/runs/43180012654)) |
| [#36](https://github.com/medinacaj/digi-condominio/pull/36) | Pagos informados con revisión y reversos | #35 | `803e977` | success ([43182128009](https://github.com/medinacaj/digi-condominio/actions/runs/43182128009)) |
| [#37](https://github.com/medinacaj/digi-condominio/pull/37) | Imputación auditada de pagos a cuotas | #36 | `69fbdf0` | success ([43191262016](https://github.com/medinacaj/digi-condominio/actions/runs/43191262016)) |

Independientes y abiertos: [#41](https://github.com/medinacaj/digi-condominio/pull/41) (README de continuidad, CI success, sin conflictos), #26 y #27 (docs de Pages y marca, anteriores a #29/#30/#40: revisar si siguen vigentes).
La suscripción es **configuración asistida**; no hay cobros, pasarela ni correo real verificado.

### 3. Verificación de integración de esta sesión (local y CI del PR [#42](https://github.com/medinacaj/digi-condominio/pull/42))

Rama `claude/digi-condominio-resume-c043r1` = `main` `6d0578c` + merge del tip del stack (`69fbdf0`, incluye #24 y #32–#37) + commit `f4ae0f7`.
- `git merge-tree`: sin conflictos textuales con `main` (que avanzó con #30, #38, #40 después de crearse el stack).
- `npm run check`: **139 pruebas, 138 OK, 0 fallos, 1 omitida** (la exclusiva de Windows).
- Playwright en modo directo (Chrome del sistema, `DIGI_E2E_MODE=direct`): `browser-e2e`, `local-launcher-browser`, `accounts-browser` y `online-browser` **OK**.
- **CI remoto del PR #42** (run [46225182161](https://github.com/medinacaj/digi-condominio/actions/runs/46225182161), SHA `37287d1`): `verify`, `container-pilot` (Docker + TLS + persistencia) y `browser-e2e` **success**; `windows-local` **failure** por **1 prueba de 139** (`tests/secure-backup.test.js`, «publica respaldo completo…», `EPERM` al borrar su directorio temporal).
- **Causa y corrección:** esa prueba llegó a `main` con #38 (que solo ejecuta CI Linux) sin el helper `sqliteTempCleanup` que #24 creó para Windows (issue #25). Ninguna rama lo detectaba por separado: solo aparece al integrarlas. Corregida en `c6f4f91`. **Re-ejecución de `windows-local` pendiente: no se declara verde hasta verlo en el PR.**
- El merge sirve para verificar la integración; **no** autoriza ni sustituye revisar los 7 PR uno a uno.

### 4. Cambio de esta sesión (commit `f4ae0f7`; implementado y probado localmente, no integrado)

- **Defecto de seguridad corregido:** `changeAccountMember` permitía a un administrador de cuenta inscribir por UUID a cualquier usuario existente (incluso de otro cliente), sin invitación, y ver su correo y nombre; además distinguía UUID existente de inexistente. Ahora solo cambia o revoca miembros existentes con un 404 único; el alta de confianza es `enrollAccountMember` (solo `Store`, no HTTP).
- **Matriz de aislamiento entre clientes** (`tests/tenant-isolation-matrix.test.js`, 9 casos) validada por mutación: ver [docs/AISLAMIENTO_CLIENTES.md](docs/AISLAMIENTO_CLIENTES.md), incluido un mutante equivalente (`reverseEntry`) que depende de una defensa en profundidad.
- Aplica **sobre la cima del stack** (la matriz usa módulos de #32–#37), no sobre #24 aislado.

### 5. Bloqueos y decisiones que corresponden al propietario

1. **Autorizar la integración del stack** (orden #24 → #32 → … → #37) o indicar otra estrategia. El PR #42 ya da CI de Windows y contenedor sobre el conjunto; no debe fusionarse con `windows-local` en rojo.
2. **Protección de `main` (#8):** `protected:false`; la integración disponible no tiene permiso de administración para reglas. Acción del propietario en Settings.
3. **Pagos reales (`docs/PAGOS_REALES.md`):** pasarela, país, moneda y precios sin definir. Sin eso no se implementan cobros.
4. **Jurisdicción, privacidad y marca (#2, #3):** sin decidir. `docs/REQUISITOS_SAAS.md` y el issue #23 se titulan «URBIORA», mientras el repositorio, el código y el issue #28 usan «DigiCondominio»; no se verificó si es un nombre anterior o un producto distinto y la marca sigue sin aprobarse.
5. **Hosting y correo del piloto HTTPS:** sin proveedor ni correo real; solo verificado con correo sintético y TLS local de prueba.

### 6. Siguiente acción concreta

1. Confirmar en #42 que `windows-local` pasa tras `c6f4f91`. Si se integra el stack PR a PR en lugar de #42, aplicar también `f4ae0f7` y `c6f4f91` (la corrección de Windows solo es necesaria si #38 y #24 conviven).
2. Siguiente brecha técnica del criterio SaaS: MFA y política de contraseñas/sesiones (#13), adjuntos privados (#15), accesibilidad y regresión visual (#12), y comprobar con una prueba explícita que restaurar un respaldo conserva el aislamiento de cuentas (esquema v4 del stack; hoy hay pruebas de respaldo, pero no se verificó ese cruce).
3. Cerrar #25 solo cuando #24 esté integrado (su corrección de CI Windows vive allí); #39 sigue abierto: la matriz cubre solo su P1 de aislamiento.

**No** declarar software de producción, cumplimiento jurídico ni pruebas no ejecutadas.

---

---

## Histórico: nota local del 9-11-2026 (superada)

> Esta nota se escribió antes de que el trabajo se publicara. Sus afirmaciones «sin commit/push ni ejecución remota de CI» y «62 pruebas» **ya no son vigentes**: el trabajo está en los PR #24 y #32–#37 con CI remoto (ver tabla de arriba).

El usuario aprobó atender condominios independientes y empresas administradoras en una sola aplicación.
La implementación local añade cuentas de cliente, pertenencia obligatoria de condominios,
roles de cuenta y asignaciones operacionales explícitas, auditoría y migración controlada v3→v4.
La interfaz incorpora selector de cuenta y Gestión de cuenta.
Ver [docs/SAAS_BASE.md](docs/SAAS_BASE.md).

El servidor sigue limitado a loopback en modo local. Hosting, HTTPS, recuperación/invitaciones, planes,
archivos privados y operación productiva siguen pendientes. El paquete Windows es opcional
para pruebas y no es la modalidad principal acordada del producto.

La siguiente sección conserva el corte histórico del 25-10-2026; sus SHAs, versiones y resultados
no deben interpretarse como el estado actual.

---

# Estado actual — Digi-Condominio v0.7.0

**Corte verificado:** 25-10-2026 · [Repositorio privado](https://github.com/medinacaj/app-web-digi-condominio)

## Integraciones verificadas

| Versión/fase | Pull request | Resultado |
|---|---|---|
| Auditoría y contexto | [#1](https://github.com/medinacaj/app-web-digi-condominio/pull/1) | Fusionado |
| Prototipo de interfaz | [#9](https://github.com/medinacaj/app-web-digi-condominio/pull/9) | Fusionado |
| MVP local | [#10](https://github.com/medinacaj/app-web-digi-condominio/pull/10) | Fusionado |
| Atomicidad y seguridad | [#11](https://github.com/medinacaj/app-web-digi-condominio/pull/11) | Fusionado |
| Incidencias y E2E directo | [#17](https://github.com/medinacaj/app-web-digi-condominio/pull/17) | Fusionado |
| Propietarios desde web | [#19](https://github.com/medinacaj/app-web-digi-condominio/pull/19) | Fusionado |
| Respaldo cifrado/esquema | [#21](https://github.com/medinacaj/app-web-digi-condominio/pull/21) | Fusionado |

- **HEAD de `main` verificado:** `5e81640f1a570d1ecb957de8c871adbda9a77480`, commit de integración de v0.7.0.
- **CI de `main`:** run [40231797604](https://github.com/medinacaj/app-web-digi-condominio/actions/runs/40231797604), jobs Node y Playwright **completed/success**.
- **40/40 tests Node** y recorrido E2E web directo desde GitHub Actions. Chromium local en este entorno precisó puente de red, limitación registrada.
- **Inventario**: 55 archivos de código, pruebas, workflows y documentación. `package.json` versión **0.7.0**.
- **Privacidad**: repositorio `private`. `main` `protected:false`; revisión de accesos y branch protection pendiente (issue #8).
- **Despliegue**: ninguno realizado. Node `127.0.0.1`, SQLite experimental, no datos reales.

## Funciones disponibles

Panel web responsive; login; comunidades/roles; unidades y asignación de propietarios; cuotas y cargos; pagos manuales; reversos e historial; gastos/proveedores; avisos; fichas documentales; CSV; incidencias; backups cifrados/restauración y control del esquema local. La autorización efectiva está en el servidor, no en botones de UI.

## Funciones pendientes o que requieren autorización/decisiones

**Producto/legal:** país objetivo, marca definitiva, obligaciones de copropiedad/privacidad, permisos de comité, contratos, tratamiento de datos y reglas monetarias.

**Tecnología:** arquitectura productiva estable, migraciones reales posteriores, servicio con HTTPS y cookies seguras, invitaciones/MFA/recuperación, adjuntos privados, notificaciones, conciliación, pagos autorizados, backup operacional, observabilidad, rate limits, pruebas de carga, seguridad independiente y revisión de accesibilidad.

**Seguimiento abierto:** #2, #3, #4, #5, #6 (lint/typecheck aún pendiente), #8, #12 (a11y y regresión visual), #13, #14 y #15. Cerrar #16, #18 y #20 únicamente con su evidencia de integración.

## Siguiente acción

1. Revisar issues de producto, país, privacidad y arquitectura para definir una versión operable con criterios de aceptación.
2. Mejorar identidad, recuperación, MFA, políticas de permisos y carga segura de documentos con tests negativos.
3. Acordar proveedor y estrategia de continuidad antes de despliegues y datos reales.
4. Actualizar este documento al fusionar cada cambio, con SHA, CI real y bloqueos.

**No** declarar software de producción, cumplimiento jurídico o pruebas realizadas sin evidencia.
