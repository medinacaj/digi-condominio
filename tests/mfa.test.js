import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Store } from '../server/store.js';
import { createApp } from '../server/app.js';
import { base32Encode, base32Decode, totpAt, matchTotp, timeStep, newRecoveryCodes } from '../server/mfa.js';

const password='VeryStrongPassword#2026';
const codeNow=(secret,offset=0)=>totpAt(secret,timeStep()+offset);

test('TOTP sigue los vectores SHA-1 de RFC 6238 y base32 es reversible',()=>{
  const secret=base32Encode(Buffer.from('12345678901234567890'));
  assert.equal(secret,'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
  assert.deepEqual(base32Decode(secret),Buffer.from('12345678901234567890'));
  assert.equal(totpAt(secret,Math.floor(59/30)),'287082');
  assert.equal(totpAt(secret,Math.floor(1111111109/30)),'081804');
  assert.equal(totpAt(secret,Math.floor(1234567890/30)),'005924');
  assert.throws(()=>base32Decode('no-es-base32!'));
});

test('matchTotp acepta deriva de un paso, rechaza repetición y formatos inválidos',()=>{
  const secret=base32Encode(Buffer.from('12345678901234567890'));
  const now=1111111109_000,step=timeStep(now);
  assert.equal(matchTotp(secret,totpAt(secret,step),{now}),step);
  assert.equal(matchTotp(secret,totpAt(secret,step-1),{now}),step-1);
  assert.equal(matchTotp(secret,totpAt(secret,step+1),{now}),step+1);
  assert.equal(matchTotp(secret,totpAt(secret,step-2),{now}),null);
  assert.equal(matchTotp(secret,totpAt(secret,step),{now,lastStep:step}),null,'el mismo paso no se reutiliza');
  for(const bad of ['12345','1234567','abcdef',' 081804',null,123456])assert.equal(matchTotp(secret,bad,{now}),null);
  const codes=newRecoveryCodes();
  assert.equal(codes.length,10);assert.equal(new Set(codes).size,10);
  for(const c of codes)assert.match(c,/^[a-z2-7]{5}-[a-z2-7]{5}$/);
});

function store(t){
  const s=new Store();t.after(()=>s.close());
  const user=s.createUser('admin@example.test',password);
  return {s,user};
}
function enable(s,user){
  const login=s.authenticate('admin@example.test',password);
  const {secret,otpauthUri}=s.beginMfaSetup(user,password);
  const {recoveryCodes}=s.enableMfa(user,codeNow(secret),login.token);
  return {secret,otpauthUri,recoveryCodes,token:login.token};
}

test('activar MFA exige contraseña y código, guarda solo hashes de recuperación y revoca otras sesiones',t=>{
  const {s,user}=store(t);
  const other=s.authenticate('admin@example.test',password);
  assert.throws(()=>s.beginMfaSetup(user,'incorrecta'),e=>e.status===403);
  assert.throws(()=>s.enableMfa(user,'123456'),e=>e.status===409,'sin configuración previa');
  const {secret,otpauthUri}=s.beginMfaSetup(user,password);
  assert.match(otpauthUri,/^otpauth:\/\/totp\/Digi-Condominio%3Aadmin%40example\.test\?secret=[A-Z2-7]{32}&/);
  assert.equal(s.mfaStatus(user).pendingSetup,true);
  assert.equal(s.mfaEnabled(user),false,'la configuración pendiente no activa MFA');
  assert.throws(()=>s.enableMfa(user,'000000'),e=>e.status===400);
  const current=s.authenticate('admin@example.test',password);
  const {recoveryCodes}=s.enableMfa(user,codeNow(secret),current.token);
  assert.equal(recoveryCodes.length,10);
  assert.ok(s.session(current.token),'la sesión actual se conserva');
  assert.equal(s.session(other.token),null,'otras sesiones se cierran');
  const stored=JSON.stringify(s.db.prepare('SELECT * FROM mfa_recovery_codes').all());
  for(const c of recoveryCodes)assert.equal(stored.includes(c)||stored.includes(c.replace('-','')),false);
  assert.deepEqual({...s.mfaStatus(user),enabledAt:null},{enabled:true,enabledAt:null,pendingSetup:false,recoveryCodesRemaining:10});
  assert.throws(()=>s.beginMfaSetup(user,password),e=>e.status===409);
  assert.deepEqual(s.db.prepare("SELECT action FROM identity_audit_events WHERE user_id=?").all(user).map(x=>x.action),['mfa.enabled']);
});

test('con MFA la contraseña sola no crea sesión; el desafío caduca, se limita y es de un solo uso',t=>{
  const {s,user}=store(t);
  const {secret,recoveryCodes}=enable(s,user);
  const sessions=()=>s.db.prepare('SELECT COUNT(*) n FROM sessions').get().n;
  const before=sessions();
  const first=s.authenticate('admin@example.test',password);
  assert.equal(first.mfaRequired,true);assert.equal(first.token,undefined);
  assert.equal(sessions(),before);
  assert.equal(s.authenticate('admin@example.test','incorrecta'),null);
  // Five wrong codes destroy the challenge, even if the sixth one would be right.
  for(let i=0;i<5;i++)assert.equal(s.completeMfaLogin(first.challenge,'000000'),null);
  assert.throws(()=>s.completeMfaLogin(first.challenge,codeNow(secret)),e=>e.status===401);
  // A correct code consumes the challenge and the TOTP step.
  const second=s.authenticate('admin@example.test',password);
  const code=codeNow(secret,1);
  const session=s.completeMfaLogin(second.challenge,code);
  assert.ok(s.session(session.token));
  assert.throws(()=>s.completeMfaLogin(second.challenge,code),e=>e.status===401);
  const third=s.authenticate('admin@example.test',password);
  assert.equal(s.completeMfaLogin(third.challenge,code),null,'el mismo código no se reutiliza');
  // Recovery codes work once, in any case or format.
  const recovery=s.completeMfaLogin(third.challenge,recoveryCodes[0].toUpperCase().replace('-',' '));
  assert.ok(s.session(recovery.token));
  const fourth=s.authenticate('admin@example.test',password);
  assert.equal(s.completeMfaLogin(fourth.challenge,recoveryCodes[0]),null);
  assert.equal(s.mfaStatus(user).recoveryCodesRemaining,9);
  // A new password login replaces older challenges; expired ones are rejected.
  const fifth=s.authenticate('admin@example.test',password);
  assert.throws(()=>s.completeMfaLogin(fourth.challenge,recoveryCodes[1]),e=>e.status===401);
  s.db.prepare("UPDATE mfa_challenges SET expires_at='2000-01-01T00:00:00.000Z'").run();
  assert.throws(()=>s.completeMfaLogin(fifth.challenge,recoveryCodes[1]),e=>e.status===401);
  for(const bad of [null,'x','g'.repeat(64)])assert.throws(()=>s.completeMfaLogin(bad,recoveryCodes[1]),e=>e.status===401);
  assert.ok(s.db.prepare("SELECT 1 FROM identity_audit_events WHERE action='mfa.recovery_code_used'").get());
});

test('desactivar y regenerar exigen contraseña y segundo factor; desactivar revoca otras sesiones',t=>{
  const {s,user}=store(t);
  const {secret,recoveryCodes,token}=enable(s,user);
  assert.throws(()=>s.disableMfa(user,'incorrecta',codeNow(secret),token),e=>e.status===403);
  assert.throws(()=>s.disableMfa(user,password,'000000',token),e=>e.status===400);
  const {recoveryCodes:fresh}=s.regenerateRecoveryCodes(user,password,recoveryCodes[0]);
  const challenge=s.authenticate('admin@example.test',password).challenge;
  assert.equal(s.completeMfaLogin(challenge,recoveryCodes[1]),null,'los códigos anteriores dejan de valer');
  const other=s.completeMfaLogin(challenge,fresh[0]);
  s.disableMfa(user,password,fresh[1],token);
  assert.equal(s.mfaEnabled(user),false);
  assert.equal(s.session(other.token),null);
  assert.ok(s.session(token));
  assert.equal(s.db.prepare('SELECT COUNT(*) n FROM mfa_recovery_codes').get().n,0);
  assert.ok(s.authenticate('admin@example.test',password).token,'sin MFA vuelve el acceso con contraseña');
});

async function http(t,options={}){
  const s=new Store();
  const admin=s.createUser('admin@example.test',password);
  const owner=s.createUser('owner@example.test',password);
  const account=s.createAccount(admin,{name:'Cuenta',kind:'independent'}).id;
  const community=s.createCommunity('Edificio','',account);
  s.setMembership(admin,community,'admin');s.setMembership(owner,community,'owner');
  const server=createApp(s,options);
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(async()=>{await new Promise(r=>server.close(r));s.close();});
  const origin=`http://127.0.0.1:${server.address().port}`;
  const req=async(path,method='GET',body,token)=>{
    const response=await fetch(origin+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined});
    return {status:response.status,data:await response.json()};
  };
  return {s,admin,community,req};
}

