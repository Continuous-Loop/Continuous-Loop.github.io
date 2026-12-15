/* Each timeline uses a single reveal mask. Only the round comparison uses measured times. */
(() => {
  'use strict';
  const metrics = window.roundTimings;
  const fmt = n => n.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
  const sum = xs => xs.reduce((a,b) => a+b,0);
  const clamp = (n,lo,hi) => Math.min(hi,Math.max(lo,n));
  const ink = {draft:'--draft',pre:'--pre',core1:'--pass1',core2:'--pass2',core3:'--pass3',
    tail:'--read',head:'--head',other:'--other'};
  const names = {draft:'DFlash2 draft',pre:'Prelude',core1:'Core pass 1',core2:'Core pass 2',
    core3:'Core pass 3',core:'Mixed core',tail:'Coda',head:'LM head',other:'Other time',wait:'Waiting for the next batch'};
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const txt = (x,y,s,cls='',anchor='start') => '<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'">'+esc(s)+'</text>';
  const line = (x,y,x2,y2,cls='grid') => '<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" class="'+cls+'"/>';
  const rect = (x,y,w,h,fill,tip='',r=3) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+Math.min(w/3,r)+'" fill="'+fill+'"'+(tip?' data-tip="'+esc(tip)+'"':'')+'/>';
  const track = (x,y,w,h) => rect(x,y,w,h,'var(--faint)');
  const fill = (name,figure='pass-wait') => name==='wait'?'url(#'+figure+'-reveal-wait)':'var('+ink[name]+')';
  const key = ['draft','pre','core1','core2','core3','tail','head','wait'];
  document.querySelector('#pass-wait .lesson-key').innerHTML=key.map(k=>'<span><i '+(k==='wait'?'class="hatch"':'style="--ink:var('+ink[k]+')"')+'></i>'+(k==='wait'?'Block waits':names[k])+'</span>').join('');

  // Background labels stay visible. Colored work and commit marks share the same playhead.
  function paint(el,W,H,L,R,end,base,blocks,ranges,description,overlay=''){
    const id=el.closest('figure').id+'-reveal';
    const defs='<clipPath id="'+id+'"><rect data-mask x="'+(L-3)+'" y="0" height="'+H+'" width="0"/></clipPath>'+
      (!id.startsWith('round-')?'<pattern id="'+id+'-wait" patternUnits="userSpaceOnUse" width="7" height="7"><rect width="7" height="7" fill="var(--fill)"/><path d="M-1 1L1 -1 M0 7L7 0 M6 8L8 6" stroke="var(--other)" stroke-width="1" opacity=".72"/></pattern>':'');
    const cursor=ranges.map(([a,b])=>line(0,a,0,b,'now')+'<path d="M-4 '+(a-4)+'h8l-4 5Z" class="tip"/>').join('');
    el.innerHTML='<svg role="img" aria-label="'+esc(description)+'" viewBox="0 0 '+W+' '+H+'"><defs>'+defs+'</defs>'+
      base+'<g clip-path="url(#'+id+')">'+blocks+'</g>'+overlay+'<g data-cursor>'+cursor+'</g></svg><div class="lesson-tooltip" hidden></div>';
    const mask=el.querySelector('[data-mask]'),pin=el.querySelector('[data-cursor]');
    return {
      end,
      at(clientX){
        const box=el.getBoundingClientRect();
        return end*clamp(((clientX-box.left)*W/box.width-L)/(R-L),0,1);
      },
      update(t){
        const off=(R-L)*t/end;
        mask.setAttribute('width',3+off+(t>=end?4:0));
        pin.setAttribute('transform','translate('+(L+off)+' 0)');
      }
    };
  }

  function example(el,W){
    const narrow=W<570,tiny=W<350;
    const L=tiny?55:narrow?69:104,R=W-8,dx=(R-L)/14,x=t=>L+t*dx;
    const y0=110,dy=narrow?19:21,gap=10,bh=dy*3-2;
    const row=i=>y0+i*(3*dy+gap),floor=row(2)+bh;
    let ground='',work='';
    const guide=(i,y,k)=>{ground+=txt(L-10,y+4,k,'','end')+track(L,y-9,x(i)-L,18)};
    const mark=(start,duration,k,y,h,title,text='',shade='inside')=>{
      const w=dx*duration;
      work+=rect(x(start),y,Math.max(.9,w-.65),h,fill(k),title+' · '+start+'–'+(start+duration),2.5);
      if(text && w>text.length*(narrow?6.4:7.3)+4) work+=txt(x(start+duration/2),y+h/2+4,text,shade,'middle');
    };
    ground+=txt(0,13,narrow?'Time':'Time units','axis');
    // Every time unit has its own guide, including the midpoint of a two-unit core pass.
    let ticks='';
    for(let t=0;t<=14;t++){
      ground+=txt(x(t),13,t,dx<15?'axis compact-tick':'axis','middle');
      ticks+=line(x(t),23,x(t),floor);
    }
    guide(8,38,'X alone');
    for(const [k,t,len] of [['pre',0,1],['core1',1,2],['core2',3,2],['core3',5,2],['tail',7,.75],['head',7.75,.25]]){
      mark(t,len,k,29,18,'X alone · '+names[k],k.startsWith('core')?'P'+k.at(-1):'');
    }
    // The reference marker is fixed so the serial baseline remains visible during playback.
    ground+=line(x(8),26,x(8),50,'hair')+txt(x(8)+6,42,narrow?'8 units':'Commit at 8','axis');
    ground+=line(0,59,W,59,'hair');
    ground+=txt(L-10,85,'Drafter','','end');
    for(const [letter,start] of [['Y',4],['Z',9]])mark(start,1,'draft',71,20,'Draft '+letter,letter);
    ground+=txt(x(0),85,narrow?'X ready':'X already drafted','axis');
    for(const [i,letter] of ['X','Y','Z'].entries()){
      const y=row(i);
      ground+=txt(1,y+bh/2+4,narrow?letter:'Block '+letter,'strong');
      for(let j=0;j<3;j++){
        ground+=txt(L-10,y+j*dy+dy/2+3,i*3+j,'axis','end');
        ground+=track(x(5*i),y+j*dy,x(14)-x(5*i),dy-2);
      }
      mark(i*5,1,'pre',y,bh,letter+' · prelude','Pre','inside');
      for(let p=0;p<3-i;p++){
        const step=i+p, start=1+step*5;
        for(let j=0;j<3;j++){
          const tip=letter+' · position '+(3*i+j)+' · core pass '+(p+1);
          mark(start,2,'core'+(p+1),y+j*dy,dy-2,tip,j===1?(narrow?'P'+(p+1):'Pass '+(p+1)):'');
        }
        const tag=letter+' · '+(p===2?'final':'intermediate');
        mark(start+2,.75,'tail',y,bh,tag+' coda');
        mark(start+2.75,.25,'head',y,bh,tag+' LM head');
        if(step<2)mark(start+3,2,'wait',y,bh,letter+' waits for '+['Y','Z'][step],narrow?'':'Wait','ink');
      }
    }
    work+=rect(R-2,y0-2,3,bh+4,'var(--label)','Only X commits at time 14',0);
    ground+=txt(R,85,narrow?'X at 14 ↓':'X commits at 14 ↓','bold-number','end');
    const view=paint(el,W,floor+3,L,R,14,ground,work,[[24,floor+2]],
      'X would finish alone at 8. In a mixed-depth batch it waits for Y from 4 to 6 and Z from 9 to 11, then commits at 14.',
      '<g class="unit-grid">'+ticks+'</g>');
    const notes=[
      [1,'X is ready.','The GPU runs its six prelude layers. Y and Z do not exist yet.'],
      [3,'X runs pass 1.','The twelve core layers process all three positions together.'],
      [4,'Read out X.','The coda and the vocabulary head predict where Y should start. X still needs two core passes.'],
      [5,'X waits.','The GPU is busy drafting Y from the first readout.'],
      [6,'X still waits.','Y must pass through the prelude before the two blocks can share the core.'],
      [8,'One shared batch.','X runs pass 2 alongside Y’s pass 1. X alone would finish at time 8.'],
      [9,'Read out X and Y.','The GPU checks X again and uses Y’s first prediction to start Z.'],
      [10,'X and Y wait.','The drafter prepares Z. Both older blocks have another pass to run.'],
      [11,'Z enters the prelude.','The next core batch needs inputs from all three blocks.'],
      [13,'Three depths in one batch.','X runs pass 3, Y runs pass 2 and Z runs pass 1.'],
      [14,'Read out all three blocks.','Only X has finished all three passes. The other predictions are provisional.'],
      [Infinity,'X commits at 14.','Y has already run two passes and Z has run one. The GPU kept working through both waits.']
    ];
    const readout=el.closest('figure').querySelector('.readout');
    let prev;
    return {...view,unit:'units',label:t=>t.toFixed(2)+' units',update(t){
      view.update(t);
      const note=notes.find(a=>t<a[0]);
      if(prev!==note){readout.innerHTML='<b>'+note[1]+'</b> '+note[2];prev=note;}
    }};
  }

  function measured(el,W,c){
    const data=metrics[c], plain=data.plain, tree=data['2dsd'];
    const end=Math.max(plain.round_ms,tree.round_ms),narrow=W<625,tiny=W<390;
    const L=tiny?72:narrow?88:114,R=W-10,x=t=>L+(R-L)*t/end;
    const dy=narrow?17:19,h=dy-4;
    const short={draft:'Draft',pre:'Prelude',core1:'Pass 1',core2:'Pass 2',core3:'Pass 3',core:'Mixed core',tail:'Coda',head:'LM head',other:'Other'};
    const ranges=[],events=[];
    let ground='',work='',y=0;
    const axis=base=>{
      const n=tiny?3:narrow?4:6;
      ground+=txt(0,base,'Time (ms)','axis');
      for(let i=0;i<=n;i++){
        const t=end*i/n;
        ground+=txt(x(t),base,i===0?'0':t.toFixed(1),'axis',i===n?'end':'middle');
      }
    };
    for(const [method,title,keys] of [
      [plain,'DFlash2',['draft','pre','core1','core2','core3','tail','head','other']],
      [tree,'2DSD',['draft','pre','core','tail','head','other']]
    ]){
      const isTree=method===tree;
      ground+=txt(0,y+16,title,'series-name');
      const speed=fmt(method.full_tps)+' tok/s';
      const totals=fmt(method.round_ms)+' ms/round   ·   '+fmt(method.round_tokens)+' tokens/round';
      ground+=txt(R,y+16,narrow?speed:totals+'   ·   '+speed,'strong bold-number','end');
      if(narrow)ground+=txt(0,y+35,totals,'axis');
      const top=y+(narrow?69:50),bottom=top+keys.length*dy-4;
      ranges.push([top-4,bottom+3]);
      for(const [i,key] of keys.entries()){
        const ty=top+i*dy;
        ground+=txt(L-10,ty+h/2+4,narrow?short[key]:names[key],'','end');
        ground+=track(L,ty,x(method.round_ms)-L,h);
      }
      let t=0;
      for(const [i,step] of method.slots.entries()){
        const len=sum(Object.values(step.ms)),start=t;
        ground+=line(x(start),top-5,x(start),bottom+3);
        const mid=x(start+len/2);
        const room=x(start+len)-x(start);
        const tag=room>114?'Step ':'S';
        const label=tag+(i+1)+(isTree&&room>84?' · '+fmt(len)+' ms':'');
        ground+=txt(mid,top-13,label,'axis','middle');
        for(const [row,k] of keys.entries()){
          const ms=step.ms[k];
          const info=title+' · Step '+(i+1)+' · '+names[k]+' · '+fmt(ms)+' ms ('+fmt(t)+'–'+fmt(t+ms)+' ms)';
          // The mixed-depth core uses the color of the step in this three-step window.
          const colorKey = k==='core' ? 'core'+(i+1) : k;
          if(ms>0)work+=rect(x(t),top+row*dy,x(t+ms)-x(t),h,fill(colorKey),info,1.7);
          t+=ms;
        }
        const edge=x(t);
        const emitted={tree:isTree,time:t,amount:step.tokens};
        events.push(emitted);
        work+=line(edge,top-4,edge,bottom+3,'hair');
        const marker=title+' · Step '+(i+1)+' commits '+fmt(step.tokens)+' tokens on average';
        work+=rect(edge-1.3,bottom-1,2.6,7,'var(--label)',marker,1);
        // Labels switch on at the end of each step. Nothing is credited mid-step.
        ground+='<g data-count="'+(events.length-1)+'">'+txt(mid,bottom+20,'+'+fmt(step.tokens)+(narrow?'':' tokens'),'bold-number','middle')+'</g>';
      }
      ground+=line(x(method.round_ms),top-4,x(method.round_ms),bottom+4);
      if(!isTree){
        const note=(x(t)+R)/2;
        ground+=txt(note,top+dy*3,tiny?'One step':'One step per round','axis','middle');
        ground+=txt(note,top+dy*3+17,fmt(t)+' ms','axis','middle');
      }
      y=bottom+34;
      if(!isTree){ground+=line(0,y,W,y,'hair');y+=10;}
    }
    axis(y+5);
    const view=paint(el,W,y+12,L,R,end,ground,work,ranges,
      c+' concurrent request'+(c==='1'?'':'s')+'. Measured mean times. DFlash2 and 2DSD deliver '+fmt(plain.round_tokens)+' and '+fmt(tree.round_tokens)+' tokens per round in '+fmt(plain.round_ms)+' and '+fmt(tree.round_ms)+' milliseconds respectively.');
    const figure=el.closest('figure'),counter=figure.querySelector('.commits');
    const counts=el.querySelectorAll('[data-count]');
    const ratio=k=>(tree[k]/plain[k]).toFixed(2)+'×';
    figure.querySelector('.comparison').innerHTML='At C = '+c+', 2DSD commits <b>'+ratio('round_tokens')+'</b> as many tokens as DFlash2 per round, but takes <b>'+ratio('round_ms')+'</b> as long. It delivers <b>'+ratio('full_tps')+'</b> the throughput.';
    let last=-1;
    return {...view,unit:'ms',label:t=>t.toFixed(2)+' ms',update(t){
      view.update(t);
      const hit=e=>t+1e-7>=e.time;
      const done=events.filter(hit);
      if(last===done.length)return;
      last=done.length;
      counts.forEach((node,j)=>node.setAttribute('visibility',hit(events[j])?'visible':'hidden'));
      const value=k=>fmt(sum(done.filter(e=>e.tree===k).map(e=>e.amount)));
      counter.innerHTML='<span>Tokens committed so far</span><span>DFlash2 <b>'+value(false)+'</b></span><span>2DSD <b>'+value(true)+'</b></span>';
    }};
  }

  // Both drawings replay the same abstract jobs, starting after the first pass of X.
  // Coda + head always issue together. A decision uses the end of the whole readout.
  function roleTimeline(el,W){
    const small=W<600,tiny=W<415;
    const L=tiny?43:small?54:63,R=W-5;
    const h=tiny?27:32,gap=9;
    const upper=56,span=2*h+gap+91,lower=upper+span;
    const read=['tail','head'],draft=['draft','pre','core1'];
    const cost={tail:4,head:2,draft:4,pre:3,core1:5};
    const length={X:[9,9],Y:[8,7],Z:[6,6]};
    const tag={tail:'C',head:'H',draft:'Draft',pre:'Pre',core1:'P1',core2:'P2',core3:'P3',wait:'Wait'};
    const mini={tail:'C',head:'H',draft:'D',pre:'P',core1:'1',core2:'2',core3:'3',wait:''};
    function schedule(adaptive){
      const lanes=[[],[]],notes=[],gates=[];
      const put=(gpu,start,stages,block,job)=>{
        const begin=start;
        for(const k of stages){
          const dur=k==='core2'?length[block][0]:k==='core3'?length[block][1]:cost[k];
          lanes[gpu].push({start,end:start+dur,k,block,job});start+=dur;
        }
        notes.push({gpu,begin,end:start,block,job});
        return start;
      };
      const idle=(gpu,start,end)=>{if(start<end)lanes[gpu].push({k:'wait',start,end});};
      let f=0,at=0,early=false,finish;
      for(const [i,parent] of ['X','Y','Z'].entries()){
        const child=['Y','Z','U'][i],d=1-f;
        // On a switch the verifier starts pass 2 immediately. It must have both
        // this result and the prior verdict before it may issue pass 3.
        const second=at+length[parent][0];
        if(early && second<gates.at(-1).verdict)throw Error('illustration requires pass 2 to span the verdict');
        const verdict=put(f,at,['core2','core3',...read],parent,'Verify');
        const review=put(d,early?gates.at(-1).verdict:at,read,parent,'Review');
        const first=put(d,review,draft,child,'Draft');
        const swap=adaptive && first<verdict;
        gates.push({first,verdict,swap});
        if(!swap)idle(d,first,verdict);
        idle(f,verdict,first);
        at=swap?first:Math.max(first,verdict);
        if(swap)f=d;
        early=swap;finish=verdict;
      }
      return {lanes,notes,gates,finish};
    }
    const models=[schedule(false),schedule(true)];
    const end=models[0].finish,x=t=>L+t*(R-L)/end;
    let ground='',work='';
    const ranges=[];
    const figure=el.closest('figure');
    const legend=figure.querySelector('.lesson-key');
    legend.innerHTML=key.map(k=>'<span><i '+(k==='wait'?'class="hatch"':'style="--ink:var('+ink[k]+')"')+'></i>'+
      ({draft:small?'Draft (D)':'Draft',pre:small?'Prelude (P)':'Prelude',tail:'Coda (C)',head:'LM head (H)',wait:'Wait'}[k]||names[k])+'</span>').join('');
    const row=(top,gpu)=>top+(h+gap)*gpu;
    for(const [j,m] of models.entries()){
      const top=j?lower:upper,bottom=row(top,1)+h;
      ranges.push([top-4,bottom+4]);
      const title=j?'ContinuousLoop':'RelayLoop';
      ground+=txt(0,top-39,title,'series-name');
      ground+=txt(R,top-39,j?(tiny?'Conditional':'Async · conditional switching'):(tiny?'Async · fixed':'Async · fixed roles'),'axis','end');
      for(const [gpu,items] of m.lanes.entries()){
        const y=row(top,gpu);
        const device='GPU '+(gpu?'B':'A');
        ground+=txt(0,y+h/2+4,device,'strong');
        ground+=track(L,y,x(m.finish)-L,h);
        for(const {start,end:stop,k,block,job} of items){
          const w=x(stop)-x(start),isWait=k==='wait';
          const info=device+' · '+(isWait?(j?'Wait for Z’s first pass':'Wait for the verdict'):job+' '+block+' · '+names[k]);
          const fits=w>(small?6:7)*tag[k].length+4;
          const label=fits?tag[k]:mini[k];
          work+=rect(x(start),y,Math.max(1,w-(small?1:2)),h,fill(k,'handoff'),info,small?2:3);
          if(label && w>6)work+=txt(x(start)+w/2-.5,y+h/2+4,label,
            (isWait||k==='tail'?'ink':'inside')+(w<10?' micro':w<21?' slim':''),'middle');
        }
      }
      for(const {gpu,begin,end:stop,block,job} of m.notes){
        const w=x(stop)-x(begin);
        const label=job+' '+block;
        const text=w>(small?5.9:6.6)*label.length+4?label:job==='Review'?(w>=35?'Rev ':'R ')+block:block;
        ground+=txt(x((begin+stop)/2),gpu?bottom+17:top-12,text,w<28?'axis tight':'axis','middle');
      }
      for(const [idx,{first,verdict,swap}] of m.gates.entries()){
        const mark=t=>line(x(t),top-6,x(t),bottom+4,'grid');
        ground+=mark(verdict);
        if(j&&idx<2)ground+=mark(first);
        if(j&&idx<2){
          const t=swap?first:verdict,kind=swap?'Switch':'Keep';
          const cy=bottom+39;
          ground+=line(x(t),bottom+4,x(t),cy-12,'decision-pin');
          ground+=txt(x(t),cy,kind,'bold-number','middle');
        }
      }
      if(!j)ground+=line(0,bottom+34,W,bottom+34,'hair');
    }
    const baseline=lower+h*2+gap+59;
    ground+=line(L,baseline,R,baseline,'hair');
    ground+='<path class="time-tip" d="M'+(R-6)+' '+(baseline-3)+'l6 3-6 3Z"/>';
    ground+=txt(R,baseline+18,'Relative time','axis','end');
    const view=paint(el,W,baseline+23,L,R,end,ground,work,ranges,
      'RelayLoop keeps GPU A as verifier. ContinuousLoop lets B start pass 2 of Y before A returns X, then keeps B as verifier for Z.');
    const [one,two]=models[1].gates;
    const script=[
      [one.first,'Two GPUs, two blocks.','A verifies X. B reviews X, drafts Y and runs its prelude and first pass.'],
      [one.verdict,'Pass 1 wins.','Look at GPU B. It waits above, but starts pass 2 of Y below while A finishes X.'],
      [two.verdict,'Switch roles.','Below, A reviews Y from its first-pass states and drafts Z. B is already partway through verifying Y.'],
      [two.first,'The verdict wins this time.','B has finished Y. It can filter Z before pass 2 as soon as A sends the first-pass states.'],
      [models[1].finish,'Keep the new roles.','B runs passes 2 and 3 of Z. A reviews Z and prepares U. Neither GPU switches back.'],
      [Infinity,'Three blocks verified.','The lower schedule finishes Z first. The verifier changed once, when B took the second pass of Y.']
    ];
    const note=figure.querySelector('.readout');
    let prev;
    return {...view,unit:'units',label:t=>script.find(a=>t<a[0])[1],update(t){
      view.update(t);
      const item=script.find(a=>t<a[0]);
      if(prev!==item){note.innerHTML='<b>'+item[1]+'</b> '+item[2];prev=item;}
    }};
  }

  function player(id,layout,seconds){
    const fig=document.getElementById(id),el=fig.querySelector('.lesson-canvas');
    const play=fig.querySelector('.play'),range=fig.querySelector('input'),clock=fig.querySelector('output');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const picker=fig.querySelector('.segmented');
    let c='1',view,t=0,frame=0,epoch=0,started=false,drag=null;
    function seek(next){
      t=clamp(next,0,view.end);
      view.update(t);
      clock.textContent=view.label(t);
      range.value=String(t);
      range.setAttribute('aria-valuetext',view.label(t));
      const label=frame?'Pause':t>=view.end?'Replay':'Play';
      if(play.textContent!==label)play.textContent=label;
    }
    function pause(){
      cancelAnimationFrame(frame);
      frame=0;
      started=true;
      seek(t);
    }
    function advance(now){
      seek(view.end*(now-epoch)/(1000*seconds));
      if(t<view.end)frame=requestAnimationFrame(advance);
      else pause();
    }
    function start(fromStart=false){
      cancelAnimationFrame(frame);
      started=true;
      if(fromStart || t>=view.end)t=0;
      epoch=performance.now()-seconds*1000*t/view.end;
      frame=requestAnimationFrame(advance);seek(t);
    }
    function redraw(){
      const atEnd=!view||t>=view.end;
      view=layout(el,Math.max(204,el.clientWidth),c);
      range.max=String(view.end);range.step='any';
      seek(atEnd?view.end:t);
    }
    if(picker){
      for(const width of Object.keys(metrics)){
        const b=document.createElement('button');
        b.type='button';b.textContent=width;b.dataset.width=width;
        b.classList.toggle('on',width===c);
        b.setAttribute('aria-pressed',String(width===c));
        b.onclick=()=>{
          if(width===c)return;
          const running=!!frame;
          pause();c=width;
          for(const node of picker.children){
            node.classList.toggle('on',node===b);
            node.setAttribute('aria-pressed',String(node===b));
          }
          redraw();
          if(running)start(true);
        };
        picker.append(b);
      }
    }
    play.onclick=()=>frame?pause():start();
    fig.querySelector('.replay').onclick=()=>start(true);
    range.oninput=()=>{const value=range.valueAsNumber;pause();seek(value);};
    range.onpointerdown=pause;
    range.onfocus=()=>{if(!started)started=true;};
    range.onkeydown=e=>{
      const amount=e.shiftKey ? 1 : (view.unit==='units' ? 0.25 : 0.1);
      const keys={ArrowRight:t+amount,ArrowUp:t+amount,ArrowLeft:t-amount,ArrowDown:t-amount,Home:0,End:view.end};
      if(Object.hasOwn(keys,e.key)){e.preventDefault();pause();seek(keys[e.key]);}
    };
    function tip(e){
      const bubble=el.querySelector('.lesson-tooltip'),text=e.target.dataset.tip;
      bubble.hidden=!text;
      if(!text)return;
      bubble.textContent=text;
      const bounds=el.getBoundingClientRect();
      bubble.style.left=clamp(e.clientX-bounds.left-bubble.offsetWidth/2,0,bounds.width-bubble.offsetWidth)+'px';
      bubble.style.top=(e.clientY-bounds.top-bubble.offsetHeight-11)+'px';
    }
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      pause();drag=e.pointerId;el.setPointerCapture(drag);seek(view.at(e.clientX));tip(e);
    };
    el.onpointermove=e=>{
      if(drag===e.pointerId){seek(view.at(e.clientX));el.querySelector('.lesson-tooltip').hidden=true;}
      else if(drag===null)tip(e);
    };
    el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{drag=null;};
    el.onpointerleave=()=>{el.querySelector('.lesson-tooltip').hidden=true;};
    redraw();
    let lastWidth=el.clientWidth;
    new ResizeObserver(()=>{
      if(lastWidth===el.clientWidth)return;
      lastWidth=el.clientWidth;redraw();
    }).observe(el);
    // Show a complete still on first paint, in print and with reduced motion.
    new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting&&frame)pause();
      else if(!started && entry.intersectionRatio>=.45 && !reduced.matches)start(true);
    },{threshold:[0,.45]}).observe(el);
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&frame)pause();});
    window.addEventListener('beforeprint',()=>{pause();seek(view.end);});
  }
  player('pass-wait',example,14);
  player('round-cost',measured,13);
  player('handoff',roleTimeline,16);
  const factor=(c,k)=>(metrics[c]['2dsd'][k]/metrics[c].plain[k]).toFixed(2);
  const high=Math.max(...Object.keys(metrics).map(Number));
  const coreTime=(c,method)=>fmt(sum(metrics[c][method].slots.map(slot=>
    sum(Object.entries(slot.ms).filter(([k])=>k.startsWith('core')).map(([,ms])=>ms)))));
  document.getElementById('round-takeaway').textContent=
    'As concurrency rises from 1 to '+high+', the ratio of tokens per round changes from '+factor(1,'round_tokens')+'× to '+factor(high,'round_tokens')+'×. The time ratio grows from '+factor(1,'round_ms')+'× to '+factor(high,'round_ms')+'×. Look at the core alone. At '+high+' requests, the three mixed batches take '+coreTime(high,'2dsd')+' ms, compared with '+coreTime(high,'plain')+' ms for the three passes of DFlash2.';
})();
