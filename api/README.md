# Testing

These curl requests run top to bottom. On Windows, run them in Git Bash.

Before you start:

1. In `api/`, run `npm run seed`. It creates the two demo users below and gives one of Ava's recipes and one of Ava's meal plans fixed ids, so the requests below can use them.
2. Start the API with `npm run dev` (or restart it if it is already running). The login limit counts failed tries in the API's memory, and a fresh start sets the count to 0.
3. Run the requests from the `api/` folder. The ones that need a login use the cookie jar `jar.txt`: `-c jar.txt` saves the session cookie and `-b jar.txt` sends it back, the way a browser does.

| Demo user | Name (log in with) | Email           | Password             |
| --------- | ------------------ | --------------- | -------------------- |
| Ava       | Ava Martin         | ava@example.com | mealplanner-demo-ava |
| Sam       | Sam Lee            | sam@example.com | mealplanner-demo-sam |

These are demo accounts made by the seed script, not real passwords.

| Fixed id                 | What it is                                       |
| ------------------------ | ------------------------------------------------ |
| 675000000000000000000001 | Recipe "Scrambled Eggs on Toast", owned by Ava   |
| 675000000000000000000101 | Meal plan "Monday", owned by Ava                 |

## Reading data (public)

### 1. List with filter, sort and pagination

Expected status: 200 OK

```bash
curl -i "http://localhost:4000/api/recipe?category=dinner&sort=-cookTimeMinutes&page=2&limit=4"
```

### 2. One recipe

Expected status: 200 OK. The recipe has an `owner` id.

```bash
curl -i "http://localhost:4000/api/recipe/675000000000000000000001"
```

### 3. Sort field not on the allowlist

Expected status: 400 Bad Request

```bash
curl -i "http://localhost:4000/api/recipe?sort=abc"
```

### 4. Badly formed id

Expected status: 404 Not Found

```bash
curl -i "http://localhost:4000/api/recipe/bad"
```

### 5. Unknown endpoint

Expected status: 404 Not Found

```bash
curl -i "http://localhost:4000/api/xxx"
```

### 6. Meal plan with populated recipes

Expected status: 200 OK. `recipes` holds the full recipes.

```bash
curl -i "http://localhost:4000/api/meal-plans/675000000000000000000101"
```

### 7. Food search (external USDA API)

Expected status: 200 OK. Needs a valid `USDA_API_KEY` in `.env` and the USDA API to be up.

```bash
curl -i "http://localhost:4000/api/foods/search?q=chicken"
```

### 7b. Protein options for the recipe form

Expected status: 200 OK. A list of `{ key, name }`, for example `chicken_breast`. The list and the USDA food each key uses are in `src/lib/proteins.js`.

```bash
curl -i "http://localhost:4000/api/proteins"
```

### 8. Security headers from helmet

Expected: `Content-Security-Policy`, `X-Content-Type-Options: nosniff` and other headers, and no `X-Powered-By`.

```bash
curl -I "http://localhost:4000/api/recipe?limit=1"
```

## Signed out: 401

### 9. Who am I, with no cookie

Expected status: 401 Unauthorized, `"Log in to do this"`

```bash
curl -i "http://localhost:4000/api/auth/me"
```

### 10. Create a recipe with no cookie

Expected status: 401 Unauthorized, `"Log in to do this"`. Every POST, PATCH and DELETE on recipes and meal plans needs a signed-in user.

```bash
curl -i -X POST "http://localhost:4000/api/recipe" \
  -H "Content-Type: application/json" \
  -d '{"name":"Tomato Rice","description":"Rice cooked with tomatoes.","category":"dinner","servings":2,"prepTimeMinutes":5,"cookTimeMinutes":20,"ingredients":[{"name":"Rice","quantity":150,"unit":"g"}],"instructions":"Cook the rice with the tomatoes."}'
```

## Register, log out, log in

### 11. Register with a short password

Expected status: 400 Bad Request, `"Password must be at least 8 characters"`

