// Converte le tabelle CSV aperte di PokeAPI in JSON compatti, con i valori di Pokémon Bianco (gen V).
// Uso: node scripts/build-data.mjs <cartella-csv>
import fs from 'node:fs'
import path from 'node:path'

const dir = process.argv[2]
if (!dir) { console.error('Uso: node scripts/build-data.mjs <cartella-csv>'); process.exit(1) }
const out = path.join(import.meta.dirname, '../src/data/gen')
const BW = 11, WHITE = '18', IT = '8', GEN = 5

function csv(name) {
  const t = fs.readFileSync(path.join(dir, name + '.csv'), 'utf8')
  const rows = []; let row = [], cur = '', q = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(cur); cur = '' }
    else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = '' }
    else cur += c
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  const h = rows.shift()
  return rows.filter(r => r.length === h.length).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])))
}
const by = (rows, k) => { const m = new Map(); for (const r of rows) { if (!m.has(r[k])) m.set(r[k], []); m.get(r[k]).push(r) } return m }
const one = (rows, k) => new Map(rows.map(r => [r[k], r]))
const names = (file, k) => new Map(csv(file).filter(r => r.local_language_id === IT).map(r => [r[k], r.name]))

// ── tipi ──────────────────────────────────────────────────────────────
const TYPES = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark']
const chart = TYPES.map(() => TYPES.map(() => 1))
for (const e of csv('type_efficacy')) { const a = +e.damage_type_id - 1, d = +e.target_type_id - 1; if (a < 17 && d < 17) chart[a][d] = +e.damage_factor / 100 }
for (const e of csv('type_efficacy_past')) if (+e.generation_id >= GEN) chart[+e.damage_type_id - 1][+e.target_type_id - 1] = +e.damage_factor / 100

// ── mosse (valori in vigore nel 2010) ─────────────────────────────────
const vgOrder = new Map(csv('version_groups').map(v => [v.id, +v.order]))
const bwOrder = vgOrder.get(String(BW))
const moveNames = names('move_names', 'move_id')
const changes = by(csv('move_changelog'), 'move_id')
const moves = new Map()
for (const m of csv('moves')) {
  const v = { type: m.type_id, power: m.power, accuracy: m.accuracy, pp: m.pp }
  const later = (changes.get(m.id) ?? []).filter(c => vgOrder.get(c.changed_in_version_group_id) > bwOrder)
    .sort((a, b) => vgOrder.get(b.changed_in_version_group_id) - vgOrder.get(a.changed_in_version_group_id))
  for (const c of later) { if (c.type_id) v.type = c.type_id; if (c.power) v.power = c.power; if (c.accuracy) v.accuracy = c.accuracy; if (c.pp) v.pp = c.pp }
  moves.set(m.id, [moveNames.get(m.id) ?? m.identifier, +v.type - 1, +m.damage_class_id, +v.power || 0, +v.accuracy || 0, +v.pp || 0])
}

// ── strumenti ─────────────────────────────────────────────────────────
const itemNames = names('item_names', 'item_id')
const items = one(csv('items'), 'identifier')

// ── specie ────────────────────────────────────────────────────────────
const species = csv('pokemon_species').filter(s => +s.id <= 649)
const spNames = names('pokemon_species_names', 'pokemon_species_id')
const pokemon = one(csv('pokemon'), 'id')
const stats = by(csv('pokemon_stats'), 'pokemon_id'), statsPast = by(csv('pokemon_stats_past'), 'pokemon_id')
const ptypes = by(csv('pokemon_types'), 'pokemon_id'), ptypesPast = by(csv('pokemon_types_past'), 'pokemon_id')
const abil = by(csv('pokemon_abilities'), 'pokemon_id'), abilPast = by(csv('pokemon_abilities_past'), 'pokemon_id')
const abNames = names('ability_names', 'ability_id'), abGen = new Map(csv('abilities').map(a => [a.id, +a.generation_id]))
const unova = new Map(csv('pokemon_dex_numbers').filter(d => d.pokedex_id === '8').map(d => [d.species_id, +d.pokedex_number]))
const evos = by(csv('pokemon_evolution'), 'evolved_species_id')
const locIt = { 'chargestone-cave': 'Cava Pietrelettrica', 'pinwheel-forest': 'Bosco Girandola', 'twist-mountain': 'Monte Vite' }
const locs = one(csv('locations'), 'id')
const itemById = one(csv('items'), 'id')

