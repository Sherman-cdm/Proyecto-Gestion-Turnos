/**
 * Hashing Seguro de Contraseñas con `scrypt` (`src/modules/auth/password.ts`).
 *
 * Responsabilidad (`PGT-17`):
 *   - 100% nativo de Node.js (`node:crypto`), sin dependencias externas ni servicios pagos.
 *   - Sal aleatoria de 16 bytes por contraseña + parámetros fuertes (`N=16384, r=8, p=1`).
 *   - Comparación en tiempo constante (`crypto.timingSafeEqual`) para evitar ataques de temporización.
 */

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SCRYPT_PREFIX = "scrypt";
const KEY_LENGTH_BYTES = 64;
const SALT_LENGTH_BYTES = 16;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 } as const;

export function hashPassword(plainPassword: string): string {
  if (!plainPassword || plainPassword.length < 8) {
    throw new Error("La contraseña debe tener al menos 8 caracteres.");
  }
  const saltHex = randomBytes(SALT_LENGTH_BYTES).toString("hex");
  const derivedHex = scryptSync(plainPassword, saltHex, KEY_LENGTH_BYTES, SCRYPT_OPTIONS).toString(
    "hex",
  );
  return `${SCRYPT_PREFIX}$${saltHex}$${derivedHex}`;
}

export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  if (!plainPassword || !storedHash) {
    return false;
  }

  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== SCRYPT_PREFIX) {
    return false;
  }

  const saltHex = parts[1]!;
  const expectedHex = parts[2]!;
  if (!saltHex || !expectedHex || expectedHex.length !== KEY_LENGTH_BYTES * 2) {
    return false;
  }

  try {
    const derived = scryptSync(plainPassword, saltHex, KEY_LENGTH_BYTES, SCRYPT_OPTIONS);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) {
      return false;
    }
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
