// AdminLogin.tsx — src/app/admin/AdminLogin.tsx
"use client";
import { useState } from "react";

export default function AdminLogin() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    if (r.ok) window.location.reload();
    else { setErr("Sai mật khẩu · Wrong password"); setBusy(false); }
  }
  return (
    <div className="wrap" style={{ display: "flex", alignItems: "center" }}>
      <form className="card" style={{ margin: 16, width: "100%" }} onSubmit={login}>
        <h2>DiXe · Admin</h2>
        <label className="f"><span>Mật khẩu · Password</span><input className="in" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" type="submit" disabled={busy || !pw}>Đăng nhập · Sign in</button>
      </form>
    </div>
  );
}
