// An in-memory table, separate from room codes, network requests and saved seats.
let practice=null, practiceCount=2
const testCases={
  space:{title:'One space left',color:1,help:'Take one sunflower from stall 1 or the center. Fill row 2.'},
  token:{title:'First player & overflow',color:0,help:'Take the center poppies for row 2. The token goes in floor space 2, then the extra tiles.'},
  scoring:{title:'Crossing tiles',color:2,help:'Put the last iris in row 1. Watch it score 3 across and 3 down.'},
  final:{title:'Final bonuses',color:4,help:'Plant the last rose in row 1 to finish a row, a column and a set.'}
}
function scenarioHelp(key){
  if(activeLogos.key==='flowers')return testCases[key].help
  const name=flowerNames[testCases[key].color]
  return {
    space:'Take one '+name+' tile from stall 1 or the center. Fill row 2.',
    token:'Take the center '+name+' tiles for row 2. The token goes in floor space 2, then the extra tiles.',
    scoring:'Put the last '+name+' tile in row 1. Watch it score 3 across and 3 down.',
    final:'Place the last '+name+' tile in row 1 to finish a row, a column and a set.'
  }[key]
}
function practiceBar(){
  return `<div class="lab-bar">
    ${button('Test panel','openPractice()','lab','gold test-entry')}
    ${!tally&&!g.done?button(practice.tv?'Player view':'TV view','switchPracticeView()',practice.tv?'phone':'tv','light lab-view'):''}
    ${!tally&&!g.done?button('Play one move','stepPractice()','step','light lab-step'):''}
  </div>`
}
function openPractice(){
  if(g&&!practice)return
  if(tally)finishTally()
  if(!practice){
    history.replaceState(null,'','/#practice')
    practiceCount=2
  }else practiceCount=practice.game.players.length
  dialogPage='practice'
  const actions=practice?`<section class="lab-current">
    <div class="between"><h3>${g.done?'Game over':'Round '+g.round+' · '+nameOf(g.turn)+'’s turn'}</h3>
      <b>${g.turnTimes.length} moves</b></div>
    <p>${esc(lastMessage())}</p>
    ${g.done?'':`<div class="lab-controls">
      ${button('Play one move','stepPractice()','step','jade')}
      ${button('Finish round','stepPractice(true)','fast','gold')}
      ${button(practice.tv?'Player view':'TV view','switchPracticeView()',practice.tv?'phone':'tv')}
      <button class="btn light" aria-pressed="${practice.auto}" onclick="togglePracticeBots()">${icon('people')}Bots ${practice.auto?'on':'off'}</button>
    </div>
    <small>${practice.tv?'Watch every board. Use Play one move to advance.':practice.auto?'You play first. Bots take the other seats.':'You control every seat in turn.'}</small>`}
    <div class="lab-controls">
      ${button('Undo','undoPractice()','back','light',!practice.history.length)}
      ${button('Reset board','resetPractice()','reset')}
    </div>
    <details class="lab-state"><summary>Game state</summary>
      <p>${supplyLabels().join(' · ')} · Center ${g.center.length}<br>First player token · ${g.first==null?'Center':nameOf(g.first)}</p>
      ${g.players.map((p,i)=>`<div class="between"><b>${nameOf(i)}</b><span>${p.points} pts · ${countBlooms(p.w)} on wall · ${p.waste} on floor</span></div>`).join('')}
    </details>
  </section>`:'<p class="lab-intro">Try the game on this device with computer players. You can undo moves, switch to the TV view or jump to scoring. Live rooms stay untouched.</p>'
  const counts=[2,3,4,5,6].map(n=>`<button type="button" aria-label="${n} players" aria-pressed="${n===practiceCount}" onclick="choosePracticeCount(${n})">${n}</button>`).join('')
  const cases=Object.entries(testCases).map(([key,item])=>`<button class="lab-case" onclick="startPractice('${key}')">
    ${flowerTile(item.color)}<span><b>${item.title}</b><small>${scenarioHelp(key)}</small></span>${icon('play')}
  </button>`).join('')
  show(practice?'Test panel':'Test game',`${actions}
    <section class="lab-setup">
      ${logoControl('practice')}
      <div class="between"><h3>${practice?'New test · Players':'Players'}</h3><div class="lab-count" role="group" aria-label="Players in new test">${counts}</div></div>
      ${button('Start with bots',"startPractice('fresh')",'play','gold wide')}
      <h3>Test a situation</h3>
      <div class="lab-cases">${cases}</div>
      ${practice?button('End test','exitRoom()','home','plain wide'):''}
    </section>`,'lab-dialog')
}
function choosePracticeCount(count){
  practiceCount=count
  for(const [i,b] of Array.from(modal.querySelectorAll('.lab-count button')).entries()){
    b.setAttribute('aria-pressed',String(i+2===count))
  }
}
function stopPractice(){
  if(!practice)return
  clearTimeout(practice.timer)
  practice=null
  gallery=false
  alertedTurn=null
}
function startPractice(key='fresh',count=practiceCount){
  if(g&&!practice || !Number.isInteger(count) || count<2 || count>6)return
  if(key!=='fresh'&&!Object.hasOwn(testCases,key))return
  stopPractice()
  const players=['Rowan','Iris','Clover','Fern','Rose','Daisy'].slice(0,count).map((name,i)=>({name,id:'practice-'+i}))
  const game={code:'TEST',host:players[0].id,players,round:0,rev:0,large:count>4}
  practiceEngine.play(game,{type:'start',id:game.host})
  if(key!=='fresh')preparePractice(game,key)
  practice={game,initial:JSON.stringify(game),auto:true,tv:false,history:[],scenario:key==='fresh'?null:key}
  practiceCount=count
  code=''
  history.replaceState(null,'','/#practice')
  game.turnStartedAt=Date.now()
  renderPractice()
}
// Presets move real tiles out of this deal. A reset restores the exact bag
// and market so a particular choice can be repeated with another placement.
function preparePractice(game,key){
  const supply=game.bag.concat(game.stalls.flat())
  const [p,q]=game.players
  const line=(player,row,c,n)=>{player.rows[row]={c,n,i:destination(player,row,c)}}
  const wall=(player,...cells)=>{for(const i of cells)player.w[i]=GARDEN_PLAN[i]}
  game.last=testCases[key].help
  game.stalls=game.stalls.map(()=>[])
  if(key==='space'||key==='token'){
    game.stalls[0]=[1,4,4,4]
    game.stalls[1]=[2,2,0,3]
    game.stalls[2]=[3,4,1,0]
    if(key==='space'){
      line(p,1,1,1)
      game.center=[1,2]
    }else{
      line(p,1,0,1)
      game.center=[0,0,0,2]
      p.waste=1
      p.loss=lossFor(1)
      game.discards=[3]
    }
  }else{
    game.first=1
    game.firstSlot=0
    q.waste=1
    q.loss=lossFor(1)
    p.points=12
    q.points=10
    line(q,1,3,2)
    line(q,3,0,2)
    if(key==='scoring'){
      wall(p,1,3,7,12)
      line(p,1,1,2)
      line(p,2,0,3)
      line(p,3,4,2)
      game.center=[2]
    }else{
      wall(p,0,1,2,3,9,14,19,24,7,11,15,23)
      game.center=[4]
    }
  }
  const used=game.stalls.flat().concat(game.center,game.discards)
  for(const player of game.players){
    used.push(...player.w.filter(c=>c>=0))
    for(const row of player.rows)if(row)used.push(...Array(row.n).fill(row.c))
  }
  for(const c of used){
    const i=supply.indexOf(c)
    if(i<0)throw Error('Practice supply exhausted')
    supply.splice(i,1)
  }
  game.bag=supply
}
function renderPractice(scoreRound=false,journey=null){
  clearTimeout(practice.timer)
  closeModal()
  stopTally()
  sel=null
  const {game,auto,tv}=practice
  const seat=tv?-1:auto?0:game.turn
  g=practiceEngine.view(game,game.players[seat]?.id)
  g.host=true
  syncStopwatch(g)
  if(scoreRound){
    startTally(game.history.length,scoringDuration(game.replays.at(-1)))
  }else if(g.done)finish()
  else {
    playScreen()
    moveToken(journey)
    signalTurn()
    schedulePracticeBot()
  }
  toolbar()
}
function schedulePracticeBot(){
  if(!practice || !practice.auto || practice.game.turn===0 || practice.game.done)return
  clearTimeout(practice.timer)
  practice.timer=setTimeout(()=>{
    if(!practice)return
    if(modal.open || document.hidden || tally)return schedulePracticeBot()
    practiceMove(botChoice(practice.game),true)
  },1050)
}
// Bots consider every legal group, favoring complete lines and low penalties.
function botChoice(game){
  const player=game.players[game.turn]
  let best=null,high=-Infinity
  for(let s=-1;s<game.stalls.length;s++){
    for(const c of new Set(s<0?game.center:game.stalls[s])){
      for(let row=-1;row<5;row++){
        const i=row<0?-1:destination(player,row,c)
        if(row>=0 && i<0)continue
        const m=previewMove(game,player,s,c,i)
        const weight=(i<0?-20:(m.total===row+1?10:0)+2*(m.quantity-m.overflow)-row)-4*m.cost
        if(weight>high){best={s,c,i};high=weight}
      }
    }
  }
  return best
}
function practiceMove(move,automatic=false,toEnd=false){
  if(!practice || tally || g.done)return
  const {game,history:past}=practice
  const before=JSON.stringify(game)
  const round=game.round
  clearTimeout(practice.timer)
  try{
    do{
      const seat=game.turn
      const action=move||botChoice(game)
      const now=Date.now()
      practiceEngine.play(game,{...action,type:'move',id:game.players[seat].id})
      game.turnTimes.push({round,seat,ms:Math.max(0,now-game.turnStartedAt)})
      game.turnStartedAt=now
      game.rev++
      move=null
    }while(toEnd && round===game.round && !game.done)
  }catch(e){
    practice.game=JSON.parse(before)
    notify(e.message)
    schedulePracticeBot()
    return
  }
  if(!automatic){
    past.push(before)
    if(past.length>100)past.shift()
  }
  const scoring=game.done||game.round!==round
  const journey=scoring||toEnd?null:tokenJourney(g,game)
  renderPractice(scoring,journey)
  window.scrollTo(0,0)
}
function stepPractice(toEnd=false){practiceMove(null,false,toEnd)}
function undoPractice(){
  if(!practice?.history.length)return
  practice.game=JSON.parse(practice.history.pop())
  if(practice.game.turn!==0)practice.auto=false
  practice.game.turnStartedAt=Date.now()
  alertedTurn=null
  renderPractice()
}
function resetPractice(){
  practice.game=JSON.parse(practice.initial)
  practice.history=[]
  practice.game.turnStartedAt=Date.now()
  alertedTurn=null
  renderPractice()
}
function switchPracticeView(){
  practice.tv=!practice.tv
  gallery=false
  renderPractice()
}
function togglePracticeBots(){
  practice.auto=!practice.auto
  renderPractice()
}
