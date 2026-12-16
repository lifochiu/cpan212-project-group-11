import { notFound } from "next/navigation";
import { getFromApi } from "@/lib/api";
import RecipeOwnerActions from "@/components/RecipeOwnerActions";
import NutritionTable from "@/components/NutritionTable";

export default async function RecipePage({ params }) {
  const { id } = await params;
  const result = await getFromApi(`/api/recipe/${encodeURIComponent(id)}`);
  if (!result) notFound();

  const recipe = result.data;
  return (
    <>
      <h1>{recipe.name}</h1>
      <p>{recipe.description}</p>
      <p>
        {recipe.category}, serves {recipe.servings}, prep{" "}
        {recipe.prepTimeMinutes} min, cook {recipe.cookTimeMinutes} min
      </p>
      <h2>Ingredients</h2>
      <ul>
        {recipe.ingredients.map((ingredient, index) => (
          <li key={index}>
            {ingredient.quantity} {ingredient.unit} {ingredient.name}
          </li>
        ))}
      </ul>
      {recipe.proteins?.length > 0 && (
        <>
          <h2>Protein</h2>
          <ul>
            {recipe.proteins.map((protein, index) => (
              <li key={index}>
                {protein.grams} g {protein.name}
              </li>
            ))}
          </ul>
        </>
      )}
      {recipe.nutrition && (
        <>
          <h2>Nutrition</h2>
          <NutritionTable
            nutrition={recipe.nutrition}
            servings={recipe.servings}
          />
        </>
      )}
      <h2>Instructions</h2>
      <p>{recipe.instructions}</p>
      <RecipeOwnerActions recipe={recipe} />
    </>
  );
}
