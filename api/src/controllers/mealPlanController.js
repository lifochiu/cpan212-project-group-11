import { MealPlan } from "../models/mealPlan.js";
import { HttpError } from "../utils/httpError.js";
import { checkOwner } from "../middleware/requireAuth.js";

const FIELDS = ["name", "date", "recipes"];

function pickFields(body) {
  const value = {};
  for (const field of FIELDS) {
    if (body?.[field] !== undefined) value[field] = body[field];
  }
  return value;
}

export async function listMealPlans(req, res) {
  const plans = await MealPlan.find().sort({ date: 1, _id: 1 });
  res.json({ data: plans });
}

export async function getMealPlan(req, res) {
  const plan = await MealPlan.findById(req.params.id).populate("recipes");
  if (!plan) throw new HttpError(404, "Meal plan not found");
  res.json({ data: plan });
}

export async function createMealPlan(req, res) {
  // The owner comes from the session, never from the body (pickFields drops it).
  const plan = await MealPlan.create({
    ...pickFields(req.body),
    owner: req.user._id,
  });
  res.location(`/api/meal-plans/${plan.id}`).status(201).json({ data: plan });
}

export async function updateMealPlan(req, res) {
  // Find it first, check the owner, then change it: 404, then 403, then 200.
  const plan = await MealPlan.findById(req.params.id);
  if (!plan) throw new HttpError(404, "Meal plan not found");
  checkOwner(plan, req.user);
  plan.set(pickFields(req.body));
  await plan.save();
  res.json({ data: plan });
}

export async function deleteMealPlan(req, res) {
  const plan = await MealPlan.findById(req.params.id);
  if (!plan) throw new HttpError(404, "Meal plan not found");
  checkOwner(plan, req.user);
  await plan.deleteOne();
  res.status(204).end();
}
