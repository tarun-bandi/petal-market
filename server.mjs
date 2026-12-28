import {GARDEN_VERSION, SUN_VERSION, scoringDuration, LOGO_BODY_LIMIT, cleanLogoSet} from './garden.mjs'
import {play,check,view} from './engine.mjs'
import html, {assets} from './page.mjs'

function publicPage(req) {
  const path = new URL(req.url).pathname
  if (Object.hasOwn(assets, path)) {
    const bytes = Uint8Array.from(atob(assets[path]), c => c.charCodeAt(0))
    return new Response(bytes, {headers:{
      'Content-Type': path.endsWith('.woff2') ? 'font/woff2' : 'image/webp',
      'Cache-Control': 'public, max-age=86400'
    }})
  }
  return new Response(html, {headers:{
    'Content-Type':'text/html;charset=utf-8', 'Referrer-Policy':'no-referrer',
    'Cache-Control':'no-cache'
  }})
}

export default {async fetch(req, {DB}){
  if (req.method === 'GET' || req.method === 'HEAD') return publicPage(req)
  const reply = (v,status=200) => Response.json(v,{status,headers:{'cache-control':'no-store'}})
  const now = Date.now()
  const sql = (q,...args) => DB.prepare(q).bind(...args)
  try {
    check(req.method==='POST' && req.headers.get('content-type')?.split(';')[0]==='application/json')
    const body = await req.text()
    check(body.length <= LOGO_BODY_LIMIT,'Logo set is too large.')
    const a = JSON.parse(body)
    check(body.length<=2048 || a?.type==='create' || a?.type==='logos')
    check(typeof a?.id === 'string' && /^[a-f0-9-]{36}$/.test(a.id))
    const roomReply=g=>{
      const state=view(g,a.id)
      // Phones keep one copy per revision instead of downloading every
      // image on every poll. A refresh always requests a complete set.
      if(g.logoId && a.logoId===g.logoId)delete state.logoSet
      return reply(state)
    }
    function setLogos(g){
      check(g.host===a.id&&(!g.round||g.done),'Only the host can change logos between games.')
      const set=cleanLogoSet(a.logoSet)
      check(set,'Check the logo images and names.')
      g.logoSet=set
      g.logoId=crypto.randomUUID()
    }
    if (a.type === 'create') {
      await sql('DELETE FROM rooms WHERE expires<?', now).run()
      for (let j=0;j<6;j++){
        const code=Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('')
        const g={code,host:a.id,players:[],round:0,rev:0,large:!!a.large}
        if(a.logoSet!==undefined)setLogos(g)
        const insert=await sql('INSERT OR IGNORE INTO rooms VALUES(?,?,?,?)',code,JSON.stringify(g),0,now+86400000).run()
        if (insert.meta.changes) return roomReply(g)
      }
      throw Error('Please try again')
    }
    check(typeof a.code==='string' && /^[A-Z2-9]{5}$/.test(a.code),'Enter a five-character code')
    // Concurrent joins re-read the latest roster. A stale move must never apply to a newer board.
    for (let k=0;k<8;k++){
      const row=await sql('SELECT data FROM rooms WHERE code=? AND expires>?',a.code,now).first()
      check(row,'Room missing or expired')
      const g=JSON.parse(row.data)
      // Active rooms keep their scoring version until the host starts a rematch.
      if (g.rules === GARDEN_VERSION || a.type === 'start' || a.type === 'starter') {
        check(a.client === GARDEN_VERSION, 'Refresh this page for the updated garden rules.')
      } else if (g.rules === SUN_VERSION) {
        check([SUN_VERSION,GARDEN_VERSION].includes(a.client), 'Refresh this page for the garden rules.')
      }
      // A pre-stopwatch room can have a known start after a scoring break.
      if (g.revealUntil && !g.done) g.turnStartedAt ??= g.revealUntil
      if (a.type==='read') return roomReply(g)
      check(a.type==='join'||g.rev===a.rev,'Board changed. Try again.')
      // Score once in the same write as the last draft. Hold every seat,
      // including the host's rematch button, until the shared playback ends.
      check(!g.revealUntil || g.revealUntil<=Date.now(), 'Scoring this round. Please wait.')
      delete g.revealUntil
      const previousRounds=g.history?.length??0
      const seat=g.turn, round=g.round
      if(a.type==='logos')setLogos(g)
      else play(g,a)
      // Only a legal draft ends a turn. The timing is committed atomically
      // with the move, using server receipt time, never a device timestamp.
      if (a.type==='move' && g.turnStartedAt!=null) {
        g.turnTimes ??= []
        g.turnTimes.push({seat,round,ms:Math.max(0,now-g.turnStartedAt)})
      }
      if (g.history?.length>previousRounds && g.replays?.at(-1)) {
        g.revealUntil=Date.now()+scoringDuration(g.replays.at(-1))
      }
      if (g.done) delete g.turnStartedAt
      else if (a.type==='start'||a.type==='move') g.turnStartedAt=g.revealUntil ?? Date.now()
      g.rev++
      const result=await sql('UPDATE rooms SET data=?,rev=? WHERE code=? AND rev=?',JSON.stringify(g),g.rev,g.code,g.rev-1).run()
      if (result.meta.changes) return roomReply(g)
    }
    throw Error('Please try again')
  } catch(e) {
    return reply({error:e.name==='RuleError'?e.message:'Room unavailable. Please try again.'},400)
  }
}}
