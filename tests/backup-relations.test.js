import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createEncryptedBackup, encryptSqlite, restoreEncryptedBackup } from '../server/secure-backup.js';

const passphrase='Frase sintética para revisar la restauración local';
const relationError=/relaciones entre registros/;
function fixture(t){
  const directory=mkdtempSync(join(tmpdir(),'digi-backup-relations-'));
  const dbPath=join(directory,'original.sqlite');
  const db=new DatabaseSync(dbPath);
  t.after(()=>{try{db.close();}catch{}rmSync(directory,{recursive:true,force:true});});
  db.exec(`PRAGMA foreign_keys=OFF;
    CREATE TABLE units(id INTEGER PRIMARY KEY);
    CREATE TABLE charges(id INTEGER PRIMARY KEY,unit_id INTEGER REFERENCES units(id));
    INSERT INTO charges VALUES (1,99);`);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  assert.ok(db.prepare('PRAGMA foreign_key_check').get());
  return {directory,dbPath,db};
}
test('un respaldo con cargos huérfanos no se cifra ni se publica',async t=>{
  const {directory,db}=fixture(t), destination=join(directory,'backup.dcb');
  await assert.rejects(createEncryptedBackup({db},destination,passphrase),relationError);
  assert.equal(existsSync(destination),false);
  assert.ok(!readdirSync(directory).some(name=>name.startsWith('.digi-backup-')));
});
test('un respaldo antiguo autenticado no se restaura si contiene registros huérfanos',t=>{
  const {directory,dbPath,db}=fixture(t);db.close();
  const destination=join(directory,'restored.sqlite'), encrypted=join(directory,'historical.dcb');
  writeFileSync(encrypted,encryptSqlite(readFileSync(dbPath),passphrase));
  const bytes=readFileSync(encrypted);
  assert.throws(()=>restoreEncryptedBackup(encrypted,destination,passphrase),relationError);
  assert.equal(existsSync(destination),false);
  assert.deepEqual(readFileSync(encrypted),bytes);
  assert.ok(!readdirSync(directory).some(name=>name.startsWith('.digi-restore-')));
});
