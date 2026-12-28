const paths={
  palette:'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3-1-2 0-3 2-3h2c6 0 5-12-5-12Z M7 12h.4 M9 8h.4 M14 7h.4 M17 11h.4',
  upload:'M4 15v5h16v-5M12 16V3M6 9l6-6 6 6',
  next:'M9 5l7 7-7 7',
  lab:'M9 3H15M10 3V10L3 19Q2 21 5 21H19Q22 21 21 19L14 10V3M7 14H17',
  step:'M5 4L16 12L5 20ZM19 4V20',
  fast:'M2 5L12 12L2 19ZM12 5L22 12L12 19Z',
  reset:'M4 10A8 8 0 1 1 5 17M4 4V10H10',
  symbols:'M7 2L12 10H2Z M15 14H22V21H15Z M5.8 14A3.5 3.5 0 1 0 5.81 14 M15 6H22M18.5 2.5V9.5',
  vibrate:'M8 4H16Q17 4 17 5V19Q17 20 16 20H8Q7 20 7 19V5Q7 4 8 4Z M4 7V17 M1 10V14 M20 7V17 M23 10V14 M11 17H13',
  noVibrate:'M7 7V19Q7 20 8 20H16 M10 4H16Q17 4 17 5V14 M4 10V15 M20 9V14 M2 2L22 22',
  book:'M12 6Q7 2 2 5V20Q7 17 12 21Q17 17 22 20V5Q17 2 12 6V21',
  full:'M3 9V4H9 M15 4H21V9 M21 15V20H15 M9 20H3V15',
  small:'M9 4V9H3 M21 9H15V4 M15 20V15H21 M3 15H9V20',
  sound:'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 6Q25 12 19 18',
  mute:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15M22 9L16 15',
  tv:'M4 4H20Q22 4 22 6V16Q22 18 20 18H4Q2 18 2 16V6Q2 4 4 4 M8 21H16 M12 18V21',
  phone:'M8 2H16Q19 2 19 5V19Q19 22 16 22H8Q5 22 5 19V5Q5 2 8 2 M11 18H13',
  close:'M5 5L19 19M19 5L5 19',
  add:'M5 12H19M12 5V19',
  home:'M2 11L12 3L22 11M5 9V21H10V15H14V21H19V9',
  check:'M4 12L10 18L21 6',
  link:'M10 14A5 5 0 0 1 10 7L13 4A5 5 0 0 1 20 11L18 13 M14 10A5 5 0 0 1 14 17L11 20A5 5 0 0 1 4 13L6 11',
  people:'M14 21V19Q14 15 8 15Q2 15 2 19V21 M8 4A4 4 0 1 0 8.01 4 M16 5A3.5 3.5 0 0 1 16 12M18 15Q22 16 22 20',
  leaf:'M4 20C6 14 11 15 15 9 M6 16C0 3 16 7 20 2C22 12 18 22 6 16Z',
  play:'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',
  back:'M10 6L4 12L10 18M5 12H16Q21 12 21 17V19',
  star:'M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z',
  award:'M6 3H18V9C18 19 6 19 6 9Z M6 5H2Q2 12 7 12 M18 5H22Q22 12 17 12M12 17V21M8 21H16',
  basket:'M2 9H22L19 20H5Z M6 9L10 3M18 9L14 3M9 13V16M15 13V16',
  clock:'M12 3A9 9 0 1 0 12.01 3M12 7V12L16 14',
  stopwatch:'M12 5.5A8.25 8.25 0 1 0 12.01 5.5M10 2H14M12 2V5M18 8L20 6M12 13.75L15.2 10.4',
  qr:'M3 3H9V9H3Z M15 3H21V9H15Z M3 15H9V21H3Z M15 15H17V18H21M15 21H17M21 14V15'
}
function icon(name) {
  return '<svg class="icon" viewBox="0 0 24 24" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
}
function radial(n,shape,angle=0){
  return Array.from({length:n},(_,i)=>'<g transform="rotate('+(i*360/n+angle)+' 50 50)">'+shape+'</g>').join('')
}
const pollen='<circle cx="50" cy="50" r="15" fill="#FFB521" stroke="#8f3e28" stroke-width="2"/><path d="M40 47Q45 35 57 41" fill="none" stroke="#ffe783" stroke-width="4" stroke-linecap="round"/>'
const flowers=[
  radial(5,'<path d="M50 56Q26 47 23 26Q22 10 37 9Q48 -1 57 7Q76 5 76 24Q73 42 50 56" fill="#ff493c" stroke="#af2d32" stroke-width="2"/><path d="M31 24Q31 14 42 14L52 10" fill="none" stroke="#ff9781" stroke-width="5" stroke-linecap="round"/><path d="M39 34L51 51L59 25L60 48L44 55" fill="#d42034"/>',12)+
  '<circle cx="50" cy="50" r="18" fill="#532539"/>'+radial(9,'<circle cx="51" cy="36" r="2.4" fill="#ffe181"/>')+'<circle cx="50" cy="50" r="8" fill="#ffc12a"/>',
  radial(12,'<path d="M50 51Q29 23 50 2Q71 22 50 51Z" fill="#ffc71c" stroke="#ca6916" stroke-width="1.8"/><path d="M50 10L45 30L52 20Z" fill="#fff7a0"/>',8)+
  '<circle cx="50" cy="50" r="23" fill="#874229" stroke="#64272c" stroke-width="3"/>'+radial(11,'<circle cx="50" cy="33" r="2.5" fill="#e38332"/>')+radial(6,'<circle cx="49" cy="41" r="2.4" fill="#ffba50"/>'),
  radial(3,'<path d="M50 52C29 60 19 34 27 16Q32 4 44 8Q53 -3 62 9Q82 9 76 32Q72 54 50 52Z" fill="#a38bff" stroke="#6136a8" stroke-width="2.5"/><path d="M35 18L47 45L53 15L57 44L70 23L61 50L41 48Z" fill="#6a40c6"/>')+
  radial(3,'<path d="M50 49Q31 32 38 20Q49 4 62 21Q68 33 50 49" stroke="#482872" stroke-width="2" fill="#7750e1"/><path d="M50 47Q41 29 50 23Q60 29 50 47" fill="#fff0bf"/>',60)+'<circle cx="50" cy="50" r="9" fill="#ffc332"/>',
  '<path d="M24 78Q-12 20 89 8Q100 102 24 78" fill="#15ad75" stroke="#0a5c50" stroke-width="4"/><path d="M24 76Q48 41 87 10Q91 96 24 76" fill="#078762"/><path d="M12 91Q46 51 75 24M31 70L29 48M46 53L47 33M49 50L71 50M35 66L54 68" fill="none" stroke="#d3f08a" stroke-width="5" stroke-linecap="round"/>',
  radial(6,'<path d="M50 57C32 61 16 28 28 15C40 1 72 -1 78 26Q76 49 50 57" fill="#ffffff" stroke="#536375" stroke-width="3.4"/><path d="M31 22Q37 6 57 12" fill="none" stroke="#e3ebf2" stroke-width="5" stroke-linecap="round"/>',15)+
  '<path d="M26 41C28 15 74 16 78 43Q55 35 44 62Q77 64 78 43Q86 79 47 79Q22 72 26 41Q35 56 44 62Q28 32 60 36Q39 42 47 55" fill="#f5f8fc" stroke="#465469" stroke-width="3.8"/><path d="M45 66Q60 70 70 56" fill="none" stroke="#b2c4d6" stroke-width="5" stroke-linecap="round"/>',
  radial(9,'<path d="M51 51C14 -6 82 -16 51 51" fill="#fff9e3" stroke="#b57c43" stroke-width="1.8"/>')+pollen
]
let flowerNames=[...LOGO_SETS.flowers,'Daisy']
// Keep these marks recognizable at the smallest wall size and in grayscale.
const tileMarks=[
  'M50 89L15 54C-10 29 21-5 50 23C79-5 110 29 85 54Z',
  'M50 3L64 34L98 37L72 60L79 94L50 76L21 94L28 60L2 37L36 34Z',
  'M50 3L94 50L50 97L6 50Z',
  'M50 6L97 88H3Z',
  'M50 6A44 44 0 1 0 50 94A44 44 0 1 0 50 6 M50 31A19 19 0 1 0 50 69A19 19 0 1 0 50 31',
  'M36 7H64V36H93V64H64V93H36V64H7V36H36Z'
]
function createArt(set){
  if(activeLogos===set)return
  activeLogos=set
  flowerNames=[...logoNames(set),set.key==='flowers'?'Daisy':'Plus']
  // A single collection of symbols keeps large boards lightweight.
  const symbols=flowers.map((_,c)=>'<symbol id="petal'+c+'" viewBox="-3 -3 106 106">'+logoShape(set,c)+'</symbol>').join('')
  const marks=tileMarks.map((path,c)=>'<symbol id="mark'+c+'" viewBox="-3 -3 106 106"><path d="'+path+'" fill="currentColor" fill-rule="evenodd" stroke="white" stroke-width="4" stroke-linejoin="round"/></symbol>').join('')
  document.getElementById('breeze').innerHTML='<svg width="0" height="0" style="position:absolute"><defs>'+symbols+marks+'</defs></svg>'+
    Array.from({length:12},(_,i)=>'<i style="--x:'+((19*i+6)%99)+'%;--delay:-'+(i*13%19)+'s;--time:'+(11+i%7*2)+'s"></i>').join('')
}
const flower=c=>'<svg class="bloom" aria-hidden="true" viewBox="0 0 100 100"><use href="#petal'+c+'" width="100" height="100"/><use class="tile-symbol" href="#mark'+c+'" width="100" height="100"/></svg>'
function badge(i){
  return '<span class="badge f'+i+'">'+flower(i)+'</span>'
}
function titleArt(){
  const accent=i=>activeLogos.key==='flowers'?flowers[i]:'<use width="100" height="100" href="#petal'+i+'"/>'
  const star='<path d="M0 -23Q4 -3 17 0Q4 4 0 23Q-4 4 -17 0Q-4 -4 0 -23" fill="#fffcd2" stroke="#216057" stroke-width="3"/>'
  const bouquet=(x,y,scale,c,angle)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')"><g transform="translate(-52 -8) rotate(-82 50 50) scale(.85)">'+flowers[3]+'</g><g transform="translate(12 -43) rotate(-22 50 50) scale(.8)">'+flowers[3]+'</g>'+accent(c)+'</g>'
  const lettering=(text,y,size,fill)=>'<g font-size="'+size+'" text-anchor="middle" stroke-linejoin="round" paint-order="stroke" stroke="#183e3b" stroke-width="21"><text x="360" y="'+(y+13)+'" fill="#173f39">'+text+'</text><text x="360" y="'+(y+7)+'" stroke-width="17" fill="#e18139">'+text+'</text><text x="360" y="'+y+'" stroke="none" fill="'+fill+'">'+text+'</text></g>'
  return '<h1 class="logo" aria-label="Petal Market"><svg viewBox="0 0 720 367" aria-hidden="true">'+
    '<g transform="rotate(-5 360 180)">'+
    bouquet(28,90,1.02,0,-18)+bouquet(591,20,1.12,activeLogos.key==='flowers'?5:2,16)+
    '<g transform="translate(-1 173) scale(.84)">'+accent(1)+'</g>'+
    '<g transform="translate(604 132) scale(.84)">'+accent(4)+'</g>'+
    lettering('Petal',160,189,'#fff9db')+lettering('Market',299,172,'#ffcd45')+
    '<g transform="translate(627 234) rotate(16) scale(.86)">'+accent(activeLogos.key==='flowers'?5:3)+'</g>'+
    '<g transform="translate(122 56)">'+star+'</g><g transform="translate(695 144) scale(.72)">'+star+'</g><g transform="translate(34 296) scale(.8)">'+star+'</g></g></svg></h1>'
}
