import assert from 'node:assert/strict'
import {GARDEN_VERSION, SUN_VERSION, GARDEN_PLAN, gardenProgress, destination, harvest, winnersFor, lossFor, previewMove, countBlooms} from './garden.mjs'
import {play, score, view} from './engine.mjs'
import worker from './dist/server/index.js'
process.env.DATABASE = ':memory:'
const DB = (await import('./database.mjs')).default

function fresh() {
  const g = {host:'host', players:[{id:'a',name:'A'}, {id:'b',name:'B'}]}
  play(g, {type:'start', id:g.host})
  return g
}
function move(g, s, c, i) {
  play(g, {type:'move', id:g.players[g.turn].id, s, c, i})
}
function inventory(game) {
  const all = [...game.bag, ...game.discards, ...game.stalls.flat(), ...game.center]
  for (const p of game.players) {
    all.push(...p.w.filter(c => c >= 0))
    for (const line of p.rows) if (line) all.push(...Array(line.n).fill(line.c))
  }
  const perKind = 20 + 5 * Math.max(0,game.players.length-4)
  assert.equal(all.length, 5*perKind)
  for (let c=0; c<5; c++) assert.equal(all.filter(t=>t===c).length,perKind)
}

// Runs stop at a row boundary. A crossing with two runs of three scores six.
{
  const w=Array(25).fill(-1)
  w[4]=w[5]=0
  assert.equal(score(w,5),1)
  for (const i of [7,11,12,13,17]) w[i]=1
  assert.equal(score(w,12),6)
  assert.deepEqual([0,1,2,3,4,5,6,7,8,99].map(n=>lossFor(n)),[0,1,2,4,6,8,11,14,14,14])
  assert.equal(score(GARDEN_PLAN, 12),10)
}

function fill(p,...cells) {
  for(const i of cells) p.w[i]=GARDEN_PLAN[i]
}

// Completed sets use five wall tiles of one kind. Bonuses stack, with no
// credit for squares, incomplete lines or flowers still in the nursery.
{
  const game=fresh()
  const [a,b]=game.players
  fill(a,0,1,5,6)
  assert.deepEqual(harvest(a.w),{rows:0,columns:0,sets:0,bonus:0})
  fill(a,2,3,4,10,15,20,9,13,16,22)
  assert.deepEqual(harvest(a.w),{rows:1,columns:1,sets:1,bonus:19})
  assert.deepEqual(harvest(GARDEN_PLAN),{rows:5,columns:5,sets:5,bonus:95})
  fill(b,0,1,2,3,4)
  assert.deepEqual(winnersFor(game).winners,[0,1])
  fill(b,5,6,7,8,9)
  assert.deepEqual(winnersFor(game),{ranking:[1,0],winners:[1],tiebreak:true})
  a.points=1
  assert.deepEqual(winnersFor(game),{ranking:[0,1],winners:[0],tiebreak:false})
}

// Two poppies fit a three-tile row. A third completes it, spilling one.
// The center marker and the extra tile cost two points together.
{
  const game=fresh()
  const p=game.players[0]
  game.stalls=[[0,0,3,3],[0,0,1,2],[4]]
  assert.equal(destination(p,2,0),13)
  assert.throws(()=>move(game,0,0,12),/highlighted/)
  move(game,0,0,13)
  assert.deepEqual(p.rows[2],{i:13,c:0,n:2})
  move(game,1,1,1)
  assert.throws(()=>move(game,-1,3,12),/highlighted/)
  const shown=previewMove(view(game,'a'),p,-1,0,13)
  assert.equal(shown.cost,2)
  move(game,-1,0,13)
  assert.equal(p.loss,2)
  assert.equal(p.rows[2].n,3)
  assert.equal(game.first,0)
  assert.deepEqual(game.discards,[0])
  assert.equal(destination(p,2,0),-1)
  assert.equal(previewMove(game,p,-1,3,-1).cost,4)
}

