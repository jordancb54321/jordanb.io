import countries from './countries.js';

const entries = countries.map(([id, name]) => ({
  id,
  name: new Intl.DisplayNames(['en'], { type: 'region' }).of(id.toUpperCase()) || name,
  image: './flags/' + id + '.svg',
}));

const similarFlags = ['id mc', 'td ro', 'nl lu', 'au nz', 'no sj', 'fi ax', 'fr bl mf', 'gb sh'].map(group => group.split(' '));

export function imageDeck(id, name, items, { reverse = false, description = '', question = 'What’s the name?' } = {}) {
  const list = items.map(item => item.name).sort((a, b) => a.localeCompare(b));
  const names = items.map(item => ({ id: item.id, label: item.name }));
  const images = items.map(item => ({ id: item.id, label: item.name, image: item.image }));
  const cards = items.map(item => ({ id: item.id, image: item.image, answer: item.name, photo: item.photo }));
  const modes = [
    { id: 'identify', name: 'Pick the name', question, cards, choices: names },
    { id: 'type', name: 'Type the name', question, cards, suggestions: list },
  ];

  if (reverse) {
    modes.push({
      id: 'reverse',
      name: 'Pick the flag',
      choices: images,
      cards: items.map(item => ({ id: item.id, question: item.name, answer: item.name })),
      excludeTogether: similarFlags,
    });
    Object.assign(modes[0], { name: 'Flag → pick the country', question: 'Which country flies this flag?' });
    Object.assign(modes[1], { name: 'Flag → type the country', question: 'Which country flies this flag?' });
    modes[2].name = 'Country → pick the flag';
  }

  return { id, name, description, modes };
}

export const flags = imageDeck('flags', 'Country flags', entries, {
  reverse: true,
  description: entries.length + ' countries and territories.',
});

export function readImageDeck(text) {
  const data = JSON.parse(text);
  if (!data || typeof data.name !== 'string' || !data.name.trim() || !Array.isArray(data.items) || data.items.length < 4) {
    throw new Error('Use a deck name and at least four items.');
  }
  const names = new Set();
  const items = data.items.map(item => {
    if (!item || typeof item.name !== 'string' || !item.name.trim() || typeof item.image !== 'string') {
      throw new Error('Every item needs a name and an image.');
    }
    const name = item.name.trim();
    const key = normalize(name);
    if (!key || names.has(key)) throw new Error('Item names must be unique.');
    names.add(key);

    const image = new URL(item.image, location.href);
    const embedded = /^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/]+=*$/i.test(item.image);
    if (!embedded && !(image.protocol === location.protocol && image.origin === location.origin)) {
      throw new Error('Use images on this site or embedded PNG, JPEG, WebP, or GIF images.');
    }
    return { id: key, name, image: image.href };
  });
  return imageDeck('custom:' + normalize(data.name), data.name.trim(), items);
}

export function normalize(text) {
  return text.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase().replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
}
