# Verificación en dos pasos (MFA) y sesiones

Estado: implementado y probado localmente (13-12-2026). Parte del issue #13. No es una certificación de seguridad.

## Qué hace

- **TOTP (RFC 6238):** códigos de 6 dígitos cada 30 s, compatibles con Google Authenticator, Microsoft Authenticator, Aegis y similares. Implementado con `node:crypto` (`server/mfa.js`), sin dependencias nuevas.
- **Activación desde «Seguridad»:** pide la contraseña actual, muestra la clave para ingresarla a mano (y un enlace `otpauth://`) y solo activa MFA cuando el usuario escribe un código válido.
- **10 códigos de recuperación de un solo uso**, que se muestran una sola vez. En la base solo se guarda su hash SHA-256 con prefijo de dominio. Se pueden regenerar con contraseña más segundo factor.
- **Inicio de sesión en dos pasos:** con MFA activa, la contraseña correcta no crea una sesión. Entrega un desafío de un solo uso, válido 5 minutos y limitado a 5 intentos. Un inicio de sesión nuevo reemplaza el desafío anterior. El límite de 8 intentos de contraseña por identidad sigue aplicando.
- **Anti-repetición:** se guarda el último paso TOTP aceptado, así que un código interceptado no se puede reutilizar. Se tolera ±1 paso de desfase de reloj.
- **Sesiones:** al activar o desactivar MFA se cierran las demás sesiones del usuario. `POST /api/sessions/revoke-others` y el botón «Cerrar mis otras sesiones» las cierran a pedido. Cambiar o restablecer la contraseña ya cerraba todas las sesiones.
- **Política para administradores (`requireAdminMfa`, `DIGI_REQUIRE_ADMIN_MFA=1` en modo alojado):** un administrador de cuenta o de condominio sin MFA puede leer, pero toda escritura responde 403 hasta que la active. Los propietarios y el comité no quedan afectados. Está desactivada por defecto para no cortar pilotos existentes.
- **Auditoría** en `identity_audit_events`: `mfa.enabled`, `mfa.disabled`, `mfa.recovery_code_used`, `mfa.recovery_codes_regenerated`.

## Rutas

| Ruta | Requiere | Resultado |
|---|---|---|
| `POST /api/login` | correo y contraseña | sesión, o `{mfaRequired, challenge}` si hay MFA |
| `POST /api/login/mfa` | `challenge` y `code` (TOTP o recuperación) | sesión |
| `GET /api/session` | sesión | incluye `mfa: {enabled, enabledAt, pendingSetup, recoveryCodesRemaining, required}` |
| `POST /api/mfa/setup` | sesión y `password` | `{secret, otpauthUri}` (pendiente hasta activar) |
| `POST /api/mfa/enable` | sesión y `code` | `{recoveryCodes}` |
| `POST /api/mfa/disable` | sesión, `password` y `code` | `{ok}` |
| `POST /api/mfa/recovery-codes` | sesión, `password` y `code` | `{recoveryCodes}` nuevos |
| `POST /api/sessions/revoke-others` | sesión | `{revoked}` |

Esquema SQLite v12: tablas `user_mfa`, `mfa_recovery_codes` y `mfa_challenges`. Una base v11 se actualiza al abrirla con `Store`, porque solo se agregan tablas.

## Límites conocidos

- **El secreto TOTP se guarda en claro en SQLite**, porque el servidor necesita leerlo. Quien obtenga la base obtiene los secretos. Mitigación actual: la base no se publica y los respaldos van cifrados (`docs/RESPALDOS_CIFRADOS.md`). Pendiente: cifrar el secreto con una clave del entorno, gestionada fuera de la base.
- No hay código QR: la clave se escribe a mano o se abre el enlace `otpauth://` en el mismo dispositivo. Un QR requiere generar la imagen sin enviar el secreto a terceros.
- No hay WebAuthn/passkeys ni recuperación asistida por un administrador. Quien pierde el teléfono y los códigos necesita una intervención manual en la base.
- Las sesiones duran 8 h fijas, sin cierre por inactividad.
- Falta revisión de seguridad independiente (criterio de aceptación de #13).
