// Skill content: data only.
// Skill ids are permanent once shipped: saved Skill Records are keyed by them (D4). Never rename or reuse an id.
// Labels are Grown-up-facing and may change freely. Array order = row order in the progress table.
// Only count.groups10 and sort.shape are recorded in r1; the rest are recorded from their Missions' first Releases.

export const SKILLS = [
  { id: 'count.groups10', track: 'counting', label: 'Counting groups to 10' },
  { id: 'count.add5', track: 'counting', label: 'Adding within 5' },
  { id: 'sort.shape', track: 'sorting', label: 'Sorting by shape' },
  { id: 'sort.color', track: 'sorting', label: 'Sorting by color' },
  { id: 'sort.odd', track: 'sorting', label: 'Odd one out' },
  { id: 'sound.m', track: 'sounds', label: 'Letter sound m' },
  { id: 'sound.s', track: 'sounds', label: 'Letter sound s' },
  { id: 'sound.a', track: 'sounds', label: 'Letter sound a' },
  { id: 'sound.e', track: 'sounds', label: 'Letter sound ē' },
];

export const SKILL_IDS = SKILLS.map((s) => s.id);
