import { Router } from "express";
import { register, login, logout, me } from "../controllers/authController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { loginLimiter } from "../middleware/rateLimit.js";

export const AuthRouter = Router();

// loginLimiter runs before the controller: it counts the try and calls next(), or answers 429.
AuthRouter.post("/register", loginLimiter, register);
AuthRouter.post("/login", loginLimiter, login);
AuthRouter.post("/logout", logout);
AuthRouter.get("/me", requireAuth, me);
