// Inserts made-up demo documents into the 3 Mongo collections (upserts, so it is re-runnable).
// IDs (strain_id, batch_id, product_id) are plain numbers matching the MySQL seed data.
require('dotenv').config();
const { connectMongo, closeMongo } = require('../src/config/mongo');

// Deterministic fake DNA so the demo data is reproducible.
function fakeDna(length, seed) {
  let x = seed;
  let out = '';
  for (let i = 0; i < length; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    out += 'ACGT'[x % 4];
  }
  return out;
}

async function main() {
  const db = await connectMongo();
  const now = new Date();

  // --- genomic_sequences (one per strain, 15) ---
  const genomic = db.collection('genomic_sequences');
  await genomic.createIndex({ strain_id: 1 }, { unique: true });
  const note = 'Demo data - not a real genome.';
  // [strain_id, length_bp, method, updated_by_lab_id]
  const seqs = [
    [1, 240, 'Illumina MiSeq', 15],
    [2, 300, 'Oxford Nanopore', 2],
    [3, 180, 'Illumina MiSeq', 4],
    [4, 360, 'PacBio HiFi', 10],
    [5, 280, 'Illumina NovaSeq', 2],
    [6, 220, 'Oxford Nanopore', 4],
    [7, 420, 'PacBio HiFi', 4],
    [8, 200, 'Illumina MiSeq', 5],
    [9, 260, 'Ion Torrent', 5],
    [10, 190, 'Illumina iSeq', 6],
    [11, 340, 'PacBio HiFi', 7],
    [12, 230, 'Illumina MiSeq', 11],
    [13, 210, 'Oxford Nanopore', 4],
    [14, 310, 'Illumina NovaSeq', 12],
    [15, 170, 'Ion Torrent', 4],
  ];
  for (const [strain_id, len, method, lab] of seqs) {
    const sequence = fakeDna(len, strain_id * 7919);
    await genomic.replaceOne(
      { strain_id },
      {
        strain_id,
        sequence,
        length_bp: sequence.length,
        sequencing_method: method,
        notes: note,
        updated_by_lab_id: lab,
        updated_at: now,
      },
      { upsert: true }
    );
  }

  // --- sensory_profiles (one per batch, 15; attribute keys differ per product) ---
  const sensory = db.collection('sensory_profiles');
  await sensory.createIndex({ batch_id: 1 }, { unique: true });
  // [batch_id, product_name, attributes, tasting_notes, logged_by_lab_id]
  const profiles = [
    [1, 'Kanjika', { sourness: 7, mustard_pungency: 5, salt_balance: 6, color_depth: 9, clarity: 8 }, 'Deep purple, bright sour taste, mild mustard heat.', 15],
    [2, 'Akhuni', { umami: 9, pungency: 8, stickiness: 6, ammonia_note: 7, smokiness: 8 }, 'Strong smoky aroma, deep umami.', 2],
    [3, 'Gundruk', { sourness: 8, earthiness: 6, leaf_texture: 5, tanginess: 7 }, 'Tangy and earthy, good in soup.', 4],
    [4, 'Handia', { sweetness: 5, alcohol_warmth: 6, creaminess: 7, fizz: 3 }, 'Mildly sweet and creamy rice beer.', 10],
    [5, 'Hawaijar', { stickiness: 8, ammonia_note: 6, nuttiness: 5, aroma_intensity: 7, thread_length_cm: 4 }, 'Sticky threads, nutty and pungent.', 2],
    [6, 'Kinema', { ropiness: 8, nutty_aroma: 6, saltiness: 4, funk: 9 }, 'Very ropy with a heavy funk; batch flagged for safety.', 4],
    [7, 'Bhaati Jaanr', { sweetness: 6, tartness: 4, rice_aroma: 8, turbidity: 7 }, 'Soft rice aroma, cloudy and lightly tart.', 4],
    [8, 'Idli batter', { softness: 9, sponginess: 8, sourness: 3, whiteness: 8, batter_aroma: 6 }, 'Light, fluffy idlis with gentle sour note.', 5],
    [9, 'Dosa batter', { crispness: 9, golden_color: 8, sourness: 4, fermentation_aroma: 5 }, 'Crisp edges and even golden colour.', 5],
    [10, 'Dhokla batter', { sponginess: 8, sweet_tang_balance: 7, moisture: 6, yellow_color: 9 }, 'Spongy and moist with balanced sweet-tang.', 6],
    [11, 'Appam batter', { lace_edge_crispness: 8, center_softness: 9, coconut_aroma: 7, sweetness: 5, yeastiness: 4 }, 'Lacy edges, pillowy centre, coconut aroma.', 7],
    [12, 'Kalari', { milkiness: 8, elasticity: 6, saltiness: 3, tang: 5, chewiness: 7 }, 'Mild milky cheese with a springy bite; batch isolated.', 11],
    [13, 'Chhurpi', { hardness: 9, chewiness: 9, sharpness: 6, dryness: 8 }, 'Very hard and chewy, sharp aged flavour.', 4],
    [14, 'Tungrymbai', { pungency: 7, umami: 8, stickiness: 5, ginger_spice: 6, bitterness: 3 }, 'Pungent with ginger and sesame notes.', 12],
    [15, 'Sinki', { sourness: 9, pungent_smell: 8, dryness: 7, saltiness: 4, smell_intensity: 9 }, 'Intensely sour and aromatic; keeps well.', 4],
  ];
  for (const [batch_id, product_name, attributes, tasting_notes, lab] of profiles) {
    await sensory.replaceOne(
      { batch_id },
      { batch_id, product_name, attributes, tasting_notes, logged_by_lab_id: lab, updated_at: now },
      { upsert: true }
    );
  }

  // --- regional_recipe_variants (18 across the 15 products) ---
  const recipes = db.collection('regional_recipe_variants');
  await recipes.createIndex({ product_id: 1 });
  // [product_id, region, recipe_text, ambient_humidity_pct, climate_notes, added_by_lab_id]
  const variants = [
    [1, 'Punjab', 'Slice black carrots, add mustard seed powder, red chilli and salt to water in a glass jar, and sun-ferment for 4 days.', 45, 'Dry sunny winters suit this drink.', 15],
    [1, 'Uttar Pradesh', 'Use a clay pot, add beetroot with the black carrot for colour, and ferment 5 days on a covered terrace.', 55, 'Cooler nights lengthen fermentation by a day.', 15],
    [2, 'Nagaland', 'Boil soybeans until soft, wrap in banana leaves, ferment near the hearth for 4 days, then pound with chilli and salt.', 78, 'Warm smoky kitchens speed fermentation.', 2],
    [3, 'Sikkim', 'Wilt mustard leaves, pack tightly in an earthen pot, press with a stone, sun-dry after 7 days.', 65, 'Cool hills slow the process; dry in sun.', 4],
    [3, 'Darjeeling', 'Use mustard, radish and cauliflower leaves, wilt for a day, ferment in a bamboo basket lined with leaves for 6 days.', 70, 'Misty weather means a longer sun-drying step.', 4],
    [4, 'Odisha', 'Cook rice, cool, mix with ranu starter cakes, ferment in a clay pot for 3 days, dilute with water.', 70, 'Best in warm weather around 30 C.', 10],
    [4, 'Jharkhand', 'Use red rice with ranu cakes of local herbs, ferment 4 days in a sealed pot buried in cool earth.', 60, 'Cool earth keeps the brew from turning sharp.', 10],
    [5, 'Manipur', 'Steam soybeans, pack in a lined bamboo basket, and ferment for 3 days until sticky threads form.', 82, 'Humid monsoon months give the best texture.', 2],
    [6, 'Sikkim', 'Boil soybeans, drain, pound lightly, wrap in fern leaves and ferment above the stove for 3 days.', 68, 'Kitchen warmth is key in cold months.', 4],
    [7, 'Sikkim', 'Steam rice, spread to cool, mix with marcha starter, pack in a covered jar for 4 days, then add water for jaanr.', 66, 'Marcha works best at 25 to 30 C.', 4],
    [8, 'Tamil Nadu', 'Soak rice and urad dal separately, grind together with salt, and ferment overnight until doubled.', 80, 'Hot humid nights ferment in 8 hours.', 5],
    [9, 'Karnataka', 'Grind rice, urad dal and a spoon of poha with fenugreek, ferment 10 hours; thin before pouring.', 72, 'Add a pinch of sugar in cooler weather.', 5],
    [10, 'Gujarat', 'Whisk besan with curd, ginger-chilli paste and water, rest 6 hours, add fruit salt just before steaming.', 50, 'Dry heat ferments quickly; cover well.', 6],
    [11, 'Kerala', 'Grind soaked rice with coconut and a little cooked rice, add toddy or yeast, ferment 6 hours.', 85, 'High coastal humidity.', 7],
    [12, 'Jammu', 'Boil whole milk, curdle with whey, drain in muslin and press into discs; ferment lightly for a day.', 40, 'Cool dry weather suits the cheese.', 11],
    [13, 'Sikkim', 'Churn curd for butter, heat the buttermilk, strain curds in cloth, smoke-dry for two weeks.', 60, 'Cold dry air helps the hardening.', 4],
    [14, 'Meghalaya', 'Boil soybeans, wrap in leaves, ferment 4 days near the fire, pound with ginger, sesame and chilli.', 80, 'Warm humid kitchens give strong aroma.', 12],
    [15, 'Sikkim', 'Pickle radish taproots in a pit or earthen jar for 20 days, then sun-dry on straw mats.', 62, 'Needs a few clear dry days for drying.', 4],
  ];
  for (const [product_id, region, recipe_text, ambient_humidity_pct, climate_notes, lab] of variants) {
    await recipes.replaceOne(
      { product_id, region },
      { product_id, region, recipe_text, ambient_humidity_pct, climate_notes, added_by_lab_id: lab, created_at: now },
      { upsert: true }
    );
  }

  console.log('Mongo demo data seeded.');
  await closeMongo();
}

main().catch(async (err) => {
  console.error('Mongo seed failed:', err.message);
  await closeMongo();
  process.exit(1);
});
