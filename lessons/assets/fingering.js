/* Lesson 04: suggested right-hand fingerings, local and self-paced. */
(() => {
  'use strict';
  const T = window.AKAITheory;
  const $ = selector => document.querySelector(selector);
  const NS = 'http://www.w3.org/2000/svg';
  const FINGERS = ['', 'thumb', 'index', 'middle', 'ring', 'little finger'];
  // One octave, including the upper tonic. B-flat uses a 2-finger start;
  // 4 is another common starting option, especially for continuing scales.
  const STANDARD = [1, 2, 3, 1, 2, 3, 4, 5];
  const F_PATTERN = [1, 2, 3, 4, 1, 2, 3, 4];
  const B_FLAT = [2, 1, 2, 3, 1, 2, 3, 4];
  const SCALE_FINGERS = {
    C: STANDARD, Cm: STANDARD, D: STANDARD, Dm: STANDARD,
    F: F_PATTERN, Fm: F_PATTERN, G: STANDARD, Am: STANDARD,
    'B♭': B_FLAT, 'B♭m': B_FLAT, B: STANDARD, Bm: STANDARD
  };
  let sequence = [], step = 0;

  const text = (selector, value) => { $(selector).textContent = value; };
  const register = () => Number($('#fingering-register').value);
  const selectedKey = () => T.keyObj($('#fingering-key').value);
  const scaleType = key => key.mode === 'major' ? 'major' : 'naturalMinor';
  const scaleLabel = key => key.root + (key.mode === 'major' ? ' major' : ' natural minor');
  const chordSymbol = (root, quality) => quality === 'major' ? root : T.symbol(root, quality);
  const fingerName = finger => finger === 5 ? 'little finger' : FINGERS[finger] + ' finger';
  const fingerDescription = finger => finger === 1 ? 'thumb' : fingerName(finger);

  function svgElement(tag, attributes, value) {
    const element = document.createElementNS(NS, tag);
    for (const [name, attr] of Object.entries(attributes)) element.setAttribute(name, String(attr));
    if (value !== undefined) element.textContent = value;
    return element;
  }

  function drawFingerKeyboard(svg, notes, start, activeMidi = null) {
    const unique = [...new Map(notes.map(note => [note.midi, note])).values()].sort((a, b) => a.midi - b.midi);
    T.drawKeyboard(svg, unique, {start});
    const midis = Array.from({length: 25}, (_, i) => start + i);
    const isBlack = midi => [1, 3, 6, 8, 10].includes(T.pc(midi));
    const ordered = [...midis.filter(midi => !isBlack(midi)), ...midis.filter(isBlack)];
    const rects = [...svg.querySelectorAll('rect[y="14"]')];
    const lookup = new Map(ordered.map((midi, i) => [midi, rects[i]]));
    for (const [midi, rect] of lookup) rect.setAttribute('data-midi', String(midi));
    for (const note of unique) {
      const rect = lookup.get(note.midi);
      if (!rect) continue;
      const active = note.midi === activeMidi;
      rect.setAttribute('data-finger', String(note.finger));
      rect.setAttribute('data-note', note.display);
      if (active) {
        rect.setAttribute('data-active', 'true');
        rect.setAttribute('fill', '#f0bf63');
        rect.setAttribute('stroke', '#9a6727');
        rect.setAttribute('stroke-width', '3');
      }
      const black = isBlack(note.midi);
      const x = Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')) / 2;
      const y = black ? 102 : 144;
      if (active && !black && rect.nextElementSibling?.tagName === 'text') rect.nextElementSibling.setAttribute('fill', '#173b36');
      const group = svgElement('g', {'aria-hidden': 'true', 'pointer-events': 'none'});
      group.append(
        svgElement('circle', {cx: x, cy: y, r: black ? 10 : 12, fill: active ? '#f0bf63' : '#fcfbf6', stroke: '#63877a', 'stroke-width': 1}),
        svgElement('text', {x, y: y + 4, 'text-anchor': 'middle', 'font-family': 'system-ui', 'font-size': 12, 'font-weight': 800, fill: '#173b36'}, note.finger)
      );
      if (black) group.append(svgElement('text', {
        x, y: 78, 'text-anchor': 'middle', 'font-family': 'system-ui', 'font-size': 9.5, 'font-weight': 750,
        fill: note.role === 'root' && !active ? '#fff' : '#173b36'
      }, note.name));
      svg.append(group);
    }
    const description = unique.map(note => note.display + ', finger ' + note.finger).join('; ');
    const active = unique.find(note => note.midi === activeMidi);
    const label = 'Right-hand fingering: ' + description + (active ? '. Current note: ' + active.display + ', finger ' + active.finger : '. Play these notes together.');
    svg.querySelector('title').textContent = label;
    svg.setAttribute('aria-label', label);
    if (active) {
      const wrap = svg.parentElement;
      const rect = lookup.get(active.midi);
      const keyBox = rect.getBoundingClientRect(), windowBox = wrap.getBoundingClientRect();
      if (keyBox.left < windowBox.left + 14 || keyBox.right > windowBox.right - 14) {
        wrap.scrollLeft += (keyBox.left + keyBox.right - windowBox.left - windowBox.right) / 2;
      }
    }
  }

  function ascendingScale(key, start) {
    const kind = scaleType(key);
    const names = [...T.scale(key.root, kind), key.root];
    const offsets = [...T.SCALE[kind].intervals, 12];
    return names.map((name, i) => {
      const midi = start + T.parseNote(key.root) + offsets[i];
      return {name, midi, display: name + T.octaveFromMidi(midi), finger: SCALE_FINGERS[key.id][i], role: i === 0 || i === 7 ? 'root' : 'scale'};
    });
  }

  function buildExercise() {
    const key = selectedKey(), start = register();
    const ascending = ascendingScale(key, start);
    const melody = $('#fingering-exercise').value === 'melody';
    $('#fingering-direction').disabled = melody;
    if (melody) {
      sequence = [0, 1, 2, 4, 3, 2, 1, 0].map(index => ({...ascending[index], finger: index + 1}));
      text('#fingering-exercise-title', scaleLabel(key) + ' · a five-note reply');
      text('#fingering-approach', 'Keep a five-note hand position: thumb on ' + ascending[0].name + ', little finger on ' + ascending[4].name + '. This short melody uses 1–2–3–5–4–3–2–1; it does not need the full scale’s thumb crossing.');
      text('#fingering-pattern-label', 'One note at a time · eight-note melody');
    } else {
      const direction = $('#fingering-direction').value;
      sequence = direction === 'down' ? ascending.slice().reverse()
        : direction === 'round' ? [...ascending, ...ascending.slice(0, -1).reverse()] : ascending;
      text('#fingering-exercise-title', scaleLabel(key) + ' · one octave');
      const grouping = key.root === 'F' ? 'For F, pass the thumb after finger 4, from ' + ascending[3].name + ' to ' + ascending[4].name + '.'
        : key.root === 'B♭' ? 'Start this one-octave B♭ pattern with finger 2. The thumb lands on C and F; finger 4 plays the upper B♭.'
        : 'Going up, pass the thumb after finger 3, from ' + ascending[2].name + ' to ' + ascending[3].name + '.';
      text('#fingering-approach', grouping + ' Coming down, reverse the fingering and bring the longer finger over the thumb. Let the hand travel with the notes.');
      text('#fingering-pattern-label', 'One note at a time · ' + ({up: 'ascending', down: 'descending', round: 'up and back; upper tonic once'}[direction]));
    }
    step = 0;
    const fragment = document.createDocumentFragment();
    sequence.forEach((note, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.step = String(index);
      button.setAttribute('aria-label', 'Step ' + (index + 1) + ': ' + note.display + ', finger ' + note.finger + ', ' + fingerDescription(note.finger));
      const ordinal = document.createElement('small'); ordinal.textContent = String(index + 1).padStart(2, '0');
      const pitch = document.createElement('span'); pitch.className = 'fingering-step-note'; pitch.textContent = note.display;
      const finger = document.createElement('span'); finger.className = 'fingering-step-finger'; finger.textContent = note.finger;
      button.append(ordinal, pitch, finger);
      button.addEventListener('click', () => { step = index; renderStep(); });
      fragment.append(button);
    });
    $('#fingering-pattern').replaceChildren(fragment);
    renderStep();
  }

  function renderStep() {
    const note = sequence[step], previous = sequence[step - 1];
    const melody = $('#fingering-exercise').value === 'melody';
    text('#fingering-current', 'Step ' + (step + 1) + ' of ' + sequence.length + ' · ' + note.display + ' · Finger ' + note.finger + ' (' + fingerDescription(note.finger) + ')');
    let hint;
    if (melody) {
      hint = 'Use the ' + fingerDescription(note.finger) + ' on ' + note.display + '. Keep the same five-note position, release the previous key, and leave a beat of silence after the last note.';
    } else if (!previous) {
      hint = 'Set the ' + fingerDescription(note.finger) + ' on ' + note.display + '. Begin slowly and evenly; the finger numbers are a plan for moving one note at a time.';
    } else if (note.midi > previous.midi && note.finger === 1 && previous.finger !== 1) {
      hint = 'Thumb under: move the thumb gently under finger ' + previous.finger + ' to ' + note.display + ', and let the hand follow to the right. Release the previous note as you move.';
    } else if (note.midi < previous.midi && previous.finger === 1 && note.finger !== 1) {
      hint = 'Finger over: bring finger ' + note.finger + ' over the thumb to ' + note.display + ', and let the hand follow to the left. Release the previous note as you move.';
    } else {
      hint = 'Play ' + note.display + ' with the ' + fingerDescription(note.finger) + '. Keep the rhythm even and let the hand follow the notes.';
    }
    if (!melody && $('#fingering-direction').value === 'round' && step === 7) hint += ' This is the upper tonic: pause here, then return without repeating it.';
    text('#fingering-movement', hint);
    $('#fingering-previous').disabled = step === 0;
    $('#fingering-next').disabled = step === sequence.length - 1;
    $('#fingering-pattern').querySelectorAll('button').forEach((button, index) => {
      if (index === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    drawFingerKeyboard($('#fingering-keyboard'), sequence, register(), note.midi);
  }

  function renderChord() {
    const key = selectedKey(), start = register(), shape = $('#fingering-chord-shape').value;
    const minor = key.mode === 'minor', quality = minor ? 'minor' : 'major';
    const seventh = minor ? 'm7' : 'maj7';
    let voicing, fingers, caption, symbol;
    if (shape === 'add9') {
      const triad = T.chord(key.root, quality);
      const names = [triad[0], T.noteOf(key.root, 2, 1), triad[1], triad[2]];
      const offsets = [0, 2, minor ? 3 : 4, 7];
      voicing = {notes: names.map((name, i) => {
        const midi = start + T.parseNote(key.root) + offsets[i];
        return {name, midi, display: name + T.octaveFromMidi(midi)};
      })};
      symbol = chordSymbol(key.root, quality) + 'add9'; fingers = [1, 2, 3, 5];
      caption = 'Keep the added ' + names[1] + ' close to the root: ' + names.join('–') + '. The third, ' + names[2] + ', stays in the chord. “9” names the added tone; you can voice it inside this small hand shape.';
    } else {
      const inversion = shape === 'first' ? 1 : shape === 'second' ? 2 : 0;
      const q = shape === 'seventh' || shape === 'shell' ? seventh
        : shape === 'dominant' ? 'dom7' : shape === 'sixth' ? (minor ? 'm6' : 'six') : quality;
      voicing = T.realVoicing(key.root, q, inversion, start, shape === 'shell' ? 'shell' : 'close');
      symbol = chordSymbol(key.root, q);
      if (inversion) symbol += '/' + voicing.notes[0].name;
      if (shape === 'shell') {
        fingers = [1, 2, 5];
        caption = 'A three-note seventh-chord shell keeps the root, third and seventh. The fifth is omitted. Compare these three notes with the full seventh chord, and choose a comfortable voicing.';
      } else if (shape === 'sixth') {
        fingers = [1, 2, 4, 5];
        caption = 'The sixth adds a fourth note. Use fingers 4 and 5 for the close pair at the top; the major sixth is a color you can use with either a major or a minor triad.';
      } else if (shape === 'seventh' || shape === 'dominant') {
        fingers = [1, 2, 3, 5];
        caption = 'Try 1–2–3–5 for these four notes. 1–2–4–5 is another option if it suits the spacing and your hand. Set the shape quietly, then press the notes together.';
      } else if (inversion === 1) {
        fingers = [1, 2, 5];
        caption = 'First inversion puts the third at the bottom. Try 1–2–5 so the upper gap has room; listen for the same chord with a different bass note.';
      } else if (inversion === 2) {
        fingers = [1, 3, 5];
        caption = 'Second inversion puts the fifth at the bottom. Try 1–3–5, keeping the thumb and hand free to move toward the next shape.';
      } else {
        fingers = [1, 3, 5];
        caption = 'Start with thumb, middle and little finger: 1–3–5. In root position this happens to match the chord degrees 1–3–5; inversions and added notes use different finger-to-note pairings.';
      }
    }
    const notes = voicing.notes.map((note, i) => ({...note, finger: fingers[i], role: T.pc(note.midi) === T.parseNote(key.root) ? 'root' : 'chord'}));
    text('#fingering-chord-title', symbol + (shape === 'shell' ? ' · shell' : ''));
    text('#fingering-chord-caption', caption);
    const map = document.createDocumentFragment();
    for (const note of notes) {
      const item = document.createElement('li');
      const name = document.createElement('strong'); name.textContent = note.display;
      const finger = document.createElement('span'); finger.textContent = 'Finger ' + note.finger + ' · ' + fingerDescription(note.finger);
      item.append(name, finger); map.append(item);
    }
    $('#fingering-chord-map').replaceChildren(map);
    drawFingerKeyboard($('#fingering-chord-keyboard'), notes, start);
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!$('#fingering')) return;
    for (const key of T.KEYS) {
      const option = document.createElement('option'); option.value = key.id; option.textContent = scaleLabel(key);
      $('#fingering-key').append(option);
    }
    for (const selector of ['#fingering-key', '#fingering-register']) $(selector).addEventListener('change', () => { buildExercise(); renderChord(); });
    for (const selector of ['#fingering-exercise', '#fingering-direction']) $(selector).addEventListener('change', buildExercise);
    $('#fingering-chord-shape').addEventListener('change', renderChord);
    $('#fingering-previous').addEventListener('click', () => { if (step > 0) { step--; renderStep(); } });
    $('#fingering-next').addEventListener('click', () => { if (step < sequence.length - 1) { step++; renderStep(); } });
    $('#fingering-restart').addEventListener('click', () => { step = 0; renderStep(); });
    buildExercise(); renderChord();
  });
})();
