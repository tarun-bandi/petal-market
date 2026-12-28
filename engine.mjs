import {GARDEN_VERSION, SUN_VERSION, SUN_GOAL, countBlooms, gardenProgress, harvest, hasNursery, previewMove, tileSupplySize} from './garden.mjs'

export function check(ok,msg='Move unavailable') {
  if(!ok) throw Object.assign(new Error(msg),{name:'RuleError'})
}


function shuffle(tiles) {
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
  }
  return tiles
}

function freshBag(playerCount) {
  const supply = tileSupplySize(playerCount)
  return shuffle(Array.from({length: supply}, (_, i) => i % 5))
}

function drawStall(game) {
  const tiles = []
  while (tiles.length < 4) {
    if (!game.bag.length) {
      if (!game.discards.length) break
      game.bag = shuffle(game.discards)
      game.discards = []
    }
    tiles.push(game.bag.pop())
  }
  return tiles
}

function deal(game) {
  game.round++
  game.center = []
  game.first = null
  game.firstSlot = null
  const count = game.players.length * 2 + 1
  if (hasNursery(game)) {
    game.stalls = Array.from({length: count}, () => drawStall(game))
  } else {
    // Games that began before the update keep their original supply and scoring.
    const tiles = freshBag(game.players.length)
    game.stalls = Array.from({length: count}, () => tiles.splice(0, 4))
  }
}

// Capture both runs at placement time. A later row can extend this column,
// so computing the highlights from the finished wall would overcount it.
function placement(w,i) {
  const row = Math.floor(i/5)
  function linked(step) {
    const cells=[i]
    for (const d of [-step,step]) {
      for(let j=i+d;w[j]>=0 && (step===5||Math.floor(j/5)===row);j+=d) cells.push(j)
    }
    return cells.length>1 ? cells.sort((a,b)=>a-b) : []
  }
  const across=linked(1), down=linked(5)
  return {row, i, across, down, points:across.length+down.length||1}
}

export function score(w,i) {
  return placement(w,i).points
}


function startGame(game) {
  game.rules = GARDEN_VERSION
  game.round = 0
  game.turn = game.starter ?? 0
  game.done = false
  game.last = ''
  delete game.lastPick
  game.history = []
  game.replays = []
  game.turnTimes = []
  delete game.revealUntil
  game.bag = freshBag(game.players.length)
  game.discards = []
  game.players = game.players.map(({id, name}) => ({
    id, name, w: Array(25).fill(-1), rows: Array(5).fill(null),
    points: 0, loss: 0, waste: 0, delta: 0
  }))
  deal(game)
}

function stage(game, player, action) {
  const {s, c, i} = action
  const move = previewMove(game, player, s, c, i)
  check(move, 'Choose a highlighted row for that tile')
  if (i !== -1) player.rows[move.row] = {i, c, n: move.total}
  // Record the open space before overflow from this same draft is placed.
  // A slot equal to the track length means the token sits beside a full line.
  if (move.marker) game.firstSlot = player.waste
  player.waste = move.waste
  player.loss = move.loss
  // Only real tiles return to the supply. The first-pick marker has no color.
  for (let j = 0; j < move.overflow; j++) game.discards.push(c)
}

function scoreGarden(game, player, moves) {
  const before = player.points
  let earned = 0
  for (const [row, line] of player.rows.entries()) {
    if (!line || line.n !== row + 1) continue
    player.w[line.i] = line.c
    const event = placement(player.w, line.i)
    moves.push(event)
    earned += event.points
    player.rows[row] = null
    for (let j = 1; j < line.n; j++) game.discards.push(line.c)
  }
  // Report only the points actually deducted, so every recap adds up.
  const penalty = Math.min(before + earned, player.loss)
  player.points = before + earned - penalty
  player.loss = 0
  player.waste = 0
  return {before, earned, penalty, bonus: 0, points: player.points}
}

function finishRound(game) {
  const boards=game.players.map(({w,rows,waste,loss})=>({
    w:w.slice(), rows:rows.map(line=>line && {...line}), waste, loss, moves:[]
  }))
  const summaries = game.players.map((player,i) => scoreGarden(game, player, boards[i].moves))
  // A filled nursery line only places one flower. Check the garden after
  // scoring every placement on every board, before applying final bonuses.
  game.done = game.players.some(({w}) => game.rules === SUN_VERSION
    ? countBlooms(w) >= SUN_GOAL
    : gardenProgress(w).rows > 0)
  game.players.forEach((player, i) => {
    const summary = summaries[i]
    if (game.done) {
      const bonuses = harvest(player.w, game.rules)
      Object.assign(summary, bonuses)
      player.points += bonuses.bonus
      summary.points = player.points
    }
    player.delta = player.points - summary.before
  })
  game.replays ??= []
  game.replays[game.round-1]={boards, first:game.first, firstSlot:game.firstSlot, final:game.done}
  game.history.push(summaries)
  game.turn = game.first ?? game.turn
  game.last = 'Round ' + game.round + ' scored'
  if (!game.done) deal(game)
}

