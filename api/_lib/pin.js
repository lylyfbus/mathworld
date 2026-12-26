import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb);

export const isPin = (v) => typeof v === 'string' && /^\d{4}$/.test(v);
// The first ones anybody would guess.
export const isEasyPin = (pin) => /^(\d)\1{3}$/.test(pin) || pin === '1234' || pin === '4321';

export async function hashPin(pin) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(pin, salt, 32)).toString('hex')}`;
}

export async function checkPin(pin, stored) {
  const [salt, hash] = stored.split(':').map((s) => Buffer.from(s, 'hex'));
  return timingSafeEqual(await scrypt(pin, salt, 32), hash);
}
