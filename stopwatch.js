// Translate the server's elapsed time to a local reference. No clock
// synchronization between devices is required, even after a reload.
let turnStart = null
function syncStopwatch(state, sameTurn=false) {
  const start = state.turnElapsedMs==null ? null :
    Date.now() + (state.revealMs||0) - state.turnElapsedMs
  // Prefer a faster response over a slower poll. Correct larger changes
  // (including a device clock correction) on the next read.
  if (sameTurn && start!=null && turnStart!=null && Math.abs(start-turnStart)<1000) {
    turnStart = Math.min(start,turnStart)
  } else turnStart = start
}
function timeText(ms) {
  if(ms==null)return '—'
  const seconds=Math.floor(Math.max(0,ms)/1000)
  const two=n=>String(n).padStart(2,'0')
  const minutes=Math.floor(seconds/60)
  return (minutes>=60?Math.floor(minutes/60)+':'+two(minutes%60):minutes)+':'+two(seconds%60)
}
function runningTime() {
  return turnStart==null?'–:––':timeText(Date.now()-turnStart)
}
function liveTime() {
  return '<span role="timer" aria-live="off" data-stopwatch>'+runningTime()+'</span>'
}
// Update only the digits. A ticking clock must never replace the board,
// close a flower menu, steal focus, or interrupt a tap.
function tickStopwatch() {
  if(document.hidden || document.body.dataset.scene!=='play' || turnStart==null)return
  const value=runningTime()
  for(const digit of document.querySelectorAll('[data-stopwatch]')){
    if(digit.textContent!==value)digit.textContent=value
  }
}
function stopwatchButton() {
  return `<button class="stopwatch" title="Turn times" aria-label="Turn times" aria-haspopup="dialog" onclick="showTimes()">${icon('stopwatch')}${liveTime()}</button>`
}
function turnStats(seat) {
  const turns=(g.turnTimes||[]).filter(t=>t.seat===seat)
  if(!turns.length)return {}
  const total=turns.reduce((sum,t)=>sum+t.ms,0)
  return {last:turns.at(-1).ms,average:total/turns.length,total}
}
function turnSummary(seat) {
  const {last,average}=turnStats(seat)
  if(g.me>=0 && last==null)return ''
  const avg=g.me<0?`<b class="turn-average" title="Average turn time">Avg ${timeText(average)}</b>`:''
  return `<span class="last-turn"><span title="Last turn">${icon('stopwatch')}Last ${timeText(last)}</span>${avg}</span>`
}
function showTimes() {
  const times=g.turnTimes||[]
  const scroll=dialogPage==='times'?modal.scrollTop:0
  const active=g.done?'':`<div class="timing-now">${badge(g.turn)}<strong>${nameOf(g.turn)}’s turn</strong>${icon('stopwatch')}${liveTime()}</div>`
  const totals=g.players.map((_,seat)=>{
    const {last,average,total}=turnStats(seat)
    return `<tr class="${!g.done && seat===g.turn?'timing-active':''}">
      <th scope="row"><div>${badge(seat)}<span>${nameOf(seat)}</span></div></th>
      <td>${timeText(last)}</td>
      <td>${timeText(average)}</td>
      <td>${timeText(total)}</td></tr>`
  }).join('')
  const rows=times.slice().reverse().map(t=>`<li><small>Round ${t.round}</small>${badge(t.seat)}<span>${nameOf(t.seat)}</span><b>${timeText(t.ms)}</b></li>`).join('')
  const note=!g.done && turnStart==null?'Timing starts with the next turn.':'Times include completed turns only. Scoring breaks are excluded.'
  dialogPage='times'
  show('Turn times',`${active}
    <table class="time-stats" aria-label="Completed turns"><thead><tr><th scope="col">Player</th><th scope="col">Last</th><th scope="col">Avg</th><th scope="col">Total</th></tr></thead>
    <tbody>${totals}</tbody></table>
    <p class="time-note">${note}</p>
    ${rows?`<h3>Turn history</h3><ol class="time-history" reversed>${rows}</ol>`:''}`,'times-dialog')
  modal.scrollTop=scroll
}
