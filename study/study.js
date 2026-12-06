import { flags, normalize, readImageDeck } from './decks.js?v=3';
import { birds } from '/birds/birds.js?v=2';

const decks = document.body.hasAttribute('data-bird-quiz') ? [birds] : [birds, flags];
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
let remaining = [];
let roundSize = 0;
let correctCount = 0;
let roundComplete = false;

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
  card = remaining.shift();
  $('progress').textContent = 'Card ' + (roundSize - remaining.length) + ' of ' + roundSize;
  $('question').textContent = card.question ?? mode.question;
  $('prompt').replaceChildren();
  if (card.hand) $('prompt').append(showHand(card.hand));
  if (card.image) {
    const photo = image(card.image, deck === flags ? 'Flag to identify' : 'Image to identify');
    if (card.photo) {
      const enlarge = node('button', '', 'photo-button');
      enlarge.type = 'button';
      enlarge.setAttribute('aria-label', 'Enlarge bird photo');
      const label = node('span', 'Enlarge', 'enlarge-label');
      enlarge.append(photo, label);
      enlarge.addEventListener('click', () => {
        const viewer = $('photo-view');
        viewer.querySelector('img').src = card.image;
        viewer.showModal();
      });
      $('prompt').append(enlarge);
    } else {
      $('prompt').append(photo);
    }
  }
  $('feedback').replaceChildren();
  delete $('feedback').dataset.result;
  $('photo-credit').replaceChildren();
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
  input.placeholder = deck === flags ? 'Type a country' : deck === birds ? 'Type a bird name' : 'Type a name';
  input.setAttribute('aria-label', input.placeholder);
  input.autocomplete = 'off';
  input.autocapitalize = 'off';
  input.spellcheck = false;
  input.setAttribute('aria-describedby', 'completion-hint');

  const field = node('div', '', 'completion-field');
  const preview = node('div', '', 'completion-preview');
  preview.setAttribute('aria-hidden', 'true');
  const prefix = node('span', '', 'completion-prefix');
  const suffix = node('span');
  preview.append(prefix, suffix);
  field.append(preview, input);

  const hint = node('p', 'Type part of a name. Tap a suggestion or press Tab to use it.', 'completion-hint');
  hint.id = 'completion-hint';
  const controls = node('div', '', 'suggestion-controls');
  controls.hidden = true;
  const accept = node('button', '', 'button button-secondary accept-completion');
  accept.type = 'button';
  const another = node('button', 'Next match', 'button button-secondary');
  another.type = 'button';
  controls.append(accept, another);
  const submit = node('button', 'Check answer', 'button button-primary');
  submit.type = 'submit';
  answers.append(field, hint, controls, submit);

  const names = mode.suggestions.map(name => ({ name, key: normalize(name) }));
  let previousQuery;
  let matches = [];
  let index = 0;
  let suggestion;

  function updateSuggestion() {
    const value = input.value;
    const atEnd = input.selectionStart === value.length && input.selectionEnd === value.length;
    const query = atEnd ? normalize(value) : '';
    if (query !== previousQuery) {
      previousQuery = query;
      index = 0;
      matches = [];
      if (query && !names.some(item => item.key === query)) {
        const tokens = query.split(' ');
        const prefixes = names.filter(item => item.key.startsWith(query));
        const partials = names.filter(item => !item.key.startsWith(query) &&
          tokens.every(token => item.key.split(' ').some(word => word.startsWith(token))));
        matches = prefixes.concat(partials);
      }
    }
    suggestion = matches[index]?.name;
    prefix.textContent = value;
    const literalPrefix = suggestion?.toLowerCase().startsWith(value.toLowerCase());
    suffix.textContent = literalPrefix ? suggestion.slice(value.length) : '';
    preview.scrollLeft = input.scrollLeft;
    controls.hidden = !suggestion;
    another.hidden = matches.length < 2;
    accept.textContent = suggestion || '';
    accept.setAttribute('aria-label', 'Use suggestion: ' + (suggestion || ''));
  }

  function cycle(direction) {
    index = (index + direction + matches.length) % matches.length;
    updateSuggestion();
  }
  another.addEventListener('click', () => cycle(1));

  function complete() {
    if (!suggestion) return;
    input.value = suggestion;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    updateSuggestion();
  }

  for (const event of ['input', 'select', 'click', 'keyup', 'scroll']) {
    input.addEventListener(event, updateSuggestion);
  }
  input.addEventListener('keydown', event => {
    if (!event.isComposing && matches.length > 1 && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      cycle(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (suggestion && !event.isComposing && !event.shiftKey && !event.ctrlKey &&
        !event.altKey && !event.metaKey && ['Tab', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      complete();
    }
  });
  accept.addEventListener('click', complete);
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
    button.dataset.choiceId = option.id;
    if (option.image) {
      button.classList.add('flag-choice');
      button.append(image(option.image, 'Flag option ' + (index + 1)));
    }
    button.addEventListener('click', () => grade(option.label));
    answers.append(button);
  }
}

async function recordBirdGuess(guess) {
  const match = mode.cards.find(item => normalize(item.answer) === normalize(guess));
  const payload = JSON.stringify({
    eventId: crypto.randomUUID(),
    mode: mode.id,
    shownBird: card.id,
    guessedBird: match?.id ?? null,
    offeredBirds: [...answers.querySelectorAll('[data-choice-id]')].map(button => button.dataset.choiceId),
  });

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch('/api/bird-guesses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        keepalive: true,
        body: payload,
      });
      if (response.status < 500) return;
    } catch {
      // A failed write must not interrupt the round.
    }
  }
}

