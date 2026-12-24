
'use strict';
let foodRequest;
$('mealdate').value=day;
$('mealdate').onchange=()=>{foodRequest?.abort();$('meal').value='';$('meal-info').textContent='';$('verses').replaceChildren();$('search').disabled=false};
$('search').onclick=async()=>{
 const date=$('mealdate').value;
 if(!/^\d{4}-\d\d-\d\d$/.test(date)){$('meal-info').textContent='날짜를 골라 주세요.';return}
 const btn=$('search');if(btn.disabled)return;
 if($('meal').value&&!confirm('지금 적어 둔 식단을 조회 결과로 바꿀까요?'))return;
 const abort=new AbortController();foodRequest=abort;btn.disabled=true;$('meal-info').textContent='급식을 확인하고 있어요.';
 const timeout=setTimeout(()=>abort.abort(),8500);
 try{
  const url='https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&pIndex=1&pSize=5&ATPT_OFCDC_SC_CODE=B10&SD_SCHUL_CODE=7130101&MLSV_YMD='+date.replaceAll('-','');
  const response=await fetch(url,{signal:abort.signal,referrerPolicy:'no-referrer',credentials:'omit'});
  if(!response.ok)throw Error('meal');
  const body=await response.json();if(abort.signal.aborted||foodRequest!==abort)return;
  const menu=body.mealServiceDietInfo?.[1]?.row?.find(r=>r.MMEAL_SC_NM==='중식'&&r.MLSV_YMD===date.replaceAll('-','')&&String(r.SD_SCHUL_CODE)==='7130101');
  if(!menu?.DDISH_NM){$('meal-info').textContent='선택한 날짜의 급식을 확인하지 못했어요. 급식표를 보고 식단을 적어 주세요.';return}
  $('meal').value=menu.DDISH_NM.replace(/<br\s*\/?>/gi,'\n').trim();
  $('meal-info').textContent='서울가동초 · 나이스 교육정보 개방 포털';
  const first=$('meal').value.split('\n')[0].replace(/[^가-힣]/g,'').slice(0,6);if(first)$('poem').value=first
 }catch{if(foodRequest===abort)$('meal-info').textContent='지금은 급식을 불러오지 못했어요. 급식표를 보고 식단을 직접 적어 주세요.'}
 finally{clearTimeout(timeout);if(foodRequest===abort){btn.disabled=false;foodRequest=null}}
};
$('compose').onclick=()=>{
 const w=$('poem').value.trim();if(!/^[가-힣]{1,6}$/.test(w)){announce('한글 1∼6자를 붙여 써 주세요.');return}
 if(sel('#verses input').some(i=>i.value)&&!confirm('지금 쓴 N행시를 지우고 새로 쓸까요?'))return;
 $('verses').innerHTML=[...w].map(c=>`<label>${c}<input maxlength="90" autocomplete="off" placeholder="${c}(으)로 시작하는 말"></label>`).join('')
};
let audio,micStream,frame,serial=0,waiting=false;
function stopMicrophone(){
 serial++;waiting=false;cancelAnimationFrame(frame);micStream?.getTracks().forEach(t=>{t.onended=null;t.stop()});micStream=null;
 audio?.close().catch(()=>{});audio=null;$('micbar').hidden=true;$('mic').setAttribute('aria-pressed','false');$('mic').textContent='음량 측정';$('sound').value=0;$('level').textContent='0'
}
async function measure(){
 if(waiting||micStream)return stopMicrophone();
 const id=++serial;
 try{
  waiting=true;$('mic').textContent='취소';audio=new AudioContext();await audio.resume();if(serial!==id)return;
  const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
  if(serial!==id){stream.getTracks().forEach(t=>t.stop());return}
  waiting=false;micStream=stream;stream.getAudioTracks()[0].onended=stopMicrophone;
  const src=audio.createMediaStreamSource(stream),analyser=audio.createAnalyser();analyser.fftSize=1024;
  const data=new Float32Array(analyser.fftSize);src.connect(analyser);
  $('mic').textContent='측정 멈춤';$('mic').setAttribute('aria-pressed','true');$('micbar').hidden=false;
  let prev=0,val=0;
  function tickMeter(t){
   if(serial!==id)return;
   if(t-prev>100){prev=t;analyser.getFloatTimeDomainData(data);
    const rms=Math.sqrt(data.reduce((s,n)=>s+n*n,0)/data.length);val=.65*val+.35*Math.min(100,Math.max(0,100+25*Math.log10(rms+1e-8)));
    $('sound').value=Math.round(val);$('level').textContent=Math.round(val)+' / 100'
   }
   frame=requestAnimationFrame(tickMeter)
  }
  tickMeter(0)
 }catch{if(serial===id){stopMicrophone();announce('브라우저의 마이크 권한과 기기 연결 상태를 확인하세요.')}}
}
$('mic').onclick=()=>{
 if(waiting||micStream)return stopMicrophone();
 dialog('교실 음량 측정','<p>마이크로 이 기기에서 감지한 소리의 크기를 0부터 100까지 표시합니다. 소리를 녹음하거나 전송하지 않습니다.</p><button class="main" id="listen">마이크 켜기</button>');
 $('listen').onclick=()=>{pop.close();measure()}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMicrophone()});window.addEventListener('pagehide',stopMicrophone);
