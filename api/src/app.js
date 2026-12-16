import path from "node:path";
import express from "express";
import helmet from "helmet";
import { requestLogger } from "./middleware/request-looger.js";
import { RecipesRouter } from "./routers/recipeRouter.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import {
  getFoods,
  listProteins,
  previewNutrition,
} from "./controllers/foodController.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { MealPlansRouter } from "./routers/mealPlanRouter.js";
import { sessionMiddleware } from "./session.js";
import { AuthRouter } from "./routers/authRouter.js";

export const app = express();

// The Next.js app forwards /api requests to us. Trust its X-Forwarded-For header
// (one hop) so req.ip is the browser's address, not the Next.js server's.
app.set("trust proxy", 1);

// First, so every answer gets the security headers, even an error.
app.use(helmet());
app.use(requestLogger);
// A recipe or a login is far smaller than 10kb. Bigger bodies get 413 before any route runs.
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(import.meta.dirname, "..", "public")));
// After static files (a CSS file doesn't need a session), before the routes (they read req.session).
app.use(sessionMiddleware);
app.use("/api/auth", AuthRouter);
app.use("/api/recipe", RecipesRouter);
app.get("/api/foods/search", getFoods);
app.get("/api/proteins", listProteins);
// Signed-in only: it is used from the recipe form, and each call can use the USDA quota.
app.post("/api/nutrition/preview", requireAuth, previewNutrition);
app.use("/api/meal-plans", MealPlansRouter);
app.use(notFound);
app.use(errorHandler);
