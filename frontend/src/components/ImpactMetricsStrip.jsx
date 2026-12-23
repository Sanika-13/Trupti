import {
  calculateImpactMetrics,
  CO2_KG_PER_MEAL,
  FOOD_WASTE_KG_PER_MEAL,
} from '../utils/impactMetrics';

export default function ImpactMetricsStrip({ mealsRescued, title = 'Impact Metrics' }) {
  const metrics = calculateImpactMetrics(mealsRescued);

  return (
    <section className="impact-metrics-section" aria-label={title}>
      <h2 className="section-title">{title}</h2>
      <div className="impact-metrics-strip">
        <div className="stat-card impact-metric-card">
          <div className="stat-value">{metrics.mealsRescued}</div>
          <div className="stat-label">Total Meals Rescued</div>
        </div>
        <div className="stat-card impact-metric-card">
          <div className="stat-value">{metrics.foodWasteSavedKg} kg</div>
          <div className="stat-label">Food Waste Saved</div>
        </div>
        <div className="stat-card impact-metric-card">
          <div className="stat-value">{metrics.co2PreventedKg} kg</div>
          <div className="stat-label">CO₂ Emissions Prevented</div>
        </div>
      </div>
      <p className="impact-formula-note">
        Estimates use {FOOD_WASTE_KG_PER_MEAL} kg food waste saved and {CO2_KG_PER_MEAL} kg CO₂
        prevented per rescued meal.
      </p>
    </section>
  );
}
