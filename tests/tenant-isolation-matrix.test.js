import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { Store } from '../server/store.js';
import { createApp } from '../server/app.js';

/**
 * Matriz de aislamiento entre clientes (criterio de aceptación SaaS #1, issue #39 P1).
 *
 * Dos clientes independientes (cuenta + comunidad) con datos sintéticos marcados.
 * Se ejecuta CADA ruta de la API contra recursos del otro cliente, de tres formas:
 *   1. comunidad ajena en la URL;
 *   2. comunidad propia en la URL pero identificadores hijos ajenos (IDOR clásico);
 *   3. identificadores ajenos dentro del cuerpo de la solicitud.
 * Además: propietario contra propietario dentro de la misma comunidad, rutas de
 * cuenta, búsqueda de marcadores ajenos en toda respuesta legítima y un digest SHA-256
 * de TODA la base de datos antes/después para probar que ninguna denegación escribe.
 * Un tercer cliente de control ejecuta las mismas rutas con permisos legítimos para
 * demostrar que las rutas y cargas son reales (no un 404 por error de ruta).
 */
const pwd = 'SyntheticIsolationMatrixPassword2026#';

function makeTenant(s, tag) {
  const label = tag.toLowerCase();
  const user = (role) => s.createUser(`${label}-${role}@example.test`, pwd, `${tag} ${role}`);
  const x = { tag, label, admin: user('admin'), owner1: user('owner1'), owner2: user('owner2'), committee: user('committee') };
  x.account = s.createAccount(x.admin, { name: `${tag} Administración`, kind: 'independent' }).id;
  x.c = s.createCommunity(`${tag} Comunidad`, '', x.account);
  for (const [id, role] of [[x.admin, 'admin'], [x.owner1, 'owner'], [x.owner2, 'owner'], [x.committee, 'committee']]) s.setMembership(id, x.c, role);
  x.u1 = s.addUnit(x.admin, x.c, { code: `${tag}-101`, kind: 'Departamento', ownerUserId: x.owner1 }).id;
  x.u2 = s.addUnit(x.admin, x.c, { code: `${tag}-102`, kind: 'Departamento', ownerUserId: x.owner2 }).id;
  const charge = (concept) => s.addCharge(x.admin, x.c, { unitId: x.u1, period: '2026-11', concept, amountMinor: 5000, dueOn: '2026-11-20' }).id;
  const payment = (reference) => s.addPayment(x.admin, x.c, { unitId: x.u1, reference, concept: `${tag} pago`, amountMinor: 5000 }).id;
  x.charge = charge(`${tag} cuota`);
  x.charge2 = charge(`${tag} cuota 2`);
  x.payment = payment(`${tag}-REF-1`);
  x.payment2 = payment(`${tag}-REF-2`);
  s.addAnnouncement(x.admin, x.c, { title: `${tag} aviso`, body: `${tag} cuerpo del aviso` });
  s.addDocument(x.admin, x.c, { title: `${tag} acta reservada`, category: 'Actas', scope: 'admin' });
  x.provider = s.addProvider(x.admin, x.c, { name: `${tag} Proveedor`, category: 'Servicios' }).id;
  s.addExpense(x.admin, x.c, { providerId: x.provider, period: '2026-11', concept: `${tag} gasto`, amountMinor: 900 });
  x.incident = s.addIncident(x.owner1, x.c, { unitId: x.u1, category: 'maintenance', title: `${tag} incidencia`, detail: `${tag} detalle de incidencia` }).id;
  x.person = s.addUnitPerson(x.admin, x.c, x.u1, { fullName: `${tag} Contacto`, relationship: 'resident', email: `${label}-contacto@example.test` }).id;
  s.sendUnitMessage(x.admin, x.c, x.u1, { title: `${tag} aviso privado`, body: `${tag} mensaje privado u1` });
  s.sendUnitMessage(x.admin, x.c, x.u2, { title: `${tag}-102 aviso privado`, body: `${tag}-102 mensaje privado u2` });
  x.notice = s.notificationsFor(x.owner1, x.c).find((n) => n.title === `${tag} aviso privado`).id;
  x.report = s.submitPaymentReport(x.owner1, x.c, { unitId: x.u1, reference: `${tag}-REPORT`, concept: `${tag} reporte`, amountMinor: 1500 }).id;
  return x;
}

