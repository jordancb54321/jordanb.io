import birdPhotos from './bird-photos.js?v=2';
import { imageDeck } from './decks.js?v=3';

export const birds = imageDeck('san-lameer-birds', 'Birds of San Lameer', birdPhotos, {
  description: birdPhotos.length + ' birds from the Common Birds of San Lameer poster.',
  question: 'Which bird is this?',
});