// The token lands before overflow and stays there, including across writes
// and reads. A full line holds it off to the side and incurs no eighth cost.
for(let used=0;used<=7;used++){
  const game=fresh()
  game.stalls=[[1],[2],[3]]
  game.center=[0,0,0,4]
  const p=game.players[0]
  p.waste=used
  p.loss=lossFor(used)
  assert.equal(game.firstSlot,null)
  assert.throws(()=>move(game,-1,0,1),/highlighted/)
  assert.equal(game.first,null)
  assert.equal(game.firstSlot,null)
  move(game,-1,0,0)
  assert.equal(game.first,0)
  assert.equal(game.firstSlot,used)
  assert.equal(p.waste,Math.min(7,used+3))
  assert.equal(p.loss,lossFor(used+3))
  assert.deepEqual(game.discards,[0,0])
  move(game,-1,4,-1)
  move(game,0,1,-1)
  for(const id of ['a','b','host','spectator']){
    const snapshot=view(JSON.parse(JSON.stringify(game)),id)
    assert.equal(snapshot.first,0)
    assert.equal(snapshot.firstSlot,used)
  }
  move(game,1,2,-1)
  move(game,2,3,-1)
  assert.equal(game.round,2)
  assert.equal(game.firstSlot,null)
  assert.equal(game.first,null)
  assert.equal(game.turn,0)
}

// First center pick, including a full waste track, gives the next start.
// The marker is never shuffled into the bag.
{
  const game=fresh()
  const [p,q]=game.players
  p.points=20
  game.center=[0,0,0,0,0,0,0,0,4]
  game.stalls=[[3,3,3,3],[2]]
  move(game,0,3,-1)
  assert.equal(p.loss,6)
  move(game,1,2,2)
  const preview=previewMove(game,p,-1,0,-1)
  assert.deepEqual([preview.cost,preview.waste,preview.overflow,preview.marker],[8,7,8,1])
  move(game,-1,0,-1)
  assert.equal(p.loss,14)
  assert.equal(game.discards.length,12)
  assert.equal(previewMove(game,q,-1,4,-1).marker,0)
  move(game,-1,4,-1)
  assert.equal(game.turn,0)
  assert.equal(game.history[0][0].penalty,14)
  assert.equal(p.points,6)
  assert.equal(p.waste,0)
  assert.equal(q.points,0)
}

// The first garden scores 1 then 2 for two blooms in the same column.
// The second player's unfinished row carries over, and a negative total floors at zero.
{
  const game=fresh()
  const [p,q]=game.players
  game.stalls=[[0],[4],[3,3],[1,1]]
  move(game,0,0,0)
  move(game,1,4,11)
  move(game,2,3,5)
  move(game,3,1,-1)
  assert.equal(game.round,2)
  assert.deepEqual(game.history[0][0],{before:0,earned:3,penalty:0,bonus:0,points:3})
  assert.equal(q.points,0)
  assert.equal(game.history[0][1].penalty,0)
  assert.equal(destination(p,0,0),-1)
  assert.deepEqual(q.rows[2],{i:11,c:4,n:1})
  assert.equal(game.bag.length,60)
  assert.equal(game.discards.length,3)
}

// Draw the last tile before recycling. Do not fabricate a replacement supply.
{
  const game=fresh()
  game.bag=[3]
  game.discards=[2,2,2,2]
  game.stalls=[[0]]
  move(game,0,0,0)
  assert.deepEqual(game.stalls,[[3,2,2,2],[2],[],[],[]])
  assert.equal(game.bag.length+game.discards.length,0)
  const visible=view(game,'a')
  assert(!('bag' in visible || 'discards' in visible))
}

// A player can have 12 blooms including a full column and a color set
// without ending the game or receiving a bonus.
{
  const game=fresh()
  game.round=7
  const [p]=game.players
  fill(p,0,1,2,3,5,6,9,10,13,15,16,20)
  game.stalls=[[0,0,0,0,0]]
  move(game,0,0,22)
  assert.equal(countBlooms(p.w),13)
  assert.deepEqual(gardenProgress(p.w),{rows:0,columns:1,sets:1,bestRow:4})
  assert.equal(game.round,8)
  assert.equal(game.done,false)
  assert.equal(game.history[0][0].bonus,0)
}

// The same board that ended v4 with twelve blooms must continue in v5.
for(const version of [SUN_VERSION,GARDEN_VERSION]){
  const game=fresh()
  game.rules=version
  game.round=7
  const [p,q]=game.players
  fill(p,0,1,2,3,5,6,7,8,10,11,12)
  q.rows[0]={i:2,c:2,n:1}
  game.stalls=[[0,0,0]]
  move(game,0,0,13)
  assert.equal(countBlooms(p.w),12)
  assert.equal(game.done,version===SUN_VERSION)
  if(game.done){
    assert.equal(p.points,37)
    assert.equal(q.points,4)
    assert.deepEqual(game.history[0][0],{before:0,earned:7,penalty:0,bonus:30,points:37,suns:2,squares:6})
    play(game,{id:'host',type:'start'})
    assert.equal(game.rules,GARDEN_VERSION)
    assert.equal(game.history.length,0)
    inventory(game)
  } else {
    assert.equal(p.points,7)
    assert.equal(q.points,1)
  }
}