/** SHA-256 de todas las filas de todas las tablas: cualquier escritura cambia el digest. */
function digest(store) {
  const hash = createHash('sha256');
  const tables = store.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);
  for (const name of tables) {
    hash.update(`#${name}\n`);
    let found;
    try { found = store.db.prepare(`SELECT * FROM "${name}" ORDER BY rowid`).all(); } catch { found = store.db.prepare(`SELECT * FROM "${name}"`).all(); }
    for (const row of found) hash.update(JSON.stringify(row) + '\n');
  }
  return hash.digest('hex');
}

/** Rutas con identificadores hijos de `x`, montadas bajo la comunidad `c` del llamante. */
function childRoutes(x, c) {
  const base = `/api/communities/${c}`;
  const unit = `${base}/units/${x.u1}`;
  return [
    { name: 'directorio GET', m: 'GET', p: `${unit}/directory` },
    { name: 'directorio POST', m: 'POST', p: `${unit}/directory`, b: { fullName: 'Intruso Sintético', relationship: 'authorized' } },
    { name: 'directorio PATCH', m: 'PATCH', p: `${unit}/directory/${x.person}`, b: { fullName: 'Renombrado por intruso' } },
    { name: 'directorio DELETE', m: 'DELETE', p: `${unit}/directory/${x.person}` },
    { name: 'aviso privado', m: 'POST', p: `${unit}/messages`, b: { title: 'Aviso intruso', body: 'Mensaje de prueba' } },
    { name: 'imputaciones GET', m: 'GET', p: `${unit}/allocations` },
    { name: 'imputaciones POST', m: 'POST', p: `${unit}/allocations`, b: { chargeId: x.charge2, paymentId: x.payment2, amountMinor: 100 } },
    { name: 'notificación leída', m: 'PATCH', p: `${base}/notifications/${x.notice}/read`, as: 'owner1' },
    { name: 'incidencia comentario', m: 'POST', p: `${base}/incidents/${x.incident}/comments`, b: { note: 'Comentario intruso' } },
    { name: 'incidencia estado', m: 'PATCH', p: `${base}/incidents/${x.incident}/status`, b: { status: 'closed', note: 'Cierre indebido por intruso' } },
    { name: 'decisión de pago informado', m: 'POST', p: `${base}/payment-reports/${x.report}/decision`, b: { action: 'review', note: 'Revisión indebida intruso' } },
    { name: 'reverso de cuota', m: 'POST', p: `${base}/charges/${x.charge}/reverse`, b: { reason: 'Reverso indebido por intruso' } },
    { name: 'reverso de pago', m: 'POST', p: `${base}/payments/${x.payment}/reverse`, b: { reason: 'Reverso indebido por intruso' } },
    // Debe ir al final: desasigna al propietario y cambiaría el resultado de las anteriores en el control.
    { name: 'cambio de propietario', m: 'PATCH', p: `${unit}/owner`, b: { ownerUserId: null } },
  ];
}

