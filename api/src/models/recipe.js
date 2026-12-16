import { Schema, model } from "mongoose";
import { PROTEIN_KEYS } from "../lib/proteins.js";

const ingredientSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    quantity: {
      type: Number,
      required: true,
      min: [0.01, "quantity must be > 0"],
    },
    unit: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
  },
  { _id: false },
);

// A protein picked from the list in lib/proteins.js, with its weight in grams.
const proteinSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      enum: PROTEIN_KEYS,
    },
    // Copied from the list when saving, so pages can show it without the list.
    name: {
      type: String,
      required: true,
    },
    grams: {
      type: Number,
      required: true,
      min: [1, "grams must be >= 1"],
      max: [5000, "grams must be <= 5000"],
    },
  },
  { _id: false },
);

// Totals of all the proteins together, from USDA FoodData Central.
const nutritionSchema = new Schema(
  {
    calories: { type: Number, required: true, min: 0 },
    protein: { type: Number, required: true, min: 0 },
    fat: { type: Number, required: true, min: 0 },
    carbs: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const recipeScheme = new Schema(
  {
    name: {
      type: String,
      required: [true, "name is required"],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: [true, "description is required"],
      trim: true,
      maxlength: 500,
    },
    category: {
      type: String,
      required: true,
      enum: ["breakfast", "lunch", "dinner", "snack"],
    },
    servings: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
    },
    prepTimeMinutes: {
      type: Number,
      required: true,
      min: 1,
      max: 1440,
    },
    cookTimeMinutes: {
      type: Number,
      required: true,
      min: 1,
      max: 1440,
    },
    ingredients: {
      type: [ingredientSchema],
      validate: {
        validator: (list) => list.length > 0,
        message: "at least one ingredient is required",
      },
    },
    instructions: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    proteins: {
      type: [proteinSchema],
      default: [],
    },
    // Set by the API from `proteins` on every save. null when there are no proteins.
    nutrition: {
      type: nutritionSchema,
      default: null,
    },
    // The user who created the recipe. Set from the session, never from the body.
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (doc, ret) => {
        delete ret._id;
      },
    },
  },
);
export const Recipe = model("Recipe", recipeScheme);
