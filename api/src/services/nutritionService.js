import { findProtein } from "../lib/proteins.js";
import { getNutrientsByIds } from "./foodService.js";

const round1 = (value) => Math.round(value * 10) / 10;

// proteins: [{ key, grams }] (already validated).
// Returns the proteins with their display name, and the nutrition totals of all of
// them together, or null when there are none.
export async function calculateNutrition(proteins) {
  const named = proteins.map(({ key, grams }) => ({
    key,
    name: findProtein(key).name,
    grams,
  }));
  if (named.length === 0) return { proteins: named, nutrition: null };

  const per100g = await getNutrientsByIds(
    named.map(({ key }) => findProtein(key).fdcId),
  );

  const total = { calories: 0, protein: 0, fat: 0, carbs: 0 };
  for (const { key, grams } of named) {
    const values = per100g.get(findProtein(key).fdcId);
    for (const field of Object.keys(total)) {
      total[field] += (values[field] * grams) / 100;
    }
  }

  return {
    proteins: named,
    nutrition: {
      calories: Math.round(total.calories),
      protein: round1(total.protein),
      fat: round1(total.fat),
      carbs: round1(total.carbs),
    },
  };
}