const canvas=$('canvas'),ctx=canvas.getContext('2d');
let strokes=[],stroke=null,style='기본',photo=null,eraser=false;
function drawAll(){
 if(!canvas.clientWidth)return;const ratio=Math.min(2,window.devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight;
 if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){canvas.width=Math.floor(w*ratio);canvas.height=Math.floor(h*ratio)}
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
 ctx.fillStyle=style==='우주'?'#132345':style==='바다'?'#c6f2fa':'#fff';ctx.fillRect(0,0,w,h);ctx.lineWidth=1;ctx.strokeStyle='#b6cbd7';
 function line(x,y,X,Y){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()}
 if(style==='격자'||style==='원고지'||style==='만화 컷'){
  const dx=style==='만화 컷'?w/2:style==='격자'?25:36,dy=style==='만화 컷'?h/2:dx;
  for(let i=0;i<w;i+=dx)line(i,0,i,h);
  for(let j=0;j<h;j+=dy){line(0,j,w,j);if(style==='원고지')line(0,j+30,w,j+30)}
 }
 if(style==='줄 노트')for(let j=40;j<h;j+=40)line(0,j,w,j);
 if(style==='오선지')for(let j=28;j<h;j+=104)for(let k=0;k<5;k++)line(0,j+k*14,w,j+k*14);
 if(style==='점선 격자'||style==='좌표 평면'){
  ctx.fillStyle='#b3cad1';for(let i=w/2%25;i<w;i+=25)for(let j=h/2%25;j<h;j+=25)ctx.fillRect(i-1,j-1,2,2);
  if(style==='좌표 평면'){ctx.strokeStyle='#4d6b80';ctx.lineWidth=2;line(0,h/2,w,h/2);line(w/2,0,w/2,h)}
 }
 if(style==='벤다이어그램'){ctx.lineWidth=3;for(const c of [-1,1]){ctx.strokeStyle=c===1?'#3e86ae':'#d58248';ctx.beginPath();ctx.arc(w/2+c*Math.min(w,h)*.17,h/2,Math.min(w*.285,h*.44),0,Math.PI*2);ctx.stroke()}}
 if(style==='우주'){ctx.fillStyle='#fdf6d1';for(let k=0;k<110;k++)ctx.fillRect((k*577)%w,(k*991)%h,1+k%2,1+k%2)}
 if(style==='그림'&&photo){const scale=Math.min(w/photo.width,h/photo.height);ctx.drawImage(photo,(w-photo.width*scale)/2,(h-photo.height*scale)/2,photo.width*scale,photo.height*scale)}
 const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;
 const ink=layer.getContext('2d');ink.scale(ratio,ratio);ink.lineCap='round';ink.lineJoin='round';
 for(const s of strokes){
  ink.globalCompositeOperation=s.erase?'destination-out':'source-over';ink.strokeStyle=s.color;ink.lineWidth=s.erase?25:4;
  ink.beginPath();ink.moveTo(s.points[0][0]*w,s.points[0][1]*h);
  for(const [x,y] of s.points)ink.lineTo(x*w,y*h);
  if(s.points.length===1)ink.lineTo(s.points[0][0]*w+.05,s.points[0][1]*h);ink.stroke()
 }
 ctx.drawImage(layer,0,0,w,h)
}
let paintFrame=0;
function paint(e){
 if(!stroke||stroke.id!==e.pointerId)return;
 const r=canvas.getBoundingClientRect();stroke.points.push([(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]);
 if(!paintFrame)paintFrame=requestAnimationFrame(()=>{paintFrame=0;drawAll()})
}
canvas.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;canvas.setPointerCapture(e.pointerId);stroke={id:e.pointerId,color:$('pen').value,erase:eraser,points:[]};strokes.push(stroke);paint(e)};
canvas.onpointermove=paint;canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>stroke=null;
window.addEventListener('resize',drawAll);
$('pen').oninput=()=>{eraser=false;$('eraser').setAttribute('aria-pressed','false')};
$('eraser').onclick=()=>{eraser=!eraser;$('eraser').setAttribute('aria-pressed',eraser)};
$('undo').onclick=()=>{strokes.pop();drawAll()};
$('wipe').onclick=()=>{if(strokes.length&&confirm('판서한 내용을 모두 지울까요?')){strokes=[];drawAll()}};
$('save').onclick=()=>{drawAll();canvas.toBlob(b=>{if(b)download(b,'우리반_판서.png')})};
$('paper').onclick=background;
function background(){
 const options=['기본','격자','점선 격자','줄 노트','원고지','오선지','좌표 평면','벤다이어그램','만화 컷','우주','바다'];
 dialog('판서 배경 고르기',`<div class="row">${options.map(n=>`<button data-style aria-pressed="${n===style}">${n}</button>`).join('')}</div>
 <label>지도·그림을 배경으로 쓰기<input type="file" id="image" accept="image/jpeg,image/png,image/webp"></label><small>기기에 있는 지도나 사진을 골라요. 인터넷으로 보내지 않아요.</small>`);
 each('[data-style]',b=>{style=b.textContent;photo=null;if(style==='우주')$('pen').value='#ffffff';else if($('pen').value==='#ffffff')$('pen').value='#194659';pop.close();show('drawing')});
 $('image').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>12000000)throw Error('file');
   const bmp=await createImageBitmap(file);if(!e.target.isConnected||!pop.open){bmp.close();return}
   photo?.close();photo=bmp;style='그림';pop.close();show('drawing')
  }catch{pop.close();announce('12MB 이하의 PNG, JPG 또는 WebP 그림을 선택하세요.')}
 }
}
function clearShared(){
 stopMicrophone();$('stop').click();strokes=[];photo?.close();photo=null;style='기본';drawAll();$('new').click();
 foodRequest?.abort();foodRequest=null;$('meal').value='';$('meal-info').textContent='';$('search').disabled=false;$('poem').value='비빔밥';$('verses').replaceChildren()
}
current=read();clock();setInterval(clock,1000);refresh();displayTimer();$('new').click();show('home')

