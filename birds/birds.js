import birdPhotos from './bird-photos.js?v=2';
import { imageDeck } from '/study/decks.js?v=3';

const items = birdPhotos.map(item => ({
  ...item,
  image: new URL(item.image, import.meta.url).href,
}));

export const birds = imageDeck('san-lameer-birds', 'Birds of San Lameer', items, {
  description: birdPhotos.length + ' birds to identify.',
  question: 'Which bird is this?',
});
