import session from "express-session";
import { MongoStore } from "connect-mongo";

// These checks run as soon as app.js imports this file, before the server starts.
const secret = process.env.SESSION_SECRET;
if (!secret) {
  console.error("SESSION_SECRET is missing. Copy .env.example to .env and set it.");
  process.exit(1);
}

const mongoUrl = process.env.MONGODB_URI;
if (!mongoUrl) {
  console.error("MONGODB_URI is missing. Copy .env.example to .env and set it.");
  process.exit(1);
}

export const SESSION_COOKIE_NAME = "mealplanner.sid";
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

// Sessions live in MongoDB, not in memory, so restarting the API doesn't log everyone out.
const store = MongoStore.create({ mongoUrl, collectionName: "sessions" });

const cookieSettings = {
  // JavaScript in the page can't read this cookie, so an injected script can't steal it.
  httpOnly: true,
  // The browser doesn't send the cookie when another site posts a form to this API.
  sameSite: "lax",
  // Only over HTTPS. localhost is plain http, so this is on only when deployed.
  secure: process.env.NODE_ENV === "production",
  maxAge: SEVEN_DAYS,
};

export const sessionMiddleware = session({
  name: SESSION_COOKIE_NAME,
  // Signs the cookie. A cookie someone changed by hand no longer matches, and is ignored.
  secret,
  store,
  // Don't save a session that didn't change.
  resave: false,
  // Don't make a session (or send a cookie) until someone logs in.
  saveUninitialized: false,
  cookie: cookieSettings,
});