```bash
curl -i -X POST "http://localhost:4000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"New User","email":"new@example.com","password":"short"}'
```

### 12. Register

Expected status: 201 Created, and a `Set-Cookie: mealplanner.sid=...; HttpOnly; SameSite=Lax` header. The answer has no `passwordHash`.

```bash
curl -i -c jar.txt -b jar.txt -X POST "http://localhost:4000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"New User","email":"new@example.com","password":"new-user-password"}'
```

### 13. Register a name that is taken

Expected status: 409 Conflict, `"This name is already taken"`. Names don't depend on case, so "new user" is the same as "New User". (An email that is taken also gets 409.)

```bash
curl -i -X POST "http://localhost:4000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"new user","email":"other@example.com","password":"new-user-password"}'
```

### 14. Who am I

Expected status: 200 OK, New User

```bash
curl -i -c jar.txt -b jar.txt "http://localhost:4000/api/auth/me"
```

### 15. Log out

Expected status: 204 No Content

```bash
curl -i -c jar.txt -b jar.txt -X POST "http://localhost:4000/api/auth/logout"
```

### 16. Who am I, after logging out

Expected status: 401 Unauthorized

```bash
curl -i -c jar.txt -b jar.txt "http://localhost:4000/api/auth/me"
```

### 17. Log in with the wrong password

Expected status: 401 Unauthorized, `"Name or password is incorrect"`

```bash
curl -i -X POST "http://localhost:4000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"name":"Ava Martin","password":"wrong-password"}'
```

### 18. Log in with a name that has no account

Expected status: 401 Unauthorized, with the same message as 17, so nobody can use the form to find out who has an account.

```bash
curl -i -X POST "http://localhost:4000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"name":"Nobody","password":"wrong-password"}'
```

## Someone else's data: 403

### 19. Log in as Sam

Expected status: 200 OK, Sam Lee

```bash
curl -i -c jar.txt -b jar.txt -X POST "http://localhost:4000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"name":"Sam Lee","password":"mealplanner-demo-sam"}'
```

### 20. Sam changes Ava's recipe

Expected status: 403 Forbidden, `"Only the owner can change this"`

```bash
curl -i -c jar.txt -b jar.txt -X PATCH "http://localhost:4000/api/recipe/675000000000000000000001" \
  -H "Content-Type: application/json" \
  -d '{"servings": 3}'
```

### 21. Sam deletes Ava's recipe

Expected status: 403 Forbidden. The recipe is still there.

```bash
curl -i -c jar.txt -b jar.txt -X DELETE "http://localhost:4000/api/recipe/675000000000000000000001"
```

### 22. Sam changes Ava's meal plan

Expected status: 403 Forbidden

```bash
curl -i -c jar.txt -b jar.txt -X PATCH "http://localhost:4000/api/meal-plans/675000000000000000000101" \
  -H "Content-Type: application/json" \
  -d '{"name": "Sam was here"}'
```

### 23. Sam creates a recipe

Expected status: 201 Created. `owner` is Sam's id, even though the body tries to set someone else.

```bash
curl -i -c jar.txt -b jar.txt -X POST "http://localhost:4000/api/recipe" \
  -H "Content-Type: application/json" \
  -d '{"name":"Tomato Rice","description":"Rice cooked with tomatoes.","category":"dinner","servings":2,"prepTimeMinutes":5,"cookTimeMinutes":20,"ingredients":[{"name":"Rice","quantity":150,"unit":"g"},{"name":"Tomato","quantity":2,"unit":"piece"}],"instructions":"Cook the rice with the tomatoes.","owner":"675000000000000000000999"}'
```

## The owner: 200 and 204

### 24. Log in as Ava

Expected status: 200 OK, Ava Martin. The new login replaces Sam's cookie in the jar.

```bash
curl -i -c jar.txt -b jar.txt -X POST "http://localhost:4000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"name":"Ava Martin","password":"mealplanner-demo-ava"}'
```

