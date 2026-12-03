const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const value = rank => rank === 'A' ? 11 : Math.min(10, Number(rank) || 10);

// Four to eight decks, dealer stands on soft 17, doubling on any first two cards.
export function strategy(first, second, dealer) {
  const cards = [first, second];
  let total = value(first) + value(second);
  const soft = cards.includes('A');
  if (total > 21) total -= 10;
  const up = value(dealer);

  if (total >= 19) return 'Stand';
  if (soft) {
    if (total === 18) {
      if (up >= 3 && up <= 6) return 'Double';
      return up === 2 || up === 7 || up === 8 ? 'Stand' : 'Hit';
    }
    const minimum = total >= 17 ? 3 : total >= 15 ? 4 : total >= 13 ? 5 : 12;
    return up >= minimum && up <= 6 ? 'Double' : 'Hit';
  }
  if (total >= 17 || (total >= 13 && up <= 6) || (total === 12 && up >= 4 && up <= 6)) {
    return 'Stand';
  }
  if ((total === 11 && up <= 10) || (total === 10 && up <= 9) || (total === 9 && up >= 3 && up <= 6)) {
    return 'Double';
  }
  return 'Hit';
}

export const blackjack = {
  id: 'blackjack',
  name: 'Blackjack',
  description: 'Four to eight decks. Dealer stands on soft 17. Choose the best of Hit, Stand, and Double. Natural blackjacks are skipped.',
  modes: [{
    id: 'strategy',
    name: 'Basic strategy',
    question: 'What’s your play?',
    choices: ['Hit', 'Stand', 'Double'].map(label => ({ label })),
    cards: ranks.slice(0, 10).flatMap((first, index) =>
      ranks.slice(index, 10).flatMap(second => {
        if (value(first) + value(second) === 21) return [];
        return ranks.slice(0, 10).map(dealer => ({
          id: [first, second, dealer].join('-'),
          hand: { player: [first, second], dealer: [dealer] },
          answer: strategy(first, second, dealer),
        }));
      })
    ),
  }],
};
