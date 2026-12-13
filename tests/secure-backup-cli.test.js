import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync,rmSync,existsSync,readFileSync,writeFileSync,readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../server/store.js';
import { encryptSqlite } from '../server/secure-backup.js';
import { sqliteTempCleanup } from './helpers/sqlite-fixture.js';

test('CLI de respaldo y restauración cifrados opera sin sobrescribir ni mostrar clave',t=>{
  const root=mkdtempSync(join(tmpdir(),'digi-cli-'));const cleanup=sqliteTempCleanup(t,root);
  const file=join(root,'original.sqlite'),backup=join(root,'snapshot.dcb'),restored=join(root,'restore.sqlite');
  const s=new Store(file);const u=s.createUser('cli@backup.test','VeryStrongPassword#2026');
  const c=s.createCommunity('Copia CLI','',s.createAccount(u,{name:'Copia CLI',kind:'independent'}).id);s.setMembership(u,c,'admin');s.close();
  const passphrase='Contraseña cifrado QA de veinte o más caracteres';
  const env={...process.env,DIGI_DB_PATH:file,DIGI_BACKUP_PATH:backup,DIGI_BACKUP_PASSPHRASE:passphrase};
  const message=execFileSync(process.execPath,['server/secure-backup-cli.js'],{cwd:join(import.meta.dirname,'..'),env,encoding:'utf8'});
  assert.match(message,/cifrado AES-GCM/);assert.ok(!message.includes(passphrase));
  assert.ok(existsSync(backup));assert.notEqual(readFileSync(backup).subarray(0,6).toString(),'SQLite');
  const restore=execFileSync(process.execPath,['server/restore-backup-cli.js'],{
    cwd:join(import.meta.dirname,'..'),env:{...env,DIGI_RESTORE_SOURCE:backup,DIGI_RESTORE_PATH:restored},encoding:'utf8'
  });
  assert.match(restore,/recuperada y verificada/);assert.ok(!restore.includes(passphrase));
  assert.ok(existsSync(restored));
  const db=cleanup.track(new Store(restored));assert.equal(db.communitiesFor(u)[0].name,'Copia CLI');
});

test('CLI rechaza una copia autenticada de esquema futuro sin crear un destino inutilizable',t=>{
  const root=mkdtempSync(join(tmpdir(),'digi-cli-future-'));const cleanup=sqliteTempCleanup(t,root);
  const file=join(root,'original.sqlite'),backup=join(root,'snapshot.dcb'),restored=join(root,'restore.sqlite');
  const stable=cleanup.track(new Store(file));
  const version=stable.db.prepare('PRAGMA user_version').get().user_version;
  stable.db.exec('PRAGMA user_version='+(version+1));cleanup.close(stable);
  const passphrase='Contraseña ficticia para respaldo de esquema futuro';
  const bytes=encryptSqlite(readFileSync(file),passphrase);
  writeFileSync(backup,bytes);
  const result=spawnSync(process.execPath,['server/restore-backup-cli.js'],{
    cwd:join(import.meta.dirname,'..'),
    env:{...process.env,DIGI_RESTORE_SOURCE:backup,DIGI_RESTORE_PATH:restored,DIGI_BACKUP_PASSPHRASE:passphrase},
    encoding:'utf8',
  });
  assert.ifError(result.error);
  assert.equal(result.status,1);
  assert.match(result.stderr,/versión más reciente de Digi-Condominio/);
  assert.doesNotMatch(result.stdout,/recuperada y verificada/);
  assert.ok(!result.stderr.includes(passphrase));
  assert.equal(existsSync(restored),false);
  assert.deepEqual(readFileSync(backup),bytes);
  assert.ok(!readdirSync(root).some(name=>name.startsWith('.digi-restore-')));
});
