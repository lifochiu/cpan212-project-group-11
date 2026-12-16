import { getFromApi } from "@/lib/api";
import RecipeForm from "@/components/RecipeForm";

export default async function NewRecipePage() {
  const proteinOptions = await getFromApi("/api/proteins");

  return (
    <>
      <h1>New recipe</h1>
      <RecipeForm proteinOptions={proteinOptions?.data ?? []} />
    </>
  );
}