### 25. Ava changes her recipe

Expected status: 200 OK, servings is 3

```bash
curl -i -c jar.txt -b jar.txt -X PATCH "http://localhost:4000/api/recipe/675000000000000000000001" \
  -H "Content-Type: application/json" \
  -d '{"servings": 3}'
```

### 26. Validation failure: servings cannot be 0

Expected status: 400 Bad Request

```bash
curl -i -c jar.txt -b jar.txt -X PATCH "http://localhost:4000/api/recipe/675000000000000000000001" \
  -H "Content-Type: application/json" \
  -d '{"servings": 0}'
```

### 27. Mongoose validation error: servings above 50

Expected status: 400 Bad Request

```bash
curl -i -c jar.txt -b jar.txt -X PATCH "http://localhost:4000/api/recipe/675000000000000000000001" \
  -H "Content-Type: application/json" \
  -d '{"servings": 999}'
```

### 27b. Ava adds proteins: nutrition from USDA

Expected status: 200 OK. Needs a valid `USDA_API_KEY`. `proteins` now has the names, and `nutrition` holds the totals for 100 g egg and 200 g chicken breast: 383 kcal and 57.6 g protein.

```bash
curl -i -c jar.txt -b jar.txt -X PATCH "http://localhost:4000/api/recipe/675000000000000000000001" \
  -H "Content-Type: application/json" \
  -d '{"proteins":[{"key":"egg","grams":100},{"key":"chicken_breast","grams":200}]}'
```

### 27b-2. Preview nutrition without saving

Expected status: 200 OK. `data.nutrition` is 383 kcal and 57.6 g protein, and the recipe is not changed. Without a cookie the answer is 401.

```bash
curl -i -c jar.txt -b jar.txt -X POST "http://localhost:4000/api/nutrition/preview" \
  -H "Content-Type: application/json" \
  -d '{"proteins":[{"key":"egg","grams":100},{"key":"chicken_breast","grams":200}]}'
```

### 27c. Protein that is not on the list

Expected status: 400 Bad Request, with `proteins[0].key` and `proteins[0].grams` in `details`.

```bash
curl -i -c jar.txt -b jar.txt -X PATCH "http://localhost:4000/api/recipe/675000000000000000000001" \
  -H "Content-Type: application/json" \
  -d '{"proteins":[{"key":"dragon","grams":0}]}'
```

### 28. Ava changes her meal plan

Expected status: 200 OK

```bash
curl -i -c jar.txt -b jar.txt -X PATCH "http://localhost:4000/api/meal-plans/675000000000000000000101" \
  -H "Content-Type: application/json" \
  -d '{"name": "Monday (updated)"}'
```

### 29. Ava deletes her recipe

Expected status: 204 No Content

```bash
curl -i -c jar.txt -b jar.txt -X DELETE "http://localhost:4000/api/recipe/675000000000000000000001"
```

### 30. Log out

Expected status: 204 No Content

```bash
curl -i -c jar.txt -b jar.txt -X POST "http://localhost:4000/api/auth/logout"
```

## Limits

### 31. Request body bigger than 10kb

Expected status: 413, `"Request body is too big. The limit is 10kb."`

```bash
curl -i -X POST "http://localhost:4000/api/recipe" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$(head -c 20000 /dev/zero | tr '\0' x)\"}"
```

### 32. Too many failed logins

Expected: `401` then `429` five times. Register and login share one limit of 5 failed tries per 15 minutes, and requests 11, 13, 17 and 18 above already used 4 of them. The 429 body is `"Too many tries. Wait 15 minutes and try again."`

```bash
for i in 1 2 3 4 5 6; do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST "http://localhost:4000/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"name":"Ava Martin","password":"wrong-password"}'
done
```

### 33. Clean up

`jar.txt` holds a session cookie. Delete it.

```bash
rm -f jar.txt
```

To run the requests again, run `npm run seed` and restart the API first.
