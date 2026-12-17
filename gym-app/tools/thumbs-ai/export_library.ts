// Dumps the built-in exercise library (slug, name, muscles, equipment, type, steps) to JSON for the thumbnail generator.
import { writeFileSync } from 'node:fs';
import { exerciseLibrary as library } from '../../server/src/db/exercise-library.js';
const out = library.map((e) => ({ slug: e.slug, name: e.name, muscleGroup: e.muscleGroup, secondary: e.secondaryMuscles,
  equipment: e.equipment, type: e.type, steps: e.content?.steps ?? [] }));
writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.log(out.length, 'exercises');
