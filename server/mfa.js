// Time-based one-time passwords (RFC 6238, HMAC-SHA1, 6 digits, 30 s) and recovery codes.
// Implemented with node:crypto only, so the project keeps zero runtime dependencies.
import { createHmac, randomBytes, timingSafeEqual, createHash } from 'node:crypto';

const ALPHABET='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const TOTP_PERIOD_SECONDS=30;
export const RECOVERY_CODE_COUNT=10;

export function base32Encode(buffer){
  let bits=0,value=0,out='';
  for(const byte of buffer){
    value=(value<<8)|byte;bits+=8;
    while(bits>=5){out+=ALPHABET[(value>>>(bits-5))&31];bits-=5;}
  }
  if(bits>0)out+=ALPHABET[(value<<(5-bits))&31];
  return out;
}
export function base32Decode(text){
  const clean=String(text).replace(/[\s=]/g,'').toUpperCase();
  if(!/^[A-Z2-7]+$/.test(clean))throw new Error('Secreto base32 inválido');
  let bits=0,value=0;const out=[];
  for(const char of clean){
    value=(value<<5)|ALPHABET.indexOf(char);bits+=5;
    if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}
  }
  return Buffer.from(out);
}
export const newTotpSecret=()=>base32Encode(randomBytes(20));
export const timeStep=(ms=Date.now())=>Math.floor(ms/1000/TOTP_PERIOD_SECONDS);

export function totpAt(secret,step){
  const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));
  const mac=createHmac('sha1',base32Decode(secret)).update(counter).digest();
  const offset=mac[mac.length-1]&15;
  const code=(mac.readUInt32BE(offset)&0x7fffffff)%1_000_000;
  return String(code).padStart(6,'0');
}

// Accepts the current step and one step either side for clock drift. Steps at or below
// lastStep are rejected so an intercepted code cannot be replayed within its window.
export function matchTotp(secret,code,{now=Date.now(),lastStep=0}={}){
  if(typeof code!=='string'||!/^\d{6}$/.test(code))return null;
  const current=timeStep(now);
  for(const step of [current-1,current,current+1]){
    if(step<=lastStep)continue;
    if(timingSafeEqual(Buffer.from(totpAt(secret,step)),Buffer.from(code)))return step;
  }
  return null;
}

export function otpauthUri(secret,account,issuer='Digi-Condominio'){
  const label=encodeURIComponent(`${issuer}:${account}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=${TOTP_PERIOD_SECONDS}`;
}

// Recovery codes: 10 lowercase base32 characters shown as xxxxx-xxxxx; only hashes are stored.
export const normalizeRecoveryCode=value=>typeof value==='string'?value.trim().toLowerCase().replace(/[\s-]/g,''):'';
export const recoveryHash=value=>createHash('sha256').update('digi-mfa-recovery-v1:'+normalizeRecoveryCode(value)).digest('hex');
export function newRecoveryCodes(count=RECOVERY_CODE_COUNT){
  return Array.from({length:count},()=>{
    const raw=base32Encode(randomBytes(7)).slice(0,10).toLowerCase();
    return `${raw.slice(0,5)}-${raw.slice(5)}`;
  });
}
export const looksLikeRecoveryCode=value=>/^[a-z2-7]{10}$/.test(normalizeRecoveryCode(value));
