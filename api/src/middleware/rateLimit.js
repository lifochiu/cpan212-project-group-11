import { rateLimit } from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// Used on register and login, so a script can't guess passwords by trying thousands of them.
export const loginLimiter = rateLimit({
  // How long the count lasts.
  windowMs: FIFTEEN_MINUTES,
  // How many failed tries fit in the window. (`max` is the old name of this option.)
  limit: 5,
  // The 429's body, in the same shape as our other errors, so the web forms show it.
  message: {
    error: { message: "Too many tries. Wait 15 minutes and try again." },
  },
  // A login or register that works doesn't use up a try.
  skipSuccessfulRequests: true,
  // Adds a RateLimit header that says how many tries are left.
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
