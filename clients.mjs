import {createContext,runInContext} from 'node:vm'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import worker from './dist/server/index.js'
process.env.DATABASE=':memory:'
const DB=(await import('./database.mjs')).default
const live=process.env.TEST_SITE
let simulatedTime=Date.now()
if(!live)Date.now=()=>simulatedTime
const origin=live||'https://petal-market.example'
const request=(url,args)=>live?fetch(origin+url,args):worker.fetch(new Request(origin+url,args),{DB})
const page=await request('/')
assert.equal(page.status,200)
const html=await page.text()
const js=html.split('<script>')[1].split('</script>')[0]
for(const path of ['market.webp','portrait.webp','nunito.woff2','caprasimo.woff2']){
 const res=await request('/art/'+path)
 assert.equal(res.status,200)
 assert.match(res.headers.get('content-type'),/^(image\/webp|font\/woff2)$/)
 assert((await res.arrayBuffer()).byteLength>10000)
}
function device(localStorage={},hash='',hardware={}){
 const elements={},main={},header={},requests=[]
 const document={body:{dataset:{scene:'home'},classList:{add(){},remove(){}}},addEventListener(){},querySelectorAll:()=>[],
   querySelector:selector=>selector==='main'?main:header,getElementById:id=>elements[id]??={showModal(){this.open=true},close(){this.open=false}}}
 const ctx=createContext({crypto,AbortSignal,console,atob,...hardware,window:{...hardware,scrollTo(){},addEventListener(){}},setTimeout(){},clearTimeout(){},setInterval(){},
   document,localStorage,history:{replaceState(){}},location:{hash,host:new URL(origin).host,origin},
   fetch:(url,args)=>{const r=request(url,args);requests.push(r);return r}})
 const run=script=>runInContext(script,ctx)
 run(js)
 return {main,run,localStorage,requests,read:()=>run('send("read")'),state:()=>run('g'),
   async ready(){await Promise.all(requests);while(run('reading||sending'))await new Promise(resolve=>setImmediate(resolve))}}
}
// Recalculate scores from board changes independently of the game's helpers.
  // Recover this last pick's waste before the server clears it for the next round.
  function verifyRound(before, after, stall, color, target) {
    let cleared=0, carried=0
    let ends=false
    const totals=after.history.at(-1)
    for (let i=0;i<after.players.length;i++) {
      const initial=before.players[i]
      const current=after.players[i]
      // Rebuild the nursery immediately before scoring, including the last draft.
      for(let r=0;r<5;r++){
        let line=initial.rows[r]
        if(i===before.turn && target>=0 && Math.floor(target/5)===r){
          const supply=stall===-1?before.center:before.stalls[stall]
          const added=supply.filter(t=>t===color).length
          line={i:target,c:color,n:Math.min(r+1,(line?.n||0)+added)}
        }
        if(line && line.n===r+1){
          assert.equal(current.rows[r],null)
          assert.equal(initial.w[line.i],-1)
          assert.equal(current.w[line.i],line.c)
          cleared++
        }else{
          assert.equal(JSON.stringify(current.rows[r]),JSON.stringify(line))
          if(line)carried++
        }
      }
      assert.equal(current.waste,0)
      assert.equal(current.loss,0)
      const wall=Array.from(initial.w)
      let earned=0
      for (let j=0;j<25;j++) {
        if(wall[j]===current.w[j])continue
        assert.equal(wall[j],-1)
        wall[j]=current.w[j]
        const row=wall.slice(5*Math.floor(j/5),5*Math.floor(j/5)+5)
        const column=wall.filter((_,k)=>k%5===j%5)
        function run(line,position){
          let start=position, end=position
          while(start>0 && line[start-1]!==-1) start--
          while(end<4 && line[end+1]!==-1) end++
          return end===start?0:end-start+1
        }
        earned+= (run(row,j%5)+run(column,Math.floor(j/5))) || 1
      }
      let waste=initial.waste
      if(i===before.turn){
        const tiles=stall===-1 ? before.center : before.stalls[stall]
        const count=tiles.filter(t=>t===color).length
        const line=Math.floor(target/5)
        const room=target===-1 ? 0 : line+1-(initial.rows[line]?.n||0)
        waste+=Math.max(0,count-room)
        if(stall===-1&&before.first===null)waste++
      }
      const penalty=Math.min(initial.points+earned,[0,1,2,4,6,8,11,14][Math.min(waste,7)])
      let rows=0,columns=0,sets=0
      for(let n=0;n<5;n++){
        if(wall.slice(n*5,n*5+5).every(t=>t!==-1))rows++
        if(wall.filter((_,j)=>j%5===n).every(t=>t!==-1))columns++
        if(wall.filter(t=>t===n).length===5)sets++
      }
      if(rows)ends=true
      const bonus=after.done?rows*2+columns*7+sets*10:0
      const points=initial.points+earned-penalty+bonus
      assert.equal(current.points,points)
      const expected={before:initial.points,earned,penalty,bonus,points}
      if(after.done)Object.assign(expected,{rows,columns,sets})
      assert.deepEqual({...totals[i]},expected)
    }
    console.log('Triangle rows cleared',cleared,'carried over',carried,'all floor lines empty')
    assert.equal(after.done,ends)
    if(!ends)assert.equal(after.turn,before.first??(stall===-1?before.turn:(before.turn+1)%before.players.length))
  }
