import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { Recipe } from "./models/recipe.js";
import { MealPlan } from "./models/mealPlan.js";
import { User, BCRYPT_COST } from "./models/user.js";
import { PROTEINS, findProtein } from "./lib/proteins.js";
import { calculateNutrition } from "./services/nutritionService.js";
import { getNutrientsByIds } from "./services/foodService.js";

// Demo accounts for class and the curl tests in README.md. Not real passwords.
const sampleUsers = [
  { name: "Ava Martin", email: "ava@example.com", password: "mealplanner-demo-ava" },
  { name: "Sam Lee", email: "sam@example.com", password: "mealplanner-demo-sam" },
];

// Fixed ids so the curl tests in README.md can use them after every seed.
const AVA_RECIPE_ID = "675000000000000000000001"; // Scrambled Eggs on Toast
const AVA_PLAN_ID = "675000000000000000000101"; // Monday

// [name, category, servings, prep minutes, cook minutes, main ingredient]
const rows = [
  ["Scrambled Eggs on Toast", "breakfast", 1, 5, 5, "Egg"],
  ["Banana Oatmeal", "breakfast", 1, 5, 10, "Rolled oats"],
  ["Blueberry Pancakes", "breakfast", 4, 10, 15, "Flour"],
  ["Veggie Omelette", "breakfast", 1, 8, 7, "Egg"],
  ["French Toast", "breakfast", 2, 5, 10, "Bread"],
  ["Breakfast Burrito", "breakfast", 2, 10, 12, "Tortilla"],
  ["Baked Granola", "breakfast", 8, 10, 30, "Rolled oats"],
  ["Shakshuka", "breakfast", 2, 10, 25, "Tomato"],
  ["Chicken Rice Bowl", "lunch", 2, 10, 25, "Chicken breast"],
  ["Tuna Melt", "lunch", 1, 5, 8, "Canned tuna"],
  ["Lentil Soup", "lunch", 4, 10, 35, "Lentils"],
  ["Grilled Cheese", "lunch", 1, 3, 6, "Cheddar"],
  ["Chicken Quesadilla", "lunch", 2, 10, 10, "Chicken breast"],
  ["Vegetable Fried Rice", "lunch", 3, 10, 12, "Cooked rice"],
  ["Tomato Soup", "lunch", 4, 10, 30, "Tomato"],
  ["Falafel Wrap", "lunch", 2, 20, 15, "Chickpeas"],
  ["Tomato Pasta", "dinner", 2, 5, 20, "Dry pasta"],
  ["Beef Stir Fry", "dinner", 3, 15, 12, "Beef strips"],
  ["Baked Salmon", "dinner", 2, 10, 18, "Salmon fillet"],
  ["Vegetable Curry", "dinner", 4, 15, 30, "Potato"],
  ["Turkey Chili", "dinner", 6, 15, 45, "Ground turkey"],
  ["Roast Chicken", "dinner", 4, 15, 75, "Whole chicken"],
  ["Mushroom Risotto", "dinner", 3, 10, 35, "Arborio rice"],
  ["Shrimp Tacos", "dinner", 3, 15, 8, "Shrimp"],
  ["Tofu Noodle Soup", "dinner", 2, 10, 15, "Tofu"],
  ["Roasted Chickpeas", "snack", 4, 5, 30, "Chickpeas"],
  ["Baked Apple Slices", "snack", 2, 5, 20, "Apple"],
  ["Popcorn", "snack", 2, 1, 5, "Popcorn kernels"],
  ["Sweet Potato Fries", "snack", 3, 10, 25, "Sweet potato"],
  ["Zucchini Muffins", "snack", 12, 15, 22, "Zucchini"],
];

// Main ingredient -> protein key in lib/proteins.js. Recipes not listed have no protein.
const proteinOf = {
  Egg: "egg",
  "Chicken breast": "chicken_breast",
  "Canned tuna": "canned_tuna",
  Lentils: "lentils",
  Chickpeas: "chickpeas",
  "Beef strips": "beef_sirloin",
  "Salmon fillet": "salmon",
  "Ground turkey": "ground_turkey",
  "Whole chicken": "chicken_meat",
  Shrimp: "shrimp",
  Tofu: "tofu",
};

const recipes = rows.map(([name, category, servings, prep, cook, main], index) => ({
  ...(index === 0 && { _id: AVA_RECIPE_ID }),
  name,
  description: `${name}, a simple ${category} recipe made with ${main.toLowerCase()}.`,
  category,
  servings,
  prepTimeMinutes: prep,
  cookTimeMinutes: cook,
  ingredients: [
    { name: main, quantity: 100 * servings, unit: "g" },
    { name: "Olive oil", quantity: 1, unit: "tbsp" },
    { name: "Salt", quantity: 1, unit: "pinch" },
  ],
  instructions: `Prepare the ${main.toLowerCase()} for ${prep} minutes. Cook with the olive oil and salt for ${cook} minutes, then serve.`,
  proteins: proteinOf[main]
    ? [{ key: proteinOf[main], grams: 100 * servings }]
    : [],
}));

// Adds protein names and USDA nutrition to every recipe. The first call fetches every
// protein in one USDA request and caches it, so the per-recipe calls need no request.
// Without a working USDA key the recipes are saved without nutrition, and editing a
// recipe later fills it in.
async function addNutrition(list) {
  try {
    await getNutrientsByIds(PROTEINS.map((protein) => protein.fdcId));
    return await Promise.all(
      list.map(async (recipe) => ({
        ...recipe,
        ...(await calculateNutrition(recipe.proteins)),
      })),
    );
  } catch (error) {
    console.warn(`Nutrition skipped (${error.message}). Check USDA_API_KEY.`);
    return list.map(({ proteins, ...recipe }) => ({
      ...recipe,
      proteins: proteins.map((protein) => ({
        ...protein,
        name: findProtein(protein.key).name,
      })),
    }));
  }
}

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is missing.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI);

  await MealPlan.deleteMany();
  await Recipe.deleteMany();
  await User.deleteMany();

  const [ava, sam] = await User.insertMany(
    await Promise.all(
      sampleUsers.map(async ({ password, ...user }) => ({
        ...user,
        passwordHash: await bcrypt.hash(password, BCRYPT_COST),
      })),
    ),
  );

  // Ava owns every other recipe (starting with the first), Sam the rest.
  const saved = await Recipe.insertMany(
    (await addNutrition(recipes)).map((recipe, index) => ({
      ...recipe,
      owner: index % 2 === 0 ? ava._id : sam._id,
    })),
  );
  const idOf = (name) => saved.find((recipe) => recipe.name === name).id;

  const plans = await MealPlan.insertMany([
    {
      _id: AVA_PLAN_ID,
      owner: ava._id,
      name: "Monday",
      date: "2026-11-23",
      recipes: [
        idOf("Banana Oatmeal"),
        idOf("Lentil Soup"),
        idOf("Baked Salmon"),
      ],
    },
    {
      owner: sam._id,
      name: "Tuesday",
      date: "2026-11-24",
      recipes: [
        idOf("Veggie Omelette"),
        idOf("Tuna Melt"),
        idOf("Turkey Chili"),
      ],
    },
    {
      owner: ava._id,
      name: "Wednesday",
      date: "2026-11-25",
      recipes: [idOf("French Toast"), idOf("Vegetable Curry")],
    },
  ]);

  console.log(
    `Seeded 2 users, ${saved.length} recipes and ${plans.length} meal plans.`,
  );
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