function finishLegacyRound(g){
  for(const p of g.players){
    const before=p.points
    p.earned=0
    p.penalty=p.loss
    p.bonus=0
    p.rows.forEach((l,r)=>{
      if(!l||l.n!==r+1) return
      p.w[l.i]=l.c
      p.earned+=score(p.w,l.i)
      p.rows[r]=null
    })
    if(g.round===5){
      for(let j=0;j<15;j++){
        if(j%5!==4&&[0,1,5,6].every(k=>p.w[j+k]>=0)) p.bonus+=4
      }
    }
    p.points=Math.max(0,p.points+p.earned-p.loss)+p.bonus
    p.loss=0
    p.delta=p.points-before
  }
  g.turn=g.first??0
  g.last='Round '+g.round+' scored'
  if(g.round===5) g.done=true
  else deal(g)
}

function plantLegacy(p,i,c,n){
  if(i===-1) { p.loss+=n; return }
  const r=Math.floor(i/5), line=p.rows[r]
  check(p.w[i]===-1&&!p.w.slice(5*r,5*r+5).includes(c)&&(!line||line.i===i&&line.c===c&&line.n<=r))
  const count=(line?.n||0)+n
  p.rows[r]={i,c,n:Math.min(r+1,count)}
  p.loss+=Math.max(0,count-r-1)
}


export function play(g,a){
  const p=g.players.find(x=>x.id===a.id)
  if(a.type==='join'){
    if(p) return
    check(!g.round,'Game already started')
    check(g.players.length<(g.large?6:4),'Room is full')
    const name=String(a.name||'').trim().replace(/\s+/g,' ')
    check(name.length&&name.length<=16&&!g.players.some(x=>x.name.toLowerCase()===name.toLowerCase()),'Choose a different name')
    g.players.push({name,id:a.id})
    return
  }
  if(a.type==='party'){
    check(g.host===a.id&&!g.round)
    check(a.large||g.players.length<=4,'More than four players are seated')
    g.large=!!a.large
    return
  }
  if(a.type==='leave'){
    check(!g.round&&p)
    const starter=g.players[g.starter??0]
    g.players=g.players.filter(x=>x!==p)
    g.starter=Math.max(0,g.players.indexOf(starter))
    return
  }
  if(a.type==='starter'){
    check(a.id===g.host && !g.round && Number.isInteger(a.seat) && !!g.players[a.seat])
    g.starter=a.seat
    return
  }
  if(a.type==='start'){
    check(a.id===g.host&&(!g.round||g.done)&&g.players.length>=2,'Host needs at least two players')
    startGame(g)
    return
  }
  check(a.type==='move'&&g.round&&!g.done&&p&&g.players[g.turn]===p,'Wait for your turn')
  const {s,c,i}=a
  check(Number.isInteger(s)&&s>=-1&&s<g.stalls.length&&Number.isInteger(c)&&Number.isInteger(i))
  const pool=s===-1?g.center:g.stalls[s],n=pool.filter(x=>x===c).length
  check(n>0)
  const current = hasNursery(g)
  if (current) stage(g,p,a)
  else plantLegacy(p,i,c,n)
  if(s===-1){
    if(g.first===null){
      g.first=g.turn
      if (!current) p.loss++
    }
    g.center=pool.filter(x=>x!==c)
  }else{
    g.center.push(...pool.filter(x=>x!==c))
    g.stalls[s]=[]
  }
  g.last=p.name+' took '+n+' '+['poppy','sunflower','iris','leaf','rose'][c]+(n>1?' tiles':' tile')
  g.lastPick={name:p.name,c,n}
  g.turn=(g.turn+1)%g.players.length
  if(g.center.length || g.stalls.some(x=>x.length)) return
  delete g.lastPick
  if (current) finishRound(g)
  else finishLegacyRound(g)
}

export function view(g,id){
  const {host,players,bag,discards,revealUntil,turnStartedAt,...state}=g
  const now=Date.now()
  if(revealUntil) state.revealMs=Math.max(0,revealUntil-now)
  if(turnStartedAt!=null && !g.done) state.turnElapsedMs=Math.max(0,now-turnStartedAt)
  if (bag) {
    state.bagCount = bag.length
    state.discardCount = discards.length
  }
  return {...state,host:host===id,me:players.findIndex(p=>p.id===id),players:players.map(({id,...x})=>x)}
}
