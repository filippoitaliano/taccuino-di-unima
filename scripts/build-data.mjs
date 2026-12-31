// Turns PokeAPI's open CSV tables into compact JSON, with the values of Pokémon White (gen V).
// Usage: node scripts/build-data.mjs <csv-folder>
import fs from 'node:fs'
import path from 'node:path'

const dir = process.argv[2]
if (!dir) { console.error('Usage: node scripts/build-data.mjs <csv-folder>'); process.exit(1) }
const out = path.join(import.meta.dirname, '../src/data/gen')
const BW = 11, WHITE = '18', IT = '8', EN = '9', GEN = 5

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

// ── names: English in the tables, Italian in names.it.json ────────────
// One English word can have two Italian ones ("Guts" is an ability and Tyrogue's… category): the second taker gets a `@@note`, see src/i18n.
const byHand = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../src/i18n/it.json'), 'utf8')), italian = {}
const bare = s => s.replace(/^Pokémon | Pokémon$/g, '')
const tidy = s => s?.replace(/'/g, '’')
function key(en, it, kind) {
  en = tidy(en); it = tidy(it) ?? en; if (!en) return undefined
  for (const k of [...(kind === 'genus' ? [] : [en]), `${en}@@${kind}`, `${en}@@${kind}2`]) { const v = byHand[k] ?? italian[k]; if (v === undefined || v === it) { italian[k] = it; return k } }
  throw Error('three Italian names for ' + en)
}
const names = (file, k, kind, col = 'name') => {
  const it = new Map(), out = new Map(), rows = csv(file); for (const r of rows) if (r.local_language_id === IT) it.set(r[k], r[col])
  const en = new Map(rows.filter(r => r.local_language_id === EN).map(r => [r[k], r[col]]))
  return { has: id => it.has(id), ids: () => [...it.keys()], get: id => { if (!it.has(id)) return undefined; if (!out.has(id)) out.set(id, key(bare(en.get(id) ?? it.get(id)), bare(it.get(id)), kind)); return out.get(id) } }
}

// ── types ─────────────────────────────────────────────────────────────
const TYPES = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark']
const chart = TYPES.map(() => TYPES.map(() => 1))
for (const e of csv('type_efficacy')) { const a = +e.damage_type_id - 1, d = +e.target_type_id - 1; if (a < 17 && d < 17) chart[a][d] = +e.damage_factor / 100 }
for (const e of csv('type_efficacy_past')) if (+e.generation_id >= GEN) chart[+e.damage_type_id - 1][+e.target_type_id - 1] = +e.damage_factor / 100

// ── moves (values in force in 2010) ───────────────────────────────────
const versionGroupOrder = new Map(csv('version_groups').map(v => [v.id, +v.order]))
const bwVersionOrder = versionGroupOrder.get(String(BW))
const moveNames = names('move_names', 'move_id', 'move')
const changes = by(csv('move_changelog'), 'move_id')
const moves = new Map()
for (const m of csv('moves')) {
  const v = { type: m.type_id, power: m.power, accuracy: m.accuracy, pp: m.pp }
  const later = (changes.get(m.id) ?? []).filter(c => versionGroupOrder.get(c.changed_in_version_group_id) > bwVersionOrder)
    .sort((a, b) => versionGroupOrder.get(b.changed_in_version_group_id) - versionGroupOrder.get(a.changed_in_version_group_id))
  for (const c of later) { if (c.type_id) v.type = c.type_id; if (c.power) v.power = c.power; if (c.accuracy) v.accuracy = c.accuracy; if (c.pp) v.pp = c.pp }
  moves.set(m.id, [moveNames.get(m.id) ?? m.identifier, +v.type - 1, +m.damage_class_id, +v.power || 0, +v.accuracy || 0, +v.pp || 0])
}

// ── items ─────────────────────────────────────────────────────────────
const itemNames = names('item_names', 'item_id', 'item')
const items = one(csv('items'), 'identifier')

// ── species ───────────────────────────────────────────────────────────
const species = csv('pokemon_species').filter(s => +s.id <= 649)
const spNames = names('pokemon_species_names', 'pokemon_species_id', 'species')
const pokemon = one(csv('pokemon'), 'id')
const stats = by(csv('pokemon_stats'), 'pokemon_id'), statsPast = by(csv('pokemon_stats_past'), 'pokemon_id')
const ptypes = by(csv('pokemon_types'), 'pokemon_id'), ptypesPast = by(csv('pokemon_types_past'), 'pokemon_id')
const abilities = by(csv('pokemon_abilities'), 'pokemon_id'), pastAbilities = by(csv('pokemon_abilities_past'), 'pokemon_id')
const abilityNames = names('ability_names', 'ability_id', 'ability'), abilitiByGen = new Map(csv('abilities').map(a => [a.id, +a.generation_id]))
const unova = new Map(csv('pokemon_dex_numbers').filter(d => d.pokedex_id === '8').map(d => [d.species_id, +d.pokedex_number]))
const evos = by(csv('pokemon_evolution'), 'evolved_species_id')
const locName = { 'chargestone-cave': 'Chargestone Cave', 'pinwheel-forest': 'Pinwheel Forest', 'twist-mountain': 'Twist Mountain' }
const locs = one(csv('locations'), 'id')
const itemById = one(csv('items'), 'id')

function past(rows, key) { // row that holds for gen V: the oldest one with generation ≥ 5
  const best = new Map()
  for (const r of rows ?? []) { if (+r.generation_id < GEN) continue; const k = r[key]; if (!best.has(k) || +best.get(k).generation_id > +r.generation_id) best.set(k, r) }
  return best
}
/** How it evolves, as a list of [text, ...arguments]: the app translates and joins them. */
function evoSteps(e) {
  const p = [], it = id => itemNames.get(id) ?? itemById.get(id)?.identifier
  if (e.evolution_trigger_id === '2') p.push(['trade'])
  if (e.evolution_trigger_id === '4') return [['level {0} with a free spot in the party', 20]]
  if (e.trigger_item_id) p.push([it(e.trigger_item_id)])
  if (e.minimum_level) p.push(['level {0}', +e.minimum_level])
  if (e.minimum_happiness) p.push(['high friendship'])
  if (e.minimum_beauty) p.push(['high beauty'])
  if (e.held_item_id) p.push(['holding {0}', it(e.held_item_id)])
  if (e.known_move_id) p.push(['knowing {0}', moveNames.get(e.known_move_id)])
  if (e.trade_species_id) p.push(['with {0}', spNames.get(e.trade_species_id)])
  if (e.party_species_id) p.push(['with {0} in the party', spNames.get(e.party_species_id)])
  if (e.location_id) p.push(['at {0}', locName[locs.get(e.location_id)?.identifier] ?? 'a special place'])
  if (e.gender_id) p.push([e.gender_id === '1' ? 'females only' : 'males only'])
  if (e.time_of_day) p.push([e.time_of_day === 'day' ? 'during the day' : 'at night'])
  if (e.relative_physical_stats !== '') p.push([{ 1: 'Attack > Defense', 0: 'Attack = Defense', '-1': 'Attack < Defense' }[e.relative_physical_stats]])
  return p.length ? p : [['leveling up']]
}
const evoByVersion = rows => {
  if (!rows) return null
  const ok = rows.filter(e => !e.version_group_id || (versionGroupOrder.get(e.version_group_id) ?? 99) <= bwVersionOrder)
    .filter(e => !e.region_id && !e.near_special_rock && !e.used_move_id && !e.known_move_type_id && !e.required_pokemon_form_id)
  return (ok.length ? ok : rows)[0]
}
const eggs = by(csv('pokemon_egg_groups'), 'species_id'), genus = names('pokemon_species_names', 'pokemon_species_id', 'genus', 'genus')
const dex = species.map(s => {
  const id = s.id, base = [0, 0, 0, 0, 0, 0]
  for (const r of stats.get(id)) if (+r.stat_id <= 6) base[+r.stat_id - 1] = +r.base_stat
  for (const [k, r] of past(statsPast.get(id), 'stat_id')) if (+k <= 6 && r.base_stat) base[+k - 1] = +r.base_stat
  let ty = (ptypes.get(id) ?? []).sort((a, b) => a.slot - b.slot)
  const pt = (ptypesPast.get(id) ?? []).filter(r => +r.generation_id >= GEN)
  if (pt.length) { const g = Math.min(...pt.map(r => +r.generation_id)); ty = pt.filter(r => +r.generation_id === g).sort((a, b) => a.slot - b.slot) }
  const ab = new Map((abilities.get(id) ?? []).map(r => [r.slot, r.ability_id]))
  for (const [k, r] of past(pastAbilities.get(id), 'slot')) ab.set(k, r.ability_id)
  const okAb = slot => { const a = ab.get(slot); return a && abilitiByGen.get(a) <= GEN ? abilityNames.get(a) : null }
  const e = s.evolves_from_species_id ? evoByVersion(evos.get(id)) : null
  return {
    id: +id, n: spNames.get(id), t: ty.map(r => +r.type_id - 1), s: base,
    a: [...new Set([okAb('1'), okAb('2')].filter(Boolean))], h: okAb('3'),
    u: unova.get(id) ?? null, c: +s.capture_rate, f: +s.evolves_from_species_id || null, e: e ? evoSteps(e) : null,
    g: +s.gender_rate, cr: +s.growth_rate_id, y: stats.get(id).filter(r => +r.stat_id <= 6 && +r.effort).map(r => [+r.stat_id - 1, +r.effort]), gu: (eggs.get(id) ?? []).map(r => +r.egg_group_id), gn: genus.get(id), ht: +pokemon.get(id).height, w: +pokemon.get(id).weight, l: s.is_legendary === '1' || s.is_mythical === '1' ? 1 : 0,
  }
})

// ── moves learned ─────────────────────────────────────────────────────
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

// ── Pokémon White encounters ──────────────────────────────────────────
const areas = one(csv('location_areas'), 'id'), slots = one(csv('encounter_slots'), 'id'), meth = one(csv('encounter_methods'), 'id')
const conditionValues = one(csv('encounter_condition_values'), 'id'), conditionMap = by(csv('encounter_condition_value_map'), 'encounter_id')
const SEASONS = ['spring', 'summer', 'autumn', 'winter']
const enc = new Map()
for (const e of csv('encounters')) {
  if (e.version_id !== WHITE || +e.pokemon_id > 10000 && !['10016', '10019', '10021'].includes(e.pokemon_id)) continue
  const s = slots.get(e.encounter_slot_id), m = meth.get(s.encounter_method_id).identifier
  if (['static', 'gift', 'npc-trade', 'gift-egg'].includes(m)) continue // looked after by hand in src/data
  const ar = areas.get(e.location_area_id), loc = locs.get(ar.location_id).identifier.replace('unova-', '')
  const sp = pokemon.get(e.pokemon_id).species_id
  const conditions = (conditionMap.get(e.id) ?? []).map(c => conditionValues.get(c.encounter_condition_value_id).identifier)
  const seas = conditions.filter(c => c.startsWith('season-')).map(c => SEASONS.indexOf(c.slice(7)))
  const key = [loc, ar.identifier, m].join('|')
  if (!enc.has(key)) enc.set(key, new Map())
  const g = enc.get(key)
  if (!g.has(sp)) g.set(sp, { p: +sp, a: 99, b: 0, r: [0, 0, 0, 0] })
  const x = g.get(sp)
  x.a = Math.min(x.a, +e.min_level); x.b = Math.max(x.b, +e.max_level)
  for (const i of seas.length ? seas : [0, 1, 2, 3]) x.r[i] += +s.rarity
}
const encounters = [...enc].map(([k, g]) => { const [loc, area, m] = k.split('|'); return { loc, area, m, l: [...g.values()].map(x => [x.p, x.a, x.b, x.r.every(v => v === x.r[0]) ? x.r[0] : x.r]) } })

// ── boss teams: readable identifiers → numbers ────────────────────────
const moveId = new Map(csv('moves').map(m => [m.identifier, m.id])), pokeId = new Map(csv('pokemon_species').map(p => [p.identifier, +p.id]))
const bosses = {}
for (const [k, team] of Object.entries(JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'bosses.json'), 'utf8')))) {
  bosses[k] = team.map(([p, l, mv]) => {
    if (!pokeId.has(p)) throw Error('unknown species: ' + p)
    return [pokeId.get(p), l, mv.map(x => { if (!moveId.has(x)) throw Error('unknown move: ' + x); used.add(moveId.get(x)); return +moveId.get(x) })]
  })
}

