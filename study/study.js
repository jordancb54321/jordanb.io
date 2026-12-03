import { blackjack } from './blackjack.js';
import { flags, normalize, readImageDeck } from './decks.js';

const decks = [blackjack, flags];
const storageKey = 'jordanb-study-v1';
const day = 86_400_000;
const $ = id => document.getElementById(id);
const deckSelect = $('deck');
const modeSelect = $('mode');
const answers = $('answers');
const next = $('next');
let reviews = {};
let deck;
let mode;
let card;
let active = false;

try {
  reviews = JSON.parse(localStorage.getItem(storageKey)) ?? {};
} catch {
  // Practice remains available when storage is unavailable.
}

function node(tag, content, className) {
  const element = document.createElement(tag);
  if (content) element.textContent = content;
  if (className) element.className = className;
  return element;
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function reviewKey(item) {
  return JSON.stringify([deck.id, mode.id, item.id]);
}

function image(src, alt) {
  const img = node('img', '', 'flag');
  img.src = src;
  img.alt = alt;
  return img;
}

function showHand(hand) {
  const table = node('div', '', 'playing-table');
  const suits = shuffle(['♠', '♥', '♣', '♦']);
  for (const [label, ranks] of [['Dealer', hand.dealer], ['Your hand', hand.player]]) {
    const group = node('div');
    const row = node('div', '', 'playing-cards');
    for (const rank of ranks) {
      const suit = suits.pop();
      row.append(node('span', rank + suit, 'playing-card' + ('♥♦'.includes(suit) ? ' red' : '')));
    }
    group.append(node('p', label), row);
    table.append(group);
  }
  return table;
}

function chooseCard(focus = false) {
  const now = Date.now();
  const others = mode.cards.filter(item => item !== card);
  const candidates = others.length ? others : mode.cards;
  const due = mode.cards.filter(item => (reviews[reviewKey(item)]?.due ?? 0) <= now);
  const ready = shuffle(candidates.filter(item => due.includes(item)));
  const overdue = ready.filter(item => reviews[reviewKey(item)]);
  const earliest = (a, b) => reviews[reviewKey(a)].due - reviews[reviewKey(b)].due;
  card = overdue.sort(earliest)[0] ?? ready[0] ?? shuffle(candidates).sort(earliest)[0];
  $('progress').textContent = due.length ? due.length + ' ready to review' : 'Practice ahead';
  $('question').textContent = card.question ?? mode.question;
  $('prompt').replaceChildren();
  if (card.hand) $('prompt').append(showHand(card.hand));
  if (card.image) $('prompt').append(image(card.image, deck === flags ? 'Flag to identify' : 'Image to identify'));
  $('feedback').textContent = '';
  answers.replaceChildren();
  next.hidden = true;
  active = true;
  if (mode.suggestions) renderTyping();
  else renderChoices();
  if (focus) $('question').focus();
}

function renderTyping() {
  const input = node('input');
  input.name = 'guess';
  input.required = true;
  input.placeholder = deck === flags ? 'Type a country' : 'Type a name';
  input.setAttribute('aria-label', input.placeholder);
  input.setAttribute('list', 'answer-suggestions');
  input.autocomplete = 'off';
  const suggestions = node('datalist');
  suggestions.id = 'answer-suggestions';
  for (const name of mode.suggestions) suggestions.append(new Option(name));
  const submit = node('button', 'Check answer', 'button button-primary');
  submit.type = 'submit';
  answers.append(input, suggestions, submit);
}

function renderChoices() {
  let options = mode.choices;
  if (options.length >= 4) {
    const correct = options.find(option => option.label === card.answer);
    const similar = mode.excludeTogether?.find(group => group.includes(card.id)) ?? [];
    const distractors = shuffle(options.filter(option => option !== correct && !similar.includes(option.id)));
    options = shuffle([correct, ...distractors.slice(0, 3)]);
  }
  for (const [index, option] of options.entries()) {
    const button = node('button', option.image ? '' : option.label, 'button button-secondary');
    button.type = 'button';
    button.value = option.label;
    if (option.image) {
      button.classList.add('flag-choice');
      button.append(image(option.image, 'Flag option ' + (index + 1)));
    }
    button.addEventListener('click', () => grade(option.label));
    answers.append(button);
  }
}

function grade(guess) {
  if (!active || !normalize(guess)) return;
  active = false;
  const correct = normalize(guess) === normalize(card.answer);
  const key = reviewKey(card);
  const days = correct ? Math.min(180, (reviews[key]?.days || 0.5) * 2) : 0;
  reviews[key] = { days, due: Date.now() + (correct ? days * day : 60_000) };
  try {
    localStorage.setItem(storageKey, JSON.stringify(reviews));
  } catch {
    // Keep this session's progress in memory.
  }
  for (const control of answers.querySelectorAll('button, input')) {
    control.disabled = true;
    if (control.value === card.answer) control.dataset.result = 'correct';
    else if (control.value === guess && control.type === 'button') control.dataset.result = 'incorrect';
    if (control.classList.contains('flag-choice')) {
      const alt = control.value === card.answer ? control.value + ' — correct flag' : control.value;
      control.querySelector('img').alt = alt;
    }
  }
  if (mode.id === 'reverse') {
    const buttons = [...answers.querySelectorAll('button')];
    const position = buttons.findIndex(button => button.value === card.answer) + 1;
    $('feedback').textContent = (correct ? 'Correct. ' : 'Incorrect. ') + 'Flag ' + position + ' is ' + card.answer + '.';
  } else {
    $('feedback').textContent = (correct ? 'Correct. ' : 'Incorrect. ') + 'Answer: ' + card.answer + '.';
  }
  next.hidden = false;
  next.focus();
}

function selectMode() {
  mode = deck.modes[modeSelect.selectedIndex];
  card = undefined;
  chooseCard();
}

function selectDeck() {
  deck = decks[deckSelect.selectedIndex];
  modeSelect.replaceChildren(...deck.modes.map(item => new Option(item.name)));
  $('rules').textContent = deck.description;
  selectMode();
}

deckSelect.replaceChildren(...decks.map(item => new Option(item.name)));
deckSelect.addEventListener('change', selectDeck);
modeSelect.addEventListener('change', selectMode);
next.addEventListener('click', () => chooseCard(true));
answers.addEventListener('submit', event => {
  event.preventDefault();
  if (mode.suggestions) grade(answers.elements.guess.value);
});
$('file').addEventListener('change', async event => {
  const [file] = event.target.files;
  if (!file) return;
  try {
    if (file.size > 20_000_000) throw new Error('Choose a deck file under 20 MB.');
    const imported = readImageDeck(await file.text());
    let index = decks.findIndex(item => item.id === imported.id);
    if (index < 0) index = decks.length;
    decks[index] = imported;
    deckSelect.replaceChildren(...decks.map(item => new Option(item.name)));
    deckSelect.selectedIndex = index;
    selectDeck();
    $('import-status').textContent = imported.name + ' is ready for this session.';
  } catch (error) {
    $('import-status').textContent = error instanceof SyntaxError ? 'Choose a valid JSON deck file.' : error.message;
  } finally {
    event.target.value = '';
  }
});
selectDeck();
