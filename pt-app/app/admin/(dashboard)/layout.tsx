import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <nav className="flex gap-4 text-sm font-medium">
            <Link href="/admin" className="hover:text-brand">Dashboard</Link>
            <Link href="/admin/sessions" className="hover:text-brand">Sessions</Link>
            <Link href="/admin/students" className="hover:text-brand">Students</Link>
            <Link href="/admin/billing" className="hover:text-brand">Billing</Link>
          </nav>
          <SignOutButton />
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6">{children}</div>
    </div>
  );
}
