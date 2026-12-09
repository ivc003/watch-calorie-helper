const ITEMS: { title: string; body: string; source?: { label: string; url: string } }[] = [
  {
    title: 'Resting energy (BMR)',
    body: 'Mifflin-St Jeor: 10 × weight(kg) + 6.25 × height(cm) − 5 × age, then +5 for men, −161 for women, or −78 (the average) if you prefer not to say.',
    source: {
      label: 'Mifflin et al., Am J Clin Nutr 1990',
      url: 'https://pubmed.ncbi.nlm.nih.gov/2305711/',
    },
  },
  {
    title: 'Daily burn (TDEE)',
    body: 'BMR × an activity factor: 1.2 sedentary, 1.375 light, 1.55 moderate, 1.725 very active, 1.9 athlete.',
  },
  {
    title: 'Calorie target',
    body: 'Pace is a % of body weight per week (lose 0.25 / 0.5 / 0.75%, gain 0.25 / 0.5%, never more than 1%). One kg of body weight ≈ 7,700 kcal, so the daily change = weekly kg × 7,700 ÷ 7.',
  },
  {
    title: 'Safety rails',
    body: 'Never below 1,200 kcal (women), 1,500 (men) or 1,350 (unspecified); a deficit of at most 25% of TDEE; goal weights must keep BMI ≥ 18.5; adults 18–80 only. If a rail slows your pace, the timeline gets longer and we tell you.',
  },
  {
    title: 'Macros',
    body: 'Protein 1.6 g/kg when losing or gaining, 1.2 g/kg when maintaining (using goal weight if BMI ≥ 30). Fat 27% of calories, at least 0.6 g/kg. Carbs fill the rest. Fiber 14 g per 1,000 kcal.',
    source: {
      label: 'Dietary Guidelines for Americans 2020–2025',
      url: 'https://www.dietaryguidelines.gov/',
    },
  },
  {
    title: 'Projection',
    body: 'A week-by-week simulation: weight changes by (target − TDEE at that weight) × 7 ÷ 7,700, and TDEE is recalculated as you get lighter, so the curve flattens instead of falling in a straight line. Capped at 104 weeks.',
    source: {
      label: 'Hall et al., Lancet 2011 (why static rules overestimate loss)',
      url: 'https://pubmed.ncbi.nlm.nih.gov/21872751/',
    },
  },
  {
    title: 'Trend weight',
    body: 'An exponentially smoothed moving average (α = 0.1) of your weigh-ins, with missing days interpolated, so day-to-day water swings don’t hide real progress. Status compares the trend to the projection within a ±1% band.',
  },
  {
    title: 'Nutrition data',
    body: 'Every ingredient is pinned to a USDA FoodData Central entry (public domain), fetched once at build time. Per-serving numbers are summed from ingredient weights.',
    source: { label: 'USDA FoodData Central', url: 'https://fdc.nal.usda.gov/' },
  },
];

export function AboutMath() {
  return (
    <div>
      <dl className="space-y-4">
        {ITEMS.map((i) => (
          <div key={i.title}>
            <dt className="font-semibold">{i.title}</dt>
            <dd className="mt-0.5 text-[15px] leading-snug text-text-2">
              {i.body}
              {i.source && (
                <>
                  {' '}
                  <a
                    href={i.source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-text underline underline-offset-2"
                  >
                    {i.source.label}
                  </a>
                  .
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 rounded-control bg-orange/15 p-3 text-[15px]">
        <span className="font-semibold">Not medical advice.</span> WATCH gives estimates for healthy
        adults. If you are pregnant, have a medical condition, a history of disordered eating, or
        take medication that affects weight, talk to a doctor or registered dietitian first.
      </p>
    </div>
  );
}
