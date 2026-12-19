const $ = selector => document.querySelector(selector);
const stage = $('#stage');
const context = stage.getContext('2d');
let playback = null;
let animationFrame = null;

const classSkills = {
  warrior: { className: 'Warrior', job: '1st job', skill: 'Power Strike', multiplier: 2.6, hits: 1, range: 42, stationary: false, animationMs: 720, weapon: 'Fast (4) one-handed weapon', note: '260% damage' },
  rogue: { className: 'Rogue', job: '1st job', skill: 'Lucky Seven', multiplier: 1.4, hits: 2, range: 250, stationary: true, animationMs: 750, weapon: 'Fast (5) claw', note: '140% per star, 2 stars' },
  mage: { className: 'Mage', job: '1st job', skill: 'Magic Claw', multiplier: 1, hits: 2, range: 250, stationary: true, animationMs: 810, weapon: 'Average (6) spell timing', note: '2 hits' },
  bowman: { className: 'Bowman', job: '1st job', skill: 'Arrow Blow', multiplier: 2.4, hits: 1, range: 250, stationary: true, animationMs: 750, weapon: 'Fast (5) bow', note: '240% damage' },
  fighter: { className: 'Fighter', job: '2nd job', skill: 'Slash Blast', multiplier: 2.6, hits: 1, range: 130, stationary: false, animationMs: 720, weapon: 'Fast (4) one-handed weapon', note: '260% damage' },
  page: { className: 'Page', job: '2nd job', skill: 'Slash Blast', multiplier: 2.6, hits: 1, range: 130, stationary: false, animationMs: 720, weapon: 'Fast (4) one-handed weapon', note: '260% damage' },
  spearman: { className: 'Spearman', job: '2nd job', skill: 'Ground Smash', multiplier: 2.2, hits: 1, range: 130, stationary: false, animationMs: 870, weapon: 'Slow (7) spear', note: '220% damage' },
  assassin: { className: 'Assassin', job: '2nd job', skill: 'Drain', multiplier: 1.6, hits: 1, range: 250, stationary: true, animationMs: 750, weapon: 'Fast (5) claw', note: '160% damage' },
  bandit: { className: 'Bandit', job: '2nd job', skill: 'Savage Blow', multiplier: 0.75, hits: 6, range: 130, stationary: false, animationMs: 780, weapon: 'Fast (4) dagger', note: '75% × 6 hits' },
  hunter: { className: 'Hunter', job: '2nd job', skill: 'Arrow Bomb', multiplier: 1.6, hits: 1, range: 250, stationary: true, animationMs: 750, weapon: 'Fast (5) bow', note: '160% damage' },
  crossbowman: { className: 'Crossbowman', job: '2nd job', skill: 'Iron Arrow', multiplier: 1.8, hits: 1, range: 250, stationary: true, animationMs: 840, weapon: 'Slow (7) crossbow', note: '180% damage' },
  firepoison: { className: 'Fire/Poison Wizard', job: '2nd job', skill: 'Fire Arrow', multiplier: 1.2, hits: 1, range: 250, stationary: true, animationMs: 810, weapon: 'Average (6) spell timing', note: '120% Fire damage' },
  icelightning: { className: 'Ice/Lightning Wizard', job: '2nd job', skill: 'Cold Beam', multiplier: 1.5, hits: 1, range: 250, stationary: true, animationMs: 810, weapon: 'Average (6) spell timing', note: '150% Ice damage' },
  cleric: { className: 'Cleric', job: '2nd job', skill: 'Holy Arrow', multiplier: 1.7, hits: 1, range: 250, stationary: true, animationMs: 810, weapon: 'Average (6) spell timing', note: '170% Holy damage' },
};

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
    const distance = settings.skill.stationary ? 0 : Math.max(0, Math.abs(monster.position - position) - settings.attackRange);
    const movement = distance / settings.moveSpeed;
    time += movement;
    const attacks = Math.ceil(monster.hp / settings.damagePerCast);
    const combatStart = time;
    const combat = attacks * settings.attackCycle;
    time += combat;
    events.push({ monster, movement, attacks, combat, combatStart, finish: time });
    if (!settings.skill.stationary) position = monster.position;
  }
  return { order, time, events, movement: events.reduce((sum, event) => sum + event.movement, 0), attacks: events.reduce((sum, event) => sum + event.attacks, 0) };
}