function past(rows, key) { // riga valida per la gen V: la più vecchia con generazione ≥ 5
  const best = new Map()
  for (const r of rows ?? []) { if (+r.generation_id < GEN) continue; const k = r[key]; if (!best.has(k) || +best.get(k).generation_id > +r.generation_id) best.set(k, r) }
  return best
}
function evoText(e) {
  const p = []
  const it = id => itemNames.get(id) ?? itemById.get(id)?.identifier
  if (e.evolution_trigger_id === '2') p.push('scambio')
  if (e.evolution_trigger_id === '4') return 'livello 20 con un posto libero in squadra'
  if (e.trigger_item_id) p.push(it(e.trigger_item_id))
  if (e.minimum_level) p.push('livello ' + e.minimum_level)
  if (e.minimum_happiness) p.push('amicizia alta')
  if (e.minimum_beauty) p.push('bellezza alta')
  if (e.held_item_id) p.push('tenendo ' + it(e.held_item_id))
  if (e.known_move_id) p.push('conoscendo ' + moveNames.get(e.known_move_id))
  if (e.trade_species_id) p.push('con ' + spNames.get(e.trade_species_id))
  if (e.party_species_id) p.push('con ' + spNames.get(e.party_species_id) + ' in squadra')
  if (e.location_id) p.push('presso ' + (locIt[locs.get(e.location_id)?.identifier] ?? 'un luogo speciale'))
  if (e.gender_id) p.push(e.gender_id === '1' ? 'solo femmina' : 'solo maschio')
  if (e.time_of_day) p.push(e.time_of_day === 'day' ? 'di giorno' : 'di notte')
  if (e.relative_physical_stats !== '') p.push({ 1: 'Attacco > Difesa', 0: 'Attacco = Difesa', '-1': 'Attacco < Difesa' }[e.relative_physical_stats])
  return p.join(', ') || 'salendo di livello'
}
const evoByVersion = rows => {
  if (!rows) return null
  const ok = rows.filter(e => !e.version_group_id || (vgOrder.get(e.version_group_id) ?? 99) <= bwOrder)
    .filter(e => !e.region_id && !e.near_special_rock && !e.used_move_id && !e.known_move_type_id && !e.required_pokemon_form_id)
  return (ok.length ? ok : rows)[0]
}
const uova = by(csv('pokemon_egg_groups'), 'species_id'), genere = new Map(csv('pokemon_species_names').filter(x => x.local_language_id === '8').map(x => [x.pokemon_species_id, x.genus]))
const dex = species.map(s => {
  const id = s.id, base = [0, 0, 0, 0, 0, 0]
  for (const r of stats.get(id)) if (+r.stat_id <= 6) base[+r.stat_id - 1] = +r.base_stat
  for (const [k, r] of past(statsPast.get(id), 'stat_id')) if (+k <= 6 && r.base_stat) base[+k - 1] = +r.base_stat
  let ty = (ptypes.get(id) ?? []).sort((a, b) => a.slot - b.slot)
  const pt = (ptypesPast.get(id) ?? []).filter(r => +r.generation_id >= GEN)
  if (pt.length) { const g = Math.min(...pt.map(r => +r.generation_id)); ty = pt.filter(r => +r.generation_id === g).sort((a, b) => a.slot - b.slot) }
  const ab = new Map((abil.get(id) ?? []).map(r => [r.slot, r.ability_id]))
  for (const [k, r] of past(abilPast.get(id), 'slot')) ab.set(k, r.ability_id)
  const okAb = slot => { const a = ab.get(slot); return a && abGen.get(a) <= GEN ? abNames.get(a) : null }
  const e = s.evolves_from_species_id ? evoByVersion(evos.get(id)) : null
  return {
    id: +id, n: spNames.get(id), t: ty.map(r => +r.type_id - 1), s: base,
    a: [...new Set([okAb('1'), okAb('2')].filter(Boolean))], h: okAb('3'),
    u: unova.get(id) ?? null, c: +s.capture_rate, f: +s.evolves_from_species_id || null, e: e ? evoText(e) : null,
    g: +s.gender_rate, cr: +s.growth_rate_id, y: stats.get(id).filter(r => +r.stat_id <= 6 && +r.effort).map(r => [+r.stat_id - 1, +r.effort]), gu: (uova.get(id) ?? []).map(r => +r.egg_group_id), gn: genere.get(id)?.replace(/^Pokémon /, ''), ht: +pokemon.get(id).height, w: +pokemon.get(id).weight, l: s.is_legendary === '1' || s.is_mythical === '1' ? 1 : 0,
  }
})

