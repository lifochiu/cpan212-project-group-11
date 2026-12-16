import { HttpError } from "../utils/httpError.js";
import { checkOwner } from "../middleware/requireAuth.js";

import { Recipe } from "../models/recipe.js";
import { calculateNutrition } from "../services/nutritionService.js";

const SORT_FIELDS = ["name", "cookTimeMinutes", "createdAt"];
const MAX_LIMIT = 50;

function positiveInt(value, fallback, name) {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^[1-9]\d{0,5}$/.test(value)) {
    throw new HttpError(400, "Invalid query", {
      [name]: `${name} must be a positive integer`,
    });
  }
  return Number(value);
}

export async function listRecipes(req, res) {
  const { category, q, sort = "-createdAt" } = req.query;
  const page = positiveInt(req.query.page, 1, "page");
  const limit = Math.min(positiveInt(req.query.limit, 10, "limit"), MAX_LIMIT);
  const desc = String(sort).startsWith("-");
  const field = desc ? String(sort).slice(1) : sort;
  if (!SORT_FIELDS.includes(field)) {
    throw new HttpError(400, "Invalid query", {
      sort: `sort must be one of: ${SORT_FIELDS.join(",")}`,
    });
  }
  const filter = {};
  if (category) {
    if (!Recipe.schema.path("category").enumValues.includes(category)) {
      throw new HttpError(400, "Invalid query", {
        category: "unknown category",
      });
    }
    filter.category = category;
  }
  if (typeof q === "string" && q.trim()) {
    filter.name = new RegExp(RegExp.escape(q.trim()), "i");
  }
  const [data, total] = await Promise.all([
    Recipe.find(filter)
      .sort({ [field]: desc ? -1 : 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Recipe.countDocuments(filter),
  ]);

  res.json({ data, total, page, limit, pages: Math.ceil(total / limit) });
}

export async function getRecipes(req, res) {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) throw new HttpError(404, "Recipe not found");
  res.json({ data: recipe });
}

// When the body has proteins, add their names and the USDA nutrition totals.
// Nutrition is never taken from the body (validateRecipe drops it).
async function withNutrition(body) {
  if (!body.proteins) return body;
  const { proteins, nutrition } = await calculateNutrition(body.proteins);
  return { ...body, proteins, nutrition };
}

export async function createRecipes(req, res) {
  // The owner comes from the session, never from the body (validateRecipe drops unknown fields),
  // so nobody can create a recipe in someone else's name.
  const body = await withNutrition(req.body);
  const recipe = await Recipe.create({ ...body, owner: req.user._id });
  res.location(`/api/recipe/${recipe.id}`).status(201).json({ data: recipe });
}

export async function updateRecipes(req, res) {
  // Find it first, check the owner, then change it: 404, then 403, then 200.
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) throw new HttpError(404, "Recipe not found");
  checkOwner(recipe, req.user);
  recipe.set(await withNutrition(req.body));
  await recipe.save();
  res.json({ data: recipe });
}

export async function deleteRecipes(req, res) {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) throw new HttpError(404, "Recipe not found");
  checkOwner(recipe, req.user);
  await recipe.deleteOne();
  res.status(204).end();
}
