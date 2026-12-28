// The three games of the secret page. Loaded only when someone opens it.
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const done = (root, solved) => root.querySelector('.again').hidden = !solved;
// Word search: design words, a new puzzle on every visit.
// Drag over a word, or tap its first and last letter. Found words are marked in orange.
const DESIGN_WORDS = ['KERNING', 'GRID', 'TYPOGRAPHY', 'BRAND', 'LAYOUT', 'PIXEL', 'VECTOR', 'LOGO', 'SERIF', 'MOCKUP', 'PALETTE', 'CONTRAST', 'MOTION', 'POSTER', 'GLYPH', 'LEADING', 'TRACKING', 'BEZIER', 'RASTER', 'HIERARCHY', 'WIREFRAME', 'PROTOTYPE', 'ICON', 'TYPEFACE', 'GRADIENT', 'MARGIN', 'BLEED', 'KEYFRAME', 'RENDER', 'SKETCH', 'EDITORIAL', 'PACKAGING', 'IDENTITY', 'SYMBOL', 'BASELINE', 'COMPOSITION', 'TEXTURE', 'STORYBOARD'];
const DIRECTIONS = [[1, 0], [0, 1], [1, 1], [1, -1]]; // across, down and the two diagonals, always left to right or downwards

function puzzle(cols, rows, count) {
  const cells = Array(cols * rows).fill(''), words = [];
  for (const word of shuffle([...DESIGN_WORDS])) {
    if (words.length === count) break;
    for (let tries = 0; tries < 300; tries++) {
      const [dx, dy] = DIRECTIONS[Math.random() * DIRECTIONS.length | 0];
      const x = Math.random() * cols | 0, y = Math.random() * rows | 0;
      const endX = x + dx * (word.length - 1), endY = y + dy * (word.length - 1);
      if (endX >= cols || endY < 0 || endY >= rows) continue;
      const path = [...word].map((_, i) => (y + dy * i) * cols + x + dx * i);
      if (path.some((c, i) => cells[c] && cells[c] !== word[i])) continue;
      path.forEach((c, i) => cells[c] = word[i]);
      words.push(word);
      break;
    }
  }
  return { words, cells: cells.map(c => c || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.random() * 26 | 0]) };
}