/** Rutas cuyo cuerpo referencia un hijo (unidad/proveedor) de `x` bajo la comunidad `c` del llamante. */
function bodyRefRoutes(x, c) {
  const base = `/api/communities/${c}`;
  return [
    { name: 'cuota con unidad ajena', m: 'POST', p: `${base}/charges`, b: { unitId: x.u1, period: '2026-11', concept: 'Cargo intruso', amountMinor: 1000 } },
    { name: 'pago con unidad ajena', m: 'POST', p: `${base}/payments`, b: { unitId: x.u1, reference: 'INTRUSO-1', concept: 'Pago intruso', amountMinor: 1000 } },
    { name: 'gasto con proveedor ajeno', m: 'POST', p: `${base}/expenses`, b: { providerId: x.provider, period: '2026-11', concept: 'Gasto intruso', amountMinor: 1000 } },
    { name: 'incidencia con unidad ajena', m: 'POST', p: `${base}/incidents`, b: { unitId: x.u1, category: 'other', title: 'Incidencia intrusa', detail: 'Detalle sintético' } },
    { name: 'pago informado con unidad ajena', m: 'POST', p: `${base}/payment-reports`, b: { unitId: x.u1, reference: 'INTRUSO-2', concept: 'Reporte intruso', amountMinor: 1000 }, as: 'owner1' },
  ];
}

/** Rutas que solo dependen de la comunidad (sin hijos). */
function communityRoutes(c) {
  const base = `/api/communities/${c}`;
  return [
    ...['overview', 'incidents', 'members', 'notifications', 'payment-reports', 'reminders/preview'].map((r) => ({ name: `GET ${r}`, m: 'GET', p: `${base}/${r}` })),
    ...['units', 'charges', 'payments', 'providers', 'expenses'].map((r) => ({ name: `CSV ${r}`, m: 'GET', p: `${base}/reports/${r}.csv` })),
    { name: 'consentimiento GET', m: 'GET', p: `${base}/communication-consent`, as: 'owner1' },
    { name: 'consentimiento PUT', m: 'PUT', p: `${base}/communication-consent`, b: { purpose: 'billing_updates', channel: 'email', enabled: true }, as: 'owner1' },
    { name: 'recordatorios prepare', m: 'POST', p: `${base}/reminders/prepare` },
    { name: 'alta de unidad', m: 'POST', p: `${base}/units`, b: { code: 'INTRUSA-1', kind: 'Casa' } },
    { name: 'alta de aviso', m: 'POST', p: `${base}/announcements`, b: { title: 'Aviso intruso', body: 'Mensaje de prueba' } },
    { name: 'alta de documento', m: 'POST', p: `${base}/documents`, b: { title: 'Documento intruso', category: 'Actas', scope: 'community' } },
    { name: 'alta de proveedor', m: 'POST', p: `${base}/providers`, b: { name: 'Proveedor intruso', category: 'Servicios' } },
    { name: 'alta de incidencia', m: 'POST', p: `${base}/incidents`, b: { category: 'other', title: 'Incidencia intrusa', detail: 'Detalle sintético' } },
  ];
}

/** Rutas de cuenta de `x`, tal como las vería quien conoce los identificadores. */
function accountRoutes(x, ids) {
  const a = `/api/accounts/${x.account}`;
  return [
    { name: 'cuenta GET', m: 'GET', p: a },
    { name: 'cuenta cotización', m: 'GET', p: `${a}/quote` },
    { name: 'cuenta suscripción', m: 'GET', p: `${a}/subscription` },
    { name: 'cuenta comunidades GET', m: 'GET', p: `${a}/communities` },
    { name: 'cuenta comunidades POST', m: 'POST', p: `${a}/communities`, b: { name: 'Comunidad intrusa' } },
    { name: 'cuenta invitación', m: 'POST', p: `${a}/invitations`, b: { email: 'intruso@example.test', role: 'admin' } },
    { name: 'cuenta revocar administrador', m: 'PATCH', p: `${a}/members/${x.admin}`, b: { role: null } },
    { name: 'cuenta promover propietario', m: 'PATCH', p: `${a}/members/${x.owner1}`, b: { role: 'account_admin' } },
    { name: 'comunidad promover propietario', m: 'PATCH', p: `${a}/communities/${x.c}/members/${x.owner1}`, b: { role: 'admin' } },
    { name: 'comunidad revocar administrador', m: 'PATCH', p: `${a}/communities/${x.c}/members/${x.admin}`, b: { role: null } },
    // Cuenta propia del atacante + comunidad/usuario ajenos.
    { name: 'cuenta propia, comunidad ajena', m: 'PATCH', p: `/api/accounts/${ids.account}/communities/${x.c}/members/${x.owner1}`, b: { role: 'admin' } },
    { name: 'cuenta propia, inscribir usuario ajeno por UUID', m: 'PATCH', p: `/api/accounts/${ids.account}/members/${x.owner1}`, b: { role: 'member' } },
    { name: 'cuenta propia, usuario ajeno en comunidad propia', m: 'PATCH', p: `/api/accounts/${ids.account}/communities/${ids.c}/members/${x.owner1}`, b: { role: 'admin' } },
  ];
}