// ── items: number used by the fifth-generation game → name ────────────
// (in the table number 356 appears twice: it is TM29, not the key of Kanto's lift)
const numbers = csv('item_game_indices').filter(x => +x.generation_id === GEN && +x.game_index > 0 && itemById.get(x.item_id)?.identifier !== 'lift-key')
const items = Object.fromEntries(numbers.filter(x => itemNames.has(x.item_id)).map(x => [+x.game_index, itemNames.get(x.item_id)]).sort((a, b) => a[0] - b[0]))

/** number in the game → name of the picture in the PokeAPI archive; for TMs and HMs the picture depends on the type of the move */
const itemslug = Object.fromEntries(numbers.filter(x => items[+x.game_index]).map(x => [+x.game_index, itemById.get(x.item_id).identifier]).filter(x => !/^(tm|hm)\d/.test(x[1])).sort((a, b) => a[0] - b[0]))

// ── tables for reading the cartridge's Pokémon: experience, natures, abilities ──
const ST = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 }, natNames = names('nature_names', 'nature_id', 'nature'), exp = {}
for (const r of csv('experience')) (exp[r.growth_rate_id] ??= [])[+r.level - 1] = +r.experience
const plateArt = { exp, nature: csv('natures').sort((a, b) => a.game_index - b.game_index).map(n => [natNames.get(n.id), ST[n.increased_stat_id], ST[n.decreased_stat_id]]), abilities: Object.fromEntries(abilityNames.ids().filter(id => +id <= 164).map(id => [id, abilityNames.get(id)])) }

