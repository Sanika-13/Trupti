export const FOOD_WASTE_KG_PER_MEAL = 0.4;
export const CO2_KG_PER_MEAL = 1;

const roundToOneDecimal = (value) => Math.round(value * 10) / 10;

export const calculateImpactMetrics = (mealsRescued = 0) => {
  const safeMeals = Number(mealsRescued) || 0;

  return {
    mealsRescued: safeMeals,
    foodWasteSavedKg: roundToOneDecimal(safeMeals * FOOD_WASTE_KG_PER_MEAL),
    co2PreventedKg: roundToOneDecimal(safeMeals * CO2_KG_PER_MEAL),
  };
};
