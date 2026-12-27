import type { ReactNode } from "react";
import Header from "./Header";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t py-5 text-center text-sm text-muted-foreground">
        Built by Lakshya Jain
      </footer>
    </div>
  );
}

export function Loading() {
  return (
    <div className="animate-pulse space-y-5" role="status" aria-label="Loading">
      <div className="h-36 rounded-2xl bg-muted" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-24 rounded-2xl bg-muted" />)}
      </div>
      <div className="h-48 rounded-2xl bg-muted" />
    </div>
  );
}

export function Problem({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border p-8 text-center">
      <p className="mb-4">{message}</p>
      {children}
    </div>
  );
}
