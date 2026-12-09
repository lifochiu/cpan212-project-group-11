import { HttpError } from "../utils/httpError.js";
import { User } from "../models/user.js";

// 401: "log in first". Runs before any route that needs a signed-in user.
export async function requireAuth(req, res, next) {
  // express-session already found the session from the cookie.
  const userId = req.session.userId;
  if (!userId) {
    throw new HttpError(401, "Log in to do this");
  }

  // The session only holds an id. If the account was deleted since, that counts as logged out.
  const user = await User.findById(userId);
  if (!user) {
    throw new HttpError(401, "Log in to do this");
  }

  // Every controller after this finds out who is asking with req.user.
  req.user = user;
  next();
}

// 403: "we know who you are, and this isn't yours".
// owner is an ObjectId, not a string, so it's compared with equals() instead of ===.
export function checkOwner(item, user) {
  if (!item.owner || !item.owner.equals(user._id)) {
    throw new HttpError(403, "Only the owner can change this");
  }
}
