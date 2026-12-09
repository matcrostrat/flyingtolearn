// Sticker content: data only.
// Ids are permanent once shipped: saved data is keyed by them (D2). Never rename or reuse an id.
// To retire a Sticker, leave it in the list (or migrate). Book display order = array order.
// All art is one emoji (a base code point, plus U+FE0F where needed), Unicode 12 or older, nothing scary, no star (Stars are a separate term).

export const STICKERS = [
  { id: 'plane', art: '🛩️' },
  { id: 'trex', art: '🦖' },
  { id: 'rocket', art: '🚀' },
  { id: 'volcano', art: '🌋' },
  { id: 'rainbow', art: '🌈' },
  { id: 'elephant', art: '🐘' },
  { id: 'longneck', art: '🦕' },
  { id: 'planet', art: '🪐' },
  { id: 'dolphin', art: '🐬' },
  { id: 'lion', art: '🦁' },
  { id: 'tornado', art: '🌪️' },
  { id: 'turtle', art: '🐢' },
  { id: 'octopus', art: '🐙' },
  { id: 'unicorn', art: '🦄' },
  { id: 'penguin', art: '🐧' },
  { id: 'owl', art: '🦉' },
  { id: 'giraffe', art: '🦒' },
  { id: 'panda', art: '🐼' },
  { id: 'fox', art: '🦊' },
  { id: 'whale', art: '🐳' },
  { id: 'butterfly', art: '🦋' },
  { id: 'ladybug', art: '🐞' },
  { id: 'sunflower', art: '🌻' },
  { id: 'crab', art: '🦀' },
  { id: 'moon', art: '🌙' },
  { id: 'helicopter', art: '🚁' },
  { id: 'balloon', art: '🎈' },
  { id: 'sailboat', art: '⛵' },
  { id: 'train', art: '🚂' },
  { id: 'parrot', art: '🦜' },
];

export const STICKER_IDS = STICKERS.map((s) => s.id);
