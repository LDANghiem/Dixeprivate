// page.tsx — src/app/admin/page.tsx
// A.T.'s admin page: dixeprivate.com/admin
import type { Metadata } from "next";
import { isAdmin, twilioEnabled } from "@/lib/server";
import AdminDashboard from "./AdminDashboard";
import AdminLogin from "./AdminLogin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "DiXe · Admin", robots: { index: false, follow: false } };

export default async function AdminPage() {
  return (await isAdmin()) ? <AdminDashboard smsAuto={twilioEnabled()} /> : <AdminLogin />;
}
