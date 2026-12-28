// Each design fills the same square and keeps its own silhouette at phone sizes.
function motif(ink,shapes){
  return '<g stroke="'+ink+'" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">'+shapes+'</g>'
}
const glint='<path fill="#fffce3" stroke="none" d="M20 6Q22 17 32 19Q22 21 20 32Q18 21 8 19Q18 17 20 6"/>'
const dots=(points,r,fill)=>points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>').join('')
const logoArt={
  flowers,
  fruit:[
    motif('#962438','<path fill="#ff384a" d="M48 24C4 11 4 59 39 89Q50 99 63 86C103 45 85 10 48 24Z"/><path fill="#39bd61" stroke="#12623b" d="M44 19Q38 11 40 5L50 4L53 16Q65 7 81 12L65 22L79 34Q60 35 53 28L46 43L39 28Q28 36 19 33L33 22L23 12Q35 10 44 19Z"/><path fill="none" stroke="#ffb09e" stroke-width="6" d="M23 54Q20 45 25 41"/>')+
    dots([[36,46],[59,43],[73,47],[29,61],[48,58],[66,61],[43,73],[57,74]],3,'#ffec85'),
    motif('#a15b1a','<path fill="#32b45b" stroke="#12623b" d="M68 28Q39 26 31 6Q58 1 68 28Z"/><path fill="#ffcd16" d="M17 71C6 44 36 13 65 22Q86 7 84 30C103 61 67 93 36 85Q13 99 17 71Z"/><path fill="none" stroke="#fff59b" stroke-width="9" d="M26 57Q29 38 50 33"/><path fill="none" stroke="#e79712" d="M61 71L65 68M71 60L72 58"/>'),
    motif('#512276','<path fill="none" stroke="#724128" stroke-width="6" d="M52 30Q46 8 67 5"/><path fill="#37c975" stroke="#186347" d="M49 26Q42 0 14 10Q21 34 49 26Z"/>'+
      [[51,82],[36,65],[65,65],[22,44],[78,44],[52,48],[36,30],[64,30]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="13" fill="#904ae9"/><circle cx="'+(x-4)+'" cy="'+(y-4)+'" r="4" stroke="none" fill="#e9bcff"/>').join('')),
    motif('#206334','<path stroke="#784022" stroke-width="7" d="M48 28Q45 12 53 5"/><path fill="#1ca856" d="M51 20Q63 0 82 7Q70 28 51 20Z"/><path fill="#9ada35" d="M46 19C26 20 36 34 22 47C-3 75 28 98 52 92C81 95 97 66 72 43C60 32 69 18 46 19Z"/><path stroke="#ebff9a" stroke-width="7" fill="none" d="M27 69Q24 60 34 51"/>')+dots([[62,70],[72,62],[64,59]],2.7,'#52942b'),
    motif('#623c2a','<g transform="rotate(-23 50 50)"><path fill="#ad6340" d="M7 42C9 104 89 103 94 42Z"/><ellipse cx="50" cy="41" rx="43" ry="25" fill="white"/><ellipse cx="50" cy="41" rx="27" ry="13" fill="#bddce4" stroke="#6e9aa9"/><path stroke="#622e24" fill="none" d="M26 66L33 74M53 70L54 77M75 66L70 72"/></g>')
  ],
  space:[
    motif('#803042','<path fill="#ff4032" d="M45 41Q19 34 8 64L32 61L41 69L37 92Q68 84 59 54Z"/><path fill="#ffbc22" d="M24 63Q9 72 7 94Q31 90 38 77Z"/><path fill="#fff8e0" d="M24 55Q44 9 92 8Q94 52 45 76Z"/><path fill="#ff4032" d="M60 15Q76 8 92 8Q92 28 85 40Z"/><circle cx="56" cy="44" r="12" fill="#36d7ed" stroke="#1f4b65"/><path stroke="#fff" d="M51 43L55 40"/>'),
    motif('#ad510d',radial(10,'<path d="M42 24L50 3L58 24Z" fill="#ff9522"/>')+'<circle cx="50" cy="50" r="30" fill="#ffcd22"/><path d="M31 43Q35 31 48 30" stroke="#fff89a" stroke-width="7" fill="none"/>'),
    motif('#472678','<g transform="rotate(-27 50 50)"><circle cx="50" cy="50" r="34" fill="#945dff"/><path fill="none" stroke="#e9afff" stroke-width="7" d="M25 36H59M50 70H71"/><path fill="#ffcb44" d="M17 39C-42 72 139 71 83 39L84 50C107 60-5 60 16 50Z"/></g>')+glint,
    motif('#12564b','<path fill="#64de81" d="M50 94C-3 66-3 9 50 8C103 9 103 66 50 94Z"/><path fill="#143c45" d="M22 40Q40 41 44 63Q26 63 22 40ZM78 40Q60 41 56 63Q74 63 78 40Z"/><path d="M44 75Q50 78 56 75" fill="none"/><path stroke="#dbff98" stroke-width="6" d="M28 29Q33 20 45 19"/>'),
    motif('#475575','<path fill="#fffdeb" d="M59 7C-2 3-8 88 50 93Q85 93 94 56C58 75 33 35 59 7Z"/><path fill="#ffd344" d="M74 9L80 23L95 25L83 35L86 50L73 42L60 49L63 34L52 24L68 22Z"/>')+dots([[27,40],[36,69],[56,79]],5,'#b7c3db')
  ],
  seaside:[
    motif('#92273b','<path stroke-width="6" fill="none" d="M23 45L33 58L13 64L8 72M31 70L18 78L17 86M77 45L67 58L87 64L92 72M69 70L82 78L83 86"/><path fill="#ff513f" d="M23 48Q-4 41 10 12L19 26L30 17Q41 37 23 48ZM77 48Q104 41 90 12L81 26L70 17Q59 37 77 48Z"/><ellipse cx="50" cy="61" rx="31" ry="23" fill="#ff5940"/>'+dots([[39,36],[61,36]],9,'#fff')+'<path fill="none" d="M43 64Q50 70 57 64"/>')+dots([[40,36],[60,36]],4,'#262c40'),
    motif('#ad5218','<path fill="#ffa023" d="M40 33Q50 -23 60 33Q123 28 67 55Q94 114 50 69Q6 114 33 55Q-23 28 40 33Z"/>')+dots([[50,26],[50,40],[32,45],[68,45],[50,53],[39,65],[61,65]],3.5,'#fff79a'),
    motif('#502480','<path fill="none" stroke-width="8" d="M27 49C10 72 39 66 22 84M43 56C29 72 54 74 40 93M58 55C41 70 72 79 57 90M73 49C59 65 86 71 75 82"/><path fill="#b272ff" d="M11 49C12 -7 87 -7 89 49Q90 66 69 57Q58 70 50 58Q41 70 30 57Q10 66 11 49Z"/><path fill="none" stroke-width="7" stroke="#f3ceff" d="M24 33Q30 20 43 20"/>')+dots([[36,43],[64,43]],4,'#2d175a'),
    motif('#16593e','<path fill="#9eee62" d="M39 28C21 -6 79 -6 61 28L70 37Q95 24 94 57Q81 57 71 50L68 72Q94 94 70 94L55 79H45L30 94Q6 94 32 72L29 50Q19 57 6 57Q5 24 30 37Z"/><ellipse cx="50" cy="55" rx="28" ry="32" fill="#25b66c"/><path fill="#9ad348" d="M50 37L66 49L60 67H40L34 49Z"/><path d="M50 37V24M34 49L25 43M66 49L75 43M40 67L33 80M60 67L67 80"/>')+dots([[44,14],[56,14]],3,'#083535'),
    motif('#566488','<path fill="#fff7f2" d="M36 78Q-10 47 14 36Q10 17 30 20Q37 7 50 14Q63 7 70 20Q90 17 86 36Q110 47 64 78L68 90H32Z"/><path fill="none" stroke="#95a8cb" d="M25 38L39 67M50 26V67M75 38L61 67M34 74H66"/>')
  ]
}
function logoShape(set,i){
  const slot=set.key==='custom'&&set.slots[i]
  if(slot)return '<image x="2" y="2" width="96" height="96" style="clip-path:inset(0 round 16%)" href="'+slot.src+'"/>'
  if(i===5 && set.key!=='flowers')return motif('#16465c','<path fill="#e6fcff" d="M50 4L88 27V73L50 96L12 73V27Z"/><path stroke-width="12" d="M50 27V73M27 50H73"/>')
  return (logoArt[set.key]||flowers)[i]
}

// Logo set picker
const logoTitles={flowers:'Flowers',fruit:'Fruit',space:'Space',seaside:'Seaside',custom:'My logos'}
const classicLogos={key:'flowers'}
let activeLogos,logoDraft
let savedCustom=null,defaultLogos=classicLogos
try{
  const {key,custom}=JSON.parse(localStorage.petalLogos||'{}')
  if(custom?.key==='custom')savedCustom=cleanLogoSet(custom)
  defaultLogos=(key==='custom'?savedCustom:cleanLogoSet({key}))||classicLogos
}catch{ /* Leave damaged browser preferences behind. */ }

function logoNames(set){
  return set.key==='custom'?set.slots.map((slot,i)=>slot?.name||LOGO_SETS.flowers[i]):LOGO_SETS[set.key]
}
function tileWord(){
  return activeLogos.key==='flowers'?'flower':'tile'
}
function lastMessage(){
  if(g.lastPick){
    const {name,c,n}=g.lastPick
    const label=activeLogos.slots?.[c]?flowerNames[c]:flowerNames[c].toLowerCase()
    return name+' took '+n+' '+label+(n===1?' tile':' tiles')
  }
  if(practice?.scenario && g.rev===0)return scenarioHelp(practice.scenario)
  return g.last||'Pick all matching '+tileWord()+'s from one stall.'
}
function logoSample(set,i){
  return '<span class="tile f'+i+'"><svg viewBox="-4 -4 108 108" aria-hidden="true">'+logoShape(set,i)+'</svg></span>'
}
function logoStrip(set){
  return '<span class="logo-strip" aria-hidden="true">'+[0,1,2,3,4].map(i=>logoSample(set,i)).join('')+'</span>'
}
function logoControl(context,editable=true){
  const tag=editable?'button':'div'
  const action=editable?' onclick="openLogos(\''+context+'\')"':''
  return '<'+tag+' class="logo-control"'+action+'><span>Logo set<b>'+logoTitles[activeLogos.key]+'</b></span>'+
    logoStrip(activeLogos)+(editable?icon('next'):'')+'</'+tag+'>'
}
function openLogos(context){
  if(context==='room' && (!g?.host || (g.round&&!g.done)))return
  if(context==='home')history.replaceState(null,'','/#logos')
  const custom=activeLogos.key==='custom'?activeLogos:savedCustom
  logoDraft={context,key:activeLogos.key,slots:custom?custom.slots.map(s=>s&&{...s}):Array(5).fill(null)}
  showLogoSets()
}
function logoNotice(){
  return useSymbols?'<p class="logo-note">Symbols are on. Switch them off in the toolbar to see logos on your board.</p>':''
}
function showLogoSets(){
  dialogPage='logos'
  const {context,key,slots}=logoDraft
  const options=Object.keys(LOGO_SETS).map(k=>
    '<button class="logo-option" aria-pressed="'+(key===k)+'" onclick="chooseLogos(\''+k+'\')">'+
    '<b>'+logoTitles[k]+'</b>'+logoStrip({key:k})+'<span class="logo-check">'+icon('check')+'</span></button>').join('')
  const custom=slots.some(Boolean)?logoStrip({key:'custom',slots}):'<small>Upload up to 5 images</small>'
  const intro=context==='room'?'Choose the tiles everyone in this room will see.':
    context==='practice'?'Try a different look on this practice board.':'Choose the tiles for practice and games you host.'
  show('Logo sets','<p>'+intro+'</p>'+logoNotice()+
    '<div class="logo-options">'+options+
    '<button class="logo-option custom-option" onclick="editLogos()"><b>My logos</b>'+custom+icon('next')+'</button></div>'+
    button(key==='custom'?'Edit my logos':context==='room'?'Use for room':'Use '+logoTitles[key],
      key==='custom'?'editLogos()':'applyLogos()','check','gold wide'),'logo-dialog')
}
function chooseLogos(key){
  logoDraft.key=key
  showLogoSets()
  modal.querySelector?.('.logo-option[aria-pressed="true"]')?.focus({preventScroll:true})
}
function editLogos(){
  dialogPage='logos'
  const {context,slots}=logoDraft
  const set={key:'custom',slots}
  const rows=slots.map((slot,i)=>{
    const preview=logoSample(set,i)
    const name=slot?'<input aria-label="Name of logo '+(i+1)+'" maxlength="16" placeholder="Logo '+(i+1)+'" value="'+esc(slot.name)+'" oninput="logoDraft.slots['+i+'].name=this.value">':'<span>'+LOGO_SETS.flowers[i]+'</span>'
    const action='onclick="pickImages('+i+')"'
    return '<div class="logo-slot"><button aria-label="Choose image for slot '+(i+1)+'" '+action+'>'+preview+'</button>'+name+
      '<button class="slot-action" '+action+'>'+(slot?'Replace':'Upload')+'</button>'+
      (slot?tool('Remove logo '+(i+1),'close','removeLogo('+i+')'):'')+'</div>'
  }).join('')
  const any=slots.some(Boolean)
  const erase=!any&&!!(savedCustom || activeLogos.key==='custom')
  const message=context==='room'?'Everyone with the room code can see the images and names you apply.':
    'Saved on this device. You choose whether to share them when you host.'
  show('My logos','<p>Replace any of the five tiles. Empty slots keep their flowers.</p>'+
    '<input id="logo-files" type="file" accept="image/png,image/jpeg,image/webp" hidden onchange="readLogos(this)">'+
    '<div class="logo-batch">'+button('Upload images','pickImages()','upload','jade')+'<small>PNG, JPG or WebP<br>Up to 8 MB each</small></div>'+
    '<div class="logo-slots">'+rows+'</div><p class="logo-note">'+message+'</p>'+logoNotice()+
    '<div class="logo-actions">'+button('Back','showLogoSets()','back','plain')+
    button(erase?'Clear saved logos':context==='room'?'Use for room':'Use my logos','applyLogos(true)','check','gold',!any&&!erase)+'</div>','logo-dialog')
}
function removeLogo(i){
  logoDraft.slots[i]=null
  editLogos()
}
function pickImages(index=-1){
  const input=$('logo-files')
  input.multiple=index<0
  input.value=''
  input.dataset.slot=String(index)
  input.click()
}
async function readLogos(input){
  const draft=logoDraft
  const files=Array.from(input.files)
  if(!files.length||draft.busy)return
  const start=Number(input.dataset.slot)
  const free=draft.slots.flatMap((slot,i)=>slot?[]:[i])
  const indexes=start>=0?[start]:files.length===5?[0,1,2,3,4]:free
  if(files.length>indexes.length)return notify(free.length?'Choose up to '+free.length+' images for empty slots, or five to replace all.':'Choose five images or tap Replace beside a single logo.')
  draft.busy=true
  const controls=modal.querySelectorAll('button:not(.modal-bar button):enabled, .logo-slot input')
  for(const b of controls)b.disabled=true
  notify('Preparing images…')
  try{
    const next=draft.slots.slice()
    for(const [j,file] of files.entries()){
      const i=indexes[j]
      next[i]={name:next[i]?.name||'Logo '+(i+1),src:await smallLogo(file)}
    }
    if(draft!==logoDraft||!modal.open||input!==$('logo-files'))return
    draft.slots=next
    editLogos()
  }catch(err){
    if(draft===logoDraft&&modal.open&&input===$('logo-files'))notify(err.message)
  }finally{
    draft.busy=false
    for(const b of controls)b.disabled=false
  }
}
// Decode locally, preserve aspect ratio and transparency, and discard metadata.
// Only a bounded PNG thumbnail is stored or shared with the room.
async function smallLogo(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PNG, JPG or WebP image.')
  if(!file.size || file.size>8*1024*1024)throw Error('Choose an image up to 8 MB.')
  const img=new Image()
  const url=URL.createObjectURL(file)
  try{
    img.src=url
    try{await img.decode()}catch{throw Error('This image could not be opened. Try a different file.')}
    const w=img.naturalWidth,h=img.naturalHeight
    if(!w||!h||w*h>32000000)throw Error('Choose a smaller image, up to 32 megapixels.')
    const canvas=document.createElement('canvas')
    for(const side of [144,112,88,64]){
      canvas.width=canvas.height=side
      const ctx=canvas.getContext('2d')
      ctx.imageSmoothingQuality='high'
      const scale=side/Math.max(w,h)
      ctx.drawImage(img,(side-w*scale)/2,(side-h*scale)/2,w*scale,h*scale)
      if(!ctx.getImageData(0,0,side,side).data.some((v,i)=>i%4===3&&v>16))throw Error('This image looks empty. Choose another logo.')
      const src=canvas.toDataURL('image/png')
      if(src.length<=LOGO_IMAGE_LIMIT&&src.startsWith('data:image/png;base64,'))return src
    }
    throw Error('Try a smaller logo.')
  }finally{URL.revokeObjectURL(url)}
}
async function applyLogos(custom=false){
  const draft=logoDraft
  if(!draft||draft.busy)return
  const {context,slots}=draft
  const clear=custom&&!slots.some(Boolean)
  const set=cleanLogoSet(custom?(clear?classicLogos:{key:'custom',slots}):{key:draft.key})
  if(!set)return notify('Give each tile a different name. Use up to 16 letters, numbers or spaces.')
  if(context==='room'){
    if(sending)return
    draft.busy=true
    try{await send('logos',{logoSet:set})}finally{draft.busy=false}
    if(modal.open||!g||g.logoSet?.key!==set.key)return
  }
  if(custom){
    savedCustom=clear?null:set
    if(defaultLogos.key==='custom')defaultLogos=set
  }
  if(context!=='room')defaultLogos=set
  let stored=true
  try{localStorage.petalLogos=JSON.stringify({key:defaultLogos.key,custom:savedCustom})}catch{stored=false}
  if(context!=='room'){
    createArt(set)
    closeModal()
    if(practice){
      if(g.done)finish()
      else playScreen()
      toolbar()
    }else home()
    if(context==='practice')openPractice()
  }
  if(!stored)notify('Applied for now. This browser could not save your logos.')
  else if(context==='home')notify(logoTitles[set.key]+' selected')
}
function hostGame(){
  if(defaultLogos.key!=='custom')return send('create',{logoSet:defaultLogos})
  show('Share my logos?',logoStrip(defaultLogos)+'<p>Everyone with the room code can see these resized images and names until the room expires in 24 hours.</p>'+
    button('Host with my logos',"send('create',{logoSet:defaultLogos})",'tv','gold wide')+
    button('Host with flowers instead',"send('create',{logoSet:classicLogos})",'leaf','plain wide'),'logo-dialog')
}