// Five blooms in one horizontal row can end the game. The closer can
// lose. A second player still scores the whole round, including a
// placement worth 5 vertical points plus a separate 7-point bonus.
{
  const game=fresh()
  game.round=5
  const [p,q]=game.players
  fill(p,0,1,2,3)
  fill(q,0,5,10,15)
  game.stalls=[[4],[1,1,1,1]]
  move(game,0,4,4)
  assert(!game.done)
  assert.equal(p.w[4],-1)
  q.rows[4]={i:20,c:1,n:1}
  move(game,1,1,20)
  assert(game.done)
  assert.equal(game.round,5)
  assert.deepEqual(game.history[0][0],{before:0,earned:5,penalty:0,bonus:2,points:7,rows:1,columns:0,sets:0})
  assert.deepEqual(game.history[0][1],{before:0,earned:5,penalty:0,bonus:7,points:12,rows:0,columns:1,sets:0})
  assert.deepEqual(winnersFor(game).winners,[1])
  assert.throws(()=>move(game,1,1,20),/turn/)
}

// Finish two rows at once, score top-down, floor negative scores at
// zero before the bonuses, and award sets even to non-closing players.
{
  const game=fresh()
  const [p,q]=game.players
  fill(p,1,2,3,4,6,7,8,9)
  fill(q,0,9,13,16,22)
  p.rows[0]={i:0,c:0,n:1}
  p.rows[1]={i:5,c:3,n:2}
  game.center=[2,2,2,2,2,2]
  game.stalls=[]
  move(game,-1,2,-1)
  assert(game.done)
  assert.deepEqual(game.history[0][0],{before:0,earned:12,penalty:12,bonus:4,points:4,rows:2,columns:0,sets:0})
  assert.equal(q.points,10)
}

// One remaining space accepts a single matching flower from either source.
// The token only affects the cost of taking from the center.
for(const s of [0,-1]){
  const game=fresh()
  const p=game.players[0]
  p.rows[2]={i:13,c:0,n:2}
  game.stalls=[[0,4,1,2],[3]]
  game.center=[0,2]
  assert.equal(destination(p,2,0),13)
  const preview=previewMove(game,p,s,0,13)
  assert.equal(preview.total,3)
  assert.equal(preview.overflow,0)
  assert.equal(preview.cost,s===-1?1:0)
  move(game,s,0,13)
  assert.deepEqual(p.rows[2],{i:13,c:0,n:3})
}

// A later tile must not retroactively enlarge the recorded crossing.
{
  const game=fresh()
  const [p]=game.players
  fill(p,2,7,11,13)
  p.rows[2]={i:12,c:3,n:3}
  p.rows[3]={i:17,c:1,n:4}
  p.rows[4]={i:20,c:1,n:2}
  game.stalls=[[0]]
  move(game,0,0,-1)
  const trace=game.replays[0].boards[0]
  assert.equal(trace.w[12],-1)
  assert.equal(trace.rows[2].n,3)
  assert.deepEqual(trace.moves[0],{row:2,i:12,across:[11,12,13],down:[2,7,12],points:6})
  assert.deepEqual(trace.moves[1],{row:3,i:17,across:[],down:[2,7,12,17],points:4})
  assert.equal(game.history[0][0].earned,10)
  assert.equal(p.rows[2],null)
  assert.equal(p.rows[4].n,2)
  assert.equal(trace.loss,1)
  assert.equal(p.points,9)
  assert.equal(JSON.stringify(trace).includes('"id":'),false)
}

// A chosen first player retains their seat when an earlier player leaves.
{
  const game={host:'host',players:['a','b','c'].map(id=>({id,name:id}))}
  assert.throws(()=>play(game,{type:'starter',id:'a',seat:2}))
  play(game,{type:'starter',id:'host',seat:2})
  play(game,{type:'leave',id:'a'})
  play(game,{type:'start',id:'host'})
  assert.equal(game.players[game.turn].id,'c')
  assert.throws(()=>play(game,{type:'starter',id:'host',seat:0}))
}

// Live rooms saved by v3 use four rows, free placement and the original final round.
{
  const old={host:'host',code:'OLDER',rev:1,round:5,turn:0,first:null,stalls:[[0,0]],center:[],
    players:['a','b'].map(id=>({id,name:id,w:Array(20).fill(-1),rows:Array(4).fill(null),points:3,loss:0}))}
  move(old,0,0,3)
  assert(old.done)
  assert.equal(old.players[0].w[3],0)
  assert.equal(old.players[0].points,3)
  play(old,{id:'host',type:'start'})
  assert.equal(old.rules,GARDEN_VERSION)
  assert.equal(old.players[0].rows.length,5)
}
console.log('Hand-scored cases, bag recycling, penalty previews and legacy games passed')

