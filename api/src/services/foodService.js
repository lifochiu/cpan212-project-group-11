import { HttpError } from "../utils/httpError.js";
import { TtlCache } from "../lib/cache.js";

const USDA_BASE_URL = "https://api.nal.usda.gov/fdc/v1";
const foodCache = new TtlCache(60);
// A food's nutrient values almost never change, so keep them for a day.
const nutrientCache = new TtlCache(24 * 60 * 60);
const nutrientNumbers = ["203", "204", "205", "208"];

// USDA nutrient number -> our field name
const NUTRIENT_FIELDS = {
  203: "protein",
  204: "fat",
  205: "carbs",
  208: "calories",
};

// Calls the USDA API and returns the parsed JSON, or throws an HttpError (502 / 504).
async function fetchUsda(path, params) {
  const apiKey = process.env.USDA_API_KEY;
  if (!apiKey) throw new HttpError(500, "USDA API key is not configured");

  const url = new URL(`${USDA_BASE_URL}${path}`);
  url.searchParams.set("api_key", apiKey);
  for (const [name, value] of params) {
    url.searchParams.append(name, value);
  }

  const signal = AbortSignal.timeout(5000);
  try {
    const response = await fetch(url, { signal });
    if (!response.ok)
      throw new HttpError(502, "External food API returned an error");
    return await response.json();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (signal.aborted) throw new HttpError(504, "External food API timed out");
    throw new HttpError(502, "Unable to retrieve food data");
  }
}

export async function searchFoods(query) {
  const cacheKey = query.trim().toLowerCase();
  const cached = foodCache.get(cacheKey);

  if (cached !== undefined) {
    console.log(`[cache hit] food search: ${cacheKey}`);
    return cached;
  }

  const externalData = await fetchUsda("/foods/search", [
    ["query", cacheKey],
    ["pageSize", "1"],
  ]);
  if (!Array.isArray(externalData.foods))
    throw new HttpError(502, "External food API returned invalid data");

  const foods = externalData.foods.map((food) => ({
    id: food.fdcId,
    name: food.description,

    nutrients: (food.foodNutrients ?? [])
      .filter((nutrient) =>
        nutrientNumbers.includes(String(nutrient.nutrientNumber)),
      )
      .map((nutrient) => ({
        number: String(nutrient.nutrientNumber),
        name: nutrient.nutrientName,
        value: nutrient.value,
        unit: nutrient.unitName,
      })),
  }));

  foodCache.set(cacheKey, foods);
  return foods;
}

// Returns a Map of fdcId -> { calories, protein, fat, carbs } per 100 g.
// Asks USDA only for the ids that are not cached yet, all in one request.
export async function getNutrientsByIds(fdcIds) {
  const result = new Map();
  const missing = [];

  for (const id of new Set(fdcIds)) {
    const cached = nutrientCache.get(id);
    if (cached !== undefined) result.set(id, cached);
    else missing.push(id);
  }
  if (missing.length === 0) return result;

  const foods = await fetchUsda("/foods", [
    ["fdcIds", missing.join(",")],
    ["format", "abridged"],
    ...nutrientNumbers.map((number) => ["nutrients", number]),
  ]);
  if (!Array.isArray(foods))
    throw new HttpError(502, "External food API returned invalid data");

  for (const food of foods) {
    const per100g = { calories: 0, protein: 0, fat: 0, carbs: 0 };
    for (const nutrient of food.foodNutrients ?? []) {
      const field = NUTRIENT_FIELDS[nutrient.number];
      if (field && Number.isFinite(nutrient.amount)) {
        per100g[field] = nutrient.amount;
      }
    }
    nutrientCache.set(food.fdcId, per100g);
    result.set(food.fdcId, per100g);
  }

  // USDA leaves out ids it does not know. Better to fail than to save wrong totals.
  if (missing.some((id) => !result.has(id)))
    throw new HttpError(502, "External food API is missing a food");

  return result;
}