test('HTTP: login en dos pasos y gestión de MFA desde la sesión',async t=>{
  const {req}=await http(t);
  let login=(await req('/api/login','POST',{email:'admin@example.test',password})).data;
  assert.deepEqual((await req('/api/session','GET',null,login.token)).data.mfa,{enabled:false,enabledAt:null,pendingSetup:false,recoveryCodesRemaining:0,required:false});
  assert.equal((await req('/api/mfa/setup','POST',{password:'incorrecta'},login.token)).status,403);
  assert.equal((await req('/api/mfa/setup','GET',null,login.token)).status,405);
  const setup=(await req('/api/mfa/setup','POST',{password},login.token)).data;
  const enabled=(await req('/api/mfa/enable','POST',{code:codeNow(setup.secret)},login.token));
  assert.equal(enabled.status,200);assert.equal(enabled.data.recoveryCodes.length,10);
  const step1=await req('/api/login','POST',{email:'admin@example.test',password});
  assert.equal(step1.status,200);assert.deepEqual(Object.keys(step1.data).sort(),['challenge','mfaRequired']);
  assert.equal((await req('/api/login/mfa','POST',{challenge:step1.data.challenge,code:'000000'})).status,401);
  const step2=await req('/api/login/mfa','POST',{challenge:step1.data.challenge,code:codeNow(setup.secret,1)});
  assert.equal(step2.status,200);
  login=step2.data;
  assert.equal((await req('/api/session','GET',null,login.token)).data.mfa.enabled,true);
  assert.equal((await req('/api/mfa/unknown','POST',{},login.token)).status,404);
  const other=(await req('/api/login/mfa','POST',{challenge:(await req('/api/login','POST',{email:'admin@example.test',password})).data.challenge,code:enabled.data.recoveryCodes[0]})).data;
  assert.deepEqual((await req('/api/sessions/revoke-others','POST',{},login.token)).data,{revoked:2},'la sesión anterior a MFA y la de recuperación');
  assert.equal((await req('/api/session','GET',null,other.token)).status,401);
  assert.equal((await req('/api/mfa/disable','POST',{password,code:enabled.data.recoveryCodes[1]},login.token)).status,200);
  assert.ok((await req('/api/login','POST',{email:'admin@example.test',password})).data.token);
});