function checkToken(screen) {
    const game=screen.state()
    const html=screen.main.innerHTML
    const matches=html.match(/data-token="/g)||[]
    assert.equal(matches.length,game.done?0:1)
    if(game.done)return
    const marker=html.match(/<svg class="first-token tile"[\s\S]*?<\/svg>/)[0]
    assert.match(marker,/aria-label="First player token/)
    assert.match(marker,/<text [^>]*>1<\/text>/)
    assert.doesNotMatch(marker,/<(?:use|path|circle)\b/)
    if(game.first===null){
      assert.equal(game.firstSlot,null)
      assert.match(html,/<div class="pool"><svg class="first-token tile" data-token="center"/)
      return
    }
    const seat=game.first
    const mode=game.me<0?'table':game.me===seat?'personal':'remote'
    const row=html.split(`class="waste ${mode}-floor" data-floor="${seat}"`)[1]?.split('</div>')[0]
    assert.ok(row,'Missing floor for seat '+seat)
    if(game.firstSlot===7){
      assert.match(html,/data-token="beside"/)
    }else{
      assert(row.includes(`data-slot="${game.firstSlot}"><svg class="first-token tile" data-token="floor"`))
    }
  }
function testStopwatch(game){
  const screen=device()
  const update=(changes)=>screen.run(`receive(${JSON.stringify({...game,me:1,...changes})},'read')`)
  const turnTimes=[{round:1,seat:0,ms:4000},{round:1,seat:1,ms:14101},{round:1,seat:0,ms:8000}]
  const tv=device()
  tv.run(`receive(${JSON.stringify({...game,me:-1,turnTimes})},'read')`)
  assert.match(tv.main.innerHTML,/Last 0:08.*Avg 0:06/)
  assert.match(tv.main.innerHTML,/Last 0:14.*Avg 0:14/)
  assert.equal((tv.main.innerHTML.match(/class="turn-average"/g)||[]).length,game.players.length)
  tv.run('toggleGallery()')
  assert.match(tv.main.innerHTML,/Last 0:08.*Avg 0:06/)
  tv.run('inspect(0)')
  assert.match(tv.run('modal.innerHTML'),/Avg 0:06/)
  tv.run('closeModal()')
  screen.run('Date.now=()=>9000000')
  update({turnTimes,turnElapsedMs:58000})
  assert.match(screen.main.innerHTML,/data-stopwatch>0:58/)
  assert.match(screen.main.innerHTML,/Last 0:14/)
  assert.doesNotMatch(screen.main.innerHTML,/turn-average/)
  screen.run('choose(0,g.stalls[0][0]);showTimes()')
  assert.match(screen.run('modal.innerHTML'),/<td>0:08<\/td>\s*<td>0:06<\/td>\s*<td>0:12<\/td>/)
  const before=screen.main.innerHTML
  screen.run('const digits=[{},{}];document.querySelectorAll=()=>digits;Date.now=()=>9003000;tickStopwatch()')
  assert.deepEqual(Array.from(screen.run('digits'),d=>d.textContent),['1:01','1:01'])
  assert.equal(screen.main.innerHTML,before)
  update({turnTimes,turnElapsedMs:61000})
  assert.equal(screen.run('runningTime()'),'1:01')
  assert(screen.run('sel'))
  update({turnTimes:[...turnTimes,{seat:1,round:1,ms:61000}],turn:0,rev:game.rev+1,turnElapsedMs:0})
  assert.equal(screen.run('runningTime()'),'0:00')
  assert.match(screen.run('modal.innerHTML'),/<td>1:01<\/td>\s*<td>0:37<\/td>\s*<td>1:15<\/td>/)
  assert.equal(screen.run('timeText(3661111)'),'1:01:01')
  update({rev:game.rev+2,turnTimes:undefined,turnElapsedMs:undefined})
  assert.match(screen.run('modal.innerHTML'),/starts with the next turn/)
  console.log('Stopwatch ticks, minute rollover, totals, open menu, handoff and old rooms passed')
}
function testTurnAlerts(game){
   const vibrations=[],starts=[]
   const param={setValueAtTime(){},exponentialRampToValueAtTime(){}}
   class AudioContext{
     currentTime=0
     createGain(){return {gain:param,connect(){}}}
     createOscillator(){return {frequency:param,connect(gain){return gain},start(t){starts.push(t)},stop(){}}}
   }
   const hardware={AudioContext,navigator:{maxTouchPoints:5,vibrate(pattern){
     vibrations.push(Array.isArray(pattern)?Array.from(pattern):pattern)
     return true
   }}}
   const prefs={}
   const phone=device(prefs,'',hardware)
   let rev=game.rev
   function update(screen,turn,me=0){
     screen.run(`receive(${JSON.stringify({...game,host:false,me,turn,rev})},'read')`)
   }
   update(phone,1)
   assert.match(phone.run('header.innerHTML'),/Turn off vibration/)
   assert.doesNotMatch(phone.main.innerHTML,/my-turn/)
   assert.deepEqual(vibrations,[])
   assert.deepEqual(starts,[])
   rev++
   update(phone,0)
   assert.match(phone.main.innerHTML,/my-turn/)
   assert.match(phone.run('document.title'),/Your turn!/)
   update(phone,0)
   assert.deepEqual(vibrations,[[160,90,190]])
   assert.deepEqual(starts,[0,.11])
   const reload=device(prefs,'',hardware)
   update(reload,0)
   assert.deepEqual(vibrations,[[160,90,190]])
   assert.deepEqual(starts,[0,.11])
   phone.run('toggleVibration()')
   vibrations.length=0
   rev++
   update(phone,1)
   assert.equal(phone.run('document.title'),'Petal Market')
   rev++
   update(phone,0)
   assert.deepEqual(vibrations,[])
   assert.deepEqual(starts,[0,.11,0,.11])
   phone.run('toggleSound()')
   const muted=device(prefs,'',hardware)
   assert.match(muted.run('header.innerHTML'),/Turn on vibration/)
   assert.match(muted.run('header.innerHTML'),/Turn on sound/)
   assert.deepEqual(starts,[0,.11,0,.11])
   muted.run('toggleVibration()')
   vibrations.length=0
   rev++
   muted.run('document.hidden=true')
   update(muted,0)
   assert.deepEqual(vibrations,[])
   muted.run('document.hidden=false')
   update(muted,0)
   assert.deepEqual(vibrations,[[160,90,190]])
   assert.deepEqual(starts,[0,.11,0,.11])
   rev++
   update(muted,0,-1)
   assert.deepEqual(vibrations,[[160,90,190]])
   const unsupported=device()
   update(unsupported,0)
   assert.doesNotMatch(unsupported.run('header.innerHTML'),/toggleVibration/)
   assert.match(unsupported.main.innerHTML,/Your turn!/)
   console.log('Turn banner, one chime and two vibration pulses, reload, mute and spectator checks passed')
 }
async function watchScoring(before,after,host,seats) {
    const screens=[host,...seats]
    await Promise.all(seats.map(s=>s.read()))
    const replay=after.replays[before.round-1]
    assert.equal(replay.final,after.done)
    for(const screen of screens) {
      assert.equal(screen.run('tally.round'),before.round)
      assert.doesNotMatch(screen.main.innerHTML,/Your turn!/)
      assert.doesNotMatch(screen.main.innerHTML,/data-stopwatch/)
      assert.match(screen.main.innerHTML,/tally-grid/)
      assert(!screen.run('isMine()'))
      assert.equal(JSON.stringify(screen.state().replays.at(-1)),JSON.stringify(replay))
    }
    const readBack=device(seats[0].localStorage,'#'+after.code)
    await readBack.ready()
    assert.equal(readBack.run('tally.round'),before.round)
    assert.equal(readBack.run('isMine()'),false)
    if(live){
      await new Promise(resolve=>setTimeout(resolve,readBack.state().revealMs+120))
    }else{
      simulatedTime+=after.revealMs+1
    }
    for (const screen of screens) {
      const steps=screen.run('tally.steps')
      for (const [k,step] of steps.entries()){
        screen.run(`tally.index=${k};paintTally(0)`)
        assert(screen.main.innerHTML.includes(`data-phase="${step.kind}"`))
        if(step.kind==='total'){
          for(const [i,p] of after.players.entries()){
            assert.equal(screen.run(`tallyFrame(${i},tally.steps[${k}]).points`),p.points)
          }
        }
      }
      screen.run('tally.start=Date.now()-tally.duration;tickTally()')
      assert.equal(screen.run('tally'),null)
      if(!after.done)assert.equal(screen.run('isMine()'),screen.state().me===after.turn)
    }
    host.run('roundScores()')
    assert.match(host.run('modal.innerHTML'),/Replay round/)
    host.run(`startTally(${before.round});pauseTally()`)
    assert(host.run('tally.paused'))
    host.run('pauseTally();finishTally();closeModal()')
    assert.equal(host.state().rev,after.rev)
    console.log('Playback verified, round',before.round,'for all seats and a rejoin')
  }

  function tryDraftUI(screen){
    const sandbox=device()
    const game=JSON.parse(JSON.stringify(screen.state()))
    game.me=game.turn
    game.players[game.me].rows[2]={i:13,c:0,n:2}
    game.stalls=[[0,4,1,1],[2,3]]
    game.center=[0,3]
    sandbox.run(`receive(${JSON.stringify(game)},'read')`)
    assert.match(sandbox.main.innerHTML,/Find Poppy for row 3/)
    sandbox.run('matchRow(2)')
    assert.match(sandbox.run('modal.innerHTML'),/Stall 1 · 1 × Poppy/)
    assert.match(sandbox.run('modal.innerHTML'),/Center · 1 × Poppy/)
    sandbox.run('pickKind(0,4)')
    sandbox.run('toggleSymbols()')
    assert.equal(sandbox.run('document.body.dataset.symbols'),'true')
    assert.equal(sandbox.run('sel.c'),4)
    assert.equal(sandbox.run('new Set(tileMarks).size'),6)
    for(let c=0;c<5;c++)assert(sandbox.main.innerHTML.includes('href="#mark'+c+'"'))
    assert.equal(device(sandbox.localStorage).run('useSymbols'),true)
    assert.equal(screen.run('useSymbols'),false)
    sandbox.run('toggleSymbols()')
    assert.equal(sandbox.run('document.body.dataset.symbols'),'false')
    assert.equal(sandbox.run('sel.c'),4)
    assert.match(sandbox.main.innerHTML,/Change flower in Stall 1/)
    assert.doesNotMatch(sandbox.main.innerHTML,/onclick="plant\(13\)"/)
    sandbox.run('pickKind(0,0)')
    assert.match(sandbox.main.innerHTML,/onclick="plant\(13\)"/)
    assert.match(sandbox.main.innerHTML,/row 3, 3 of 3, costs 0 points/)
    sandbox.run('pickKind(-1,3);pickKind(-1,0)')
    assert.match(sandbox.main.innerHTML,/Change flower in Center/)
    assert.match(sandbox.main.innerHTML,/onclick="plant\(13\)"/)
    assert.equal(sandbox.state().rev,game.rev)
  }
function testPractice(){
  const prefs={petalRoom:'K7V6N',petalTurnAlert:'K7V6N-3'}
  const p=device(prefs,'#practice')
  const run=p.run
  assert.match(run('modal.innerHTML'),/Test a situation/)
  assert.equal(run('g'),null)
  run('startPractice("space",4)')
  assert.equal(p.state().players.length,4)
  assert.match(run('header.innerHTML'),/Test panel/)
  run('choose(0,1);plant(8)')
  assert.equal(p.state().players[0].rows[1].n,2)
  assert.equal(p.state().turn,1)
  run('practiceMove(botChoice(practice.game),true)')
  assert.equal(p.state().turn,2)
  run('undoPractice()')
  assert.equal(p.state().players[0].rows[1].n,1)
  assert.equal(p.state().turnTimes.length,0)
  run('choose(-1,1);plant(8)')
  assert.equal(p.state().players[0].rows[1].n,2)
  run('startPractice("token",3);openPractice()')
  for (const html of [p.main.innerHTML,run('modal.innerHTML')]){
    assert(html.includes('Tiles left: 82/100'))
    assert(html.includes('Discarded: 1/100'))
  }
  run('closeModal();togglePracticeBots();choose(-1,0);plant(9)')
  assert.equal(p.state().first,0)
  assert.equal(p.state().firstSlot,1)
  assert.equal(p.state().players[0].waste,4)
  assert.equal(p.state().me,1)
  run('switchPracticeView()')
  assert.equal(p.state().me,-1)
  checkToken(p)
  assert(p.main.innerHTML.includes('Tiles left: 82/100'))
  assert(p.main.innerHTML.includes('Discarded: 3/100'))
  run('stepPractice();openPractice()')
  assert.match(run('modal.innerHTML'),/Game state/)
  run('resetPractice()')
  assert.equal(p.state().first,null)
  run('startPractice("scoring");choose(-1,2);plant(2)')
  const cross=p.state().replays[0].boards[0].moves[0]
  assert.deepEqual([cross.across.length,cross.down.length,cross.points],[3,3,6])
  assert.match(p.main.innerHTML,/Skip/)
  run('pauseTally()')
  assert(run('tally.paused'))
  run('pauseTally();finishTally()')
  assert.equal(p.state().round,2)
  assert.equal(p.state().players[0].rows[3].n,2)
  run('undoPractice()')
  assert.equal(p.state().round,1)
  run('startPractice("final",6);stepPractice()')
  assert(p.state().done)
  assert.equal(p.state().history[0][0].bonus,19)
  assert.equal(p.state().history[0][0].earned,10)
  run('finishTally()')
  assert.match(p.main.innerHTML,/Final harvest/)
  run('openPractice();undoPractice()')
  assert(!p.state().done)
  for(let count=2;count<=6;count++){
    run(`startPractice('fresh',${count})`)
    const initial=JSON.stringify(p.state().stalls)
    run('stepPractice(true);finishTally();resetPractice()')
    assert.equal(JSON.stringify(p.state().stalls),initial)
    let rounds=0
    while(!p.state().done){
      const total=[100,100,100,125,150][count-2]
      assert(p.main.innerHTML.includes(`Tiles left: ${p.state().bagCount}/${total}`))
      assert(p.main.innerHTML.includes(`Discarded: ${p.state().discardCount}/${total}`))
      run('stepPractice(true)')
      assert(run('tally.automatic'))
      run('finishTally()')
      assert(++rounds<20)
    }
    assert.equal(p.state().history.length,rounds)
  }
  run('send("start");poll();send("read");send("create");home()')
  assert.equal(p.requests.length,0)
  assert.equal(prefs.petalRoom,'K7V6N')
  assert.equal(prefs.petalTurnAlert,'K7V6N-3')
  assert.match(p.main.innerHTML,/Rejoin K7V6N/)
  assert.equal(run('practice'),null)
  console.log('Offline practice, bots, TV, undo, four situations, scoring, 2–6 seats and room isolation passed')
}
async function testLogos(){
  const prefs={}
  const host=device(prefs,'#logos')
  assert.match(host.run('modal.innerHTML'),/Logo sets/)
  for(const key of ['fruit','space','seaside','flowers']){
    await host.run(`openLogos("home");chooseLogos("${key}");applyLogos()`)
    assert.equal(device(prefs).run('activeLogos.key'),key)
    host.run('startPractice("token",3)')
    const type=host.run('flowerNames[0]')
    assert(host.main.innerHTML.includes(type+' from center'))
    assert.equal(new Set(host.run('flowerNames')).size,6)
    host.run('choose(-1,0);plant(9);switchPracticeView()')
    assert(host.main.innerHTML.includes('took 3 '+type.toLowerCase()+' tiles'))
    const old=JSON.stringify(host.state())
    await host.run('openPractice();openLogos("practice");chooseLogos("fruit");applyLogos()')
    assert.equal(JSON.stringify(host.state()),old)
    assert(host.main.innerHTML.includes('took 3 strawberry tiles'))
    host.run('closeModal();home()')
  }
  assert.equal(host.requests.length,0)
  const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='
  const set={key:'custom',slots:[{name:'Comet',src:png},null,null,null,null]}
  await host.run(`openLogos('home');editLogos();logoDraft.slots=${JSON.stringify(set.slots)};applyLogos(true)`)
  assert.equal(device(prefs).run('flowerNames[0]'),'Comet')
  host.run('hostGame()')
  assert.match(host.run('modal.innerHTML'),/Host with my logos/)
  assert.equal(host.requests.length,0)
  if(live)return
  await host.run("send('create',{logoSet:defaultLogos})")
  const code=host.state().code
  const phone=device({},'#'+code)
  await phone.ready()
  await phone.run("send('join',{name:'Clover'})")
  await host.read()
  assert.equal(phone.run('flowerNames[0]'),'Comet')
  assert.equal(phone.run('flowerNames[1]'),'Sunflower')
  assert(phone.run("document.getElementById('breeze').innerHTML").includes(png))
  assert.equal(phone.localStorage.petalLogos,undefined)
  const post=async(a)=>request('/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    client:5,id:host.localStorage.petalId,code,rev:host.state().rev,type:'logos',...a})})
  const short=await (await post({type:'read',logoId:host.state().logoId})).json()
  assert(!('logoSet' in short))
  assert.equal((await post({id:phone.localStorage.petalId,logoSet:{key:'space'}})).status,400)
  for(const item of [{src:png,name:'<script>'},{name:'Bad',src:'https://example.invalid/icon.png'},{src:png,name:'Leaf'},{src:png+'A'.repeat(25000),name:'Large'}]){
    assert.equal((await post({logoSet:{key:'custom',slots:[item,null,null,null,null]}})).status,400)
  }
  await host.run('openLogos("room");chooseLogos("seaside");applyLogos()')
  await phone.read()
  assert.equal(phone.run('flowerNames[0]'),'Crab')
  await host.run('openLogos("room");editLogos();applyLogos(true)')
  await phone.read()
  assert.equal(phone.run('flowerNames[0]'),'Comet')
  await host.run("send('join',{name:'Fern'})")
  await host.run("send('start')")
  await phone.read()
  const reconnect=device(phone.localStorage,'#'+code)
  await reconnect.ready()
  for(const screen of [phone,host,reconnect]){
    assert.equal(screen.run('flowerNames[0]'),'Comet')
    assert(screen.main.innerHTML.includes('title="Comet'))
    assert(screen.run('document.getElementById("breeze").innerHTML').includes(png))
  }
  assert.equal((await post({logoSet:{key:'space'}})).status,400)
  await host.run('home();openLogos("home");editLogos();removeLogo(0);applyLogos(true)')
  assert.equal(device(prefs).run('activeLogos.key'),'flowers')
  assert(!prefs.petalLogos.includes(png))
  console.log('Logo sets, custom slots, storage, validation, host controls, caching, sync and rejoin passed')
}
await testLogos()
testPractice()
const host=device()
assert.match(host.main.innerHTML,/Rows of 5/)
host.run('rules()')
assert.match(host.run('modal.innerHTML'),/Match by shape/)
assert.match(host.run('modal.innerHTML'),/horizontal row of five/)
assert.match(host.run('modal.innerHTML'),/1, 1, 2, 2, 2, 3, 3/)
assert.doesNotMatch(host.run('modal.innerHTML'),/12 blooms|sunlit|square/i)
host.run('closeModal()')
await host.run("send('create')")
assert.ok(host.state()?.host)
assert.match(host.main.innerHTML,/Scan to join/)
const code=host.state().code
assert.equal(host.run('qrCode'),origin+'/#'+code)
if(process.env.TEST_QR)writeFileSync(process.env.TEST_QR,host.run('qrImage'))
console.log('Created room',code)
const count=Number(process.env.TEST_PLAYERS||6)
if(count>4){
  await host.run("send('party',{large:true})")
  assert(host.state().large)
}
const phones=Array.from({length:count},()=>device({},'#'+code))
await Promise.all(phones.map(p=>p.ready()))
for(const p of phones) assert(p.main.innerHTML.includes('value="'+code+'"'))
await Promise.all(phones.map((p,i)=>p.run("send('join',{name:'Phone"+i+"'})")))
await host.read()
assert.equal(host.state().players.length,count)
assert.match(host.main.innerHTML,/Start game/)
assert.match(host.main.innerHTML,/Tap who starts/)
await host.run("send('starter',{seat:1})")
await host.run("send('start')")
assert.equal(host.state().turn,1)
testTurnAlerts(host.state())
testStopwatch(host.state())
tryDraftUI(host)
assert.match(host.main.innerHTML,/All gardens/)
host.run('toggleGallery()')
assert.doesNotMatch(host.main.innerHTML,/Flower market/)
assert.equal((host.main.innerHTML.match(/class="pots"/g)||[]).length,5*count)
host.run('inspect(0)')
assert.match(host.run('modal.innerHTML'),/Nursery/)
host.run('closeModal();toggleGallery()')
assert.equal(host.state().rules,5)
assert.match(host.main.innerHTML,/Best row 0\/5/)
assert.doesNotMatch(host.main.innerHTML,/sunlit|12 blooms/i)
await Promise.all(phones.map(p=>p.read()))
const seats=phones.slice().sort((a,b)=>a.state().me-b.state().me)
assert.equal(host.state().players[0].rows.length,5)
for(const screen of [host,...seats]) checkToken(screen)
let claims=0
let moves=0
const complete=count===2||process.env.TEST_FULL==='yes'
while(!host.state().done && (complete||moves<count)){
  const before=host.state()
  const p=seats[before.turn]
  if(p.state().rev!==before.rev)await p.read()
  assert.match(p.main.innerHTML,/data-stopwatch/)
  assert.match(host.main.innerHTML,/data-stopwatch/)
  if(!live)simulatedTime+=3400
  assert.match(p.main.innerHTML,/Your turn!/)
  assert.match(p.main.innerHTML,/my-turn/)
  assert.doesNotMatch(host.main.innerHTML,/my-turn/)
  const stall=before.center.length && before.first===null && moves>=count-1 ? -1 : before.stalls.findIndex(s=>s.length)
  const color=(stall===-1?before.center:before.stalls[stall])[0]
  p.run(`choose(${stall},${color})`)
  assert.match(p.main.innerHTML,/Discard/)
  const target=p.main.innerHTML.match(/onclick="plant\((\d+)\)"/)
  if(target){
    const index=Number(target[1])
    const preview=p.run(`movePreview(g.players[g.me],${index})`)
    assert(p.main.innerHTML.includes(`costs ${preview.cost} points`))
    await p.run(`plant(${index})`)
  }else{
    p.run('plant(-1)')
    await p.run('discard()')
  }
  await host.read()
  const after=host.state()
  assert.equal(after.rev,before.rev+1)
  assert.equal(after.turnTimes.length,moves+1)
  assert.equal(after.turnTimes.at(-1).seat,before.turn)
  assert.equal(after.turnTimes.at(-1).round,before.round)
  assert.equal(JSON.stringify(p.state().turnTimes),JSON.stringify(after.turnTimes))
  if(!live)assert([3400,3401].includes(after.turnTimes.at(-1).ms))
  if(after.done||after.round!==before.round)await watchScoring(before,after,host,seats)
  checkToken(host)
  checkToken(p)
  if(after.first!==null && before.first===null && !after.done){
    claims++
    assert.equal(after.first,before.turn)
    assert.equal(after.firstSlot,before.players[before.turn].waste)
    await Promise.all(seats.map(s=>s.read()))
    for(const screen of seats)checkToken(screen)
    const reconnect=device(p.localStorage,'#'+code)
    await reconnect.ready()
    checkToken(reconnect)
    assert.equal(reconnect.state().firstSlot,after.firstSlot)
    reconnect.run('inspect(g.first)')
    assert.match(reconnect.run('modal.innerHTML'),/data-token="(floor|beside)"/)
    reconnect.run('closeModal()')
    seats[after.first]=reconnect
    if(claims===1)console.log('Token reached',after.firstSlot===7?'beside full floor':'floor space '+(after.firstSlot+1),'on TV, owner, opponents and reload')
  }else if(before.first!==null && after.round===before.round && !after.done){
    assert.equal(after.firstSlot,before.firstSlot)
    assert.equal(after.first,before.first)
  }
  assert.equal(JSON.stringify(after.players),JSON.stringify(p.state().players))
  if(after.round===before.round && !after.done)assert.equal(after.turn,(before.turn+1)%count)
  if(after.done||after.round!==before.round){
    verifyRound(before,after,stall,color,target?Number(target[1]):-1)
    await Promise.all(seats.map(s=>s.read()))
    for(const screen of [host,...seats]){
      checkToken(screen)
      assert.equal(JSON.stringify(screen.state().history),JSON.stringify(after.history))
      screen.run('roundScores()')
      assert.match(screen.run('modal.innerHTML'),/Blooms \+/)
      if(after.done){
        assert.match(screen.run('modal.innerHTML'),/Rows.*× 2/)
        assert.match(screen.run('modal.innerHTML'),/Columns.*× 7/)
        assert.match(screen.run('modal.innerHTML'),/Sets.*× 10/)
        assert.doesNotMatch(screen.run('modal.innerHTML'),/sunlit|squares/i)
      }
      screen.run('closeModal()')
    }
    console.log('Scores in sync, round',before.round,after.players.map(x=>x.points))
  }
  moves++
  if(moves===count){
    const reload=device(seats[1].localStorage,'#'+code)
    await reload.ready()
    assert.equal(reload.state().me,1)
    assert.equal(reload.state().rev,host.state().rev)
    assert.equal(JSON.stringify(reload.state().turnTimes),JSON.stringify(host.state().turnTimes))
    seats[1]=reload
  }
  assert(moves<500)
}
if(complete){
  const final=host.state()
  assert(final.done)
  assert(final.round>=5)
  assert(claims>0)
  console.log('Verified token handoffs in',claims,'rounds')
  console.log('Verified final rows, columns and sets',final.history.at(-1).map(({rows,columns,sets,bonus})=>({rows,columns,sets,bonus})))
  assert.match(host.main.innerHTML,/Final harvest/)
  assert.equal((host.main.innerHTML.match(/class="turn-average"/g)||[]).length,count)
  assert.doesNotMatch(host.main.innerHTML,/data-stopwatch/)
  assert.match(host.main.innerHTML,/Turn times/)
  host.run('showTimes()')
  assert.equal((host.run('modal.innerHTML').match(/<li>/g)||[]).length,moves)
  host.run('closeModal()')
  for(const [i,p] of final.players.entries()){
    const total=final.history.reduce((sum,round)=>sum+round[i].earned-round[i].penalty+round[i].bonus,0)
    assert.equal(total,p.points)
  }
  host.run('roundScores(1)')
  assert.match(host.run('modal.innerHTML'),/Round 1/)
  assert.deepEqual(Array.from(host.state().players,p=>p.points),Array.from(seats[1].state().players,p=>p.points))
}
console.log(count,'independent clients + table + refresh passed',moves,'moves',live?'on public Site':'locally')
