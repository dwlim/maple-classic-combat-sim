const $ = selector => document.querySelector(selector);

function readNumber(id) {
  const value = Number($(id).value);
  if (!Number.isFinite(value) || value < 0) throw new Error(`Enter a valid value for ${id.slice(1)}.`);
  return value;
}

function parseMonsters(value) {
  const monsters = value.split(',').map((entry, index) => {
    const [name, hp, position] = entry.trim().split(':');
    const parsedHp = Number(hp);
    const parsedPosition = Number(position);
    if (!name || !Number.isFinite(parsedHp) || parsedHp <= 0 || !Number.isFinite(parsedPosition)) {
      throw new Error(`Monster ${index + 1} must use name:HP:position.`);
    }
    return { name: name.trim(), hp: parsedHp, position: parsedPosition, index };
  });
  if (!monsters.length || monsters.length > 8) throw new Error('Enter between one and eight monsters.');
  return monsters;
}

function permutations(items) {
  if (items.length <= 1) return [items];
  return items.flatMap((item, index) => permutations(items.slice(0, index).concat(items.slice(index + 1))).map(rest => [item, ...rest]));
}

function simulate(order, settings) {
  let time = 0;
  let position = settings.playerStart;
  const events = [];
  for (const monster of order) {
    const distance = Math.max(0, Math.abs(monster.position - position) - settings.attackRange);
    const movement = distance / settings.moveSpeed;
    time += movement;
    const attacks = Math.ceil(monster.hp / settings.attackDamage);
    const combat = attacks * settings.attackCycle;
    time += combat;
    events.push({ monster, movement, attacks, combat, finish: time });
    position = monster.position;
  }
  return { order, time, events, movement: events.reduce((sum, event) => sum + event.movement, 0), attacks: events.reduce((sum, event) => sum + event.attacks, 0) };
}

function simulateForm() {
  try {
    const monsters = parseMonsters($('#monsters').value);
    const settings = {
      platformWidth: readNumber('#platform-width'),
      playerStart: readNumber('#player-start'),
      moveSpeed: readNumber('#move-speed'),
      attackDamage: readNumber('#attack-damage'),
      attackCycle: readNumber('#attack-cycle'),
      attackRange: readNumber('#attack-range'),
    };
    if (!settings.moveSpeed || !settings.attackDamage || !settings.attackCycle) throw new Error('Move speed, attack damage, and attack cycle must be greater than zero.');
    if (monsters.some(monster => monster.position > settings.platformWidth)) throw new Error('Monster positions must fit within the platform width.');
    const best = permutations(monsters).map(order => simulate(order, settings)).sort((a, b) => a.time - b.time)[0];
    const result = $('#results');
    result.innerHTML = `<div class="result-head"><div><h2>Optimal clear</h2><p class="empty">Fastest of ${factorial(monsters.length).toLocaleString()} target orders</p></div><div class="time">${best.time.toFixed(2)}s</div></div>
      <div class="stats"><div class="stat"><strong>${best.attacks}</strong><span>attacks</span></div><div class="stat"><strong>${best.movement.toFixed(2)}s</strong><span>movement time</span></div><div class="stat"><strong>${best.events.length}</strong><span>monsters defeated</span></div></div>
      <ol class="sequence">${best.events.map(event => `<li><strong>${escapeHtml(event.monster.name)}</strong> at ${event.monster.position}px — ${event.attacks} attack${event.attacks === 1 ? '' : 's'}, finished at ${event.finish.toFixed(2)}s</li>`).join('')}</ol>`;
  } catch (error) {
    $('#results').innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`;
  }
}

function factorial(value) { return value <= 1 ? 1 : value * factorial(value - 1); }
function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character])); }
$('#simulate').addEventListener('click', simulateForm);
simulateForm();
