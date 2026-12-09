"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

// The right side of the header: who is logged in, or links to log in and register.
export default function AuthNav() {
  const { user, setUser, loading } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/recipes");
    router.refresh();
  }

  if (loading) return <div className="auth-nav" />;

  if (!user) {
    return (
      <div className="auth-nav">
        <Link href="/login">Log in</Link>
        <Link href="/register">Register</Link>
      </div>
    );
  }

  return (
    <div className="auth-nav">
      <span>Signed in as {user.name}</span>
      <button type="button" onClick={handleLogout}>
        Log out
      </button>
    </div>
  );
}