async function harness(t) {
  const s = new Store();
  t.after(() => s.close());
  const A = makeTenant(s, 'MARKA');
  const B = makeTenant(s, 'MARKB');
  const C = makeTenant(s, 'MARKC'); // cliente de control: ejecuta las rutas con permisos legítimos
  const app = createApp(s);
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => new Promise((resolve) => app.close(resolve)));
  const host = `http://127.0.0.1:${app.address().port}`;
  const ask = async (route, token) => {
    const res = await fetch(host + route.p, {
      method: route.m,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(route.b ? { 'Content-Type': 'application/json' } : {}) },
      body: route.b ? JSON.stringify(route.b) : undefined,
    });
    return { status: res.status, text: await res.text() };
  };
  const login = async (email) => {
    const res = await fetch(`${host}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pwd }) });
    assert.equal(res.status, 200, `login ${email}`);
    return (await res.json()).token;
  };
  const tokens = {};
  for (const x of [A, B, C]) for (const role of ['admin', 'owner1', 'owner2', 'committee']) tokens[`${x.tag}:${role}`] = await login(`${x.label}-${role}@example.test`);
  const tok = (x, role) => tokens[`${x.tag}:${role}`];
  return { s, A, B, C, ask, tok };
}

const denied = (r, what) => {
  assert.ok([403, 404].includes(r.status), `${what}: se esperaba 403/404 y se obtuvo ${r.status}`);
};

test('control positivo: las mismas rutas y cargas funcionan para quien sí tiene permiso', async (t) => {
  const { C, ask, tok } = await harness(t);
  // childRoutes va al final: su último paso desasigna al propietario de la unidad.
  const routes = [...communityRoutes(C.c), ...bodyRefRoutes(C, C.c), ...childRoutes(C, C.c)];
  for (const route of routes) {
    const r = await ask(route, tok(C, route.as ?? 'admin'));
    assert.ok([200, 201].includes(r.status), `control ${route.name}: ${r.status} ${r.text.slice(0, 120)}`);
  }
  // Rutas de cuenta: lecturas del administrador de cuenta legítimo.
  for (const route of accountRoutes(C, { account: C.account, c: C.c }).filter((r) => r.m === 'GET')) {
    const r = await ask(route, tok(C, 'admin'));
    assert.equal(r.status, 200, `control ${route.name}: ${r.status} ${r.text.slice(0, 120)}`);
  }
});

test('administrador, propietario y comité del cliente B no pueden leer ni escribir nada del cliente A', async (t) => {
  const { s, A, B, ask, tok } = await harness(t);
  const before = digest(s);
  let probes = 0;
  const attacks = [
    ...communityRoutes(A.c),
    ...childRoutes(A, A.c), // comunidad ajena + hijos ajenos
    ...childRoutes(A, B.c), // comunidad propia + hijos ajenos (IDOR)
    ...bodyRefRoutes(A, B.c), // referencias ajenas en el cuerpo
    ...accountRoutes(A, B),
  ];
  for (const role of ['admin', 'owner1', 'owner2', 'committee']) {
    for (const route of attacks) {
      const r = await ask(route, tok(B, role));
      denied(r, `B:${role} ${route.m} ${route.name}`);
      assert.ok(!/MARKA/i.test(r.text), `B:${role} ${route.name} filtró datos de A`);
      probes++;
    }
  }
  assert.ok(probes >= 4 * 55, `se esperaban >=220 sondeos, hubo ${probes}`);
  assert.equal(digest(s), before, 'una denegación escribió en la base de datos');
});

test('el mismo ataque en sentido inverso (A contra B) también queda denegado', async (t) => {
  const { s, A, B, ask, tok } = await harness(t);
  const before = digest(s);
  const attacks = [...communityRoutes(B.c), ...childRoutes(B, B.c), ...childRoutes(B, A.c), ...bodyRefRoutes(B, A.c), ...accountRoutes(B, A)];
  for (const role of ['admin', 'owner1']) {
    for (const route of attacks) {
      const r = await ask(route, tok(A, role));
      denied(r, `A:${role} ${route.m} ${route.name}`);
      assert.ok(!/MARKB/i.test(r.text), `A:${role} ${route.name} filtró datos de B`);
    }
  }
  assert.equal(digest(s), before);
});

test('sin sesión, ninguna ruta de datos responde distinto de 401', async (t) => {
  const { s, A, ask } = await harness(t);
  const before = digest(s);
  for (const route of [...communityRoutes(A.c), ...childRoutes(A, A.c), ...bodyRefRoutes(A, A.c), ...accountRoutes(A, A)]) {
    assert.equal((await ask(route, null)).status, 401, `anónimo ${route.m} ${route.name}`);
  }
  assert.equal(digest(s), before);
});

test('propietario contra propietario en la misma comunidad: sin acceso a la unidad, avisos ni reportes ajenos', async (t) => {
  const { s, A, ask, tok } = await harness(t);
  const before = digest(s);
  // owner2 (unidad 102) contra todos los recursos de la unidad 101 del mismo cliente.
  for (const route of [...childRoutes(A, A.c), ...bodyRefRoutes(A, A.c)]) {
    const r = await ask(route, tok(A, 'owner2'));
    denied(r, `owner2 ${route.m} ${route.name}`);
  }
  assert.equal(digest(s), before, 'owner2 modificó datos de la unidad 101');
  // Lecturas legítimas de owner2: nunca deben contener datos privados de la unidad 101.
  const own = ['overview', 'notifications', 'incidents', 'payment-reports'].map((r) => ({ name: r, m: 'GET', p: `/api/communities/${A.c}/${r}` }));
  const privateOfU1 = [`${A.tag}-101`, `${A.tag} incidencia`, `${A.tag}-REPORT`, `${A.tag} aviso privado`, `${A.tag}-REF-1`, `${A.tag} cuota`, `${A.tag} Contacto`, `${A.label}-contacto@example.test`, `${A.tag} acta reservada`, `${A.tag} Proveedor`, `${A.tag} gasto`];
  for (const route of own) {
    const r = await ask(route, tok(A, 'owner2'));
    assert.equal(r.status, 200, route.name);
    for (const secret of privateOfU1) assert.ok(!r.text.includes(secret), `owner2 ${route.name} filtró «${secret}»`);
  }
  // Y las propias sí las ve: la bandeja de owner2 contiene su aviso.
  assert.ok((await ask(own[1], tok(A, 'owner2'))).text.includes(`${A.tag}-102 aviso privado`));
});

test('toda lectura legítima de un cliente está libre de marcadores del otro', async (t) => {
  const { A, B, ask, tok } = await harness(t);
  const reads = (x) => [
    { name: 'sesión', m: 'GET', p: '/api/session' },
    { name: 'cuentas', m: 'GET', p: '/api/accounts' },
    { name: 'comunidades', m: 'GET', p: '/api/communities' },
    { name: 'cuenta', m: 'GET', p: `/api/accounts/${x.account}` },
    { name: 'cuenta comunidades', m: 'GET', p: `/api/accounts/${x.account}/communities` },
    { name: 'cotización', m: 'GET', p: `/api/accounts/${x.account}/quote` },
    { name: 'suscripción', m: 'GET', p: `/api/accounts/${x.account}/subscription` },
    ...communityRoutes(x.c).filter((r) => r.m === 'GET'),
    { name: 'directorio u1', m: 'GET', p: `/api/communities/${x.c}/units/${x.u1}/directory` },
    { name: 'imputaciones u1', m: 'GET', p: `/api/communities/${x.c}/units/${x.u1}/allocations` },
  ];
  let scanned = 0;
  for (const [mine, other] of [[A, B], [B, A]]) {
    for (const role of ['admin', 'owner1', 'owner2', 'committee']) {
      for (const route of reads(mine)) {
        const r = await ask(route, tok(mine, role));
        assert.ok(r.status < 500, `${mine.tag}:${role} ${route.name} => ${r.status}`);
        assert.ok(!r.text.toUpperCase().includes(other.tag), `${mine.tag}:${role} ${route.name} contiene ${other.tag}`);
        assert.ok(!r.text.includes(other.label + '-'), `${mine.tag}:${role} ${route.name} contiene correos de ${other.tag}`);
        scanned++;
      }
    }
  }
  assert.ok(scanned >= 2 * 4 * 17, `lecturas escaneadas: ${scanned}`);
  // Control de la prueba: el administrador sí ve sus propios marcadores (el escaneo no es vacuo).
  const overview = await ask({ m: 'GET', p: `/api/communities/${A.c}/overview` }, tok(A, 'admin'));
  assert.ok(overview.text.includes('MARKA cuota') && overview.text.includes('MARKA Proveedor'));
});

test('un administrador no puede inscribir por UUID a usuarios de otro cliente ni averiguar si existen', async (t) => {
  const { s, A, B, ask, tok } = await harness(t);
  const attacker = tok(B, 'admin');
  const patch = (p, b, token = attacker) => ask({ m: 'PATCH', p, b }, token);
  const unknown = '00000000-0000-4000-8000-000000000001';
  const before = digest(s);
  for (const role of ['member', 'account_admin']) {
    const real = await patch(`/api/accounts/${B.account}/members/${A.owner1}`, { role });
    const none = await patch(`/api/accounts/${B.account}/members/${unknown}`, { role });
    assert.equal(real.status, 404, 'inscribió a un usuario de otro cliente');
    assert.deepEqual(real, none, 'la respuesta distingue usuarios existentes de inexistentes (oráculo)');
  }
  for (const role of ['admin', 'owner']) {
    const real = await patch(`/api/accounts/${B.account}/communities/${B.c}/members/${A.owner1}`, { role });
    const none = await patch(`/api/accounts/${B.account}/communities/${B.c}/members/${unknown}`, { role });
    assert.equal(real.status, 404);
    assert.deepEqual(real, none);
  }
  assert.equal(digest(s), before, 'la denegación escribió en la base de datos');
  // La víctima no queda vinculada ni expuesta en la cuenta del atacante.
  assert.ok(!s.accountsFor(A.owner1).some((a) => a.id === B.account));
  const overview = await ask({ m: 'GET', p: `/api/accounts/${B.account}` }, attacker);
  assert.ok(!overview.text.includes(`${A.label}-`), 'accountOverview de B expone usuarios de A');
  // Lo legítimo sigue funcionando: promover y degradar a un miembro EXISTENTE de la propia cuenta.
  assert.equal((await patch(`/api/accounts/${B.account}/members/${B.owner1}`, { role: 'account_admin' })).status, 200);
  assert.equal((await patch(`/api/accounts/${B.account}/members/${B.owner1}`, { role: 'member' })).status, 200);
  // El alta de confianza existe solo en el store: exige ser administrador de esa cuenta y usuario existente.
  assert.throws(() => s.enrollAccountMember(B.owner1, B.account, A.owner1, 'member'), (e) => e.status === 403);
  assert.throws(() => s.enrollAccountMember(A.admin, B.account, A.owner1, 'member'), (e) => e.status === 404);
  assert.throws(() => s.enrollAccountMember(B.admin, B.account, unknown, 'member'), (e) => e.status === 404);
  assert.throws(() => s.enrollAccountMember(B.admin, B.account, A.owner1, 'owner'), (e) => e.status === 400);
});

test('revocación: quien sale de la cuenta o de la comunidad pierde todo acceso aunque conserve la sesión', async (t) => {
  const { s, A, ask, tok } = await harness(t);
  const adminToken = tok(A, 'admin');
  const patch = (p, b) => ask({ m: 'PATCH', p, b }, adminToken);
  const every = () => [...communityRoutes(A.c), ...bodyRefRoutes(A, A.c), ...childRoutes(A, A.c)];
  // Antes: owner1 sí accede (la sesión es válida y el rol existe).
  assert.equal((await ask({ m: 'GET', p: `/api/communities/${A.c}/overview` }, tok(A, 'owner1'))).status, 200);

  // 1) Revocado de la CUENTA: las filas de memberships de comunidad permanecen; solo el vínculo de cuenta corta el acceso.
  assert.equal((await patch(`/api/accounts/${A.account}/members/${A.owner1}`, { role: null })).status, 200);
  assert.equal(s.db.prepare('SELECT COUNT(*) n FROM memberships WHERE user_id=? AND community_id=?').get(A.owner1, A.c).n, 1, 'el escenario requiere que la fila de comunidad siga existiendo');
  // 2) Revocado solo de la COMUNIDAD (sigue en la cuenta).
  assert.equal((await patch(`/api/accounts/${A.account}/communities/${A.c}/members/${A.committee}`, { role: null })).status, 200);

  const before = digest(s);
  for (const role of ['owner1', 'committee']) {
    for (const route of every()) denied(await ask(route, tok(A, role)), `revocado ${role} ${route.m} ${route.name}`);
    assert.deepEqual(JSON.parse((await ask({ m: 'GET', p: '/api/communities' }, tok(A, role))).text).communities, [], `${role} aún lista comunidades`);
  }
  assert.deepEqual(JSON.parse((await ask({ m: 'GET', p: '/api/accounts' }, tok(A, 'owner1'))).text).accounts, []);
  assert.equal(digest(s), before, 'un usuario revocado escribió datos');
  // Los demás siguen intactos: owner2 conserva su acceso.
  assert.equal((await ask({ m: 'GET', p: `/api/communities/${A.c}/overview` }, tok(A, 'owner2'))).status, 200);
});

test('los identificadores ajenos no se pueden inventar: formatos inválidos no alcanzan la base de datos', async (t) => {
  const { s, A, ask, tok } = await harness(t);
  const before = digest(s);
  const hostile = ['..%2f..%2fetc%2fpasswd', "' OR '1'='1", '00000000-0000-0000-0000-000000000000', 'x'.repeat(36), '%00'.repeat(12)];
  for (const id of hostile) {
    for (const route of [
      { m: 'GET', p: `/api/communities/${id}/overview` },
      { m: 'GET', p: `/api/communities/${A.c}/units/${id}/directory` },
      { m: 'GET', p: `/api/communities/${A.c}/units/${id}/allocations` },
      { m: 'PATCH', p: `/api/communities/${A.c}/incidents/${id}/status`, b: { status: 'closed', note: 'Intento con id hostil' } },
      { m: 'POST', p: `/api/communities/${A.c}/charges/${id}/reverse`, b: { reason: 'Intento con id hostil' } },
      { m: 'GET', p: `/api/accounts/${id}` },
    ]) {
      const r = await ask(route, tok(A, 'admin'));
      assert.ok(r.status >= 400 && r.status < 500, `${route.m} ${route.p} => ${r.status}`);
    }
  }
  assert.equal(digest(s), before);
});
