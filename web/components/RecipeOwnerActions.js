"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

// Edit and Delete only appear for the user who created the recipe.
// The API still checks it (403), this only hides buttons that wouldn't work.
export default function RecipeOwnerActions({ recipe }) {
  const { user } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  if (!user || user.id !== recipe.owner) return null;

  async function handleDelete() {
    if (!window.confirm(`Delete "${recipe.name}"? This can't be undone.`)) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/recipe/${recipe.id}`, { method: "DELETE" });
      if (!response.ok) {
        const body = await response.json();
        setError(body.error?.message ?? "Could not delete the recipe");
        setDeleting(false);
        return;
      }
      router.push("/recipes");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      setDeleting(false);
    }
  }

  return (
    <div className="owner-actions">
      <Link href={`/recipes/${recipe.id}/edit`}>Edit recipe</Link>
      <button type="button" onClick={handleDelete} disabled={deleting}>
        {deleting ? "Deleting..." : "Delete recipe"}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
