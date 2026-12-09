"use client";

import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

// The session cookie is httpOnly, so JavaScript can't read it.
// Asking the API "who am I?" is the only way to know who is logged in.
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        if (active) setUser(body?.data ?? null);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// { user, setUser, loading }. user is null when nobody is logged in.
export function useAuth() {
  return useContext(AuthContext);
}
