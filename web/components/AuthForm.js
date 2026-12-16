"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

const MODES = {
  login: {
    url: "/api/auth/login",
    // The name chosen when registering. The email is not used to log in.
    fields: [
      ["name", "Name", "text", "username"],
      ["password", "Password", "password", "current-password"],
    ],
    submit: "Log in",
    sending: "Logging in...",
  },
  register: {
    url: "/api/auth/register",
    fields: [
      ["name", "Name (you log in with this)", "text", "username"],
      ["email", "Email", "email", "email"],
      ["password", "Password (at least 8 characters)", "password", "new-password"],
    ],
    submit: "Create account",
    sending: "Creating account...",
  },
};

// One form for both pages. It posts to /api/auth/... on this site (port 3000); the rewrite
// in next.config.mjs forwards it to the API, so the session cookie belongs to this site.
export default function AuthForm({ mode, next }) {
  const config = MODES[mode];
  const router = useRouter();
  const { setUser } = useAuth();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setErrors({});
    setFormError("");

    const payload = Object.fromEntries(
      config.fields.map(([name]) => [name, values[name]]),
    );

    try {
      const response = await fetch(config.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json();

      if (!response.ok) {
        // Show the API's own messages: 400 field errors, 401, 409 and 429.
        setErrors(body.error?.details ?? {});
        setFormError(body.error?.message ?? "Something went wrong");
        setSending(false);
        return;
      }

      setUser(body.data);
      router.push(next);
      router.refresh();
    } catch {
      setFormError("Could not reach the server. Please try again.");
      setSending(false);
    }
  }

  const otherMode = mode === "login" ? "register" : "login";
  const query = next === "/recipes" ? "" : `?next=${encodeURIComponent(next)}`;

  return (
    <form className="form auth-form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}

      {config.fields.map(([name, label, type, autoComplete]) => (
        <label key={name}>
          {label}
          <input
            name={name}
            type={type}
            autoComplete={autoComplete}
            value={values[name]}
            onChange={handleChange}
          />
          {errors[name] && (
            <p className="field-error" role="alert">
              {errors[name]}
            </p>
          )}
        </label>
      ))}

      <button type="submit" disabled={sending}>
        {sending ? config.sending : config.submit}
      </button>

      <p>
        {mode === "login" ? "No account yet? " : "Already have an account? "}
        <Link href={`/${otherMode}${query}`}>
          {mode === "login" ? "Register" : "Log in"}
        </Link>
      </p>
    </form>
  );
}
