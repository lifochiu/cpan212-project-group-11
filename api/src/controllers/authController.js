import bcrypt from "bcryptjs";
import { User, BCRYPT_COST, NAME_COLLATION } from "../models/user.js";
import { HttpError } from "../utils/httpError.js";
import { startUserSession, endUserSession } from "../utils/session.js";
import { SESSION_COOKIE_NAME } from "../session.js";

const DUPLICATE_KEY = 11000;
// The same message for an unknown name and a wrong password, so this form
// can't be used to find out who has an account.
const LOGIN_FAILED = "Name or password is incorrect";

// POST /api/auth/register
export async function register(req, res) {
  const body = req.body ?? {};

  // The schema only sees the hash, so the password rules are checked here.
  const password = body.password;
  if (typeof password !== "string" || password.length < 8) {
    throw new HttpError(400, "Validation failed", {
      password: "Password must be at least 8 characters",
    });
  }
  // bcrypt only reads the first 72 bytes. truncates() counts bytes, not letters.
  if (bcrypt.truncates(password)) {
    throw new HttpError(400, "Validation failed", {
      password: "Password must be 72 bytes or fewer",
    });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  // Only text goes into the model, and the hash goes in, never the password.
  const user = new User({
    name: typeof body.name === "string" ? body.name : undefined,
    email: typeof body.email === "string" ? body.email : undefined,
    passwordHash,
  });

  try {
    await user.save();
  } catch (error) {
    if (error.code === DUPLICATE_KEY) {
      // keyPattern says which unique index refused it: name or email.
      if (error.keyPattern?.name) {
        throw new HttpError(409, "This name is already taken", {
          name: "Already taken. Choose another name.",
        });
      }
      throw new HttpError(409, "An account with this email already exists", {
        email: "Already registered",
      });
    }
    throw error;
  }

  await startUserSession(req, user);
  res.status(201).json({ data: user });
}

// POST /api/auth/login
export async function login(req, res) {
  const name = req.body?.name;
  const password = req.body?.password;
  // Someone could send {"name": {"$ne": null}} instead of text, or nothing at all.
  if (typeof name !== "string" || typeof password !== "string") {
    throw new HttpError(401, LOGIN_FAILED);
  }

  // The name the user registered with, in any case: "ava martin" finds "Ava Martin".
  const user = await User.findOne({ name: name.trim() }).collation(
    NAME_COLLATION,
  );
  if (!user) {
    throw new HttpError(401, LOGIN_FAILED);
  }

  // compare() hashes what was typed with the salt stored in passwordHash.
  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new HttpError(401, LOGIN_FAILED);
  }

  await startUserSession(req, user);
  res.json({ data: user });
}

// POST /api/auth/logout
export async function logout(req, res) {
  await endUserSession(req);
  res.clearCookie(SESSION_COOKIE_NAME);
  res.status(204).end();
}

// GET /api/auth/me (requireAuth runs first and sets req.user)
export async function me(req, res) {
  res.json({ data: req.user });
}