function wordSearch(root) {
  const list = root.querySelector('ul'), board = root.querySelector('.board');
  let cols = 0, rows = 0, game, found = [], start = null, dragging = false;
  const cellAt = e => {
    const box = board.getBoundingClientRect();
    const clamp = (v, max) => Math.max(0, Math.min(max - 1, Math.floor(v)));
    return [clamp((e.clientX - box.left) / box.width * cols, cols), clamp((e.clientY - box.top) / box.height * rows, rows)];
  };
  // The straight line (across, down or diagonal) closest to what was dragged.
  const line = ([x, y], [toX, toY]) => {
    let dx = toX - x, dy = toY - y;
    if (Math.abs(dx) >= 2 * Math.abs(dy)) dy = 0;
    else if (Math.abs(dy) >= 2 * Math.abs(dx)) dx = 0;
    let length = Math.max(Math.abs(dx), Math.abs(dy));
    const sx = Math.sign(dx), sy = Math.sign(dy);
    while (x + sx * length < 0 || x + sx * length >= cols || y + sy * length < 0 || y + sy * length >= rows) length--;
    return { from: [x, y], to: [x + sx * length, y + sy * length], text: Array.from({ length: length + 1 }, (_, i) => game.cells[(y + sy * i) * cols + x + sx * i]).join('') };
  };
  // A highlighter mark: a sharp-cornered band from the first letter to the last, in grid units.
  const mark = ({ from, to }, cls) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const ux = length ? (to[0] - from[0]) / length : 1, uy = length ? (to[1] - from[1]) / length : 0;
    const corner = ([x, y], along, across) => `${x + .5 + ux * along - uy * across},${y + .5 + uy * along + ux * across}`;
    return `<polygon class="${cls}" points="${corner(from, -.42, -.34)} ${corner(to, .42, -.34)} ${corner(to, .42, .34)} ${corner(from, -.42, .34)}"/>`;
  };
  const paint = preview => {
    board.querySelector('svg').innerHTML = found.map(f => mark(f, 'found')).join('') + (preview ? mark(preview, 'picking') : '');
    list.innerHTML = game.words.map(w => `<li${found.some(f => f.word === w) ? ' class="found"' : ''}><span>${w}</span></li>`).join('');
    root.querySelector('.count').textContent = `${found.length}/${game.words.length}`;
    root.querySelector('.again').hidden = found.length < game.words.length;
  };
  const fresh = () => {
    const small = root.clientWidth < 600;
    game = puzzle(cols, rows, small ? 6 : 9);
    found = []; start = null;
    board.style.setProperty('--cols', cols);
    board.style.setProperty('--rows', rows);
    board.innerHTML = `<svg viewBox="0 0 ${cols} ${rows}" preserveAspectRatio="none"></svg>${game.cells.map(c => `<span>${c}</span>`).join('')}`;
    paint();
  };
  const pick = to => {
    const picked = line(start, to);
    const word = game.words.find(w => (w === picked.text || w === [...picked.text].reverse().join('')) && !found.some(f => f.word === w));
    if (word) found.push({ ...picked, word });
    start = null;
    paint();
  };
  board.addEventListener('pointerdown', e => {
    if (e.button) return;
    const cell = cellAt(e);
    if (start) return pick(cell);
    start = cell;
    dragging = true;
    if (e.pointerType === 'mouse') board.setPointerCapture(e.pointerId);
    paint(line(start, cell));
  });
  board.addEventListener('pointermove', e => { if (start) paint(line(start, cellAt(e))); });
  board.addEventListener('pointerup', e => {
    if (!dragging) return;
    dragging = false;
    const cell = cellAt(e);
    if (start && (cell[0] !== start[0] || cell[1] !== start[1])) pick(cell); // same letter: wait for the second tap
  });
  board.addEventListener('pointercancel', () => { dragging = false; start = null; paint(); }); // the finger was scrolling the page
  root.querySelector('.again').addEventListener('click', fresh);
  // The grid follows the size of the board, but a puzzle that is being solved is never swapped.
  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = board;
    if (!width || !height) return;
    const size = root.clientWidth < 600 ? 26 : 30;
    const w = Math.floor(width / size), h = Math.floor(height / size);
    if ((w !== cols || h !== rows) && !found.length) { cols = w; rows = h; fresh(); }
  }).observe(board);
}

// Sudoku: a shuffled solved grid with numbers taken away while only one solution remains.
function newSudoku() {
  const order = () => shuffle([0, 1, 2]).flatMap(band => shuffle([0, 1, 2]).map(i => band * 3 + i));
  const rows = order(), cols = order(), digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const solution = rows.flatMap(r => cols.map(c => digits[(3 * (r % 3) + (r / 3 | 0) + c) % 9]));
  const fits = (g, i, v) => {
    const r = i / 9 | 0, c = i % 9;
    for (let k = 0; k < 9; k++) {
      if (g[r * 9 + k] === v || g[k * 9 + c] === v) return false;
      if (g[(r - r % 3 + (k / 3 | 0)) * 9 + c - c % 3 + k % 3] === v) return false;
    }
    return true;
  };
  // Counts solutions (up to 2), always filling the most restricted empty cell first.
  const count = g => {
    let best = -1, options;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const o = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(v => fits(g, i, v));
      if (best < 0 || o.length < options.length) { best = i; options = o; }
      if (o.length < 2) break;
    }
    if (best < 0) return 1;
    let n = 0;
    for (const v of options) {
      g[best] = v;
      n += count(g);
      g[best] = 0;
      if (n > 1) break;
    }
    return n;
  };
  const puzzle = [...solution];
  let clues = 81;
  for (const i of shuffle([...puzzle.keys()])) {
    if (clues <= 36) break;
    const kept = puzzle[i];
    puzzle[i] = 0;
    if (count(puzzle) === 1) clues--;
    else puzzle[i] = kept;
  }
  return { puzzle, solution };
}

