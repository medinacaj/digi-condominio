# Decisiones y cambios

## 2026-10-25 — auditoría del repositorio (verificado)

- Existe `medinacaj/app-web-digi-condominio`, privado, rama `main`, un commit inicial, README de 25 bytes.
- No hay aplicación ni pruebas ni issues ni PRs previos.
- La rama `main` aparece sin protección.
- La consulta de rulesets devolvió 403 con aviso de plan de GitHub; **no se cambió la visibilidad**.
- Implicación: empezar con planificación y seguridad, sin afirmar capacidad funcional.

## 2026-10-25 — paquete documental (propuesto, no integrado)

- Crear documentación portable, auditoría, backlog, política de seguridad y manifiesto.
- Objetivo: que otro asistente o desarrollador pueda continuar desde GitHub sin depender del chat.
- Estado: rama/PR para revisión. Esta entrada **no acredita** integración, tests o publicación.

## Decisiones vigentes y restricciones

- **Repositorios privados y protección intelectual:** preferencia del propietario; no hacer público ni añadir terceros sin autorización.
- **Marca comercial:** no seleccionada; nombres candidatos se mantienen como «Posible», no como marca aprobada.
- **MVP, país y stack:** no aprobados; toda especificación del contexto es hipótesis hasta decisión expresa.
- **Método recomendado:** issues y PRs, con trazabilidad, pruebas y revisión antes de fusionar.
- **No hacer:** simular avances, cerrar tareas sin evidencia, exponer secretos o modificar visibilidad silenciosamente.

## Registro para decisiones futuras

Formato: fecha | identificador | propuesta o decisión | fuente | motivos | alternativas | impacto | issue/PR | validación.

## 2026-10-25 — seguimiento creado en GitHub (verificado)

- PR de documentación **#1** creado en estado borrador y no fusionado con `main`.
- Se crearon siete issues abiertos **#2–#8**: jurisdicción, privacidad, MVP, arquitectura, infraestructura y CI, integridad financiera, y protección de accesos.
- La rama contiene 12 archivos documentales; el manifiesto JSON fue leído y parseado correctamente. No se realizaron tests funcionales ni despliegues.
- Próxima acción: revisar documentos del PR, acordar qué propuestas se aprueban y trabajar issues por prioridad.

## 2026-10-25 — Prototipo web inicial, PR #9 (implementado en rama, no fusionado)

- Se inició interfaz navegable usando HTML, CSS y módulos JavaScript sin dependencias. **Decisión técnica reversible** para validación UX; backend y stack productivo no elegidos.
- Incluye menú responsive, filtro por comunidad, búsqueda, panel de indicadores de ejemplo, pagos y documentos ilustrativos y creación volátil de comunicados.
- Se añadieron pruebas `node --test`, pipeline de GitHub Actions de comprobación y documentación de limitaciones. Resultado local: 7/7 tests; archivos principales servidos HTTP 200.
- Las cifras y comunidades son sintéticas. Prohibido usar datos reales o anunciar esta versión como sistema productivo.
- PR #9 apunta a rama del PR #1; no se cambió `main`, visibilidad ni despliegues.

## 2026-10-25 — corrección responsive y comprobación visual

- El prototipo inicial generaba ancho adicional en vista móvil por columnas `1fr` con ancho mínimo implícito. Corregido usando `minmax(0,1fr)` en rejillas de dashboard y configuración.
- Captura offline con Chromium verificó anchura del documento igual al viewport a 360, 390, 768 y 1440 px; prueba de búsqueda, navegación y creación de comunicado sin errores JS.
- La navegación real mediante servidor HTTP en Chromium estuvo bloqueada por política del entorno; no se declara prueba end-to-end HTTP en navegador.

## 2026-10-25 — MVP local en PR #10 (implementación en rama)

- Se eligió **transitoriamente** Node.js 22 + SQLite integrado para backend local, sin dependencias externas. La API `node:sqlite` está marcada experimental; stack productivo **no aprobado**.
- Autenticación, roles y restricción por comunidad y unidad implementados del lado del servidor. Los datos de producción siguen prohibidos.
- Se implementaron altas auditables de unidades, cuotas, pagos manuales, comunicados y metadatos documentales; no hay eliminación, edición destructiva, conciliación ni pagos online.
- Se corrigió error de cantidad de parámetros en INSERT de pagos detectado en primera corrida de tests (15/16 → 16/16) y se añadió persistencia con reinicio (17/17).
- Chromium visual offline con API simulada validó interfaz y flujo básico; HTTP navegador está bloqueado por el entorno.
- PR #10 depende del PR #9 y conserva el repositorio privado; no se publica ni fusiona sin revisar.