let now=Date.now()
Date.now=()=>now
for (let n=2; n<=6; n++) {
  const ids=Array.from({length:9},()=>crypto.randomUUID())
  let code,rev=0
  async function api(i,type,args={}) {
    const result=await worker.fetch(new Request('https://test/',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({client:GARDEN_VERSION,code,rev,id:ids[i],type,...args})
    }),{DB})
    const value=await result.json()
    assert(!ids.some(id=>JSON.stringify(value).includes(id)))
    return value
  }
  code=(await api(8,'create',{large:n>4})).code
  const joined=await Promise.all(ids.slice(0,n).map((_,i)=>api(i,'join',{name:'P'+i})))
  assert(joined.every(x=>x.me>=0),JSON.stringify(joined))
  rev=n
  if(n===4||n===6)assert((await api(7,'join',{name:'Extra'})).error)
  assert((await api(0,'start')).error)
  assert.match((await api(8,'start',{client:SUN_VERSION})).error,/Refresh/)
  let g=await api(8,'start'),moves=0
  assert.equal(g.turnElapsedMs,0)
  assert.deepEqual(g.turnTimes,[])
  const timedTurns=[]
  assert.equal(g.rules,GARDEN_VERSION)
  assert.match((await api(0,'read',{client:SUN_VERSION})).error,/Refresh/)
  assert.equal(g.stalls.length,n*2+1)
  while(!g.done){
    rev=g.rev
    const delay=2345+moves*97
    now+=delay
    const p=g.players[g.turn],i=+p.name.slice(1)
    const current=await api(i,'read')
    assert.equal(current.turnElapsedMs,delay)
    assert(!('turnStartedAt' in current))
    assert.deepEqual(current.turnTimes,timedTurns)
    timedTurns.push({seat:current.turn,round:current.round,ms:delay})
    assert.equal(current.me,g.turn)
    assert.deepEqual(current.players,g.players)
    const s=g.stalls.findIndex(a=>a.length)
    const c=(s<0?g.center:g.stalls[s])[0]
    const spot=p.rows.map((_,r)=>destination(p,r,c)).find(index=>index>=0)??-1
    const a={s,c,i:spot,turnElapsedMs:99999,turnStartedAt:1}
    if(moves===0){
      assert((await api((i+1)%n,'move',a)).error)
      assert((await api(i,'move',{...a,i:999})).error)
      assert.equal((await api(i,'read')).turnElapsedMs,delay)
      const results=await Promise.all([api(i,'move',a),api(i,'move',a)])
      assert.equal(results.filter(x=>!!x.error).length,1)
      g=results.find(x=>!x.error)
    }else g=await api(i,'move',a)
    assert(!g.error,g.error)
    assert.deepEqual(g.turnTimes,timedTurns)
    assert.equal(g.turnElapsedMs,g.done?undefined:0)
    assert(++moves<500)
    const row=DB.prepare('SELECT data FROM rooms WHERE code=?').bind(code).first()
    inventory(JSON.parse(row.data))
    if(g.revealMs>0){
      assert(g.revealMs>=5650)
      assert.equal(g.replays.length,g.history.length)
      assert.deepEqual((await api(0,'read')).replays,g.replays)
      rev=g.rev
      assert.match((await api(8,'start')).error,/Scoring/)
      now+=g.revealMs-1
      assert.match((await api(i,'move',a)).error,/Scoring/)
      assert.equal((await api(8,'read')).turnElapsedMs,g.done?undefined:0)
      now++
      assert.equal((await api(8,'read')).revealMs,0)
    }
  }
  assert(g.players.some(p=>gardenProgress(p.w).rows>0))
  assert(g.round>=5)
  assert(g.history.slice(0,-1).every(round=>round.every(entry=>entry.bonus===0)))
  assert.equal(g.round,g.history.length)
  for (const [i,p] of g.players.entries()) {
    const total=g.history.reduce((sum,round)=>sum+round[i].earned-round[i].penalty+round[i].bonus,0)
    assert.equal(total,p.points)
  }
  rev=g.rev
  const next=await api(8,'start')
  assert.equal(next.round,1)
  assert.deepEqual(next.turnTimes,[])
  assert.equal(next.turnElapsedMs,0)
  console.log(n,'players',moves,'moves',g.round,'rounds passed')
}