function sudoku(root) {
  const grid = root.querySelector('.sudoku');
  let game, values, selected;
  const paint = () => {
    [...grid.children].forEach((cell, i) => {
      cell.textContent = values[i] || '';
      cell.classList.toggle('given', !!game.puzzle[i]);
      cell.classList.toggle('selected', i === selected);
      cell.classList.toggle('wrong', !!values[i] && values[i] !== game.solution[i]);
      cell.setAttribute('aria-label', `Row ${(i / 9 | 0) + 1}, column ${i % 9 + 1}: ${values[i] || 'empty'}`);
    });
    const solved = values.every((v, i) => v === game.solution[i]);
    root.querySelector('.status').textContent = solved ? 'Solved!' : 'Pick a square, then a number';
    done(root, solved);
  };
  const fresh = () => {
    game = newSudoku();
    values = [...game.puzzle];
    selected = values.indexOf(0);
    paint();
  };
  const write = v => {
    if (game.puzzle[selected]) return;
    values[selected] = v;
    paint();
  };
  grid.innerHTML = '<button type="button"></button>'.repeat(81);
  grid.addEventListener('click', e => {
    const i = [...grid.children].indexOf(e.target);
    if (i >= 0) { selected = i; paint(); }
  });
  root.querySelector('.pad').addEventListener('click', e => {
    const v = e.target.closest('[data-v]')?.dataset.v;
    if (v !== undefined) write(Number(v));
  });
  root.querySelector('.again').addEventListener('click', fresh);
  fresh();
  return key => {
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[key];
    if (move) { selected = (selected + move + 81) % 81; paint(); grid.children[selected].focus({ preventScroll: true }); }
    else if (/^[1-9]$/.test(key)) write(Number(key));
    else if (key === 'Backspace' || key === 'Delete' || key === '0') write(0);
    else return false;
    return true;
  };
}

// Maze: carved by walking at random and backing up at dead ends, so there is always exactly one way through.
const STEPS = { up: [0, -1, 1], right: [1, 0, 2], down: [0, 1, 4], left: [-1, 0, 8] };
function carve(cols, rows) {
  const open = Array(cols * rows).fill(0), stack = [0], seen = new Set([0]);
  while (stack.length) {
    const i = stack[stack.length - 1], x = i % cols, y = i / cols | 0;
    const next = shuffle(Object.values(STEPS)).find(([dx, dy]) =>
      x + dx >= 0 && x + dx < cols && y + dy >= 0 && y + dy < rows && !seen.has(i + dx + dy * cols));
    if (!next) { stack.pop(); continue; }
    const [dx, dy, wall] = next, to = i + dx + dy * cols;
    open[i] |= wall;
    open[to] |= wall < 4 ? wall * 4 : wall / 4; // the same door, seen from the other side
    seen.add(to);
    stack.push(to);
  }
  return open;
}