## 2026-10-25 — Más avances funcionales en PR #10

- Implementados proveedores/gastos, CSV UTF-8 protegido de inyección de fórmulas, respaldo online SQLite con validación, importación CSV de unidades con previsualización y rollback, y aprovisionamiento de usuarios por CLI con rol por comunidad.
- Se mantuvo la restricción a acceso local `127.0.0.1`, sin servicios externos, permisos reales, ni publicación. El sistema continúa como MVP experimental, no liberación productiva.
- Al 25-10-2026 `npm run check` pasó **23 de 23 tests**. No se certifica seguridad con ello.
- El PR #10 es dependiente del #9 y del #1. Las decisiones de país, cumplimiento legal, credenciales productivas, infraestructura y marca permanecen pendientes.

## 2026-10-25 — Anulación auditada de movimientos (v0.4.0)

- Se evita corregir importes eliminando registros: las anulaciones son entradas independientes por tipo y movimiento, únicas por comunidad, con motivo y usuario responsable.
- Saldos y totales consideran solo movimientos activos. La visibilidad del motivo está restringida a administradores, aunque propietarios ven estado de anulación.
- 24/24 pruebas locales correctas y CI del código v0.4.0 confirmado verde. Función implementada en PR #10, no necesariamente integrada a `main` hasta merge.

## 2026-10-25 — Integración confirmada y seguridad v0.4.1

- Fusionados PR #1 (contexto), #9 (UI) y #10 (MVP local) con commits de merge respectivamente `2d8c1430`, `5b1e54ec` y `547e4b19`.
- Verificado CI de `main` v0.4.0: run **40227481519**, **success**.
- Auditoría posterior detectó regresión en `.gitignore`: se habían perdido patrones para archivos `.env`, certificados, directorios privados. Se restauraron y añadieron pruebas de regresión; no se encontraron tales archivos en el inventario del repositorio.
- Se vinculan altas financieras, documentales y reversos con el evento de auditoría usando `SAVEPOINT` SQLite para permitir importaciones por lotes y rollback completo; nueva prueba simula fallos de auditoría y confirma ausencia de datos huérfanos.
- Corrección v0.4.1 comprobada localmente: **29/29 tests**. No asumir integración hasta comprobar último PR/CI.
- Proyecto sigue privado, sin despliegue ni datos reales; país, marca, regulación y arquitectura productiva no aprobados.

## 2026-10-25 — Incidencias y pruebas de la app web, versión candidata 0.5.0

- Se implementó módulo de tickets residenciales dentro del mismo repositorio, en lugar de crear otra aplicación desconectada. Se conserva aislamiento y auditoría por comunidad.
- Las incidencias de unidad son visibles al propietario autorizado; comité accede al seguimiento sin permisos de cambio de estado; administrador registra cambios con explicación.
- Se añadieron 3 pruebas Node (32 total) y prueba de navegador con datos sintéticos. El recorrido local usa puente hacia la API real por bloqueo de HTTP desde Chromium; GitHub CI probará HTTP directo.
- Se corrigió fallo del job E2E inicial provocado por runner Ubuntu 26.04 no soportado: se fijó Ubuntu 24.04 en PR #17. No confundir fallo de entorno con aprobación del test remoto.
- La versión 0.5.0 es propuesta hasta integración del PR. No cambia privacidad ni ejecuta despliegues.

## 2026-10-25 — Asignación web de propietarios, v0.6.0 candidata

- Se implementó `GET /members` exclusivamente administrativo y `PATCH /units/:id/owner`, validando pertenencia a la misma comunidad y rol `owner`.
- Se almacena historia de cambios anterior/nuevo/actor/unidad con atomicidad de auditoría. Cambiar la asignación modifica acceso del propietario desde la siguiente consulta, sin modificar cargos y pagos históricos.
- La nueva sesión ya no conserva sección, comunidad o filtros de la cuenta anterior; se detectó en el E2E de cambio de usuario.
- 35 pruebas Node locales y E2E web con backend real por puente; CI previo del PR #19 pasó. No validar identidad/propiedad documental ni utilizar datos de residentes reales.

## 2026-10-25 — Respaldo cifrado y esquema versionado (PR #21, candidato v0.7.0)

