const $ = id => document.getElementById(id)
const main = document.querySelector('main')
const header = document.querySelector('header')
const modal = $('modal')
const esc = str => String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const id = localStorage.petalId ||= Array.from(crypto.getRandomValues(new Uint8Array(18)),x=>x.toString(16).padStart(2,'0')).join('')
let code=location.hash.slice(1).toUpperCase(), g=null, sel=null, sending=false, reading=false, failures=0
let sound=localStorage.petalSound!=='off', audio, timer, dialogPage
let qrCode, qrImage, alertedTurn
const canVibrate = typeof navigator!=='undefined' && navigator.maxTouchPoints>0 && typeof navigator.vibrate==='function'
let turnVibration = localStorage.petalVibration!=='off'
function vibrate(pattern) {
  if(!canVibrate || document.hidden)return
  try { navigator.vibrate(pattern) } catch { /* The browser may block haptics. */ }
}
function toggleVibration(){
  turnVibration=!turnVibration
  localStorage.petalVibration=turnVibration?'on':'off'
  vibrate(turnVibration?70:0)
  toolbar()
  notify(turnVibration?'Turn vibration on':'Turn vibration off')
}
function signalTurn(){
  if(!g?.round || !isMine() || document.hidden)return
  const key=g.code+'-'+g.rev
  if(alertedTurn===key || (!practice && localStorage.petalTurnAlert===key))return
  alertedTurn=key
  if(!practice)localStorage.petalTurnAlert=key
  if(turnVibration)vibrate([160,90,190])
  turnChime()
  main.querySelector?.('.turn-bar')?.classList.add('turn-arrival')
  if(modal.open)notify('Your turn! Choose tiles in the market.')
}
const isMine = () => !tally && !g.done && g.me===g.turn
const invite = () => location.origin+'/#'+g.code
const nameOf = i => esc(g.players[i].name)
const signed = v => (v>0?'+':'')+v
const cap = () => g.large?6:4
function notify(t){
  if(modal.open && $('modal-message')) {
    $('modal-message').textContent=t
    return
  }
  $('toast').textContent=t
  clearTimeout(timer)
  timer=setTimeout(()=>$('toast').textContent='',3600)
}
function pop(frequency=400){
  playTone(frequency,frequency*.45,0,.1,.09)
}
function turnChime(){
  // Two rising glassy pings stand out from the short downward tap sound.
  playTone(630,900,0,.16,.085)
  playTone(980,1260,.11,.31,.10)
}
function playTone(frequency,endHz,delay,duration,volume){
  if(!sound || !window.AudioContext) return
  try {
    audio ||= new AudioContext()
    if(audio.state==='suspended') audio.resume()
    const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+delay
    osc.frequency.setValueAtTime(frequency,t)
    osc.frequency.exponentialRampToValueAtTime(endHz,t+.09)
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.exponentialRampToValueAtTime(volume,t+.007)
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(gain).connect(audio.destination)
    osc.start(t);osc.stop(t+duration+.01)
  }catch{}
}
function button(text,action,symbol='',cls='light',disabled=false){
  return `<button class="btn ${cls}" onclick="${action}" ${disabled?'disabled':''}>${symbol?icon(symbol):''}${text}</button>`
}
function tool(label,symbol,action,cls=''){
  return `<button class="tool ${cls}" title="${label}" aria-label="${label}" onclick="${action}">${icon(symbol)}</button>`
}
let useSymbols=localStorage.petalSymbols==='on'
document.body.dataset.symbols=String(useSymbols)
function symbolsButton(){
  return `<button type="button" class="tool symbols-toggle" aria-label="Tile symbols" title="Colorblind-friendly tile symbols" aria-pressed="${useSymbols}" onclick="toggleSymbols()">${icon('symbols')}<span>Symbols</span></button>`
}
function toggleSymbols(){
  useSymbols=!useSymbols
  localStorage.petalSymbols=useSymbols?'on':'off'
  document.body.dataset.symbols=String(useSymbols)
  for(const b of document.querySelectorAll('.symbols-toggle'))b.setAttribute('aria-pressed',String(useSymbols))
  $('announcer').textContent=useSymbols?'Tile symbols on':'Tile artwork on'
}
function toolbar(){
  const atHome=document.body.dataset.scene==='home'
  const fs=document.fullscreenElement
  header.innerHTML=`${practice?practiceBar():atHome?button('How to play','rules()', 'book','light help'):
    `<div class="brand">${flower(5)}Petal Market</div>`}
    <nav>${atHome?'':tool('How to play','book','rules()')}
    ${symbolsButton()}
    ${tool(sound?'Mute sound':'Turn on sound',sound?'sound':'mute','toggleSound()')}
    ${canVibrate && (atHome || (g?.me>=0 && !g.done))?tool(turnVibration?'Turn off vibration':'Turn on vibration',turnVibration?'vibrate':'noVibrate','toggleVibration()','haptics'):''}
    ${document.fullscreenEnabled?tool(fs?'Exit full screen':'Full screen',fs?'small':'full','toggleFull()','fullscreen'):''}
    ${atHome?'':tool('Home','home',g?'exitRoom()':'home()')}</nav>`
}
function toggleSound(){
  sound=!sound; localStorage.petalSound=sound?'on':'off';toolbar()
  if(sound) pop(620)
}
async function toggleFull(){
  try{ if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{notify('Full screen is unavailable in this browser.')}
}
function scene(name,html){
  if(document.body.dataset.scene!==name){
    document.body.dataset.scene=name
    toolbar()
    window.scrollTo(0,0)
  }
  document.title=name==='play' && isMine()?'Your turn! · Petal Market':'Petal Market'
  main.innerHTML=html
}
function show(title,html,type=''){
  modal.className=type
  modal.innerHTML=`<div class="modal-bar"><h2 id="dialog-title">${title}</h2>${tool('Close','close','closeModal()')}</div>${html}<div role="status" id="modal-message"></div>`
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
}
function closeModal(){
  if(modal.open)modal.close()
  dialogPage=''
}
function home(){
  stopPractice()
  stopTally()
  gallery=false
  closeModal()
  g=sel=null; code=''
  createArt(defaultLogos)
  history.replaceState(null,'','/')
  const last=localStorage.petalRoom
  scene('home',`<section class="welcome">
    ${titleArt()}
    <div class="ribbon"><span>${icon('people')}2–4 players</span><b>✦</b><span>${icon('leaf')}Rows of 5</span></div>
    <div class="menu">
    ${button('Host a game','hostGame()','tv','gold big')}
    ${button('Join a game','joinView()','phone','jade big')}
    <div class="menu-extras">${button('Logo sets',"openLogos('home')",'palette','light logo-entry')}${button('Test game','openPractice()','lab','light test-entry')}
    ${last&&/^[A-Z2-9]{5}$/.test(last)?button('Rejoin '+last,`returnTo('${last}')`,'back','light resume'):''}</div>
    </div>
  </section>`)
  toolbar()
}
function joinForm(room='',seat=false){
  const invited=/^[A-Z2-9]{5}$/.test(room)
  return `<form onsubmit="event.preventDefault();join()" class="inputs">
    ${seat?'':invited?`<div class="room-link"><input id="room" type="hidden" value="${room}"><span>Room <b>${room}</b></span><button class="change" type="button" onclick="joinView()">Change room</button></div>`:`<label>Room code<input id="room" name="room" autocomplete="off" maxlength="5" autocapitalize="characters" placeholder="ABCDE" value="${esc(room)}" required></label>`}
    <label>Your name<input id="player" maxlength="16" autocomplete="nickname" placeholder="Pick a nickname" required value="${esc(localStorage.petalName||'')}"></label>
    ${button('Join game','', 'leaf','gold big')}
  </form>`
}
function joinView(room=''){
  scene('join',`<section class="paper join-card"><div class="awning"></div>
    <div class="sprig">${flower(0)}${flower(5)}${flower(1)}</div>
    <h1>Join a game</h1>
    ${joinForm(room)}
    ${button('Back to menu','home()','back','plain')}
  </section>`)
}
function seat(){
  show('Take a seat',joinForm(g.code,true))
  $('player').focus()
}
function join(){
  const name=$('player').value.trim()
  if(!name) return notify('Enter a nickname to play.')
  if(!g)code=$('room').value.trim().toUpperCase()
  if(!/^[A-Z2-9]{5}$/.test(code))return notify('Check the five-character room code.')
  return send('join',{name})
}
function returnTo(last){
  code=last
  joinView(last)
  return send('read')
}
function exitRoom(){
  if(practice)return show('End this test?',`<p>This clears the practice board on this device. Your multiplayer room stays open.</p>${button('End test','home()','home','gold wide')}`)
  const canLeave=!g.round && g.me>=0 && !g.host
  show('Back to the menu?',`<p>${canLeave?'Leaving now frees your seat for another player.':`The room stays open. Rejoin <b>${g.code}</b> from this browser to return.`}</p>
    ${button(canLeave?'Leave room':'Back to menu',canLeave?`send('leave')`:'home()','home','gold wide')}`)
}
function qr(){
  if(qrCode!==invite()){
    qrCode=invite()
    qrImage=makeQR(qrCode,{ecc:'M',border:4,pixelSize:1,blackColor:'#102d29'})
  }
  return `<div class="qr">${qrImage}</div>`
}
function enlargeQR(){
  show('Scan to join',`${qr()}<div class="room-code">${g.code}</div>`,'large-qr')
}
async function copyInvite(){
  try{await navigator.clipboard.writeText(invite());notify('Invite link copied')}
  catch{show('Invite link',`<input readonly onclick="this.select()" value="${esc(invite())}">`)}
}
function lobby(){
  const count=g.players.length
  const roster=Array.from({length:cap()},(_,i)=>{
    if(!g.players[i])return `<div class="seat empty"><span>${icon('add')}</span>Open seat</div>`
    const first=i===(g.starter??0)
    const contents=`${badge(i)}<b>${nameOf(i)} ${i===g.me?'<small>(you)</small>':''}</b>${first?'<span class="starts">Starts</span>':icon('check')}`
    return g.host ? `<button class="seat" aria-pressed="${first}" aria-label="Start with ${nameOf(i)}" onclick="send('starter',{seat:${i}})">${contents}</button>` : `<div class="seat">${contents}</div>`
  }).join('')
  const invitation=`<div class="paper invite">
    <h1>Scan to join</h1>
    <button class="scan" onclick="enlargeQR()" aria-label="Enlarge room QR code">${qr()}<span>${icon('full')}</span></button>
    <div class="room-code">${g.code}</div>
    <span class="address">${esc(location.host)}</span>
  </div>`
  scene('lobby',`<section class="lobby ${g.host?'host':'guest'}">
    ${g.host?invitation:''}
    <div class="paper roster">
      <div class="awning"></div>
      ${g.host?'':`<div class="eyebrow">Room ${g.code}</div>`}
      <div class="between"><h2>Players</h2>${g.host&&count>1?'<small class="pick-first">Tap who starts</small>':''}<b class="total">${count} / ${cap()}</b></div>
      <div class="seats ${g.large?'party':''}">${roster}</div>
      ${logoControl('room',g.host)}
      ${g.host?`<button class="party-switch" role="switch" aria-checked="${g.large}" onclick="send('party',{large:!g.large})">
        <span class="switch"></span>Party variant <small>5–6 players</small></button>
        ${button(count<2?'Waiting for players':'Start game',`send('start')`,count<2?'clock':'play','gold wide',count<2)}
        <div class="pair">${g.me===-1?button('Play here','seat()','add','plain'):button('Give up seat',`send('leave')`,'close','plain')}${button('Copy invite','copyInvite()','link','plain')}</div>`:
        `<p class="waiting">Waiting for the host to start…</p>
        <div class="pair">${button('Show QR','enlargeQR()','qr','light')}${button('Copy invite','copyInvite()','link','light')}</div>`}
    </div>
  </section>`)
}

function flowerTile(c,classes=''){
  return `<span class="tile f${c} ${classes}" aria-label="${flowerNames[c]}">${flower(c)}</span>`
}
function firstToken(place,label) {
  const description = 'First player token · '+label
  return `<svg class="first-token tile" data-token="${place}" viewBox="0 0 100 100" role="img" aria-label="${description}">
    <title>${description}</title>
    <text x="50" y="81" text-anchor="middle" font-size="88" font-weight="1000">1</text>
  </svg>`
}
function market(){
  const offer=(s,c,n)=>{
    const picked=sel?.s===s&&sel.c===c
    return `<button class="offer ${picked?'picked':''}" aria-label="${flowerNames[c]}${s<0?' from center, '+n:' from stall '+(s+1)}" aria-pressed="${picked}" ${isMine()?`onclick="choose(${s},${c})"`:'disabled'}>
      ${flowerTile(c)}${n?`<b class="amount">${n}</b>`:''}</button>`
  }
  const open=g.stalls.filter(a=>a.length).length
  const stalls=g.stalls.map((arr,s)=>arr.length?`<div class="stall" role="group" aria-label="Stall ${s+1}" ${isMine()?`onclick="if(event.target===this)openStall(${s})"`:''}>${arr.map(c=>offer(s,c)).join('')}</div>`:'').join('')
  const center=[...new Set(g.center)].sort().map(c=>offer(-1,c,g.center.filter(v=>v===c).length)).join('')
  return `<section class="paper market" data-size="${g.players.length}">
    <div class="awning"></div>
    <div class="between"><h2>${activeLogos.key==='flowers'?'Flower':'Tile'} market</h2><span class="counter">${open} ${open===1?'stall':'stalls'}</span></div>
    <div class="baskets">${stalls||'<div class="cleared">Only the center is left</div>'}</div>
    <div class="between center-title"><b>Center</b><small>${centerRule()}</small></div>
    <div class="pool">${hasNursery(g)&&g.first===null?firstToken('center','First to pick here starts next round'):''}${center||'<small>Leftover tiles land here</small>'}</div>
    ${supply()}
    <div class="last">${esc(lastMessage())}</div>
  </section>`
}
function draftKinds(s){
  const source=s===-1?g.center:g.stalls[s]
  return [...new Set(source)].map(c=>({c,n:source.filter(item=>item===c).length}))
}
function sourceOptions(s){
  return draftKinds(s).map(({c,n})=>`<button type="button" class="flower-option" aria-pressed="${sel?.s===s&&sel.c===c}" onclick="pickKind(${s},${c})">${flowerTile(c)}<span>${flowerNames[c]}</span><strong>× ${n}</strong></button>`).join('')
}
function openStall(s){
  if(!isMine() || sending)return
  show('Stall '+(s+1),`<div class="flower-options">${sourceOptions(s)}</div>`)
}
function pickKind(s,c){
  if(!isMine() || sending || !draftKinds(s).some(item=>item.c===c))return
  closeModal()
  sel=null
  choose(s,c)
}
function matchRow(row){
  if(!isMine() || sending || sel)return
  const player=g.players[g.me], line=player.rows[row]
  if(!line || line.n===row+1)return
  const c=line.c
  const options=[-1,...g.stalls.keys()].map(s=>{
    const m=previewMove(g,player,s,c,line.i)
    if(!m)return ''
    return `<button class="flower-option" onclick="pickKind(${s},${c})">${flowerTile(c)}<span>${s===-1?'Center':'Stall '+(s+1)} · ${m.quantity} × ${flowerNames[c]}</span><b>${costLabel(m.cost)}</b></button>`
  }).join('')
  show('Fill row '+(row+1),options?`<p>Choose a group, then tap the row to plant.</p><div class="flower-options">${options}</div>`:`<p>No ${flowerNames[c].toLowerCase()} tiles are available.</p>`)
}
function choose(s,c){
  if(!isMine()||sending)return
  sel=sel?.s===s&&sel?.c===c?null:{s,c}
  playScreen()
  if(hasNursery(g) && window.matchMedia?.("(max-width: 759px)").matches) window.scrollTo(0,0)
}
function countPicked(){
  return (sel.s===-1?g.center:g.stalls[sel.s]).filter(x=>x===sel.c).length
}
function canPlant(p,i){
  if(!sel||p.w[i]!==-1) return false
  const r=Math.floor(i/5), line=p.rows[r]
  return !p.w.slice(5*r,5*r+5).includes(sel.c)&&(!line||line.i===i&&line.c===sel.c&&line.n<=r)
}
function board(p,active=false){
  return `<div class="garden">${p.rows.map((line,r)=>{
    const amount=line?.n||0
    const ready=amount===r+1
    const cells=p.w.slice(5*r,5*r+5).map((c,k)=>{
      const i=r*5+k, valid=active&&canPlant(p,i)
      const bud=line?.i===i
      const inner=c>=0?flowerTile(c):bud?flowerTile(line.c,'bud')+(ready?`<span class="complete">${icon('check')}</span>`:''):valid?icon('add'):''
      if(!valid)return `<div class="plot ${inner?'planted':''}">${inner}</div>`
      return `<button class="plot valid" aria-label="Plant in row ${r+1}, column ${k+1}" onclick="plant(${i})">${inner}</button>`
    }).join('')
    const overflow=active&&sel&&Array.from({length:5},(_,j)=>canPlant(p,5*r+j)).some(Boolean)?Math.max(0,amount+countPicked()-r-1):0
    return `<div class="row"><span class="progress ${ready?'ready':''}">${amount}/${r+1}${overflow?`<em>−${overflow}</em>`:''}</span>${cells}</div>`
  }).join('')}</div>`
}
function plant(i){
  if(!isMine()||!sel||sending)return
  if(hasNursery(g)){
    const move=movePreview(g.players[g.me],i)
    if(!move)return
    if(i!==-1)return send('move',{...sel,i})
    const description=`Discard ${move.quantity} × ${flowerNames[sel.c]} for ${move.cost} points. Your total waste penalty will be ${move.loss}.`
    show('Discard tiles?',`<p>${description}</p>${button('Discard','discard()','basket','gold wide')}`)
    return
  }
  if(i===-1){
    const n=countPicked()
    show('Discard tiles?',`<p>Discarding costs ${n} point${n>1?'s':''}${sel.s<0&&g.first===null?' plus 1 for taking the center first':''}.</p>${button('Discard',`discard()`,'basket','gold wide')}`)
    return
  }
  if(canPlant(g.players[g.me],i))return send('move',{...sel,i})
}
function discard(){closeModal();return send('move',{...sel,i:-1})}
function playerName(i,points=g.players[i].points,showTiming=false){
  return `<div class="player-name">${badge(i)}<strong>${nameOf(i)}${i===g.me?' <small>(you)</small>':''}</strong>
  ${showTiming?turnSummary(i):''}<span class="score">${icon('star')}${points}</span></div>`
}
function legacyCard(i,large=false){
  const p=g.players[i]
  return `<article class="paper garden-card ${large?'personal':'mini'} ${!g.done&&i===g.turn?'current':''}">
    ${playerName(i,p.points,true)}
    <div class="between detail"><span>${g.done?`Squares +${p.bonus||0}`:p.loss?'Pending −'+p.loss:'No losses'}</span>
    <span>${g.done?'Final score':i===g.turn?'Playing now':p.delta?'Last round '+signed(p.delta):''}</span></div>
    ${board(p,large&&isMine())}
  </article>`
}
function legacyPersonal(){
  const p=g.players[g.me]
  const choices=sel&&p.w.some((_,i)=>canPlant(p,i))
  const hint=sel?`<div class="selected">${flowerTile(sel.c)}<div><b>${countPicked()} × ${flowerNames[sel.c]}</b><small>${choices?'Tap a spot to plant':'No room for this tile'}${sel.s===-1&&g.first===null?' · Center −1':''}</small></div>
    ${button('Discard','plant(-1)','','plain discard')}${tool('Cancel selection','close','sel=null;playScreen()')}</div>`:
    `<div class="tip">${icon('leaf')}${isMine()?'Choose '+tileWord()+'s from the market':'Waiting for '+nameOf(g.turn)+' to plant'}</div>`
  return `<div class="personal-area">${hint}${gardenCard(g.me,true)}</div>`
}
function sunRules() {
  return g?.rules === SUN_VERSION
}
function movePreview(player,index) {
  return previewMove(g,player,sel.s,sel.c,index)
}
function costLabel(cost){
  return cost ? '−'+cost : '0'
}
function nursery(player,row,active,compact) {
  const line = player.rows[row]
  const capacity = row + 1
  const filled = line?.n || 0
  const target = active && sel ? destination(player,row,sel.c) : -1
  const move = target < 0 ? null : movePreview(player,target)
  const ready = filled === capacity
  const count = `${filled}/${capacity}`
  const pots = Array.from({length:capacity},(_,index)=>{
    const slot = sunRules() ? index : capacity - index - 1
    if(slot<filled) return flowerTile(line.c)
    if(move && slot<move.total) return flowerTile(sel.c,'proposed')
    return '<span class="pot"></span>'
  }).join('')
  const label = move ? `<b class="cost ${move.cost?'spills':''}">${costLabel(move.cost)}</b>` :
    ready ? `<b class="check">${icon('check')}</b>` : `<b class="fraction">${count}</b>`
  return `<span class="nursery${ready?' ready':''}" aria-label="Row ${capacity}, ${count}${line?' '+flowerNames[line.c]:''}">${compact?'':label}<span class="pots">${pots}</span></span>`
}
function gardenPlot(player,index,target) {
  const color = GARDEN_PLAN[index]
  const sun = sunRules() && SUN_PLOTS.includes(index)
  const bloomed = player.w[index] >= 0
  const line = player.rows[Math.floor(index / 5)]
  const ready = line?.i===index && line.n===Math.floor(index / 5)+1
  const mark = sun ? '<span class="sun" aria-hidden="true">✦</span>' : ''
  let style = 'vacant'
  if(bloomed) style='grown'
  else if(index===target) style='aim'
  else if(ready) style='waiting-bloom'
  const title = flowerNames[color]+(sun?' · Sunlit':'')+(bloomed?' · Bloomed':ready?' · Ready':'')
  return `<span data-plot="${index}" class="bed ${style} f${color} ${sun?'sunlit':''}" title="${title}">${bloomed?flowerTile(color):flower(color)}${mark}</span>`
}
function beds(player,active,compact) {
  const legend = compact ? '' : `<div class="bed-labels"><span>${active&&sel?'Cost · Nursery':'Nursery'}</span><span>Garden</span></div>`
  const rows=player.rows.map((line,row)=>{
    const target = active && sel ? destination(player,row,sel.c) : -1
    const tiles = Array.from({length:5},(_,col)=>gardenPlot(player,row*5+col,target)).join('')
    const inner = nursery(player,row,active,compact)+`<span class="bed-plots">${tiles}</span>`
    if(active && !sel && line && line.n<row+1){
      return `<button class="bed-row find-match" aria-label="Find ${flowerNames[line.c]} for row ${row+1}, ${row+1-line.n} open" onclick="matchRow(${row})">${inner}</button>`
    }
    if(target<0) return `<div class="bed-row" data-row="${row}">${inner}</div>`
    const move = movePreview(player,target)
    const label = `Plant ${flowerNames[sel.c]} in row ${row+1}, ${move.total} of ${row+1}, costs ${move.cost} points`
    return `<button class="bed-row possible" onclick="plant(${target})" aria-label="${label}">${inner}</button>`
  }).join('')
  return `<div class="garden terraces ${compact?'compact':'full'}">${legend}${rows}</div>`
}

function wasteTrack(seat,mode='personal',player=g.players[seat],round=g) {
  const costs=wasteCosts(g.rules)
  const owner=round.first===seat
  // Older rooms may already have a holder without a stored slot.
  const beside=owner && (round.firstSlot==null || round.firstSlot>=costs.length)
  const marker=beside?firstToken('beside',nameOf(seat)+' starts next round'):''
  const spots=costs.map((cost,i)=>{
    const held=owner && round.firstSlot===i
    const content=held?firstToken('floor',`${nameOf(seat)}, floor space ${i+1}, minus ${cost}`):'−'+cost
    return `<span class="floor-spot${i<player.waste?' taken':''}${held?' token-spot':''}" data-slot="${i}">${content}</span>`
  }).join('')
  const label=mode==='remote'?`<b>${nameOf(seat)}’s floor</b>`:'<b>Floor</b>'
  return `<div class="waste ${mode}-floor" data-floor="${seat}" role="group" aria-label="${nameOf(seat)}’s floor line">
    ${label}<div class="steps">${spots}</div>${marker}<strong>${costLabel(player.loss)}</strong>
  </div>`
}
function gardenCard(i,large=false,expanded=false){
  if(!hasNursery(g)) return legacyCard(i,large)
  const p=g.players[i]
  const compact=!large && !expanded
  const stats=gardenProgress(p.w)
  const progress = sunRules() ? (g.done ? `${countBlooms(p.w)} blooms` : `v4 · ${countBlooms(p.w)}/${SUN_GOAL} blooms`) :
    g.done ? `${stats.rows} full row${stats.rows===1?'':'s'}` : `Best row ${stats.bestRow}/5`
  const detail=g.done ? `Bonus +${harvest(p.w,g.rules).bonus}` : p.loss?`Waste −${p.loss}`:i===g.turn?'Playing now':''
  const zoom=compact && !g.done
  const tag=zoom?'button':'article'
  const action=zoom?`type="button" aria-label="Enlarge ${nameOf(i)}’s garden" onclick="inspect(${i})"`:''
  return `<${tag} ${action} class="paper garden-card modern ${large?'personal':'mini'} ${!g.done&&i===g.turn?'current':''}">
    ${playerName(i,p.points,true)}
    <div class="between detail"><span>${progress}</span><span>${detail}</span></div>
    ${beds(p,large&&isMine(),compact)}
    ${g.done?'':wasteTrack(i,compact?'table':'personal')}
  </${tag}>`
}
function personal(){
  if(!hasNursery(g)) return legacyPersonal()
  const player=g.players[g.me]
  let hint=`<div class="tip">${icon('leaf')}${isMine()?'Choose '+tileWord()+'s from the market':'Waiting for '+nameOf(g.turn)+' to plant'}</div>`
  if(sel) {
    const choices=player.rows.some((_,row)=>destination(player,row,sel.c)>=0)
    const discardMove=movePreview(player,-1)
    const instruction=choices?'Tap a highlighted row':'No matching row'
    const label=sel.s===-1?'Center':'Stall '+(sel.s+1)
    const summary=`${flowerTile(sel.c)}<div><b>${countPicked()} × ${flowerNames[sel.c]}</b><small>${label}</small></div>`
    const picker=draftKinds(sel.s).length>1?
      `<details class="flower-picker"><summary aria-label="Change ${tileWord()} in ${label}">${summary}<span aria-hidden="true">⌄</span></summary>
        <div class="flower-options">${sourceOptions(sel.s)}</div></details>`:
      `<div class="one-kind">${summary}</div>`
    hint=`<div class="selected">
      ${picker}<small class="draft-tip">${instruction}</small>
      ${button('Discard '+costLabel(discardMove.cost),'plant(-1)','','plain discard')}
      ${tool('Cancel selection','close','sel=null;playScreen()')}</div>`
  }
  const otherFloor=g.first!==null&&g.first!==g.me?wasteTrack(g.first,'remote'):''
  return `<div class="personal-area">${otherFloor}${hint}${gardenCard(g.me,true)}</div>`
}
function supplyLabels(){
  const total=tileSupplySize(g.players.length)
  return [`Tiles left: ${g.bagCount}/${total}`,`Discarded: ${g.discardCount}/${total}`]
}
function supply(){
  if(!hasNursery(g)) return ''
  const [left,discarded]=supplyLabels()
  return `<div class="supply"><span>${icon('basket')}${left}</span><span>${discarded}</span></div>`
}
function centerRule(){
  if(g.first!==null) return !hasNursery(g)&&g.round===5?'Final round':nameOf(g.first)+' starts next'
  if(!hasNursery(g)) return 'First pick costs 1 point'
  return 'First pick takes the token'
}
let gallery=false, inspectedSeat=-1
function toggleGallery(){
  gallery=!gallery
  playScreen()
}
function inspect(i){
  inspectedSeat=i
  dialogPage='other'
  show('Garden',gardenCard(i,false,true),'look')
}
function playScreen(){
  const spectator=g.me<0
  const active=isMine()
  const n=g.players.length
  const closing = g.rules===GARDEN_VERSION && g.players.some(p=>p.rows.some((line,row)=>
    line?.n===row+1 && p.w.slice(row*5,row*5+5).filter(c=>c>=0).length===4))
  const chips=spectator?'':`<div class="standings">${g.players.map((p,i)=>`<button class="rank ${i===g.turn?'active':''}" onclick="inspect(${i})" aria-label="View ${nameOf(i)}’s garden, ${p.points} points">${badge(i)}<span>${nameOf(i)}</span><b>${p.points}</b></button>`).join('')}</div>`
  const zoom=spectator&&hasNursery(g)&&gallery
  const galleryButton=spectator&&hasNursery(g)?button(zoom?'Market':'All gardens','toggleGallery()',zoom?'back':'full','plain gardens-toggle'):''
  const table=spectator?`<div class="gardens n${n}">${g.players.map((p,i)=>gardenCard(i)).join('')}</div>`:null
  scene('play',`<div class="match ${hasNursery(g)?'orchard':''} ${spectator?'table':'playing'}${active?' my-turn':''}${zoom?' gallery':''}" data-count="${n}">
    <section class="turn-bar"><div class="round">${closing?'Final round':'Round '+g.round}${hasNursery(g)?'':'<small> / 5</small>'}${galleryButton}</div>
    <div class="turn">${badge(g.turn)}<strong>${active&&(!practice||practice.auto)?'Your turn!':nameOf(g.turn)+'’s turn'}</strong>${stopwatchButton()}</div>
    ${g.round>1?button('Scores','roundScores()','star','plain score-link'):`<b class="game-code">${g.code}</b>`}</section>
    ${chips}
    <div class="surface">${zoom?'':market()}${spectator?table:personal()}</div>
  </div>`)
}
function legacyScores(){
  const round=g.done?5:g.round-1
  show('Round '+round,`<div class="recap">${g.players.map((p,i)=>`
    <div>${playerName(i)}<div class="sum"><span>Tiles +${p.earned||0}</span><span>Loss −${p.penalty||0}</span>${g.done?`<span>Squares +${p.bonus||0}</span>`:''}<b>${signed(p.delta)}</b></div></div>`).join('')}</div>
    ${button('Back to game','closeModal()','','jade wide')}`)
}
function finish(){
  const {ranking,winners,tiebreak}=winnersFor(g)
  const closers = g.rules===GARDEN_VERSION ? ranking.filter(i=>gardenProgress(g.players[i].w).rows>0) : []
  scene('end',`<div class="results"><div class="paper winners">
    <div class="sprig">${flower(0)}${icon('award')}${flower(1)}</div>
    <div class="eyebrow">Final harvest</div>
    <h1>${winners.map(nameOf).join(' & ')} ${winners.length===1?'wins':'tie'}!</h1>
    ${g.host&&!practice?logoControl('room'):''}
    ${closers.length?`<p>${closers.map(nameOf).join(' & ')} completed a horizontal row in round ${g.round}.</p>`:''}
    ${tiebreak?`<p>${sunRules()?'More sunlit blooms':'More complete horizontal rows'} broke the tie.</p>`:''}
    <div class="pair end-actions">${button('Scoring','roundScores()','star','light')}${g.turnTimes?.length?button('Turn times','showTimes()','stopwatch','light'):''}${g.host?button('Play again',`send('start')`,'play','gold'):button('Main menu','home()','home','gold')}</div>
  </div><div class="final-gardens">${ranking.map(i=>gardenCard(i)).join('')}</div></div>`)
}
function tileKey(){
  return `<div class="tile-key">
    <div class="between"><h3>Match by shape</h3>${symbolsButton()}</div>
    <p>Turn on symbols to match tiles without relying on color. This setting stays on this device.</p>
    <div class="samples">${[0,1,2,3,4].map(c=>`<div>${flowerTile(c)}<span>${flowerNames[c]}</span></div>`).join('')}</div>
  </div>`
}
function legacyRules(){
  show('How to play',`<div class="instructions">
    ${tileKey()}
    <p>Grow the highest-scoring garden in five rounds. The host creates a room. Each player scans the QR code or enters the room code on a separate device. The host can also play.</p>
    <h3>1. Pick tiles</h3>
    <p>Tap a tile to take all of that kind from one stall. The rest move to the center. You can pick from the center instead. The first player to do so loses 1 point and starts the next round.</p>
    <h3>2. Plant a row</h3>
    <p>Pick a highlighted spot. Rows need 1, 2, 3 or 4 matching tiles to bloom. Fill one spot per row at a time. A tile type can appear only once in a row. Extras and discarded tiles cost 1 point each.</p>
    <h3>3. Count your blooms</h3>
    <p>When the market empties, filled spots bloom from top to bottom. Partial rows carry over. A lone bloom scores 1. Otherwise, score the length of each connected run through it, across and down. A crossing counts both runs. Losses apply next, down to zero.</p>
    <h3>4. Finish with squares</h3>
    <p>After round five, each full 2 × 2 square earns 4 extra points. Overlapping squares count. Tied players share the win.</p>
    <p>Use Party mode for 5 or 6 players. Reconnect in the same browser with your room code.</p>
    ${button('Got it','closeModal()','check','jade wide')}</div>`,'rules')
}

function roundScores(round=g.history?.length){
  if(!hasNursery(g))return legacyScores()
  const entries=g.history[round-1]
  if(!entries)return
  const last=g.history.length
  const rows=entries.map((entry,i)=>{
    const {before,earned,penalty,bonus,points}=entry
    const end=entry.rows!==undefined?`
      <div class="bonus-grid">
        <span>Rows <b>${entry.rows} × ${ROW_POINTS}</b></span>
        <span>Columns <b>${entry.columns} × ${COLUMN_POINTS}</b></span>
        <span>Sets <b>${entry.sets} × ${SET_POINTS}</b></span>
        <strong>+${bonus}</strong>
      </div>`:entry.suns!==undefined?`<div class="bonus-line">${entry.suns} sunlit × ${SUN_POINTS} &nbsp; · &nbsp; ${entry.squares} squares × ${SQUARE_POINTS} <b>+${bonus}</b></div>`:''
    return `<div class="score-entry">
      <div class="player-name">${badge(i)}<strong>${nameOf(i)}</strong><span class="score">${icon('star')}${points}</span></div>
      <div class="sum"><span>Start ${before}</span><span>Blooms +${earned}</span><span>Waste −${penalty}</span></div>
      ${end}</div>`
  }).join('')
  show(`Round ${round}`,`<div class="score-book">${rows}</div>
    ${g.replays?.[round-1]?button('Replay round '+round,`startTally(${round})`,'play','jade wide replay-button'):''}
    <div class="book-controls">
    ${button('Previous',`roundScores(${round-1})`,'','light',round===1)}
    <span>${round} / ${last}</span>
    ${button('Next',`roundScores(${round+1})`,'','light',round===last)}
    </div>`,'score-dialog')
}
function rules(){
  if(g?.round && !hasNursery(g))return legacyRules()
  show('How to play',`<div class="instructions">
    ${tileKey()}
    ${sunRules()?`<p><b>This game started on v4.</b> Finish the round when someone reaches ${SUN_GOAL} blooms. Rematches use the new rules.</p>`:
    '<p><b>Grow the highest-scoring garden.</b> The game ends after the round in which someone fills a horizontal row of five in their garden. Everyone scores the entire round. Completing a nursery row places one tile on the wall.</p>'}
    <h3>Join the table</h3>
    <p>Host on a shared screen. Players scan the QR or enter the code on separate devices. The host can tap Play here to join, then tap a name to choose who starts. To use the traditional starting order, choose the player who most recently visited Portugal. Play passes in seat order. Standard rooms seat 2–4 players. Petal Market’s optional Party variant seats up to six. Rejoin in the same browser.</p>
    <p>Look for the gold <b>Your turn!</b> banner on your phone. Keep the game open to hear a brief chime when your turn starts. The speaker button mutes all game sounds. On supported phones, use the vibration button to switch the two short pulses on or off.</p>
    <h3>Turn times</h3>
    <p>The stopwatch counts up until you plant or discard. The TV shows each player’s last and average time across completed turns. Tap the stopwatch for the full history. There’s no time limit, and scoring between rounds doesn’t count.</p>
    <h3>Pick a tile</h3>
    <p>Take all of one kind from a stall. The other tiles move to the center. Use the dropdown on your selection to switch tiles before planting. Tap an unfinished triangle row to find matching groups. You can also take a kind from the center. The first person to take tiles from the center claims the tile marked “1” and starts the next round. It fills the first open floor space before any extra tiles. If the floor is full, it sits beside the line at no extra cost. The token returns to the center each round.</p>
    <h3>Fill the nursery</h3>
    <p>Choose one highlighted row. A row holds 1 to 5 matching tiles and places one tile in the matching garden spot. A filled spot blocks that kind in its row. Unfinished rows keep their tiles.</p>
    <h3>Watch the cost</h3>
    <p>Overflow, discards and the first player token fill the floor line from left to right. Each space costs <b>${wasteCosts(g?.rules).join(', ')}</b> points, in order. Further waste is free. You can discard an entire pick. The floor clears each round.</p>
    <h3>Score blooms</h3>
    <p>When the market empties, full rows bloom from top to bottom. A lone bloom earns 1 point. Otherwise score each connected horizontal and vertical run through it, including the new bloom in each. Two runs of three earn 6. Then subtract waste, down to zero.</p>
    <p>Watch each complete row move to the wall. Green highlights show the horizontal run and blue highlights show the vertical run. Open Scores to replay a round. On the TV, choose All gardens or select a player to enlarge their triangle.</p>
    <p>Each new round draws from the same bag. When it runs out, mix in the discards and spare nursery tiles from completed rows.</p>
    <h3>Final harvest</h3>
    ${sunRules()?`<p>Earn ${SUN_POINTS} for every bloom on a gold ✦ plot and ${SQUARE_POINTS} for every full 2 × 2 square. Overlaps count. Ties go to the player with more sunlit blooms. A further tie shares the win.</p>`:
    `<p>After subtracting waste, add <b>${ROW_POINTS} points</b> for each full horizontal row, <b>${COLUMN_POINTS}</b> for each full vertical column and <b>${SET_POINTS}</b> for each complete set of five tiles of one kind. Only tiles in your garden count.</p>
    <p>Highest score wins. Tied players compare complete horizontal rows. If still tied, they share the win.</p>`}
    ${button('Got it','closeModal()','check','jade wide')}</div>`,'rules')
}

function tokenJourney(prev,next) {
  if(!prev?.round || prev.done || next.done || prev.code!==next.code || !hasNursery(next))return
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
  const origin=main.querySelector?.('.first-token')?.getBoundingClientRect()
  if(!origin?.width)return
  const claimed=prev.first===null && next.first!==null
  const returned=prev.first!==null && next.first===null
  if(claimed || returned)return {origin}
  // If the last draft also claims the token, the server deals the next
  // round immediately. Briefly visit the old floor before returning.
  if(prev.first===null && next.round===prev.round+1 && next.rev===prev.rev+1 && prev.center.length){
    const slot=prev.players[prev.turn].waste
    const stop=main.querySelector(`[data-floor="${prev.turn}"] [data-slot="${slot}"]`)?.getBoundingClientRect()
    if(stop?.width)return {origin,stop}
  }
}
function moveToken(journey) {
  if(!journey)return
  const token=main.querySelector('.first-token')
  if(!token?.animate)return
  const end=token.getBoundingClientRect()
  if(!end.width)return
  const at=rect=>{
    const x=rect.x+rect.width/2-end.x-end.width/2
    const y=rect.y+rect.height/2-end.y-end.height/2
    return `translate(${x}px,${y}px) scale(${rect.width/end.width})`
  }
  const {origin,stop}=journey
  const frames=[{transform:at(origin),offset:0,easing:'cubic-bezier(.4,0,.2,1)'}]
  if(stop)frames.push({transform:at(stop),offset:.35},{transform:at(stop),offset:.63,easing:'ease-in-out'})
  frames.push({transform:'scale(1.12)',offset:.91},{transform:'none',offset:1})
  token.animate(frames,{duration:stop?1100:530})
}
function receive(x,action){
  const prev=g
  if(prev&&prev.code===x.code&&x.rev<prev.rev)return
  if(action==='read'&&!prev&&!x.host&&x.me<0&&!x.round)return
  if(action==='read'&&prev&&x.rev===prev.rev&&x.me===prev.me&&x.code===prev.code){
    syncStopwatch(x,true)
    signalTurn()
    return
  }
  if(action==='leave'&&!x.host){
    delete localStorage.petalRoom
    home()
    return
  }
  const refreshTimes=modal.open && dialogPage==='times' && action==='read' && !x.revealMs && prev?.round===x.round && !x.done
  const refreshGarden=modal.open && dialogPage==='other' && action==='read' && prev?.round===x.round && !x.done
  const journey=(!tally && !x.revealMs)?tokenJourney(prev,x):null
  stopTally()
  if(action!=='read'||x.round!==prev?.round||x.done!==prev?.done||x.revealMs)closeModal()
  if(x.logoId && x.logoId===prev?.logoId && !x.logoSet)x.logoSet=prev.logoSet
  createArt(x.logoSet||classicLogos)
  g=x;code=g.code;sel=null
  syncStopwatch(g)
  if(g.done && localStorage.petalRoom===g.code)delete localStorage.petalRoom
  else if(!g.done && (g.host||g.me>=0))localStorage.petalRoom=g.code
  if(location.hash!=='#'+code)history.replaceState(null,'','/#'+code)
  if(g.revealMs>0 && g.replays?.at(-1)){
    startTally(g.history.length,g.revealMs)
    return
  }
  if(!g.round){
    lobby()
    if(prev&&g.players.length>prev.players.length)pop(680)
  }else if(g.done)finish()
  else{
    playScreen()
    if(prev?.round&&prev.round<g.round)notify('Round '+prev.round+' scored'+(g.me>=0?' · '+signed(g.players[g.me].delta)+' points':''))
    if(action==='move')window.scrollTo(0,0)
    moveToken(journey)
    if(refreshGarden)inspect(inspectedSeat)
    if(refreshTimes)showTimes()
    signalTurn()
  }
  const claim=prev?.round===g.round && prev.first===null && g.first!=null ? g.players[g.first].name+' took the first player token. ' : ''
  $('announcer').textContent=claim+(!g.round?g.players.length+' players joined':g.done?'Final results':isMine()?'Your turn':g.players[g.turn].name+' is playing')
}
async function send(type,args={}){
  if(practice){
    if(type==='move' && isMine())practiceMove(args)
    else if(type==='start' && g.done)startPractice('fresh',g.players.length)
    return
  }
  const read=type==='read'
  if(sending||(read&&reading))return
  if(read)reading=true
  else{sending=true;document.body.classList.add('pending')}
  const room=code, rev=g?.rev
  try{
    const res=await fetch('/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client:GARDEN_VERSION,type,id,code:room,rev,logoId:g?.logoId,...args}),signal:AbortSignal.timeout(8500)})
    const x=await res.json()
    if(room!==code || practice)return
    if(x.error){
      if(x.error.includes('expired')){
        if(localStorage.petalRoom===room)delete localStorage.petalRoom
        if(g)home()
      }
      notify(x.error)
      return
    }
    if(type==='join')localStorage.petalName=args.name
    if(failures>=2)notify('Reconnected')
    failures=0
    receive(x,type)
  }catch(e){
    failures++
    if(!read||!g||failures===2)notify(g?'Lost connection. Reconnecting…':'Could not connect. Try again.')
    console.error(e)
  }finally{
    if(read)reading=false
    else{sending=false;document.body.classList.remove('pending')}
  }
}
function poll(){if(g&&!practice&&!document.hidden)send('read')}
createArt(defaultLogos)
modal.addEventListener?.('close',()=>{
  if(!practice&&!g&&!modal.open&&['#practice','#logos'].includes(location.hash.toLowerCase()))history.replaceState(null,'','/')
})
document.addEventListener('fullscreenchange',toolbar)
document.addEventListener('visibilitychange',poll)
document.addEventListener('click',e=>{
  if(e.target.closest('button'))pop(410)
  if(!e.target.closest('.flower-picker')) {
    const picker=main.querySelector?.('.flower-picker[open]')
    if(picker)picker.open=false
  }
  if(e.target===modal&&e.clientX!==0){
    const r=modal.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()
  }
})
window.addEventListener('online',poll)
window.addEventListener('hashchange',()=>location.reload())
if(code==='LOGOS'){home();openLogos('home')}
else if(code==='PRACTICE'){home();openPractice()}
else if(code) returnTo(code)
else home()
setInterval(poll,1500)
setInterval(tickStopwatch,250)
