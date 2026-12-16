const NUTRITION_ROWS = [
  ["calories", "Calories", "kcal"],
  ["protein", "Protein", "g"],
  ["fat", "Fat", "g"],
  ["carbs", "Carbohydrates", "g"],
];

function format(value, unit) {
  return unit === "kcal" ? Math.round(value) : Math.round(value * 10) / 10;
}

// Shows nutrition totals and the amount per serving. The API stores only the totals;
// per serving is worked out here, so it follows the servings.
// Used on the recipe page and for the preview in the recipe form.
export default function NutritionTable({ nutrition, servings }) {
  const validServings = Number.isInteger(servings) && servings >= 1;

  return (
    <>
      <table className="nutrition">
        <thead>
          <tr>
            <th scope="col">Nutrient</th>
            <th scope="col">Total</th>
            <th scope="col">Per serving</th>
          </tr>
        </thead>
        <tbody>
          {NUTRITION_ROWS.map(([field, label, unit]) => (
            <tr key={field}>
              <th scope="row">{label}</th>
              <td>
                {format(nutrition[field], unit)} {unit}
              </td>
              <td>
                {validServings
                  ? `${format(nutrition[field] / servings, unit)} ${unit}`
                  : "–"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">
        From the protein only, using USDA FoodData Central values per 100 g.
      </p>
    </>
  );
}
