import { LoginForm } from "@/components/auth/LoginForm";

/**
 * Pantalla de Acceso Multi-Tenant para Administradores (`src/app/(auth)/login/page.tsx`).
 * Tickets: PGT-17, PGT-18, PGT-49
 */
interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  return <LoginForm nextPath={params.next} />;
}