test('HTTP: la política requireAdminMfa bloquea cambios de administradores sin MFA, no de propietarios',async t=>{
  const {community,req}=await http(t,{requireAdminMfa:true});
  const admin=(await req('/api/login','POST',{email:'admin@example.test',password})).data.token;
  const owner=(await req('/api/login','POST',{email:'owner@example.test',password})).data.token;
  assert.equal((await req('/api/session','GET',null,admin)).data.mfa.required,true);
  assert.equal((await req('/api/session','GET',null,owner)).data.mfa.required,false);
  assert.equal((await req(`/api/communities/${community}/overview`,'GET',null,admin)).status,200,'la lectura sigue disponible');
  const blocked=await req(`/api/communities/${community}/units`,'POST',{code:'A-1',kind:'Departamento'},admin);
  assert.equal(blocked.status,403);assert.match(blocked.data.error,/verificación en dos pasos/);
  const setup=(await req('/api/mfa/setup','POST',{password},admin)).data;
  assert.equal((await req('/api/mfa/enable','POST',{code:codeNow(setup.secret)},admin)).status,200);
  assert.equal((await req(`/api/communities/${community}/units`,'POST',{code:'A-1',kind:'Departamento'},admin)).status,201);
  assert.equal((await req('/api/logout','POST',{},owner)).status,200);
});

test('configuración alojada: DIGI_REQUIRE_ADMIN_MFA acepta solo 0 o 1 y está desactivada por defecto',async()=>{
  const {hostedConfig}=await import('../server/hosted-config.js');
  const base={DIGI_PUBLIC_ORIGIN:'https://app.example.test',DIGI_DB_PATH:'/data/app.sqlite'};
  assert.equal(hostedConfig(base).requireAdminMfa,false);
  assert.equal(hostedConfig({...base,DIGI_REQUIRE_ADMIN_MFA:'1'}).requireAdminMfa,true);
  assert.throws(()=>hostedConfig({...base,DIGI_REQUIRE_ADMIN_MFA:'true'}),/DIGI_REQUIRE_ADMIN_MFA/);
});
