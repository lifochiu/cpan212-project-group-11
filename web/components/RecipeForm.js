"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import NutritionTable from "./NutritionTable";

const emptyIngredient = { name: "", quantity: "", unit: "" };
const emptyProtein = { key: "", grams: "" };

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p className="field-error" role="alert">
      {message}
    </p>
  );
}

// "ingredients[0].name" (our validator) -> "ingredients.0.name" (Mongoose)
function normalizeDetails(details = {}) {
  const result = {};
  for (const [key, message] of Object.entries(details)) {
    result[key.replace(/\[(\d+)\]/g, ".$1")] = message;
  }
  return result;
}

export default function RecipeForm({ recipe, proteinOptions = [] }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const [values, setValues] = useState({
    name: recipe?.name ?? "",
    description: recipe?.description ?? "",
    category: recipe?.category ?? "",
    servings: recipe?.servings ?? "",
    prepTimeMinutes: recipe?.prepTimeMinutes ?? "",
    cookTimeMinutes: recipe?.cookTimeMinutes ?? "",
    instructions: recipe?.instructions ?? "",
  });
  const [ingredients, setIngredients] = useState(
    recipe?.ingredients ?? [emptyIngredient],
  );
  // Only key and grams are sent: the API adds the name and the nutrition.
  const [proteins, setProteins] = useState(
    (recipe?.proteins ?? []).map(({ key, grams }) => ({ key, grams })),
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  // Nutrition for the proteins as they are now. Starts with the saved values when
  // editing, and is cleared whenever a protein changes, so it is never out of date.
  const [preview, setPreview] = useState(recipe?.nutrition ?? null);
  const [previewError, setPreviewError] = useState("");
  const [previewing, setPreviewing] = useState(false);

  function updateProteins(next) {
    setProteins(next);
    setPreview(null);
    setPreviewError("");
  }

  function proteinPayload() {
    return proteins.map((item) => ({
      key: item.key,
      grams: Number(item.grams),
    }));
  }

  async function handlePreview() {
    setPreviewing(true);
    setPreviewError("");
    // Clear old protein errors, keep the others.
    const otherErrors = Object.fromEntries(
      Object.entries(errors).filter(([key]) => !key.startsWith("proteins")),
    );
    setErrors(otherErrors);

    try {
      const response = await fetch("/api/nutrition/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proteins: proteinPayload() }),
      });
      const body = await response.json();

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      if (!response.ok) {
        setErrors({ ...otherErrors, ...normalizeDetails(body.error.details) });
        setPreviewError(body.error.message);
        return;
      }
      setPreview(body.data.nutrition);
    } catch {
      setPreviewError("Could not reach the server. Please try again.");
    } finally {
      setPreviewing(false);
    }
  }

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  function changeIngredient(index, field, value) {
    setIngredients(
      ingredients.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function changeProtein(index, field, value) {
    updateProteins(
      proteins.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setErrors({});
    setFormError("");

    const payload = {
      ...values,
      servings: Number(values.servings),
      prepTimeMinutes: Number(values.prepTimeMinutes),
      cookTimeMinutes: Number(values.cookTimeMinutes),
      ingredients: ingredients.map((item) => ({
        ...item,
        quantity: Number(item.quantity),
      })),
      proteins: proteinPayload(),
    };

    try {
      const response = await fetch(
        recipe ? `/api/recipe/${recipe.id}` : "/api/recipe",
        {
          method: recipe ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const body = await response.json();

      // The session ended (or the cookie was stale): log in, then come back here.
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }

      if (!response.ok) {
        setErrors(normalizeDetails(body.error.details));
        setFormError(body.error.message);
        setSending(false);
        return;
      }
      router.push(`/recipes/${body.data.id}`);
      router.refresh();
    } catch {
      setFormError("Could not reach the server. Please try again.");
      setSending(false);
    }
  }

  function field(name, label, type = "text") {
    return (
      <label>
        {label}
        <input
          name={name}
          type={type}
          value={values[name]}
          onChange={handleChange}
        />
        <FieldError message={errors[name]} />
      </label>
    );
  }

  // Editing someone else's recipe: the API would answer 403, so don't show the form.
  if (recipe && !loading && user && user.id !== recipe.owner) {
    return (
      <p className="form-error" role="alert">
        You can only edit recipes you created.
      </p>
    );
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}

      {field("name", "Name")}
      {field("description", "Description")}

      <label>
        Category
        <select name="category" value={values.category} onChange={handleChange}>
          <option value="">Choose one</option>
          <option value="breakfast">Breakfast</option>
          <option value="lunch">Lunch</option>
          <option value="dinner">Dinner</option>
          <option value="snack">Snack</option>
        </select>
        <FieldError message={errors.category} />
      </label>

      {field("servings", "Servings", "number")}
      {field("prepTimeMinutes", "Prep time (minutes)", "number")}
      {field("cookTimeMinutes", "Cook time (minutes)", "number")}

      <fieldset>
        <legend>Ingredients</legend>
        <FieldError message={errors.ingredients} />
        {ingredients.map((item, index) => (
          <div className="ingredient" key={index}>
            {["name", "quantity", "unit"].map((key) => (
              <label key={key}>
                {key}
                <input
                  type={key === "quantity" ? "number" : "text"}
                  value={item[key]}
                  onChange={(event) =>
                    changeIngredient(index, key, event.target.value)
                  }
                />
                <FieldError message={errors[`ingredients.${index}.${key}`]} />
              </label>
            ))}
            <button
              type="button"
              onClick={() =>
                setIngredients(ingredients.filter((_, i) => i !== index))
              }
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setIngredients([...ingredients, emptyIngredient])}
        >
          Add ingredient
        </button>
      </fieldset>

      <fieldset>
        <legend>Protein (optional)</legend>
        <p className="hint">
          Pick the main protein and its weight. Calories, protein, fat and
          carbs come from USDA FoodData Central. Check them here, and they are
          saved with the recipe.
        </p>
        <FieldError message={errors.proteins} />
        {proteins.map((item, index) => (
          <div className="ingredient" key={index}>
            <label>
              protein
              <select
                value={item.key}
                onChange={(event) =>
                  changeProtein(index, "key", event.target.value)
                }
              >
                <option value="">Choose one</option>
                {proteinOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors[`proteins.${index}.key`]} />
            </label>
            <label>
              weight (g)
              <input
                type="number"
                min="1"
                max="5000"
                value={item.grams}
                onChange={(event) =>
                  changeProtein(index, "grams", event.target.value)
                }
              />
              <FieldError message={errors[`proteins.${index}.grams`]} />
            </label>
            <button
              type="button"
              onClick={() =>
                updateProteins(proteins.filter((_, i) => i !== index))
              }
            >
              Remove
            </button>
          </div>
        ))}
        <div className="protein-actions">
          <button
            type="button"
            onClick={() => updateProteins([...proteins, emptyProtein])}
          >
            Add protein
          </button>
          <button
            type="button"
            onClick={handlePreview}
            disabled={proteins.length === 0 || previewing}
          >
            {previewing ? "Checking..." : "Check nutrition"}
          </button>
        </div>
        <div aria-live="polite">
          {previewError && (
            <p className="form-error" role="alert">
              {previewError}
            </p>
          )}
          {preview && proteins.length > 0 && (
            <div className="nutrition-preview">
              <NutritionTable
                nutrition={preview}
                servings={Number(values.servings)}
              />
            </div>
          )}
        </div>
      </fieldset>

      <label>
        Instructions
        <textarea
          name="instructions"
          rows={5}
          value={values.instructions}
          onChange={handleChange}
        />
        <FieldError message={errors.instructions} />
      </label>

      <button type="submit" disabled={sending}>
        {sending ? "Saving..." : "Save recipe"}
      </button>
    </form>
  );
}