// ── mosse apprese ─────────────────────────────────────────────────────
const learn = {}; const used = new Set()
const machine = new Map(csv('machines').filter(m => m.version_group_id === String(BW)).map(m => [m.move_id, +m.machine_number]))
for (const line of fs.readFileSync(path.join(dir, 'pokemon_moves.csv'), 'utf8').split('\n')) {
  const [p, vg, mv, method, lvl] = line.split(',')
  if (vg !== String(BW) || +p > 649) continue
  const L = learn[p] ??= { l: [], t: [] }
  if (method === '1') { L.l.push([+lvl, +mv]); used.add(mv) }
  else if (method === '4' && machine.has(mv)) { L.t.push(+mv); used.add(mv) }
}
for (const L of Object.values(learn)) { L.l.sort((a, b) => a[0] - b[0]); L.t.sort((a, b) => machine.get(String(a)) - machine.get(String(b))) }
for (const m of machine.keys()) used.add(m)

// ── incontri di Pokémon Bianco ────────────────────────────────────────
const areas = one(csv('location_areas'), 'id'), slots = one(csv('encounter_slots'), 'id'), meth = one(csv('encounter_methods'), 'id')
const condVal = one(csv('encounter_condition_values'), 'id'), condMap = by(csv('encounter_condition_value_map'), 'encounter_id')
const SEASONS = ['spring', 'summer', 'autumn', 'winter']
const enc = new Map()
for (const e of csv('encounters')) {
  if (e.version_id !== WHITE || +e.pokemon_id > 10000 && !['10016', '10019', '10021'].includes(e.pokemon_id)) continue
  const s = slots.get(e.encounter_slot_id), m = meth.get(s.encounter_method_id).identifier
  if (['static', 'gift', 'npc-trade', 'gift-egg'].includes(m)) continue // curati a mano in src/data
  const ar = areas.get(e.location_area_id), loc = locs.get(ar.location_id).identifier.replace('unova-', '')
  const sp = pokemon.get(e.pokemon_id).species_id
  const cond = (condMap.get(e.id) ?? []).map(c => condVal.get(c.encounter_condition_value_id).identifier)
  const seas = cond.filter(c => c.startsWith('season-')).map(c => SEASONS.indexOf(c.slice(7)))
  const key = [loc, ar.identifier, m].join('|')
  if (!enc.has(key)) enc.set(key, new Map())
  const g = enc.get(key)
  if (!g.has(sp)) g.set(sp, { p: +sp, a: 99, b: 0, r: [0, 0, 0, 0] })
  const x = g.get(sp)
  x.a = Math.min(x.a, +e.min_level); x.b = Math.max(x.b, +e.max_level)
  for (const i of seas.length ? seas : [0, 1, 2, 3]) x.r[i] += +s.rarity
}
const encounters = [...enc].map(([k, g]) => { const [loc, area, m] = k.split('|'); return { loc, area, m, l: [...g.values()].map(x => [x.p, x.a, x.b, x.r.every(v => v === x.r[0]) ? x.r[0] : x.r]) } })

