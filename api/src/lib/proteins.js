// Protein options a recipe can use. Each one points at a fixed USDA FoodData Central
// food (SR Legacy), so the nutrition values are stable: a text search can return a
// different (often branded) food each time.
// Values from USDA are per 100 g of the food as listed (raw, unless the name says otherwise).
export const PROTEINS = [
  { key: "chicken_breast", name: "Chicken breast (raw)", fdcId: 171077 },
  { key: "chicken_thigh", name: "Chicken thigh (raw)", fdcId: 173627 },
  { key: "chicken_meat", name: "Chicken meat, mixed (raw)", fdcId: 171052 },
  { key: "ground_beef", name: "Ground beef, 85% lean (raw)", fdcId: 171796 },
  { key: "beef_sirloin", name: "Beef sirloin, lean (raw)", fdcId: 174763 },
  { key: "pork_loin", name: "Pork loin, lean (raw)", fdcId: 168315 },
  { key: "ground_turkey", name: "Ground turkey (raw)", fdcId: 171505 },
  { key: "salmon", name: "Salmon, Atlantic (raw)", fdcId: 175167 },
  { key: "canned_tuna", name: "Tuna, canned in water (drained)", fdcId: 171986 },
  { key: "shrimp", name: "Shrimp (raw)", fdcId: 175179 },
  { key: "egg", name: "Egg, whole (raw)", fdcId: 171287 },
  { key: "tofu", name: "Tofu, firm (raw)", fdcId: 172475 },
  { key: "lentils", name: "Lentils (dry)", fdcId: 172420 },
  { key: "chickpeas", name: "Chickpeas, canned (drained)", fdcId: 173800 },
];

export const PROTEIN_KEYS = PROTEINS.map((protein) => protein.key);

export function findProtein(key) {
  return PROTEINS.find((protein) => protein.key === key);
}
