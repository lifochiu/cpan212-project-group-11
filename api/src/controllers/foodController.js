import { searchFoods } from "../services/foodService.js";
import { HttpError } from "../utils/httpError.js";
import { PROTEINS } from "../lib/proteins.js";
import { validateProteins } from "../validators/recipe.js";
import { calculateNutrition } from "../services/nutritionService.js";

// The protein options for the recipe form.
export function listProteins(req, res) {
  res.json({ data: PROTEINS.map(({ key, name }) => ({ key, name })) });
}

// Works out the nutrition for { proteins: [{ key, grams }] } without saving anything,
// so the recipe form can show it before the user saves.
export async function previewNutrition(req, res) {
  const { proteins, errors } = validateProteins(req.body?.proteins);
  if (Object.keys(errors).length > 0) {
    throw new HttpError(400, "Validation failed", errors);
  }
  res.json({ data: await calculateNutrition(proteins) });
}

export async function getFoods(req, res) {
  const query = req.query.q;

  if (typeof query !== "string" || !query.trim()) {
    throw new HttpError(400, "Query parameter q is required");
  }

  const foods = await searchFoods(query);

  res.json({
    data: foods,
  });
}
