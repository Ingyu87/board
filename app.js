
'use strict';
const $=id=>document.getElementById(id),sel=s=>[...document.querySelectorAll(s)],each=(s,fn)=>sel(s).forEach((b,i)=>b.onclick=()=>fn(b,i));
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const dayKey=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const tools=[['home','🏫','현황판'],['attendance','😊','기분 확인'],['lunch','🍚','급식'],['notes','🗒️','메모'],['game','🎯','초성 퀴즈'],['timer','⏳','타이머'],['picker','🎁','뽑기'],['crystal','💎','집중'],['drawing','✏️','판서'],['background','🎨','배경']];
const moods=[['😊','기뻐요'],['🙂','편안해요'],['😢','슬퍼요'],['😠','화나요'],['😴','피곤해요'],['🤫','건너뛰기']];
const pop=$('pop');
let announceTimer;
function announce(txt){$('announce').textContent=txt;$('announce').hidden=false;clearTimeout(announceTimer);announceTimer=setTimeout(()=>$('announce').hidden=true,4500)}
function dialog(title,html){pop.innerHTML=`<div class="row"><h2>${title}</h2><button id="close">닫기</button></div><div class="options">${html}</div>`;$('close').onclick=()=>pop.close();if(!pop.open)pop.showModal()}
function show(id){
 if(id==='background'){background();return}
 sel('main section').forEach(el=>el.classList.toggle('active',el.id===id));sel('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.open===id));
 if(id==='drawing')requestAnimationFrame(drawAll);
 if(id==='notes')renderNotes();
 if(id==='attendance')renderGrid();
 window.scrollTo(0,0)
}
$('toolbar').innerHTML=tools.map(([id,icon,title])=>`<button data-open="${id}"><span aria-hidden="true">${icon}</span>${title}</button>`).join('');
each('[data-open]',b=>show(b.dataset.open));$('top').onclick=()=>show('home');
function clock(){
 const d=new Date();$('date').textContent=d.toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'short'});
 $('time').textContent=d.toLocaleTimeString('ko-KR',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
 if(dayKey()!==day){day=dayKey();renderGrid();if(pop.open)pop.close()}
}
let day=dayKey(),grade=4,room=1,current,pool=[],retained=false;
const memory=new Map(),key=()=>`ingyu-board-v2-${grade}-${room}`,fresh=()=>({count:22,log:{},notes:[],goal:'친구의 이야기를 끝까지 들어요.'});
function read(){
 if(memory.has(key()))return memory.get(key());
 let data=fresh();
 try{
  const item=JSON.parse(localStorage.getItem(key())||'null');
  if(item&&Number.isInteger(item.count)&&item.count>=1&&item.count<=60&&Array.isArray(item.notes)&&item.log&&typeof item.log==='object'){
    data={...data,...item,keep:true}
  }
 }catch{}
 memory.set(key(),data);return data
}
function save(){
 if(!current.keep)return;
 try{const {count,log,notes}=current;localStorage.setItem(key(),JSON.stringify({count,log,notes}))}
 catch{current.keep=false;announce('보관할 공간이 부족하거나 이 기기에서 저장할 수 없어요. 화면을 닫기 전에 기록을 확인하세요.')}
}
function renderGrid(){
 const records=current.log[day]||{};
 const n=Object.keys(records).filter(k=>+k<=current.count).length;
 $('attendance-grid').innerHTML=range(current.count,i=>`<button class="${records[i+1]?'selected':''}">${i+1}번${records[i+1]?' ✓':''}</button>`);
 each('#attendance-grid button',(_,i)=>chooseMood(i+1));
 $('save-info').textContent=`${n}명 참여 · ${current.keep?'이 브라우저에 보관 중입니다.':'현재 화면에서만 사용합니다.'}`;
 $('attend-count').textContent=`${n} / ${current.count}명`
}
function refresh(){
 $('class-title').textContent=grade+'학년 '+room+'반 · '+current.count+'명';$('goal').textContent=current.goal;
 renderGrid();renderNotes();resetPool()
}
function settings(){
 const opts=(n,v)=>range(n,i=>`<option value="${i+1}" ${v===i+1?'selected':''}>${i+1}</option>`);
 dialog('학급 설정',`<div class="row"><label><select id="year">${opts(6,grade)}</select> 학년</label><label><select id="room">${opts(20,room)}</select> 반</label><button id="switch">학급 열기</button></div>
 <b>${grade}학년 ${room}반</b><label>인원 <input id="count" type="number" min="1" max="60" value="${current.count}"> 명</label>
 <label><input id="keep" type="checkbox" ${current.keep?'checked':''}> 학급 인원, 활동 번호별 기분과 메모를 이 브라우저에 보관</label>
 <small>기본은 보관하지 않기입니다. 보관하면 같은 기기에서 이 학급을 연 사람이 볼 수 있습니다. 보관을 해제하고 적용하면 기기에 저장한 이 학급의 기록을 지웁니다.</small>
 <button id="apply" class="main">설정 적용</button><button id="reset" class="danger">이 학급의 기록과 설정 지우기</button><div id="warning" role="alert" hidden></div>`);
 $('switch').onclick=()=>{
  if(grade===+$('year').value&&room===+$('room').value){pop.close();return}
  grade=+$('year').value;room=+$('room').value;
  current=read();clearShared();refresh();show('home');settings()
 };
 $('apply').onclick=()=>{
  if(grade!==+$('year').value||room!==+$('room').value){$('warning').textContent='학급 열기를 눌러 선택한 학급으로 이동하세요.';$('warning').hidden=false;return}
  const n=+$('count').value;if(!Number.isInteger(n)||n<1||n>60){$('warning').textContent='인원은 1명부터 60명까지 입력하세요.';$('warning').hidden=false;return}
  if(n<current.count&&!confirm('줄어든 번호의 기분 기록도 지워져요. 계속할까요?'))return;
  if(current.keep&&!$('keep').checked){
   if(!confirm('이 학급이 기기에 보관해 둔 자료를 지우고 현재 화면에서만 계속할까요?'))return;
   try{localStorage.removeItem(key())}catch{announce('이 기기의 저장 설정을 확인해 주세요.');return}
  }
  current.count=n;current.keep=$('keep').checked;
  for(const rec of Object.values(current.log))for(const id of Object.keys(rec))if(+id>n)delete rec[id];
  save();refresh();pop.close()
 };
 $('reset').onclick=()=>{
  if(!confirm(grade+'학년 '+room+'반의 기분 기록과 메모, 설정을 지울까요? 다른 학급은 그대로 두어요.'))return;
  try{localStorage.removeItem(key())}catch{announce('기기에 저장한 자료를 지우지 못했어요. 브라우저 설정에서 확인하세요.')}
  current=fresh();memory.set(key(),current);clearShared();refresh();pop.close();show('home')
 }
}
$('settings').onclick=settings;
$('edit').onclick=()=>{
 dialog('오늘의 목표',`<input id="target" type="text" maxlength="55" value="${esc(current.goal)}" autocomplete="off"><button id="change" class="main">바꾸기</button>`);
 $('change').onclick=()=>{const txt=$('target').value.trim();if(txt){current.goal=txt;$('goal').textContent=txt;pop.close()}}
};
$('weather').onclick=()=>{
 dialog('오늘의 날씨',`<p>창밖을 보고 날씨를 골라요.</p><div class="moods">${['☀️ 맑음','⛅ 구름','☁️ 흐림','☔ 비','❄️ 눈','💨 바람'].map(t=>`<button>${t}</button>`).join('')}</div>`);
 each('.moods button',b=>{$('weather').textContent=b.textContent;pop.close()})
};
function chooseMood(id){
 dialog('내 기분 고르기',`<div class="moods">${moods.map(([emoji,label])=>`<button><b>${emoji}</b>${label}</button>`).join('')}</div><small>선택하면 화면에 기분 대신 참여 여부만 표시돼요. 건너뛰면 이 번호로 고른 오늘의 기분을 지워요.</small>`);
 each('.moods button',(_,i)=>{
  current.log[day]??={};if(i===moods.length-1)delete current.log[day][id];else current.log[day][id]=moods[i][1];
  save();renderGrid();pop.close()
 })
}
function records(){
 dialog('학급 기록 관리',`<p>기분별 인원수만 내려받습니다. 활동 번호와 개별 응답은 파일에 넣지 않습니다.</p>
 <div class="row"><button id="today">오늘 집계 받기</button><button id="all">전체 집계 받기</button></div>
 <button class="danger" id="del">오늘의 기분 기록 삭제</button>`);
 function csv(all){
  const labels=moods.slice(0,-1).map(m=>m[1]),dates=Object.keys(current.log).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&(all||k===day)&&Object.keys(current.log[k]).length).sort();
  if(!dates.length){pop.close();announce('내려받을 기록이 없습니다.');return}
  const rows=dates.map(d=>[d,...labels.map(m=>Object.values(current.log[d]).filter(x=>x===m).length)].join(','));
  download(new Blob(['\ufeff',['날짜,'+labels.join(','),...rows].join('\r\n')],{type:'text/csv;charset=utf-8'}),'기분_집계.csv')
 }
 $('today').onclick=()=>csv(false);$('all').onclick=()=>csv(true);
 $('del').onclick=()=>{if(confirm('이 학급의 오늘 기분 기록을 지울까요?')){delete current.log[day];save();renderGrid();pop.close()}}
}
$('records').onclick=records;
function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function renderNotes(){
 $('cards').replaceChildren();
 if(!current.notes.length){$('cards').textContent='메모 추가를 눌러 오늘 알려 줄 내용을 써 보세요.';return}
 current.notes.forEach((t,i)=>{
  const e=document.createElement('div');e.className='memo';e.innerHTML=`<div class="row"><b>메모 ${i+1}</b><div><button data-up aria-label="앞으로 옮기기">앞으로</button> <button data-remove>지우기</button></div></div><textarea maxlength="800" autocomplete="off" rows="5" aria-label="메모 ${i+1}"></textarea>`;
  const input=e.querySelector('textarea');input.value=t;input.oninput=()=>{current.notes[i]=input.value;save()};
  e.querySelector('[data-up]').disabled=i===0;e.querySelector('[data-up]').onclick=()=>{[current.notes[i-1],current.notes[i]]=[current.notes[i],current.notes[i-1]];save();renderNotes()};
  e.querySelector('[data-remove]').onclick=()=>{if(!input.value||confirm('이 메모를 지울까요?')){current.notes.splice(i,1);save();renderNotes()}};$('cards').append(e)
 })
}
$('add').onclick=()=>{current.notes.unshift('');save();renderNotes();$('cards').querySelector('textarea').focus()};
let timer,deadline=0,remain=300000,initial=300000;
function displayTimer(){
 const s=Math.max(0,Math.ceil(remain/1000)),txt=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
 for(const id of ['timer-display','timer-chip','mini'])$(id).textContent=txt;
 $('timer-chip').hidden=!timer;$('start-timer-btn').disabled=!!timer;$('pause').disabled=!timer;
 $('timer-minutes').disabled=$('timer-seconds').disabled=!!timer;sel('[data-min]').forEach(b=>b.disabled=!!timer)
}
function tick(){remain=Math.max(0,deadline-Date.now());if(!remain){clearInterval(timer);timer=null;$('start-timer-btn').textContent='다시 시작';announce('정한 시간이 다 되었어요!')}displayTimer()}
function timerInput(){
 const m=+$('timer-minutes').value,s=+$('timer-seconds').value;
 if(!Number.isInteger(m)||!Number.isInteger(s)||m<0||m>99||s<0||s>59||m+s===0){announce('0분 1초부터 99분 59초까지 입력하세요.');return false}
 initial=remain=(m*60+s)*1000;$('start-timer-btn').textContent='시작';displayTimer();return true
}
$('timer-minutes').onchange=$('timer-seconds').onchange=timerInput;
each('[data-min]',b=>{$('timer-minutes').value=b.dataset.min;$('timer-seconds').value=0;timerInput()});
$('start-timer-btn').onclick=()=>{if(timer)return;if($('start-timer-btn').textContent!=='계속'&&!timerInput())return;deadline=Date.now()+remain;timer=setInterval(tick,160);tick()};
$('pause').onclick=()=>{if(!timer)return;tick();clearInterval(timer);timer=null;$('start-timer-btn').textContent=remain?'계속':'다시 시작';displayTimer()};
$('stop').onclick=()=>{clearInterval(timer);timer=null;remain=initial;$('timer-minutes').value=Math.floor(initial/60000);$('timer-seconds').value=(initial/1000)%60;$('start-timer-btn').textContent='시작';displayTimer()};
$('timer-chip').onclick=()=>show('timer');
function resetPool(){pool=Array.from({length:current.count},(_,i)=>i+1);$('picker-result').textContent='?';$('pick').disabled=false;$('rest').textContent='한 번 뽑은 번호는 다시 나오지 않아요.';$('pool-size').textContent=pool.length+'명'}
$('refill').onclick=resetPool;$('pick').onclick=()=>{if(!pool.length)return;const n=pool.splice(Math.floor(Math.random()*pool.length),1)[0];$('picker-result').textContent=n+'번';$('pick').disabled=!pool.length;$('rest').textContent=pool.length?pool.length+'명이 남았어요.':'모두 한 번씩 뽑혔어요.';$('pool-size').textContent=pool.length+'명'};
const quiz=[['동물','강아지'],['과일','수박'],['학교','도서관'],['운동','배드민턴'],['음식','비빔밥'],['식물','해바라기'],['교통수단','자전거'],['동물','다람쥐'],['자연','무지개'],['계절','가을'],['학용품','지우개'],['악기','리코더'],['곤충','잠자리'],['간식','떡볶이']];
let word;
function question(topic,v){word=v;$('topic').textContent=topic;$('initials').textContent=[...v].map(c=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)]).join(' ');$('answer').textContent='';$('reveal').disabled=false}
$('new').onclick=()=>{const choices=quiz.filter(v=>v[1]!==word);question(...choices[Math.floor(Math.random()*choices.length)])};
$('reveal').onclick=()=>{$('answer').textContent=word;$('reveal').disabled=true};
$('write').onclick=()=>{dialog('초성 퀴즈 만들기','<label>주제 <input type="text" maxlength="20" id="qt" autocomplete="off" placeholder="예시 · 동물"></label><label>정답 <input id="qw" type="text" maxlength="7" autocomplete="off" placeholder="예시 · 고양이"></label><small id="qerr">정답은 한글 2∼7자로 써 주세요.</small><button class="main" id="ok">문제 내기</button>');$('ok').onclick=()=>{const v=$('qw').value.trim();if(!/^[가-힣]{2,7}$/.test(v)){$('qerr').textContent='한글 2∼7자를 띄어쓰기 없이 입력해 주세요.';return}question($('qt').value.trim()||'어떤 낱말일까요?',v);pop.close()}};

