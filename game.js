(() => {
const canvas=document.getElementById('board'),ctx=canvas.getContext('2d');
const nextCanvas=document.getElementById('next'),nctx=nextCanvas.getContext('2d');
const COLS=10,ROWS=20,S=30;
const COLORS={I:'#26e8ff',J:'#5577ff',L:'#ff9c38',O:'#ffe45e',S:'#5dff9b',T:'#bd68ff',Z:'#ff4f91'};
const SHAPES={
 I:[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
 J:[[1,0,0],[1,1,1],[0,0,0]],L:[[0,0,1],[1,1,1],[0,0,0]],
 O:[[1,1],[1,1]],S:[[0,1,1],[1,1,0],[0,0,0]],
 T:[[0,1,0],[1,1,1],[0,0,0]],Z:[[1,1,0],[0,1,1],[0,0,0]]
};
let grid,player,next,score,lines,level,dropCounter,lastTime=0,raf=0,running=false,paused=false,over=false,sound=true,audio;
const $=id=>document.getElementById(id);
let best=Number(localStorage.getItem('neonBlocksBest')||0);
$('best').textContent=fmt(best);
function fmt(n){return String(n).padStart(6,'0')}
function beep(freq=440,dur=.055){if(!sound)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);o.frequency.value=freq;o.type='sine';g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);o.start();o.stop(audio.currentTime+dur)}catch(e){}}
function matrix(w,h){return Array.from({length:h},()=>Array(w).fill(0))}
function randomPiece(){const types=Object.keys(SHAPES),type=types[Math.floor(Math.random()*types.length)];return {type,matrix:SHAPES[type].map(r=>r.slice()),pos:{x:0,y:0}}}
function collide(arena,p){const m=p.matrix,o=p.pos;for(let y=0;y<m.length;y++)for(let x=0;x<m[y].length;x++)if(m[y][x]&&(arena[y+o.y]&&arena[y+o.y][x+o.x])!==0)return true;return false}
function merge(){player.matrix.forEach((r,y)=>r.forEach((v,x)=>{if(v&&grid[y+player.pos.y])grid[y+player.pos.y][x+player.pos.x]=player.type}))}
function rotate(m,dir){for(let y=0;y<m.length;y++)for(let x=0;x<y;x++)[m[x][y],m[y][x]]=[m[y][x],m[x][y]];if(dir>0)m.forEach(r=>r.reverse());else m.reverse()}
function sweep(){let cleared=0;outer:for(let y=ROWS-1;y>=0;y--){for(let x=0;x<COLS;x++)if(!grid[y][x])continue outer;grid.splice(y,1);grid.unshift(Array(COLS).fill(0));cleared++;y++}
if(cleared){const points=[0,100,300,500,800][cleared]*level;score+=points;lines+=cleared;level=1+Math.floor(lines/10);beep(660,.12);if(score>best){best=score;localStorage.setItem('neonBlocksBest',best)}updateStats()}}
function resetPlayer(){player=next||randomPiece();next=randomPiece();player.pos.y=0;player.pos.x=Math.floor(COLS/2)-Math.ceil(player.matrix[0].length/2);drawNext();if(collide(grid,player)){endGame()}}
function updateStats(){$('score').textContent=fmt(score);$('best').textContent=fmt(best);$('level').textContent=String(level).padStart(2,'0');$('lines').textContent=String(lines).padStart(2,'0')}
function start(){cancelAnimationFrame(raf);grid=matrix(COLS,ROWS);score=0;lines=0;level=1;dropCounter=0;lastTime=0;over=false;paused=false;running=true;next=randomPiece();resetPlayer();updateStats();$('overlay').classList.add('hidden');$('pauseBtn').disabled=false;$('pauseBtn').innerHTML='Ⅱ <span>PAUSE</span>';draw();raf=requestAnimationFrame(update)}
function endGame(){running=false;over=true;cancelAnimationFrame(raf);$('pauseBtn').disabled=true;$('overlay').classList.remove('hidden');$('overlay').innerHTML=`<div class="overlay-card"><div class="overlay-icon">✦</div><h2>GAME OVER</h2><p>Final score<br><strong style="color:#27e8ff;font:700 22px Orbitron">${fmt(score)}</strong><br>Best: ${fmt(best)}</p><button id="startBtn" class="primary">PLAY AGAIN <span>▶</span></button></div>`;$('startBtn').addEventListener('click',start);beep(150,.25)}
function move(dir){if(!running||paused)return;player.pos.x+=dir;if(collide(grid,player))player.pos.x-=dir;else{beep(250,.025);draw()}}
function down(){if(!running||paused)return;player.pos.y++;if(collide(grid,player)){player.pos.y--;lock()}else{score++;updateStats()}dropCounter=0;draw()}
function lock(){merge();sweep();resetPlayer();beep(320,.04);draw()}
function hardDrop(){if(!running||paused)return;let dist=0;while(!collide(grid,player)){player.pos.y++;dist++}player.pos.y--;score+=Math.max(0,dist-1)*2;updateStats();lock()}
function turn(){if(!running||paused)return;const x=player.pos.x;let offset=1;rotate(player.matrix,1);while(collide(grid,player)){player.pos.x+=offset;offset=-(offset+(offset>0?1:-1));if(offset>player.matrix[0].length){rotate(player.matrix,-1);player.pos.x=x;return}}beep(500,.045);draw()}
function pause(){if(!running)return;paused=!paused;$('pauseBtn').innerHTML=paused?'▶ <span>RESUME</span>':'Ⅱ <span>PAUSE</span>';if(!paused){lastTime=0;raf=requestAnimationFrame(update)}else cancelAnimationFrame(raf);draw()}
function drawCell(c,x,y,size=S,alpha=1){if(!c)return;const color=COLORS[c];ctx.save();ctx.globalAlpha=alpha;ctx.shadowColor=color;ctx.shadowBlur=9;ctx.fillStyle=color;ctx.fillRect(x*size+1,y*size+1,size-2,size-2);ctx.shadowBlur=0;ctx.fillStyle='#ffffff35';ctx.fillRect(x*size+3,y*size+3,size-6,3);ctx.fillStyle='#00000022';ctx.fillRect(x*size+3,y*size+size-6,size-6,3);ctx.restore()}
function draw(){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#080d1c';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle='#18223b';ctx.lineWidth=.6;for(let x=0;x<=COLS;x++){ctx.beginPath();ctx.moveTo(x*S,0);ctx.lineTo(x*S,canvas.height);ctx.stroke()}for(let y=0;y<=ROWS;y++){ctx.beginPath();ctx.moveTo(0,y*S);ctx.lineTo(canvas.width,y*S);ctx.stroke()}
grid.forEach((r,y)=>r.forEach((v,x)=>{if(v)drawCell(v,x,y)}));
if(player){let ghost={matrix:player.matrix,pos:{x:player.pos.x,y:player.pos.y}};while(!collide(grid,ghost))ghost.pos.y++;ghost.pos.y--;ghost.matrix.forEach((r,y)=>r.forEach((v,x)=>{if(v)drawGhost(ghost.pos.x+x,ghost.pos.y+y)}));player.matrix.forEach((r,y)=>r.forEach((v,x)=>{if(v)drawCell(player.type,player.pos.x+x,player.pos.y+y)}))}
if(paused){ctx.fillStyle='#05081799';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#fff';ctx.font='bold 24px Orbitron';ctx.textAlign='center';ctx.fillText('PAUSED',150,300)}}
function drawGhost(x,y){ctx.save();ctx.strokeStyle=COLORS[player.type];ctx.globalAlpha=.5;ctx.lineWidth=1.5;ctx.strokeRect(x*S+3,y*S+3,S-6,S-6);ctx.restore()}
function drawNext(){nctx.clearRect(0,0,120,120);nctx.fillStyle='#0b1123';nctx.fillRect(0,0,120,120);const m=next.matrix,size=22,ox=(120-m[0].length*size)/2,oy=(120-m.length*size)/2;m.forEach((r,y)=>r.forEach((v,x)=>{if(v){nctx.save();nctx.fillStyle=COLORS[next.type];nctx.shadowColor=COLORS[next.type];nctx.shadowBlur=9;nctx.fillRect(ox+x*size+1,oy+y*size+1,size-2,size-2);nctx.restore()}}))}
function update(t=0){if(!running||paused)return;const delta=t-lastTime;lastTime=t;dropCounter+=delta;if(dropCounter>Math.max(90,850-(level-1)*65))downTick();draw();raf=requestAnimationFrame(update)}
function downTick(){dropCounter=0;player.pos.y++;if(collide(grid,player)){player.pos.y--;lock()}}
$('startBtn').addEventListener('click',start);$('pauseBtn').addEventListener('click',pause);$('restartBtn').addEventListener('click',start);
$('soundBtn').addEventListener('click',()=>{sound=!sound;$('soundBtn').innerHTML=sound?'♫ <small>SOUND</small>':'♪ <small>MUTED</small>';beep(440)});
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>{const a=b.dataset.action;if(a==='left')move(-1);if(a==='right')move(1);if(a==='rotate')turn();if(a==='drop')hardDrop();if(a==='down')down()}));
let touchStart=null;canvas.addEventListener('touchstart',e=>{const t=e.changedTouches[0];touchStart={x:t.clientX,y:t.clientY,time:Date.now()};},{passive:true});
canvas.addEventListener('touchend',e=>{if(!touchStart)return;const t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y,ax=Math.abs(dx),ay=Math.abs(dy);if(Math.max(ax,ay)<18){turn()}else if(ax>ay){move(dx>0?1:-1)}else if(dy>0){if(dy>90)hardDrop();else down()}else turn();touchStart=null;},{passive:true});
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' ','a','d','w','s'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft'||e.key==='a')move(-1);if(e.key==='ArrowRight'||e.key==='d')move(1);if(e.key==='ArrowDown'||e.key==='s')down();if(e.key==='ArrowUp'||e.key==='w')turn();if(e.key===' ')hardDrop();if(e.key==='Escape')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)pause()});
drawIdle();
function drawIdle(){ctx.fillStyle='#080d1c';ctx.fillRect(0,0,300,600);ctx.strokeStyle='#18223b';for(let x=0;x<=10;x++){ctx.beginPath();ctx.moveTo(x*30,0);ctx.lineTo(x*30,600);ctx.stroke()}for(let y=0;y<=20;y++){ctx.beginPath();ctx.moveTo(0,y*30);ctx.lineTo(300,y*30);ctx.stroke()}next=randomPiece();drawNext()}
})();