const movesOut = Object.fromEntries([...used].map(m => [m, moves.get(m)]))
const tm = Object.fromEntries([...machine].map(([m, n]) => [n, +m]).sort((a, b) => a[0] - b[0]))
fs.mkdirSync(out, { recursive: true })
for (const [f, v] of Object.entries({ dex, moves: movesOut, learn, encounters, chart, tm, bosses, items: items, itemslug, tables: plateArt })) {
  const s = Array.isArray(v) && typeof v[0] === 'object' ? '[\n' + v.map(x => JSON.stringify(x)).join(',\n') + '\n]' : JSON.stringify(v)
  fs.writeFileSync(path.join(out, f + '.json'), s); console.log(f, (s.length / 1024).toFixed(0) + ' KB')
}
const shown = new Set(); (function walk(x) { if (typeof x === 'string') shown.add(x); else if (x && typeof x === 'object') Object.values(x).forEach(walk) })([dex, movesOut, items, plateArt])
fs.writeFileSync(path.join(out, 'names.it.json'), JSON.stringify(Object.fromEntries(Object.entries(italian).filter(([k, v]) => shown.has(k) && k !== v && byHand[k] === undefined).sort((a, b) => (a[0] < b[0] ? -1 : 1))), null, 0))
const bad = encounters.flatMap(e => [0, 1, 2, 3].map(i => [e.loc, e.area, e.m, i, e.l.reduce((t, x) => t + (Array.isArray(x[3]) ? x[3][i] : x[3]), 0)])).filter(x => x[4] !== 100 && x[4] !== 0)
console.log('areas that do not add up to 100:', bad.length, bad.slice(0, 12).map(String))
