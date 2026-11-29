# Aislamiento entre clientes — matriz de pruebas

Prueba: [`tests/tenant-isolation-matrix.test.js`](../tests/tenant-isolation-matrix.test.js) (9 casos, parte de `npm test`).
Responde al criterio de aceptación SaaS n.º 1 de [REQUISITOS_SAAS.md](REQUISITOS_SAAS.md) y al P1 de aislamiento del issue #39.

> **Alcance.** Es evidencia automatizada sobre la API HTTP y el `Store` con datos sintéticos. **No** es una auditoría
> independiente ni una prueba de penetración, y no sustituye la revisión de seguridad/legal exigida antes de datos reales.

## Qué se prueba

Tres clientes sintéticos (A, B y un cliente de control C), cada uno con cuenta, comunidad, administrador, dos propietarios
y un comité, y datos con marcadores únicos (`MARKA…`, `MARKB…`) en unidades, cuotas, pagos, avisos, documentos, proveedores,
gastos, incidencias, directorio, avisos privados y pagos informados.

| Caso | Qué demuestra |
|---|---|
| Control positivo (cliente C) | Las rutas y cargas útiles son reales: con permiso legítimo todas responden 2xx. Evita que un 404 por error de ruta pase por «denegado». |
| B contra A | Admin, propietarios y comité de B ejecutan **todas** las rutas contra A en cuatro formas: comunidad ajena, hijos ajenos bajo comunidad propia (IDOR), identificadores ajenos en el cuerpo y rutas de cuenta. Siempre 403/404, sin marcadores de A en la respuesta. |
| Sentido inverso | Idem de A contra B. |
| Anónimo | Toda ruta de datos responde 401. |
| Propietario contra propietario | Mismo cliente: el propietario de la unidad 102 no lee ni modifica nada de la 101. |
| Escaneo de lecturas legítimas | Ninguna respuesta de ningún rol contiene marcadores ni correos del otro cliente. |
| Identificadores hostiles | Traversal, SQL, UUID nulo, longitudes y bytes nulos: siempre 4xx. |
| Revocación | Quien sale de la cuenta o de la comunidad pierde todo acceso aunque conserve la sesión. |
| Inscripción por UUID | Un administrador no puede inscribir a usuarios de otro cliente ni distinguir si un UUID existe. |

**Sin efectos secundarios:** cada batería calcula un digest SHA-256 de todas las filas de todas las tablas antes y después;
una denegación que escriba algo cambia el digest y falla la prueba.

## Validación por mutación

Para comprobar que la matriz detecta fallos reales se inyectó cada defecto en `server/store.js`, se ejecutó la prueba y se restauró.

| Defecto inyectado | ¿Detectado? |
|---|---|
| `incidentAccessible` sin filtro de comunidad | Sí |
| `assignUnitOwner` sin filtro de comunidad | Sí |
| `overview` sin restricción de unidad para propietarios | Sí |
| `paymentReportsFor` sin filtro de remitente | Sí |
| `incidentsFor` sin filtro de propietario | Sí |
| `member()` ignora la membresía de cuenta | **No al principio** → se añadió el caso de revocación; ahora sí |
| `changeAccountMember` vuelve a inscribir por UUID | Sí (3 pruebas fallan) |
| `reverseEntry` sin filtro de comunidad | No, y es correcto: ver abajo |

**Mutante equivalente (`reverseEntry`).** El código actual **sí** filtra por comunidad. Al quitar ese filtro como mutación,
`queueUnitNotification` rechaza igualmente la unidad ajena con 404 y el `SAVEPOINT` revierte todo: el comportamiento observable no
cambia y no hay fuga. Consecuencia: la matriz no detectaría una eliminación accidental de ese filtro mientras la notificación
siga neutralizándola, y refactorizar la notificación sin ese filtro abriría el IDOR. No hay vulnerabilidad actual; es un punto ciego
de la prueba que conviene cubrir con una prueba directa de `reverseEntry` que no pase por la notificación.

## Defecto encontrado y corregido

`changeAccountMember` inscribía (upsert) a cualquier usuario existente por UUID, sin invitación ni aceptación, y permitía ver su
correo y nombre en `accountOverview`. Corregido en el commit `f4ae0f7`: solo cambia o revoca miembros existentes, con una única
respuesta 404 para UUID inexistente o ajeno; el alta de confianza es `enrollAccountMember`, solo en el `Store`.

## Límites conocidos

- Aislamiento por consultas con `community_id` y comprobación de membresía en la aplicación; **no** hay *row-level security* en base
  de datos (SQLite). El requisito de SaaS duradero (REQUISITOS_SAAS §4) deberá revaluarlo al migrar de motor.
- Sin MFA; sin prueba de carga ni de concurrencia; sin pruebas con proveedor de correo o pagos reales.
- No se ejecutó en Windows ni en el contenedor del piloto (ver `ESTADO_ACTUAL.md`).

## Ejecutar

```bash
node --test tests/tenant-isolation-matrix.test.js
```
