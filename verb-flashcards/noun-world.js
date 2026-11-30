'use strict';

const byId = id => document.getElementById(id);
const nounName = word => word.replace(/^(der|die|das) /, '');
const normalize = value => value.normalize('NFC').toLocaleLowerCase('de').trim();
const collator = new Intl.Collator('de');
const nouns = (window.WORT_NOUN_WORLD || []).map(([id, word, cue, image]) => ({
  id, word, cue, image, article: word.match(/^(der|die|das) /)?.[1] || 'other',
  searchable: normalize(word + ' ' + cue)
})).sort((a, b) => collator.compare(nounName(a.word), nounName(b.word)));
const roomSize = 8;
const walls = byId('walls');
const detail = byId('detail');
let filtered = nouns;
let currentRoom = 0;
let currentNoun;

function openNoun(noun) {
  currentNoun = noun;
  byId('detailWord').textContent = noun.word;
  byId('detailCue').textContent = noun.cue;
  byId('detailImage').src = noun.image;
  byId('detailImage').alt = noun.word;
  byId('practice').href = 'nouns.html?' + new URLSearchParams({card: noun.id});
  byId('audioStatus').textContent = '';
  detail.showModal();
}

function createExhibit(noun) {
  const button = document.createElement('button');
  const picture = document.createElement('img');
  const label = document.createElement('span');
  const cue = document.createElement('small');
  button.type = 'button';
  button.className = 'exhibit';
  picture.src = noun.image;
  picture.alt = '';
  picture.decoding = 'async';
  label.className = 'label';
  label.lang = 'de';
  label.textContent = noun.word;
  cue.lang = 'en';
  cue.dir = 'auto';
  cue.textContent = noun.cue;
  label.append(cue);
  button.append(picture, label);
  button.onclick = () => openNoun(noun);
  return button;
}

function roomRange(room) {
  const first = filtered[room * roomSize];
  const last = filtered[Math.min((room + 1) * roomSize, filtered.length) - 1];
  return first === last ? nounName(first.word) : nounName(first.word) + ' – ' + nounName(last.word);
}

function renderRoom() {
  const flat = byId('view').value === 'grid';
  const totalRooms = Math.ceil(filtered.length / roomSize);
  currentRoom = Math.max(0, Math.min(currentRoom, totalRooms - 1));
  const cards = filtered.slice(currentRoom * roomSize, (currentRoom + 1) * roomSize);
  byId('results').textContent = `${filtered.length.toLocaleString()} / ${nouns.length.toLocaleString()} nouns`;
  byId('roomNumber').textContent = cards.length ? `Room ${currentRoom + 1} of ${totalRooms}` : '';
  byId('roomTitle').textContent = cards.length ? roomRange(currentRoom) : 'Search results';
  byId('room').hidden = !cards.length;
  byId('roomNav').hidden = !cards.length;
  byId('empty').hidden = !!cards.length;
  byId('previous').disabled = currentRoom === 0;
  byId('next').disabled = currentRoom + 1 >= totalRooms;
  byId('roomSelect').value = currentRoom;
  byId('room').classList.toggle('is-flat', flat);
  walls.replaceChildren();
  if (!cards.length) return;

  const parts = flat
    ? [['flat', cards]]
    : [['left', cards.slice(0, 2)], ['center', cards.slice(2, 6)], ['right', cards.slice(6)]];
  for (const [name, exhibits] of parts) {
    const wall = document.createElement('div');
    wall.className = 'wall ' + name;
    wall.append(...exhibits.map(createExhibit));
    walls.append(wall);
  }
}

function filterNouns() {
  const article = byId('article').value;
  const query = normalize(byId('search').value);
  filtered = nouns.filter(noun => (!article || noun.article === article) && noun.searchable.includes(query));
  currentRoom = 0;
  const select = byId('roomSelect');
  select.replaceChildren(...Array.from({length: Math.ceil(filtered.length / roomSize)}, (_, index) =>
    new Option(`${index + 1} · ${roomRange(index)}`, index)));
  renderRoom();
}

function moveRoom(direction) {
  const nextRoom = currentRoom + direction;
  if (nextRoom < 0 || nextRoom * roomSize >= filtered.length) return;
  currentRoom = nextRoom;
  renderRoom();
}

byId('search').oninput = filterNouns;
byId('article').onchange = filterNouns;
byId('view').onchange = renderRoom;
byId('roomSelect').onchange = event => { currentRoom = Number(event.target.value); renderRoom(); };
byId('previous').onclick = () => moveRoom(-1);
byId('next').onclick = () => moveRoom(1);
document.addEventListener('keydown', event => {
  if (detail.open || event.target.closest('input,select,textarea') || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    moveRoom(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
byId('listen').onclick = () => {
  const services = window.speechSynthesis;
  if (!services || !window.SpeechSynthesisUtterance) {
    byId('audioStatus').textContent = 'German speech is unavailable in this browser.';
    return;
  }
  services.cancel();
  const speech = new SpeechSynthesisUtterance(currentNoun.word);
  speech.lang = 'de-DE';
  speech.rate = .85;
  speech.voice = services.getVoices().find(voice => voice.lang === 'de-DE') || null;
  speech.onerror = event => {
    if (event.error !== 'canceled' && event.error !== 'interrupted') {
      byId('audioStatus').textContent = 'The German voice could not play.';
    }
  };
  byId('audioStatus').textContent = '';
  services.speak(speech);
};
detail.addEventListener('close', () => window.speechSynthesis?.cancel());
window.addEventListener('pagehide', () => window.speechSynthesis?.cancel());
byId('search').value = new URLSearchParams(location.search).get('q') || '';
filterNouns();