function grade(guess) {
  if (!active || !normalize(guess)) return;
  active = false;
  if (deck === birds) void recordBirdGuess(guess);
  const correct = normalize(guess) === normalize(card.answer);
  if (correct) correctCount += 1;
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
  const feedback = $('feedback');
  feedback.dataset.result = correct ? 'correct' : 'incorrect';
  const icon = node('span', correct ? '✓' : '✕', 'result-icon');
  icon.setAttribute('aria-hidden', 'true');
  const title = node('strong', correct ? 'Correct!' : 'Incorrect');
  const detail = node('span', correct ? card.answer : 'Correct answer: ' + card.answer);
  if (mode.id === 'reverse') {
    const buttons = [...answers.querySelectorAll('button')];
    const position = buttons.findIndex(button => button.value === card.answer) + 1;
    detail.textContent = 'Flag ' + position + ' is ' + card.answer + '.';
  }
  const message = node('div', '', 'result-message');
  message.append(title, detail);
  feedback.replaceChildren(icon, message);
  if (card.photo) {
    const { scientific, credit, source, license, licenseUrl } = card.photo;
    message.append(node('span', card.photo.fieldMark, 'field-mark'));
    const species = node('i', scientific);
    const photoLink = node('a', 'Original photo');
    photoLink.href = source;
    const licenseLink = node('a', license);
    licenseLink.href = licenseUrl;
    $('photo-credit').append(species, ' · ', credit, ' · ', photoLink, ' · ', licenseLink, ' · Resized');
  }
  const preview = answers.querySelector('.completion-preview');
  if (preview) {
    preview.hidden = true;
    answers.querySelector('.suggestion-controls').hidden = true;
    answers.querySelector('.completion-hint').hidden = true;
  }
  next.textContent = remaining.length ? 'Next card' : 'See score';
  next.hidden = false;
  next.focus();
}

function startRound(focus = false) {
  const now = Date.now();
  const reviewTime = item => reviews[reviewKey(item)]?.due ?? now;
  remaining = shuffle(mode.cards).sort((a, b) => reviewTime(a) - reviewTime(b));
  if (deck === birds && $('length').value === '10') remaining = remaining.slice(0, 10);
  roundSize = remaining.length;
  correctCount = 0;
  roundComplete = false;
  chooseCard(focus);
}

function showScore() {
  roundComplete = true;
  $('progress').textContent = deck.name;
  $('question').textContent = 'Round complete';
  const score = node('p', correctCount + '/' + roundSize, 'round-score');
  const summary = node('p', correctCount + ' correct out of ' + roundSize + ' cards');
  $('prompt').replaceChildren(score, summary);
  answers.replaceChildren();
  $('feedback').replaceChildren();
  delete $('feedback').dataset.result;
  $('photo-credit').replaceChildren();
  next.textContent = 'Study again';
  $('question').focus();
}

function selectMode() {
  mode = deck.modes[modeSelect.selectedIndex];
  startRound();
}

function selectDeck() {
  deck = decks[deckSelect?.selectedIndex ?? 0];
  modeSelect.replaceChildren(...deck.modes.map(item => new Option(item.name)));
  $('deck-title').textContent = deck.name;
  $('length-label').hidden = deck !== birds;
  if (deck === birds) $('length').options[0].text = 'All ' + deck.modes[0].cards.length + ' birds';
  $('rules').textContent = deck.description;
  selectMode();
}

deckSelect?.replaceChildren(...decks.map(item => new Option(item.name)));
deckSelect?.addEventListener('change', selectDeck);
modeSelect.addEventListener('change', selectMode);
$('length')?.addEventListener('change', () => startRound());
next.addEventListener('click', () => {
  if (roundComplete) startRound(true);
  else if (remaining.length) chooseCard(true);
  else showScore();
});
answers.addEventListener('submit', event => {
  event.preventDefault();
  if (mode.suggestions) grade(answers.elements.guess.value);
});
$('file')?.addEventListener('change', async event => {
  const [file] = event.target.files;
  if (!file) return;
  try {
    if (file.size > 20_000_000) throw new Error('Choose a deck file under 20 MB.');
    const imported = readImageDeck(await file.text());
    let index = decks.findIndex(item => item.id === imported.id);
    if (index < 0) index = decks.length;
    decks[index] = imported;
    deckSelect?.replaceChildren(...decks.map(item => new Option(item.name)));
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

const study = $('main');
const fullscreen = $('fullscreen');

function updateFullscreen() {
  const expanded = document.fullscreenElement === study || document.body.classList.contains('study-expanded');
  fullscreen.textContent = expanded ? 'Exit fullscreen' : 'Fullscreen';
  fullscreen.setAttribute('aria-pressed', String(expanded));
}

fullscreen.addEventListener('click', async () => {
  if (document.fullscreenElement === study) {
    await document.exitFullscreen();
  } else if (document.body.classList.contains('study-expanded')) {
    document.body.classList.remove('study-expanded');
  } else {
    try {
      await study.requestFullscreen();
    } catch {
      document.body.classList.add('study-expanded');
    }
  }
  updateFullscreen();
});
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('study-expanded')) {
    document.body.classList.remove('study-expanded');
    updateFullscreen();
    fullscreen.focus();
  }
});
updateFullscreen();

const welcome = $('study-welcome');
const welcomeKey = 'jordanb-study-welcome-seen';
let welcomeSeen = false;
try {
  welcomeSeen = localStorage.getItem(welcomeKey) === 'yes';
} catch {
  // The welcome can still be dismissed when storage is unavailable.
}
welcome.addEventListener('close', () => {
  try {
    localStorage.setItem(welcomeKey, 'yes');
  } catch {
    // Dismissal applies to the current visit.
  }
  $('question').focus();
});
if (!welcomeSeen && typeof welcome.showModal === 'function') welcome.showModal();