- Se desarrolló comando de cifrado local AES-256-GCM de snapshots SQLite, derivación scrypt con passphrase proporcionada por entorno y restauración a archivo **nuevo** verificado por SQLite. No se sobrescriben bases existentes.
- Se incorpora `user_version=3` mediante inicialización DDL transaccional y rechazo de bases de versiones futuras. No es un motor de migraciones generales.
- El respaldo en memoria limita SQLite a 100 MB. Temporales privados siguen pudiendo conservar rastros físicos; no sustituye backups operacionales ni custodia de claves.
- Se añadieron pruebas de CLI, corrupción, contraseña incorrecta, persistencia y versiones: **40/40 locales**. Propuesta en PR #21, CI remoto/merge aún por confirmar.
- Se confirmó integración previa v0.6.0 en `main` (PR #19) con CI success. Sin cambios de visibilidad ni despliegue.

## 2026-10-25 — Integración oficial v0.7.0

- PR #17 de incidencias, #19 de asignación web de propietarios y #21 de cifrado/restauración/versionado fueron **fusionados** y tienen tests y CI trazables.
- `main` alcanzó `5e81640f1a570d1ecb957de8c871adbda9a77480` y run de GitHub Actions `40231797604` (**success**). 40 tests Node y navegador E2E directo exitosos.
- Se mantuvo la visibilidad privada. No se han desplegado servicios ni cambiado accesos.
- Seguridad productiva, país, marca, normativas, identidad y despliegue siguen **pendientes**, no aprobados.

## 2026-11-29 — Reanudación en nueva sesión: estado real, integración verificada y corrección de aislamiento

**Recuperación de contexto (verificado).** `main` = `6d0578c` (v0.7.0 + #30 + #38 + #40; CI success run 43688207906; 44/44 locales). Existen 7 PR apilados sin fusionar (#24 borrador y #32–#37), todos con CI remoto en verde en su SHA; #41 (README) abierto y limpio. Los archivos `AGENTS.md`, `docs/MEMORIA_OPERATIVA.md` y `docs/DECISIONES.md` pedidos por el protocolo de reanudación no existían: la memoria operativa de este repositorio es `ESTADO_ACTUAL.md` y las decisiones son este archivo; se creó `AGENTS.md` como mapa para futuras reanudaciones sin duplicar contenido.

| Fecha | Decisión | Motivo | Alternativas | Impacto | Validación |
|---|---|---|---|---|---|
| 2026-11-29 | `changeAccountMember` solo cambia o revoca miembros **existentes**; devuelve un único 404 para UUID inexistente o de otro cliente | Permitía inscribir por UUID a usuarios de otro cliente sin su aceptación, ver su correo/nombre y distinguir si el UUID existía (oráculo). El contrato documentado en `docs/SAAS_BASE.md` y el uso de la web ya eran «miembros existentes» | Un parámetro `{enroll}` en el mismo método (descartado: una bandera en un método de seguridad es fácil de exponer por error) | Cambio de contrato interno; la web no cambia. Fixtures migrados a `enrollAccountMember` | 3 pruebas fallan sin la corrección y pasan con ella; `f4ae0f7` |
| 2026-11-29 | `enrollAccountMember` existe solo en el `Store` (aprovisionamiento y pruebas), no se enruta por HTTP | El ingreso real exige invitación aceptada por la propia persona (`identity.acceptInvitation`) | Eliminar el alta directa (rompe fixtures y futuros scripts de aprovisionamiento) | Cualquier ruta HTTP futura que lo invoque requiere revisión de seguridad | Prueba de roles y 404/403/400 en `tenant-isolation-matrix` |
| 2026-11-29 | La matriz de aislamiento entre dos clientes forma parte de `npm test` y se valida por mutación | Criterio de aceptación SaaS n.º 1 (`REQUISITOS_SAAS.md`) y P1 del issue #39 | Pruebas dispersas por funcionalidad (ya existían, sin matriz) | +9 pruebas; ver `docs/AISLAMIENTO_CLIENTES.md` | 7 de 8 mutaciones detectadas; la restante es un mutante equivalente (`reverseEntry`) y se documenta como dependencia de defensa en profundidad |
| 2026-11-29 | **No** fusionar el stack ni retargetear PR sin autorización; el merge en la rama candidata es solo verificación | #24 declara «No fusionar como entrega productiva»; `main` no tiene protección (#8); integrar 7 PR es una decisión del propietario | Fusionar en cadena por iniciativa propia | La rama `claude/digi-condominio-resume-c043r1` incluye el stack por transparencia; para integrar por PR, aplicar `f4ae0f7` sobre la cima del stack | Merge sin conflictos textuales; 139 pruebas (138 OK, 1 omitida de Windows); 4 recorridos Playwright OK |

**Hallazgos sin acción propia.**
- Aunque Git fusionó sin conflictos, el `ESTADO_ACTUAL.md` y el `README.md` del stack describían un estado ya superado (sin push/CI, «privado», 62 pruebas). Se reescribió la sección vigente y se conservó el histórico marcado como superado.
- Naming: `docs/REQUISITOS_SAAS.md` e issue #23 hablan de «URBIORA»; el repositorio, el código y el issue #28 usan «DigiCondominio». Se trató el requisito SaaS como del propietario por estar versionado y tener issue en este repositorio. **No se verificó** si URBIORA es un nombre anterior o un producto distinto; la marca sigue sin aprobarse (CONTEXTO_MAESTRO).
- `reverseEntry` **sí** filtra por comunidad. Al eliminar ese filtro como mutación de prueba, el comportamiento observable no cambió porque `queueUnitNotification` rechaza la unidad ajena y el `SAVEPOINT` revierte. Sin fuga hoy; el punto ciego es que la matriz no detectaría una eliminación accidental del filtro primario mientras la notificación lo siga neutralizando, y una refactorización posterior de la notificación abriría el IDOR.

**Probado vs. pendiente.** Implementado y probado localmente: corrección y matriz. **No** probado: Windows, contenedor Docker/TLS, CI remoto sobre la rama candidata (no se abrió PR). **No** integrado en `main`. **No** desplegado.

**Siguiente acción concreta:** autorización del propietario para abrir PR y obtener CI completo sobre el conjunto; después MFA/sesiones (#13), adjuntos privados (#15), accesibilidad (#12).

### 2026-11-29 (continuación) — PR #42 y primer CI remoto del conjunto

- El PR [#42](https://github.com/medinacaj/digi-condominio/pull/42) se creó desde la interfaz; su cuerpo autogenerado contenía imprecisiones (denegaciones «403» cuando son 403 o 404, tres métodos que no existen en `Store`, una tabla con nombre errado, y ninguna advertencia de que incluye los 93 commits del stack ni de que #24 dice «no fusionar como entrega productiva»). Se reescribió con lo verificado.
- Run 46225182161 sobre `37287d1`: `verify`, `container-pilot` y `browser-e2e` success; `windows-local` failure. **Fallo de integración real**: la prueba de publicación atómica de #38 no cierra SQLite antes de borrar su directorio (patrón del issue #25). Corregida en `c6f4f91` con `sqliteTempCleanup`.
- Valor del hallazgo: el CI de `main` no ejecuta Windows y el CI del stack no tenía la prueba de #38; solo el conjunto expuso el conflicto semántico (Git no reportó ninguno). Conclusión: integrar con CI completo antes de fusionar, no PR a PR con jobs distintos.
- **Probado ahora:** contenedor Docker/TLS y navegador sobre el conjunto (CI remoto). **Pendiente:** `windows-local` tras `c6f4f91`.

## 2026-11-29 — autorización e integración de #42

El propietario autoriza explícitamente la integración acumulativa del PR #42, condicionada a pruebas y autorizaciones aplicables, y aclara que el producto se identifica como Digi Condominio; una denominación histórica no constituye un proyecto independiente. Esta instrucción resuelve la espera de autorización del 29-11 anterior. GitHub confirmó merge `2a25396843ebb3d7cba901965717699f62f044ce`, CI del candidato 46225357716 (4/4 jobs success). Se conservan datos sintéticos, rama de demo y límites no productivos; no se modifica ni despliega infraestructura. #43: registro de actualizaciones y cierre documental. No cerrar tareas por mera integración.

## 2026-12-04 — Teclado y recursos de la demo sintética (#39 / #12)

| ID | Requisito | Estado inicial | Componente | Acción | Evidencia | Estado final | Riesgo residual |
|---|---|---|---|---|---|---|---|
| DC-39-UI-01 | Teclado móvil y diálogos | El primer Tab de la demo entraba al menú oculto; al cerrar un diálogo se intentaba enfocar el nodo anterior | `src/main.js`, `src/ui.js`, `src/styles.css` | Ocultar al foco cuando está cerrado; fondo inactivo, retorno de foco y ciclo de Tab al abrir | Reproducción en 320 y Chromium HTTP aprobado en 320/390/768/1440 | Verificado en artefacto local | No se probó lector físico |
| DC-39-UI-02 | Compatibilidad de demo por subruta | Generador no incluía la marca; Chromium registró 404 | `scripts/build-demo.py` | Copiar SVG ya versionado, sin dependencias externas | Artefacto servido por HTTP bajo `/demo/`; SVG cargado en los 4 anchos | Verificado en artefacto local | GitHub Pages sigue sin cambios |


## 2026-12-04 — Búsqueda estable en el prototipo (#39)

- Se actualizan los registros y su contador juntos, dejando el campo, la selección, el menú y el filtro de comunidad en su lugar. La región `status` permanece montada y cambia solo si varía el conteo; se espera a `compositionend` para texto en composición.
- Alternativa descartada: repintar y restaurar manualmente el foco, porque se destruye el nodo que mantiene selección y composición. No se cambian los criterios de búsqueda, datos, ni modo conectado.
- Regresión reproducible desde la raíz: `python3 tests/demo-search-browser.py` (Chromium en PATH, o `DIGI_BROWSER_EXECUTABLE`). Chromium en cuatro anchos y `npm run check` aprobados localmente. Falta comprobar lector físico; sin integración ni despliegue.

## 2026-12-05 — Búsqueda con composición en el piloto conectado (#39 / #12)

- El buscador conectado descartaba resultados con texto aún provisional. Se conserva el campo y se difiere el filtrado hasta confirmar la composición; también se normalizan mayúsculas, marcas y espacios, sin confundir «ñ» con «n». En Unidades el mensaje diferencia buscar sin coincidencias de no tener unidades visibles.
- Reproducción con una unidad sintética y API Node/SQLite local. El E2E regresivo verifica composición, foco, cero y coincidencia parcial con y sin acentos a 390 y 1440 px. `npm run check`: 138 aprobadas, una omitida en este entorno. Sin cambios de roles, API, datos ni despliegue; siguiente paso CI y revisión.

## 2026-12-13 — Integración de los candidatos del 4 y 5 de diciembre

- **Decisión:** el propietario pidió dejar el proyecto con código limpio y aplicar lo recomendado. Se reúnen #49, #50, #45, #46, #47 y #48 en un solo PR con *merge commits* (conserva los SHAs, así GitHub marca cada PR como fusionado al integrar).
- **Motivo:** cada PR tenía CI 4/4 en verde por separado, pero tres chocaban entre sí (`src/styles.css` entre #45 y #46; `ESTADO_ACTUAL.md` y `DECISIONES_Y_CAMBIOS.md` en #45, #46 y #48). Fusionarlos uno a uno obligaba a reabrir conflictos tras cada fusión, y el CI no había corrido sobre el conjunto (la lección de #42).
- **Alternativa descartada:** fusionar en cadena sin CI del conjunto.
- **Cambios propios:** resolución de conflictos (unión de adiciones); `tests/demo-search-browser.py` añadido al job `browser-e2e`, ya que ningún job lo ejecutaba; `ESTADO_ACTUAL.md` reescrito con el estado del 13-12 (el del 29-11 queda como histórico). Issue #25 cerrado con evidencia. #49 y #50 no tenían entrada aquí: el resumen está en la sección 2 de `ESTADO_ACTUAL.md`.
- **Validación local:** `npm run check` 142 pruebas (141 OK, 0 fallos, 1 omitida de Windows); 6 recorridos Playwright OK. `windows-local` y `container-pilot`: pendientes del CI del PR.
- **Recomendado, sin aplicar:** cerrar #44 (duplica la plantilla `.yml` de #43); revisar la vigencia de #41, #26 y #27.

## 2026-12-13 — Verificación en dos pasos y sesiones (#13)

- **Decisión:** el propietario aprobó empezar por MFA. Se implementa TOTP (RFC 6238) con `node:crypto`, con códigos de recuperación hasheados, login en dos pasos y una política opcional que exige MFA a administradores antes de cualquier escritura.
- **Alternativas descartadas:** una librería TOTP externa (el proyecto no tiene dependencias de ejecución y el algoritmo es corto y tiene vectores oficiales); WebAuthn como primer factor adicional (requiere más superficie de UI y de pruebas; queda para después); activar la política por defecto (cortaría a los administradores de un piloto existente sin aviso).
- **Impacto:** esquema SQLite v12 (solo tablas nuevas). `POST /api/login` puede responder `{mfaRequired, challenge}` en lugar de una sesión. Restaurar un respaldo v12 en una versión anterior queda bloqueado por #50.
- **Validación:** vectores RFC 6238 y pruebas de anti-repetición, límite de intentos, caducidad, recuperación de un solo uso, cierre de sesiones, política para administradores y rutas HTTP; recorrido de navegador completo. 150 pruebas (149 OK, 1 omitida de Windows).
- **Riesgo residual:** el secreto TOTP queda en claro en SQLite (ver `docs/VERIFICACION_DOS_PASOS.md`).
