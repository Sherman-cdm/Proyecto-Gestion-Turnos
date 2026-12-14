import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

/**
 * Configuración ESLint 9 (Flat Config) — Proyecto-Gestion-Turnos.
 *
 * Incluye:
 *  - `next/core-web-vitals` y `next/typescript`
 *  - `eslint-config-prettier` para evitar conflictos con Prettier
 *  - Regla arquitectónica obligatoria (AGENTS.md): prohibición de importar
 *    `@prisma/client` o `@/lib/db` dentro de `src/app/**` y `src/components/**`.
 */
const eslintConfig = [
  {
    ignores: [".next/**", "node_modules/**", "next-env.d.ts", "coverage/**"],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript", "prettier"),
  {
    files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@prisma/client",
              message:
                "Regla arquitectónica (AGENTS.md): Prohibido importar Prisma en src/app/ o src/components/. Delegar en src/modules/.",
            },
            {
              name: "@/lib/db",
              message:
                "Regla arquitectónica (AGENTS.md): Prohibido importar el cliente de DB en src/app/ o src/components/. Delegar en src/modules/.",
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