// ── squadre dei boss: identificativi leggibili → numeri ───────────────
const moveId = new Map(csv('moves').map(m => [m.identifier, m.id])), pokeId = new Map(csv('pokemon_species').map(p => [p.identifier, +p.id]))
const bosses = {}
for (const [k, team] of Object.entries(JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'bosses.json'), 'utf8')))) {
  bosses[k] = team.map(([p, l, mv]) => {
    if (!pokeId.has(p)) throw Error('specie sconosciuta: ' + p)
    return [pokeId.get(p), l, mv.map(x => { if (!moveId.has(x)) throw Error('mossa sconosciuta: ' + x); used.add(moveId.get(x)); return +moveId.get(x) })]
  })
}

// ── oggetti: numero usato dal gioco di quinta generazione → nome italiano ──
// (nella tabella il numero 356 compare due volte: è la MT29, non la chiave dell'ascensore di Kanto)
const numeri = csv('item_game_indices').filter(x => +x.generation_id === GEN && +x.game_index > 0 && itemById.get(x.item_id)?.identifier !== 'lift-key')
const nomiOgg = names('item_names', 'item_id'), oggetti = Object.fromEntries(numeri.filter(x => nomiOgg.has(x.item_id)).map(x => [+x.game_index, nomiOgg.get(x.item_id)]).sort((a, b) => a[0] - b[0]))

/** numero del gioco → nome dell'immagine nell'archivio di PokeAPI; per MT e MN l'immagine dipende dal tipo della mossa */
const itemslug = Object.fromEntries(numeri.filter(x => oggetti[+x.game_index]).map(x => [+x.game_index, itemById.get(x.item_id).identifier]).filter(x => !/^(tm|hm)\d/.test(x[1])).sort((a, b) => a[0] - b[0]))

// ── tavole per leggere i Pokémon della cartuccia: esperienza, nature, abilità ──
const ST = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 }, nomiNat = names('nature_names', 'nature_id'), nomiAb = names('ability_names', 'ability_id'), exp = {}
for (const r of csv('experience')) (exp[r.growth_rate_id] ??= [])[+r.level - 1] = +r.experience
const tavole = { exp, nature: csv('natures').sort((a, b) => a.game_index - b.game_index).map(n => [nomiNat.get(n.id), ST[n.increased_stat_id], ST[n.decreased_stat_id]]), abilita: Object.fromEntries([...nomiAb].filter(([id]) => +id <= 164)) }

const movesOut = Object.fromEntries([...used].map(m => [m, moves.get(m)]))
const tm = Object.fromEntries([...machine].map(([m, n]) => [n, +m]).sort((a, b) => a[0] - b[0]))
fs.mkdirSync(out, { recursive: true })
for (const [f, v] of Object.entries({ dex, moves: movesOut, learn, encounters, chart, tm, bosses, items: oggetti, itemslug, tavole })) {
  const s = Array.isArray(v) && typeof v[0] === 'object' ? '[\n' + v.map(x => JSON.stringify(x)).join(',\n') + '\n]' : JSON.stringify(v)
  fs.writeFileSync(path.join(out, f + '.json'), s); console.log(f, (s.length / 1024).toFixed(0) + ' KB')
}
const bad = encounters.flatMap(e => [0, 1, 2, 3].map(i => [e.loc, e.area, e.m, i, e.l.reduce((t, x) => t + (Array.isArray(x[3]) ? x[3][i] : x[3]), 0)])).filter(x => x[4] !== 100 && x[4] !== 0)
console.log('aree con somma ≠ 100:', bad.length, bad.slice(0, 12).map(String))
