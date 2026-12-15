/* Each timeline uses a single reveal mask. Only the round comparison uses measured times. */
(() => {
  'use strict';
  const metrics = window.roundTimings;
  const fmt = n => n.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
  const sum = xs => xs.reduce((a,b) => a+b,0);
  const clamp = (n,lo,hi) => Math.min(hi,Math.max(lo,n));
  const ink = {draft:'--draft',pre:'--pre',core1:'--pass1',core2:'--pass2',core3:'--pass3',
    tail:'--read',other:'--other'};
  const names = {draft:'DFlash2 draft',pre:'Prelude',core1:'Core pass 1',core2:'Core pass 2',
    core3:'Core pass 3',core:'Mixed core',tail:'Coda+head/review',other:'Other time',wait:'Waiting for the next batch'};
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const txt = (x,y,s,cls='',anchor='start') => '<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'">'+esc(s)+'</text>';
  const line = (x,y,x2,y2,cls='grid') => '<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" class="'+cls+'"/>';
  const rect = (x,y,w,h,fill,tip='',r=3) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+Math.min(w/3,r)+'" fill="'+fill+'"'+(tip?' data-tip="'+esc(tip)+'"':'')+'/>';
  const track = (x,y,w,h) => rect(x,y,w,h,'var(--faint)');
  const fill = (name,figure='pass-wait') => name==='wait'?'url(#'+figure+'-reveal-wait)':'var('+ink[name]+')';
  const key = ['draft','pre','core1','core2','core3','tail','wait'];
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
    for(const [k,t,len] of [['pre',0,1],['core1',1,2],['core2',3,2],['core3',5,2],['tail',7,1]]){
      mark(t,len,k,29,18,'X alone · '+names[k],k.startsWith('core')?'P'+k.at(-1):k==='tail'?'C+H':'',k==='tail'?'ink on-orange':'inside');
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
        mark(start+2,1,'tail',y,bh,tag+' '+names.tail,'C+H','ink on-orange');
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
    const L=tiny?94:narrow?104:114,R=W-10,x=t=>L+(R-L)*t/end;
    const dy=narrow?17:19,h=dy-4;
    const short={draft:'Draft',pre:'Prelude',core1:'Pass 1',core2:'Pass 2',core3:'Pass 3',core:'Mixed core',tail:'Coda+head/review',other:'Other'};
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
      [plain,'DFlash2',['draft','pre','core1','core2','core3','tail','other']],
      [tree,'2DSD',['draft','pre','core','tail','other']]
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
        ground+=txt(L-10,ty+h/2+4,narrow?short[key]:names[key],key==='tail'?(tiny?'merged small':narrow?'merged compact':'merged'):'','end');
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
          // Keep the raw measurements separate and merge only the displayed interval.
          const ms=k==='tail'?step.ms.tail+step.ms.head:step.ms[k];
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

  // [block, physical GPU, job, start, successive stage boundaries].
  // Fixed work per stage. Stripes show the time before an input becomes available.
  function handoffSchedule(){
    const {draft,pre,pass,readout}=dualGpuStageWidths;
    // Illustrative readiness times, relative to the end of each review.
    const inputWait={Y:8,Z:4};
    const rows=[],turns=[],waits=[];
    function add(id,gpu,job,start,...durations){
      const row=[id,gpu,job,start];
      for(const dt of durations)row.push(row.at(-1)+dt);
      rows.push(row);
      return row.at(-1);
    }
    let verifier=0,reviewStart=0,parent='X';
    let verdict=add(parent,verifier,'verify',0,pass,pass,readout);
    for(const child of ['Y','Z','U','V']){
      const producer=1-verifier;
      const reviewed=add(parent,producer,'review',reviewStart,readout);
      const draftStart=reviewed+(inputWait[parent]??0);
      if(draftStart>reviewed)waits.push({gpu:producer,from:reviewed,to:draftStart,child,inputs:true});
      const first=add(child,producer,'draft',draftStart,draft,pre,pass);
      const swap=first<verdict;
      if(first>verdict)waits.push({gpu:verifier,from:verdict,to:first,child,inputs:false});
      if(swap)verifier=producer;
      turns.push({parent,child,first,verdict,swap,verifier:verifier?'B':'A'});
      reviewStart=Math.max(first,verdict);
      verdict=add(child,verifier,'verify',first,pass,pass,readout);
      parent=child;
    }
    const end=rows.find(r=>r[0]==='U'&&r[2]==='verify').at(-1);
    return {end,rows:rows.filter(r=>r[3]<end),turns:turns.filter(t=>t.first<=end),waits};
  }
  function roleTimeline(el,W){
    const panel=el.closest('figure');
    const sequence={
      draft:['draft','pre','core1'],review:['tail'],verify:['core2','core3','tail']
    };
    const letters={draft:'D',pre:'P',core1:'P1',core2:'P2',core3:'P3',tail:'C+H'};
    const jobs={draft:'Draft',review:'Review',verify:'Verify'};
    const short={draft:'Draft',review:'Rev',verify:'Verify'};
    const {end,rows,turns,waits}=handoffSchedule();
    const narrow=W<580,tiny=W<400;
    const L=tiny?42:narrow?52:64,R=W-4;
    const scale=(R-L)/end;
    const x=t=>L+scale*t;
    const top=53,h=narrow?31:39,gap=26,bottom=top+h*2+gap;
    const decisionY=bottom+57;
    panel.querySelector('.lesson-key').innerHTML=key.map(k=>{
      if(k==='wait')return waits.length?'<span><i class="hatch"></i>Wait</span>':'';
      const label=names[k]+(k.startsWith('core')?'':' ('+letters[k]+')');
      return '<span><i style="--ink:var('+ink[k]+')"></i>'+label+'</span>';
    }).join('');
    let ground=txt(0,16,'ContinuousLoop','series-name')+txt(R,16,'Relative time →','axis','end');
    let work='',overlay='';
    for(const gpu of [0,1]){
      const y=top+gpu*(h+gap);
      const lane=rows.filter(r=>r[1]===gpu);
      ground+=txt(0,y+h/2+4,gpu?'GPU B':'GPU A','strong');
      ground+=track(L,y,R-L,h);
      for(const wait of waits){
        if(wait.gpu!==gpu||wait.from>=end)continue;
        const reason=wait.inputs?'draft inputs for '+wait.child:wait.child+'’s first pass';
        const tip=(gpu?'GPU B':'GPU A')+' · Wait for '+reason;
        const bar=rect(x(wait.from),y,x(wait.to)-x(wait.from),h,fill('wait','handoff'),tip,0);
        work+=bar.replace('<rect ','<rect data-stage="wait" ');
      }
      for(const [id,,job,...times] of lane){
        const a=x(times[0]),b=x(Math.min(end,times.at(-1))),room=b-a;
        const label=jobs[job]+' '+id;
        const text=room<11||times.at(-1)>end?'':room>=label.length*6.5+3?label:
          room>=short[job].length*5.7+11?short[job]+' '+id:job==='review'&&id!=='X'?'':id;
        if(text)ground+=txt((a+b)/2,gpu?bottom+17:top-10,text,room<48?'axis tight':'axis','middle');
        for(const [i,k] of sequence[job].entries()){
          if(times[i]>=end)break;
          const left=x(times[i]),width=scale*(times[i+1]-times[i]);
          const tip=(gpu?'GPU B':'GPU A')+' · '+label+' · '+names[k];
          const bar=rect(left,y,width,h,fill(k),tip,Math.min(2.8,width*.09));
          work+=bar.replace('<rect ','<rect data-stage="'+k+'" data-block="'+id+'" data-job="'+job+'" ');
          const visible=Math.min(width,R-left),cx=left+visible/2,cy=y+h/2;
          if(k==='tail'&&visible<24){
            work+='<g transform="translate('+cx+' '+cy+') rotate(-90)">'+
              txt(0,3,letters[k],'ink on-orange slim','middle')+'</g>';
          }else if(visible>=(k.startsWith('core')?13:7)){
            work+=txt(cx,cy+4,letters[k],(k==='tail'?'ink on-orange':'inside')+
              (visible<18?' slim':''),'middle');
          }
        }
      }
    }
    for(const [i,{first,verdict,swap,verifier}] of turns.entries()){
      const cx=x(first),cls=swap?'switch':'keep';
      const firstOnA=swap?verifier==='A':verifier==='B';
      const ax=firstOnA?cx:x(verdict),bx=firstOnA?x(verdict):cx;
      const middle=top+h+gap/2;
      // Connect the two finishing edges. Reveal the span along with the stages.
      work+='<path class="finish-span '+cls+'" d="M'+ax+' '+(top+h)+' V'+middle+' H'+bx+' V'+(top+h+gap)+'"/>';
      const title=(swap?(narrow?'Switch ':'Switch to '):'Keep ')+verifier;
      // Reserve room for the rightmost callout on narrow screens.
      const half=tiny?20:narrow?25:38;
      const labelX=Math.min(cx,R-half-(turns.length-1-i)*(2*half+7));
      overlay+='<g class="handoff-mark '+cls+'" data-at="'+first+'">'+
        line(cx,bottom+21,labelX,decisionY-15,'decision-pin')+
        txt(labelX,decisionY,title,'action','middle')+
        txt(labelX,decisionY+17,swap?'P1 first':'Verdict first','order','middle')+'</g>';
    }
    // Clip the drawing, keeping the last pass at its full width underneath.
    ground+='<defs><clipPath id="handoff-window"><rect x="'+L+'" y="'+top+'" width="'+(R-L)+'" height="'+(bottom-top)+'"/></clipPath></defs>';
    const windowed='<g clip-path="url(#handoff-window)">'+work+'</g>';
    const labels=turns.map(({child,swap,verifier})=>
      (swap?'Switch to ':'Keep ')+verifier+' for '+child+'.');
    const view=paint(el,W,decisionY+24,L,R,end,ground,windowed,[[top-4,bottom+4]],
      'ContinuousLoop. A runs pass 2 of X as B begins its review. '+labels.join(' '),overlay);
    const markers=[...el.querySelectorAll('[data-at]')];
    const steps=[[0,'Two views of X.','A runs pass 2 of X while B reads out pass 1 to draft Y.']];
    for(const {parent,child,first,verdict,swap,verifier} of turns){
      const other=verifier==='A'?'B':'A';
      if(swap){
        steps.push([first,'Switch to '+verifier+'.',
          verifier+' finishes P1 of '+child+' before '+other+' finishes verifying '+parent+'. '+verifier+' starts P2 immediately.']);
      }else{
        if(verdict<first)steps.push([verdict,verifier+' waits.',
          verifier+' has finished verifying '+parent+', but '+other+' is still running P1 of '+child+'.']);
        steps.push([first,'Keep '+verifier+'.',
          verifier+' already has the verdict on '+parent+' when '+other+' finishes P1 of '+child+'. '+verifier+' takes '+child+' for P2.']);
      }
    }
    for(const wait of waits){
      if(!wait.inputs)continue;
      const gpu=wait.gpu?'B':'A';
      steps.push([wait.from,gpu+' waits.','The review is complete. '+gpu+' still needs the draft inputs for '+wait.child+'.']);
      steps.push([wait.to,'Inputs ready.',gpu+' starts drafting '+wait.child+'.']);
    }
    steps.sort((a,b)=>a[0]-b[0]);
    const note=panel.querySelector('.readout');
    const step=t=>steps.findLast(row=>t>=row[0]);
    let prev;
    return {...view,unit:'units',label:t=>step(t)[1],update(t){
      view.update(t);
      for(const marker of markers)marker.classList.toggle('pending',t<Number(marker.dataset.at));
      const item=step(t);
      if(item!==prev){note.innerHTML='<b>'+item[1]+'</b> '+item[2];prev=item;}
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
