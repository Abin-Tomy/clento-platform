import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Log in' };

// Placeholder. The login screen is built in a later step. Does not use the admin shell.
export default function LoginPage() {
  return (
    <main className="min-h-screen">
      <h1 className="sr-only">Log in</h1>
    </main>
  );
}
