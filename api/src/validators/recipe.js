import { PROTEIN_KEYS } from "../lib/proteins.js";

const MAX_PROTEINS = 20;

// Checks a list of { key, grams }. Used by recipes and by the nutrition preview.
// Returns the clean list (or undefined when something is wrong) and the errors,
// keyed like "proteins[0].grams".
export function validateProteins(list) {
  const errors = {};
  if (!Array.isArray(list)) {
    return { errors: { proteins: "proteins must be an array" } };
  }
  if (list.length > MAX_PROTEINS) {
    return {
      errors: { proteins: `proteins can have at most ${MAX_PROTEINS} items` },
    };
  }

  const proteins = [];
  list.forEach((protein, index) => {
    const path = `proteins[${index}]`;
    if (typeof protein !== "object" || protein === null || Array.isArray(protein)) {
      errors[path] = "each protein must be an object";
      return;
    }
    //protein.key
    if (!PROTEIN_KEYS.includes(protein.key)) {
      errors[`${path}.key`] = "choose a protein from the list";
    }
    //protein.grams
    if (!Number.isFinite(protein.grams) || protein.grams < 1 || protein.grams > 5000) {
      errors[`${path}.grams`] = "grams must be a number from 1 to 5000";
    }

    if (!errors[`${path}.key`] && !errors[`${path}.grams`]) {
      proteins.push({ key: protein.key, grams: protein.grams });
    }
  });

  return {
    proteins: proteins.length === list.length ? proteins : undefined,
    errors,
  };
}

export function validateRecipeInput(body, { partial = false } = {}) {
  if (typeof body !== "object" || body == null || Array.isArray(body))
    return {
      value: {},
      errors: { body: "Need send a JSON object" },
    };

  const value = {};
  const errors = {};
  const shouldValidate = (field) => !partial || Object.hasOwn(body, field);

  //name
  if (shouldValidate("name")) {
    if (typeof body.name !== "string" || body.name.trim() === "") {
      errors.name = "name must be a non-empty string";
    } else {
      value.name = body.name.trim();
    }
  }

  //description
  if (shouldValidate("description")) {
    if (
      typeof body.description !== "string" ||
      body.description.trim() === ""
    ) {
      errors.description = "description must be a non-empty string";
    } else {
      value.description = body.description.trim();
    }
  }

  //category
  if (shouldValidate("category")) {
    if (!["breakfast", "lunch", "dinner", "snack"].includes(body.category)) {
      errors.category =
        "category must be one of: breakfast, lunch, dinner, snack";
    } else {
      value.category = body.category;
    }
  }

  //servings
  if (shouldValidate("servings")) {
    if (!Number.isInteger(body.servings) || body.servings < 1) {
      errors.servings = "servings must be an integer >= 1";
    } else {
      value.servings = body.servings;
    }
  }

  //prepTimeMinutes
  if (shouldValidate("prepTimeMinutes")) {
    if (!Number.isInteger(body.prepTimeMinutes) || body.prepTimeMinutes < 1) {
      errors.prepTimeMinutes = "prepTimeMinutes must be an integer >= 1";
    } else {
      value.prepTimeMinutes = body.prepTimeMinutes;
    }
  }

  //cookTimeMinutes
  if (shouldValidate("cookTimeMinutes")) {
    if (!Number.isInteger(body.cookTimeMinutes) || body.cookTimeMinutes < 1) {
      errors.cookTimeMinutes = "cookTimeMinutes must be an integer >= 1";
    } else {
      value.cookTimeMinutes = body.cookTimeMinutes;
    }
  }

  //ingredients
  if (shouldValidate("ingredients")) {
    if (!Array.isArray(body.ingredients) || body.ingredients.length === 0) {
      errors.ingredients = "ingredients must be a non-empty array";
    } else {
      const ingredients = [];
      body.ingredients.forEach((ingredient, index) => {
        const path = `ingredients[${index}]`;
        if (
          typeof ingredient !== "object" ||
          ingredient === null ||
          Array.isArray(ingredient)
        ) {
          errors[path] = "each ingredient must be an object";
          return;
        }
        //ingredient.name
        if (
          typeof ingredient.name !== "string" ||
          ingredient.name.trim() === ""
        ) {
          errors[`${path}.name`] = "name must be a non-empty string";
        }
        //ingredient.quantity
        if (!Number.isFinite(ingredient.quantity) || ingredient.quantity <= 0) {
          errors[`${path}.quantity`] = "quantity must be a number > 0";
        }
        //ingredient.unit
        if (
          typeof ingredient.unit !== "string" ||
          ingredient.unit.trim() === ""
        ) {
          errors[`${path}.unit`] = "unit must be a non-empty string";
        }

        if (
          !errors[`${path}.name`] &&
          !errors[`${path}.quantity`] &&
          !errors[`${path}.unit`]
        ) {
          ingredients.push({
            name: ingredient.name.trim(),
            quantity: ingredient.quantity,
            unit: ingredient.unit.trim(),
          });
        }
      });
      if (ingredients.length === body.ingredients.length) {
        value.ingredients = ingredients;
      }
    }
  }
  //proteins (optional, also on create)
  if (Object.hasOwn(body, "proteins")) {
    const result = validateProteins(body.proteins);
    Object.assign(errors, result.errors);
    if (result.proteins) value.proteins = result.proteins;
  }

  //instructions
  if (shouldValidate("instructions")) {
    if (
      typeof body.instructions !== "string" ||
      body.instructions.trim() === ""
    ) {
      errors.instructions = "instructions must be a non-empty string";
    } else {
      value.instructions = body.instructions.trim();
    }
  }
  return { value, errors };
}