function simulateForm() {
  try {
    const monsters = parseMonsters($('#monsters').value);
    const skill = classSkills[$('#class-skill').value];
    const platformWidth = readNumber('#platform-width');
    $('#attack-range').value = `${skill.range} px`;
    $('#attack-cycle').value = `${skill.animationMs} ms — no Booster`;
    const settings = {
      skill,
      platformWidth,
      movementSpeed: readNumber('#move-speed'),
      attackDamage: readNumber('#attack-damage'),
      attackCycle: skill.animationMs / 1000,
      attackRange: skill.range,
    };
    if (settings.movementSpeed < 100 || settings.movementSpeed > 140) throw new Error('Movement speed must be between 100% and 140%.');
    settings.moveSpeed = 125 * (settings.movementSpeed + 20) / 100;
    settings.damagePerCast = settings.attackDamage * skill.multiplier * skill.hits;
    if (!settings.moveSpeed || !settings.attackDamage || !settings.attackCycle) throw new Error('Movement speed, base damage, and animation timing must be greater than zero.');
    if (monsters.some(monster => monster.position > platformWidth)) throw new Error('Monster positions must fit within the platform width.');
    const startMode = $('#start-position').value;
    const starts = startMode === 'left' ? [{ label: 'Left', position: 0 }] : startMode === 'middle' ? [{ label: 'Middle', position: platformWidth / 2 }] : [{ label: 'Left', position: 0 }, { label: 'Middle', position: platformWidth / 2 }];
    const candidates = starts.map(start => {
      const candidateSettings = { ...settings, playerStart: start.position, startLabel: start.label };
      if (skill.stationary && monsters.some(monster => Math.abs(monster.position - candidateSettings.playerStart) > skill.range)) return null;
      const best = permutations(monsters).map(order => simulate(order, candidateSettings)).sort((a, b) => a.time - b.time)[0];
      return { best, settings: candidateSettings };
    }).filter(Boolean);
    if (!candidates.length) throw new Error(`${skill.skill} cannot reach every target from either starting position.`);
    const chosen = candidates.sort((a, b) => a.best.time - b.best.time)[0];
    const { best } = chosen;
    playback = { best, settings: chosen.settings, monsters };
    $('#play').disabled = false;
    drawPlayback(0);
    const result = $('#results');
    result.innerHTML = `<div class="result-head"><div><h2>Optimal clear</h2><p class="empty">Fastest of ${factorial(monsters.length).toLocaleString()} target orders from the ${chosen.settings.startLabel.toLowerCase()} start</p></div><div class="time">${best.time.toFixed(2)}s</div></div>
      <div class="stats"><div class="stat"><strong>${skill.className}</strong><span>${skill.job} · ${skill.skill} · ${skill.note}</span></div><div class="stat"><strong>${(settings.attackCycle * 1000).toFixed(0)} ms</strong><span>no-Booster animation · ${skill.weapon}</span></div><div class="stat"><strong>${chosen.settings.startLabel}</strong><span>starting side</span></div><div class="stat"><strong>${settings.movementSpeed}%</strong><span>movement speed (${settings.moveSpeed.toFixed(0)} px/s)</span></div><div class="stat"><strong>${settings.damagePerCast.toFixed(1)}</strong><span>damage per cast</span></div><div class="stat"><strong>${best.attacks}</strong><span>casts</span></div><div class="stat"><strong>${best.movement.toFixed(2)}s</strong><span>movement time</span></div><div class="stat"><strong>${best.events.length}</strong><span>monsters defeated</span></div></div>
      <ol class="sequence">${best.events.map(event => `<li><strong>${escapeHtml(event.monster.name)}</strong> at ${event.monster.position}px — ${event.attacks} cast${event.attacks === 1 ? '' : 's'}, finished at ${event.finish.toFixed(2)}s</li>`).join('')}</ol>`;
  } catch (error) {
    $('#results').innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`;
  }
}

function factorial(value) { return value <= 1 ? 1 : value * factorial(value - 1); }

function drawPlayback(elapsed) {
  if (!playback) return;
  const { best, settings, monsters } = playback;
  const width = stage.width;
  const ground = 178;
  const scale = settings.platformWidth / (width - 50);
  const x = positionAt(best, elapsed, settings.playerStart, settings.skill.stationary);
  context.clearRect(0, 0, width, stage.height);
  context.fillStyle = '#bfe1ee'; context.fillRect(0, 0, width, stage.height);
  context.fillStyle = '#d9eef3'; context.fillRect(0, 0, width, 115);
  context.fillStyle = '#6c9c70'; context.fillRect(18, ground, width - 36, 16);
  context.fillStyle = '#47704e'; context.fillRect(18, ground + 16, width - 36, 7);
  monsters.forEach(monster => {
    const defeated = best.events.find(event => event.monster.index === monster.index && elapsed >= event.finish);
    const px = 25 + monster.position / scale;
    if (!defeated) { context.fillStyle = '#e96b73'; context.beginPath(); context.arc(px, ground - 14, 12, Math.PI, 0); context.lineTo(px + 12, ground); context.lineTo(px - 12, ground); context.fill(); context.fillStyle = '#243342'; context.fillRect(px - 5, ground - 12, 3, 3); context.fillRect(px + 3, ground - 12, 3, 3); }
    context.fillStyle = '#475b68'; context.font = '11px sans-serif'; context.textAlign = 'center'; context.fillText(monster.name, px, ground + 39);
  });
  const playerX = 25 + x / scale;
  context.fillStyle = '#315b9a'; context.fillRect(playerX - 9, ground - 35, 18, 35); context.fillStyle = '#f0c2a0'; context.beginPath(); context.arc(playerX, ground - 43, 9, 0, Math.PI * 2); context.fill();
  const active = best.events.find(event => elapsed >= event.combatStart && elapsed < event.finish);
  const progress = $('#attack-progress-fill');
  $('#attack-message').textContent = '';
  progress.style.width = '0%';
  if (active) {
    const combatElapsed = elapsed - active.combatStart;
    const cast = Math.min(active.attacks, Math.floor(combatElapsed / settings.attackCycle) + 1);
    const castElapsed = combatElapsed % settings.attackCycle;
    const targetX = 25 + active.monster.position / scale;
    context.strokeStyle = '#fff2a8'; context.lineWidth = 5; context.beginPath(); context.moveTo(playerX, ground - 22); context.lineTo(targetX, ground - 22); context.stroke();
    context.fillStyle = '#a33c48'; context.font = 'bold 12px sans-serif'; context.fillText(`ATTACK ${cast}/${active.attacks}`, playerX, ground - 55);
    $('#attack-message').textContent = `${settings.skill.skill} → ${active.monster.name} — cast ${cast}/${active.attacks}`;
    progress.style.width = `${Math.min(100, (castElapsed / settings.attackCycle) * 100)}%`;
  }
  $('#playback-status').textContent = `${Math.min(elapsed, best.time).toFixed(2)}s / ${best.time.toFixed(2)}s`;
}

function positionAt(best, elapsed, start, stationary) {
  if (stationary) return start;
  let position = start;
  let previous = 0;
  for (const event of best.events) {
    const movementEnd = previous + event.movement;
    if (elapsed < movementEnd) return position + (event.monster.position - position) * ((elapsed - previous) / Math.max(event.movement, 0.0001));
    if (elapsed < event.finish) return event.monster.position;
    position = event.monster.position; previous = event.finish;
  }
  return position;
}

function playPlayback() {
  if (!playback) return;
  cancelAnimationFrame(animationFrame);
  const started = performance.now();
  function frame(now) { const elapsed = (now - started) / 1000; drawPlayback(elapsed); if (elapsed < playback.best.time) animationFrame = requestAnimationFrame(frame); else $('#playback-status').textContent = `Complete — ${playback.best.time.toFixed(2)}s`; }
  animationFrame = requestAnimationFrame(frame);
}

$('#play').addEventListener('click', playPlayback);
$('#class-skill').addEventListener('change', event => {
  const skill = classSkills[event.target.value];
  $('#attack-range').value = `${skill.range} px`;
  $('#attack-cycle').value = `${skill.animationMs} ms — no Booster`;
});
function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character])); }
$('#simulate').addEventListener('click', simulateForm);
simulateForm();