function maze(root) {
  const box = root.querySelector('.maze');
  let cols, rows, open, x, y;
  const paint = () => {
    box.querySelector('.player-dot').style.transform = `translate(${x}px, ${y}px)`;
    const solved = x === cols - 1 && y === rows - 1;
    root.querySelector('.status').textContent = solved ? 'You made it!' : 'Get the dot to the square';
    done(root, solved);
  };
  const fresh = () => {
    const small = innerWidth <= 640;
    cols = small ? 11 : 27;
    rows = small ? 15 : 15;
    open = carve(cols, rows);
    x = y = 0;
    let walls = `M0 0H${cols}V${rows}H0Z`;
    open.forEach((o, i) => {
      const cx = i % cols, cy = i / cols | 0;
      if (cx < cols - 1 && !(o & 2)) walls += `M${cx + 1} ${cy}v1`;
      if (cy < rows - 1 && !(o & 4)) walls += `M${cx} ${cy + 1}h1`;
    });
    box.innerHTML = `<svg viewBox="-.1 -.1 ${cols + .2} ${rows + .2}" role="img" aria-label="Maze">
      <rect class="goal" x="${cols - .75}" y="${rows - .75}" width=".5" height=".5"/>
      <path d="${walls}"/><circle class="player-dot" cx=".5" cy=".5" r=".28"/></svg>`;
    paint();
  };
  const move = direction => {
    const [dx, dy, wall] = STEPS[direction];
    if (!(open[y * cols + x] & wall) || (x === cols - 1 && y === rows - 1)) return;
    x += dx;
    y += dy;
    paint();
  };
  root.querySelector('.pad').addEventListener('click', e => {
    const d = e.target.closest('[data-move]')?.dataset.move;
    if (d) move(d);
  });
  // Dragging a finger (or the mouse) over the maze moves the dot that way, one square per step dragged.
  let from = null;
  box.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => {
    if (!from) return;
    const dx = e.clientX - from[0], dy = e.clientY - from[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < Math.max(14, box.querySelector('svg').clientWidth / cols * .8)) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    from = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel'].forEach(t => box.addEventListener(t, () => from = null));
  root.querySelector('.again').addEventListener('click', fresh);
  fresh();
  return key => {
    const d = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left', w: 'up', d: 'right', s: 'down', a: 'left' }[key];
    if (d) move(d);
    return !!d;
  };
}

const again = label => `<button type="button" class="again" hidden><span class="link">${label}</span></button>`;
const GAMES = {
  words: { title: 'Word search', start: wordSearch, html: `<div class="hunt">
    <div class="hunt-words"><p>Find the words <span class="count muted"></span></p><ul></ul>${again('New puzzle')}</div>
    <div class="board" aria-hidden="true"></div></div>` },
  sudoku: { title: 'Sudoku', start: sudoku, html: `<div class="game">
    <p class="status muted" aria-live="polite"></p><div class="sudoku"></div>
    <div class="pad digits">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-v="${n}">${n}</button>`).join('')}<button type="button" data-v="0">Erase</button></div>
    ${again('New puzzle')}</div>` },
  maze: { title: 'Maze', start: maze, html: `<div class="game">
    <p class="status muted" aria-live="polite"></p><div class="maze"></div>
    <div class="pad arrows">${['up', 'left', 'down', 'right'].map(d => `<button type="button" data-move="${d}" aria-label="Move ${d}">${{ up: '↑', left: '←', down: '↓', right: '→' }[d]}</button>`).join('')}</div>
    ${again('New maze')}</div>` }
};

export function arcade(root) {
  root.innerHTML = `<section class="arcade"><h1>Arcade</h1>
    <div class="tabs" role="tablist">${Object.entries(GAMES).map(([id, g]) => `<button type="button" role="tab" data-game="${id}">${g.title}</button>`).join('')}</div>
    <div class="stage"></div></section>`;
  const stage = root.querySelector('.stage'), tabs = [...root.querySelectorAll('[data-game]')];
  const built = {};
  let active;
  const show = id => {
    active = id;
    tabs.forEach(t => t.setAttribute('aria-selected', t.dataset.game === id));
    if (!built[id]) {
      const el = stage.appendChild(document.createElement('div'));
      el.innerHTML = GAMES[id].html;
      built[id] = { el };
      built[id].keys = GAMES[id].start(el.firstElementChild);
    }
    Object.entries(built).forEach(([name, g]) => g.el.hidden = name !== id);
  };
  tabs.forEach(t => t.addEventListener('click', () => show(t.dataset.game)));
  addEventListener('keydown', e => {
    if (root.hidden || e.altKey || e.metaKey || e.ctrlKey) return;
    if (built[active]?.keys?.(e.key)) e.preventDefault();
  });
  show('words');
}
