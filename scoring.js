// Every screen follows the same sequence. Replaying it never submits a move.
let tally=null, tallyTimer
function stopTally(){
  clearTimeout(tallyTimer)
  tally=null
}
function startTally(round,remaining=null){
  const record=g.replays?.[round-1]
  if(!record)return
  closeModal()
  stopTally()
  const duration=scoringDuration(record)
  const automatic=remaining!==null
  tally={round,record,automatic,steps:scoringSteps(record),duration,
    start:Date.now()-(automatic?Math.max(0,duration-remaining):0),
    seat:Math.max(0,g.me),index:0,paused:false}
  tickTally()
}
function finishTally(){
  if(!tally)return
  const {automatic,round}=tally
  stopTally()
  if(practice && automatic){
    practice.game.turnStartedAt=Date.now()
    renderPractice()
    return
  }
  if(g.done)finish()
  else{
    playScreen()
    signalTurn()
  }
  if(!automatic)roundScores(round)
  $('announcer').textContent=g.done?'Final results':isMine()?'Your turn':g.players[g.turn].name+' is playing'
}
function tickTally(){
  if(!tally)return
  clearTimeout(tallyTimer)
  const elapsed=(tally.paused||Date.now())-tally.start
  let offset=0
  for(const [index,step] of tally.steps.entries()){
    if(elapsed<offset+step.ms){
      tally.index=index
      paintTally(Math.max(0,elapsed-offset))
      if(!tally.paused)tallyTimer=setTimeout(tickTally,offset+step.ms-elapsed+1)
      return
    }
    offset+=step.ms
  }
  finishTally()
}
function selectTallySeat(seat){
  if(!tally)return
  tally.seat=seat
  tickTally()
}
function pauseTally(){
  if(!tally || (tally.automatic && !practice))return
  if(tally.paused)tally.start+=Date.now()-tally.paused
  tally.paused=tally.paused?0:Date.now()
  tickTally()
}
function tallyFrame(seat,step){
  const source=tally.record.boards[seat]
  const summary=g.history[tally.round-1][seat]
  const board={...source,w:source.w.slice(),rows:source.rows.slice()}
  const {kind,row}=step
  const move=source.moves.find(m=>m.row===row)
  let points=summary.before
  const finishedRows=['floor','bonus','total'].includes(kind)
  for(const e of source.moves){
    if(finishedRows || e.row<row || (e.row===row&&kind==='land')){
      board.w[e.i]=source.rows[e.row].c
      board.rows[e.row]=null
      points+=e.points
    }
  }
  if(finishedRows)points-=summary.penalty
  if(kind==='bonus'||kind==='total')points+=summary.bonus
  return {source,summary,board,points,move}
}
function tallyMessage(frame,step){
  const {source,summary,move,points}=frame
  const line=source.rows[step.row]
  const {before,earned,penalty,bonus}=summary
  switch(step.kind){
    case 'intro': {
      const n=source.moves.length
      return n?`${n} completed row${n===1?'':'s'}`:'No completed rows'
    }
    case 'floor':
      return `${source.loss>penalty?'Floor · capped at zero':'Floor penalty'} <b class="deduct">${costLabel(penalty)}</b>`
    case 'bonus': {
      const detail=summary.suns===undefined?
        `${summary.rows} × 2 rows · ${summary.columns} × 7 cols · ${summary.sets} × 10 sets`:
        `${summary.suns} sunlit · ${summary.squares} squares`
      return `<small>${detail}</small> <b>+${bonus}</b>`
    }
    case 'total':
      return `${before} + ${earned} − ${penalty}${bonus?' + '+bonus:''} = ${points} <b class="${points<before?'deduct':''}">${signed(points-before)}</b>`
  }
  if(!move)return line?`${line.n}/${step.row+1} filled · kept`:'Empty row'
  if(step.kind==='lift')return `Moving ${flowerNames[line.c].toLowerCase()} to the wall`
  const parts=[]
  if(move.across.length)parts.push(`<span class="across-text">${move.across.length} across</span>`)
  if(move.down.length)parts.push(`<span class="down-text">${move.down.length} down</span>`)
  return `${parts.join(' + ')||'Single tile'} <b>+${move.points}</b>`
}
function tallyCard(i,frame,step){
  const {board}=frame
  const floor=step.kind==='floor'
  return `<article class="paper tally-card" data-seat="${i}">
    ${playerName(i,frame.points)}
    ${beds(board,false,true)}
    <div class="earned-line">${tallyMessage(frame,step)}</div>
    <div class="tally-base">${floor?wasteTrack(i,'table',board,tally.record):'<span>Triangle</span><span>Wall</span>'}</div>
  </article>`
}
function highlightPlacement(card,frame,step,elapsed){
  const e=frame.move
  if(!e)return
  const cell=i=>card.querySelector(`[data-plot="${i}"]`)
  const target=cell(e.i)
  if(step.kind==='land'){
    for(const i of e.across)cell(i).classList.add('linked-across')
    for(const i of e.down)cell(i).classList.add('linked-down')
    target.classList.add('landed')
    return
  }
  const row=card.querySelector(`[data-row="${step.row}"]`)
  row.classList.add('moving-row')
  target.classList.add('receiving')
  const tiles=row.querySelectorAll('.pots .tile')
  const tile=tiles[tiles.length-1]
  if(!tile?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
  const a=tile.getBoundingClientRect(),b=target.getBoundingClientRect()
  if(!a.width || !b.width)return
  const dx=b.x-a.x+(b.width-a.width)/2, dy=b.y-a.y+(b.height-a.height)/2
  const size=b.width/a.width
  const duration=step.ms-40
  const timing={duration,delay:-Math.min(elapsed,duration),fill:'both',easing:'ease-in-out'}
  tile.animate([
    {transform:'translate(0,0)'},
    {transform:`translate(${dx*.45}px,${dy*.45-a.height*.52}px) scale(${size*1.16}) rotate(-8deg)`,offset:.45},
    {transform:`translate(${dx}px,${dy}px) scale(${size})`}
  ],timing)
  for(const extra of Array.from(tiles).slice(0,-1)){
    extra.animate([{opacity:1},{opacity:1,offset:.45},{opacity:0,transform:'scale(.55)'}],timing)
  }
}
function paintTally(elapsed){
  const {round,steps,index,record,seat,automatic,paused}=tally
  const step=steps[index]
  const title=({intro:'Scoring',floor:'Floor penalties',bonus:'Final bonuses',total:'Round totals'})[step.kind]||`Row ${step.row+1}`
  const frames=record.boards.map((_,i)=>tallyFrame(i,step))
  const single=g.me>=0
  const tabs=single?`<div class="standings">${frames.map((f,i)=>`<button class="rank ${i===seat?'active':''}" aria-pressed="${i===seat}" aria-label="Watch ${nameOf(i)} score" onclick="selectTallySeat(${i})">${badge(i)}<span>${nameOf(i)}</span><b>${f.points}</b></button>`).join('')}</div>`:''
  const cards=frames.map((frame,i)=>single&&seat!==i?'':tallyCard(i,frame,step)).join('')
  const next=record.final?'Final results':`Round ${round+1}`
  const controls=automatic&&!practice?`<span class="next-label">${next} →</span>`:
    `<div class="replay-controls">${button(paused?'Resume':'Pause','pauseTally()','','light')}${button(automatic?'Skip':'Close','finishTally()','','light')}</div>`
  const offset=steps.slice(0,index).reduce((sum,s)=>sum+s.ms,0)
  const progress=(offset+elapsed)/tally.duration
  scene('tally',`<section class="tally ${single?'single':''}" data-count="${frames.length}" data-phase="${step.kind}">
    <div class="tally-head"><span>Round ${round}</span><h1>${title}</h1>${controls}</div>
    <div class="tally-progress"><i style="width:${progress*100}%;--remaining:${Math.max(0,tally.duration-offset-elapsed)}ms"></i></div>
    ${tabs}<div class="tally-grid">${cards}</div>
  </section>`)
  const progressBar=main.querySelector?.('.tally-progress i')
  if(progressBar && !paused){
    progressBar.getBoundingClientRect()
    progressBar.style.width='100%'
  }
  for(const card of main.querySelectorAll?.('.tally-card')||[]){
    highlightPlacement(card,frames[+card.dataset.seat],step,elapsed)
  }
  if(paused)for(const anim of main.getAnimations?.({subtree:true})||[])anim.pause()
  $('announcer').textContent=`Round ${round}, ${title}. `+frames.map((frame,i)=>`${g.players[i].name} ${frame.points} points`).join('. ')
}
