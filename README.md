# Application

Personal meal planner & recipe manager

# Getting started

Requirements: Node 24 and a MongoDB database (local or Atlas).

## 1. API (folder: api/)

```bash
cd api
npm install
cp .env.example .env
node -e "console.log(crypto.randomBytes(32).toString('base64'))"
npm run seed
npm run dev
```

In `api/.env`, set `MONGODB_URI`, and paste the random value the `node -e` line printed after `SESSION_SECRET=`. The API runs at http://localhost:4000.

## 2. Frontend (folder: web/)

In a second terminal:

```bash
cd web
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

# Environment variables

api/.env

- PORT: Server port. Default is 4000
- NODE_ENV: `production` when deployed. Then the session cookie is only sent over HTTPS (`secure`). Leave it as `development` on your computer.
- USDA_API_KEY: Required for the food search endpoint, for saving a recipe with proteins, and for the nutrition in the seed data. Get a free key at https://api.data.gov/signup
- MONGODB_URI: Required. The API stops with a message if it is missing.
  - Local: mongodb://127.0.0.1:27017/mealplanner
  - Atlas: copy the connection string from Connect > Drivers
- SESSION_SECRET: Required. A long random value that signs the session cookie. The API stops with a message if it is missing. Make one with `node -e "console.log(crypto.randomBytes(32).toString('base64'))"`.

web/.env.local

- API_URL: Address of the Express API, for example http://localhost:4000

# Seed data

Run `npm run seed` in api/. It deletes all users, recipes and meal plans, then creates 2 demo users, 30 recipes and 3 meal plans. Existing data is lost.

| Demo user | Name (log in with) | Email           | Password             | Owns                                       |
| --------- | ------------------ | --------------- | -------------------- | ------------------------------------------ |
| Ava       | Ava Martin         | ava@example.com | mealplanner-demo-ava | 15 recipes, the Monday and Wednesday plans |
| Sam       | Sam Lee            | sam@example.com | mealplanner-demo-sam | 15 recipes, the Tuesday plan               |

These are demo accounts for testing, not real passwords.

# Recipe list query parameters

GET /api/recipe

| Parameter | Values                                                          | Default    |
| --------- | --------------------------------------------------------------- | ---------- |
| category  | breakfast, lunch, dinner, snack                                 | all        |
| q         | Text to find in the name, not case sensitive                    | none       |
| sort      | name, cookTimeMinutes, createdAt. Put - in front for descending | -createdAt |
| page      | Positive integer                                                | 1          |
| limit     | Positive integer, maximum 50                                    | 10         |

An unknown sort or category, or an invalid page or limit, returns 400. A limit above 50 is reduced to 50.

The response contains data, total, page, limit and pages.

Example: /api/recipe?category=dinner&sort=-cookTimeMinutes&page=2&limit=4

# Nutrition from USDA FoodData Central

A recipe can list its main proteins: pick one from a fixed list (chicken breast, beef, salmon, egg, tofu, lentils and more) and enter its weight in grams. The list is in `api/src/lib/proteins.js`, and each option points at one USDA food (SR Legacy), so the values do not change between searches.

- `GET /api/proteins` returns the options for the form.
- `POST /api/nutrition/preview` with `{ "proteins": [{ "key": "egg", "grams": 100 }] }` returns the nutrition without saving anything. It needs a signed-in user. The form's Check nutrition button uses it, so the user can see the numbers before saving.
- When a recipe is created or changed with `proteins`, the API asks USDA for the calories, protein, fat and carbohydrates per 100 g, multiplies them by the weights and saves the totals in `nutrition`. The values are cached for a day.
- The recipe page shows the totals and the amounts per serving (totals ÷ servings). They cover the proteins only, not the other ingredients.
- If USDA cannot be reached, saving a recipe with proteins fails with 502 or 504 and nothing is saved. Reading recipes never calls USDA.
- `npm run seed` gives the recipes whose main ingredient is a protein a protein and nutrition. Without a working key it prints a warning and saves them without nutrition.

# Related data

A meal plan stores references to recipes. GET /api/meal-plans/:id returns the full recipes using populate.

# Authentication and security

Users register and log in, and the API remembers them with a session (express-session, stored in MongoDB with connect-mongo).

| Route                   | What it does                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| POST /api/auth/register | Creates an account (name, email, password) and logs in. 201, or 409 if the name or email is taken |
| POST /api/auth/login    | Logs in with name and password. 401 with the same message for an unknown name and a wrong password |
| POST /api/auth/logout   | Ends the session. 204                                                                              |
| GET /api/auth/me        | The signed-in user, or 401                                                                         |

- Users log in with the name they registered with, not their email. Names are unique without regard to case ("Ava Martin" and "ava martin" are the same name, and either one logs in). Emails are unique too.
- Passwords are 8 characters to 72 bytes and stored only as a bcrypt hash (bcryptjs, cost 12). The hash is never in a response.
- The session cookie `mealplanner.sid` is `httpOnly`, `sameSite: 'lax'`, and `secure` when `NODE_ENV=production`. The session id is regenerated on register and login.
- Reading recipes and meal plans is public. Creating, changing and deleting needs a signed-in user (401 without one).
- Each recipe and meal plan has an `owner`, set from the session. Only the owner can change or delete it; anyone else gets 403.
- `helmet()` adds security headers to every response.
- Register and login are rate limited with express-rate-limit: 5 failed tries per 15 minutes, then 429.
- Request bodies over 10kb get 413.
- The web app has Log in and Register pages, a header that shows who is signed in with a Log out button, and sends you to the login page from the new and edit pages when you are signed out. Edit and Delete only show on your own recipes.

No real password, connection string, API key or session secret has been committed to this repository or its history, so none had to be changed.

# Testing

The curl requests are in the Testing section of api/README.md. They use a cookie jar and run top to bottom after `npm run seed` and a fresh start of the API. On Windows, run them in Git Bash.

# AI use

Using codex for provide function example and testing code base logic
M6: Yasser used ChatGPT for CSS and React examples, GitHub commands and troubleshooting.

M5: Claude Code helped giving example and test authentication and security.

## Group 11 members:

Collins Ehikhamen
Yasser Geelle
Chiu Li Feng

## GitHub username

lifochiu
html134
mrmcmahon23-crypto

## Beyond the checklist

Dark Mode - Yasser Geelle

Users can switch between light mode and dark mode using a button in the navigation bar. The feature changes the background, text, links and form colours. It uses React useState and CSS to switch between both themes.