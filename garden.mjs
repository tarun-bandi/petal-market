// Both the Worker and the player screen use these rules for move previews.
export const GARDEN_VERSION = 5
export const WASTE_COSTS = [1, 1, 2, 2, 2, 3, 3]
export const ROW_POINTS = 2
export const COLUMN_POINTS = 7
export const SET_POINTS = 10

// The five tile indices never change. Artwork has no effect on the rules.
export const LOGO_SETS = {
  flowers:['Poppy','Sunflower','Iris','Leaf','Rose'],
  fruit:['Strawberry','Lemon','Grapes','Pear','Coconut'],
  space:['Rocket','Sun','Planet','Alien','Moon'],
  seaside:['Crab','Starfish','Jellyfish','Turtle','Shell']
}
export const LOGO_BODY_LIMIT = 130000
export const LOGO_IMAGE_LIMIT = 24576
export const LOGO_NAME = /^[\p{L}\p{N} ._’'-]{1,16}$/u

// Accept only the small raster copies produced by the editor. Never store
// original file names, raw markup, external references or extra properties.
export function cleanLogoSet(set) {
  if(typeof set?.key!=='string')return null
  if(Object.hasOwn(LOGO_SETS,set.key))return {key:set.key}
  if(set.key!=='custom' || !Array.isArray(set.slots) || set.slots.length!==5)return null
  const slots=[]
  for(const item of set.slots){
    if(item===null){slots.push(null);continue}
    const {name,src}=item||{}
    if(typeof name!=='string'||!name.trim()||!LOGO_NAME.test(name))return null
    if(typeof src!=='string'||src.length>LOGO_IMAGE_LIMIT||src.length<100||
        !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(src)||
        (src.length-22)%4!==0)return null
    const header=atob(src.slice(22,54))
    if(header.slice(8,16)!=='\x00\x00\x00\rIHDR')return null
    const size=header.slice(16,20)
    if(size.slice(0,3)!=='\x00\x00\x00'||size!==header.slice(20,24)||
       size.charCodeAt(3)<1||size.charCodeAt(3)>144)return null
    slots.push({name:name.trim(),src})
  }
  if(!slots.some(Boolean))return null
  const names=slots.map((slot,i)=>(slot?.name||LOGO_SETS.flowers[i]).toLowerCase())
  if(new Set(names).size!==5)return null
  return {key:'custom',slots}
}

// Keep the previous rules only for games already in progress at publication.
export const SUN_VERSION = 4
export const SUN_GOAL = 12
export const SUN_WASTE_COSTS = [1, 2, 3, 3, 3]
export const SUN_POINTS = 3
export const SQUARE_POINTS = 4
export const SUN_PLOTS = [2, 5, 14, 16, 23]

export function hasNursery(game) {
  return game?.rules === GARDEN_VERSION || game?.rules === SUN_VERSION
}

export function tileSupplySize(playerCount) {
  return 100 + Math.max(0, playerCount - 4) * 25
}

export const GARDEN_PLAN = [
  0, 1, 2, 3, 4,
  3, 2, 4, 1, 0,
  2, 4, 3, 0, 1,
  4, 0, 1, 2, 3,
  1, 3, 0, 4, 2
]

export function countBlooms(board) {
  return board.filter(color => color >= 0).length
}

export function gardenProgress(board) {
  const rowCounts = [0,0,0,0,0]
  const columnCounts = [0,0,0,0,0]
  const kinds = [0,0,0,0,0]
  for (let i=0; i<25; i++) {
    const tile = board[i]
    if (tile < 0) continue
    rowCounts[Math.floor(i / 5)]++
    columnCounts[i % 5]++
    kinds[tile]++
  }
  const full = counts => counts.filter(n => n === 5).length
  return {rows:full(rowCounts), columns:full(columnCounts), sets:full(kinds), bestRow:Math.max(...rowCounts)}
}

export function harvest(board, version=GARDEN_VERSION) {
  if (version === SUN_VERSION) return sunHarvest(board)
  const {rows, columns, sets} = gardenProgress(board)
  const bonus = rows * ROW_POINTS + columns * COLUMN_POINTS + sets * SET_POINTS
  return {rows, columns, sets, bonus}
}

function sunHarvest(board) {
  const suns = SUN_PLOTS.filter(i => board[i] >= 0).length
  let squares = 0
  for (let i = 0; i < 20; i++) {
    if (i % 5 !== 4 && [0, 1, 5, 6].every(offset => board[i + offset] >= 0)) squares++
  }
  return {suns, squares, bonus: suns * SUN_POINTS + squares * SQUARE_POINTS}
}

export function wasteCosts(version) {
  return version === SUN_VERSION ? SUN_WASTE_COSTS : WASTE_COSTS
}

export function lossFor(waste, version=GARDEN_VERSION) {
  return wasteCosts(version).slice(0, waste).reduce((sum, cost) => sum + cost, 0)
}

// A completed row stays locked until scoring. Every species has one destination per row.
export function destination(player, row, color) {
  const index = GARDEN_PLAN.indexOf(color, 5 * row)
  const line = player.rows[row]
  if (index < 0 || index >= 5 * (row + 1) || player.w[index] !== -1) return -1
  if (line && (line.c !== color || line.n >= row + 1)) return -1
  return index
}

export function previewMove(game, player, stall, color, index) {
  const source = stall === -1 ? game.center : game.stalls[stall]
  const quantity = source.filter(tile => tile === color).length
  if (!quantity || !Number.isInteger(index) || index < -1 || index >= GARDEN_PLAN.length) return null
  const row = Math.floor(index / 5)
  let stored = 0
  let total = 0
  if (index !== -1) {
    if (destination(player, row, color) !== index) return null
    const filled = player.rows[row]?.n || 0
    stored = Math.min(quantity, row + 1 - filled)
    total = filled + stored
  }
  const marker = stall === -1 && game.first === null ? 1 : 0
  const overflow = quantity - stored
  const waste = Math.min(wasteCosts(game.rules).length, player.waste + marker + overflow)
  const loss = lossFor(waste, game.rules)
  return {quantity, row, total, overflow, marker, waste, loss, cost: loss - player.loss}
}

// One clock for all players. Only pause on a row if somebody filled it.
export function scoringSteps(record) {
  const steps = [{kind:'intro', ms:1850}]
  for (let row=0; row<5; row++) {
    if (record.boards.some(b=>b.moves.some(m=>m.row===row))) {
      steps.push({kind:'lift',row,ms:680},{kind:'land',row,ms:1410})
    }
  }
  steps.push({kind:'floor',ms:1900})
  if(record.final) steps.push({kind:'bonus',ms:2450})
  steps.push({kind:'total',ms:1900})
  return steps
}

export function scoringDuration(record) {
  return scoringSteps(record).reduce((sum,step)=>sum+step.ms,0)
}

export function winnersFor(game) {
  const scores = game.players.map((player,i) => {
    let tieValue = 0
    if (game.rules === GARDEN_VERSION) tieValue = gardenProgress(player.w).rows
    if (game.rules === SUN_VERSION) tieValue = sunHarvest(player.w).suns
    return {i, points:player.points, tieValue}
  })
  scores.sort((a,b)=>b.points-a.points || b.tieValue-a.tieValue)
  const best=scores[0]
  const leaders=scores.filter(p=>p.points===best.points)
  const winners=leaders.filter(p=>p.tieValue===best.tieValue)
  return {
    ranking:scores.map(p=>p.i),
    winners:winners.map(p=>p.i),
    tiebreak:winners.length<leaders.length
  }
}
