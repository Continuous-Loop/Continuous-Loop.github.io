/* Each timeline uses a single reveal mask. Only the round comparison uses measured times. */
(() => {
  'use strict';
  const metrics = window.roundTimings;
  const fmt = n => n.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
  const sum = xs => xs.reduce((a,b) => a+b,0);
  const clamp = (n,lo,hi) => Math.min(hi,Math.max(lo,n));
  const ink = {draft:'--draft',pre:'--pre',core1:'--pass1',core2:'--pass2',core3:'--pass3',
    tail:'--read',other:'--other'};
  const names = {...loopStageNames,draft:'DFlash2 draft',core:'Mixed loops',
    other:'Other time',wait:'Waiting for the next batch'};
  const preVerify='Post-Loop (Pre-verify)',finalVerify='Post-Loop (Final-verify)';
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const txt = (x,y,s,cls='',anchor='start') => '<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'">'+esc(s)+'</text>';
  const line = (x,y,x2,y2,cls='grid') => '<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" class="'+cls+'"/>';
  const rect = (x,y,w,h,fill,tip='',r=3) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+Math.min(w/3,r)+'" fill="'+fill+'"'+(tip?' data-tip="'+esc(tip)+'"':'')+'/>';
  const track = (x,y,w,h) => rect(x,y,w,h,'var(--faint)');
  const fill = (name,figure='pass-wait') => name==='wait'?'url(#'+figure+'-reveal-wait)':'var('+ink[name]+')';
  const key = ['draft','pre','core1','core2','core3','tail','wait'];
  document.querySelector('#pass-wait .lesson-key').innerHTML=key.map(k=>'<span><i '+(k==='wait'?'class="hatch"':'style="--ink:var('+ink[k]+')"')+'></i>'+(k==='wait'?'Waiting':names[k])+'</span>').join('');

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
    const firstGap=dx<18?16:0,draftY=85+firstGap;
    const y0=draftY+25+(dx<30?17:0),dy=narrow?19:21,gap=10,bh=dy*3-2;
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
      mark(t,len,k,29,18,'X alone · '+names[k],k.startsWith('core')?(narrow?'L'+k.at(-1):names[k]):k==='tail'?'Post':'Pre',k==='tail'?'ink on-orange':'inside');
    }
    ground+=line(0,draftY-26,W,draftY-26,'hair');
    ground+=txt(L-10,draftY,'Drafter','','end');
    for(const [letter,start] of [['Y',4],['Z',9]])mark(start,1,'draft',draftY-14,20,'Draft '+letter,letter);
    ground+=txt(x(0),draftY,narrow?'X ready':'X already drafted','axis');
    for(const [i,letter] of ['X','Y','Z'].entries()){
      const y=row(i);
      ground+=txt(1,y+bh/2+4,narrow?letter:'Block '+letter,'strong');
      for(let j=0;j<3;j++){
        ground+=txt(L-10,y+j*dy+dy/2+3,i*3+j,'axis','end');
        ground+=track(x(5*i),y+j*dy,x(14)-x(5*i),dy-2);
      }
      mark(i*5,1,'pre',y,bh,letter+' · '+names.pre,'Pre','inside');
      for(let p=0;p<3-i;p++){
        const step=i+p, start=1+step*5;
        for(let j=0;j<3;j++){
          const tip=letter+' · position '+(3*i+j)+' · '+names['core'+(p+1)];
          mark(start,2,'core'+(p+1),y+j*dy,dy-2,tip,j===1?(narrow?'L'+(p+1):names['core'+(p+1)]):'');
        }
        const tag=letter+' · '+(p===2?'final':'intermediate');
        mark(start+2,1,'tail',y,bh,tag+' '+names.tail,'Post','ink on-orange');
        if(step<2)mark(start+3,2,'wait',y,bh,letter+' waits for '+['Y','Z'][step],narrow?'':'Wait','ink');
      }
    }
    // Reveal each label as a whole, after its own final Post-Loop.
    const commit=(time,y1,y2,tx,ty,anchor)=>
      '<g data-commit="'+time+'" visibility="hidden">'+line(x(time),y1,x(time),y2,'commit-edge')+
      txt(tx,ty,'X Commits at '+time,'bold-number commit-label',anchor)+'</g>';
    const labels=commit(8,27,49,firstGap?x(8):x(8)+7,firstGap?63:42,firstGap?'end':'start')+
      commit(14,y0-2,y0+bh+2,R-5,dx<30?y0-7:draftY,'end');
    const view=paint(el,W,floor+3,L,R,14,ground,work,[[24,floor+2]],
      'X would finish alone at 8. In a mixed-depth batch it waits for Y from 4 to 6 and Z from 9 to 11, then commits at 14.',
      '<g class="unit-grid">'+ticks+'</g>'+labels);
    const commits=el.querySelectorAll('[data-commit]');
    const svg=el.querySelector('svg');
    commits.forEach(node=>svg.append(node));
    const notes=[
      [1,'X enters Pre-Loop.','The GPU runs six layers to prepare X for Loop 1. Y and Z do not exist yet.'],
      [3,'X runs Loop 1.','The twelve core layers process all three positions together.'],
      [4,'Post-Loop reads out X.','The model predicts where Y should start. X still needs Loop 2 and Loop 3.'],
      [5,'X waits.','The GPU drafts Y from the first readout.'],
      [6,'X still waits.','Y must finish Pre-Loop before the blocks can share the core.'],
      [8,'One shared batch.','X runs Loop 2 alongside Y’s Loop 1.'],
      [9,'Post-Loop checks X and Y.','The GPU uses Y’s first prediction to start Z.'],
      [10,'X and Y wait.','The drafter prepares Z. Both older blocks still need the core.'],
      [11,'Z enters Pre-Loop.','The next batch needs inputs from all three blocks.'],
      [13,'Three depths in one batch.','X runs Loop 3, Y runs Loop 2 and Z runs Loop 1.'],
      [14,'Post-Loop checks all three blocks.','Only X has finished Loop 3. The other predictions are provisional.'],
      [Infinity,'X commits.','Y has finished Loop 2 and Z has finished Loop 1. The GPU kept working through both waits.']
    ];
    const readout=el.closest('figure').querySelector('.readout');
    let prev;
    return {...view,unit:'units',label:t=>t.toFixed(2)+' units',update(t){
      view.update(t);
      for(const node of commits)node.setAttribute('visibility',t>=Number(node.dataset.commit)?'visible':'hidden');
      const note=notes.find(a=>t<a[0]);
      if(prev!==note){readout.innerHTML='<b>'+note[1]+'</b> '+note[2];prev=note;}
    }};
  }

  function measured(el,W,c){
    const data=metrics[c], plain=data.plain, tree=data['2dsd'];
    const end=Math.max(plain.round_ms,tree.round_ms),narrow=W<625,tiny=W<390;
    const L=tiny?94:narrow?104:114,R=W-10,x=t=>L+(R-L)*t/end;
    const dy=narrow?17:19,h=dy-4;
    const short={...names,draft:'Draft',other:'Other'};
    // Difference of rounded counters keeps the displayed steps and total in sync.
    const displayedSpan=(a,b)=>(Math.round(b*100)-Math.round(a*100))/100;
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
      const speed=fmt(method.decode_tps)+' decode tok/s';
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
      let t=0,cumulative=0;
      for(const [i,step] of method.slots.entries()){
        const len=sum(Object.values(step.ms)),start=t;
        ground+=line(x(start),top-5,x(start),bottom+3);
        const mid=x(start+len/2);
        const room=x(start+len)-x(start);
        const tag=room>114?'Step ':'S';
        const label=tag+(i+1)+(isTree&&room>84?' · '+fmt(displayedSpan(start,start+len))+' ms':'');
        ground+=txt(mid,top-13,label,'axis','middle');
        for(const [row,k] of keys.entries()){
          // Scale the whole profile uniformly and combine the last two components visually.
          const ms=k==='tail'?step.ms.tail+step.ms.head:step.ms[k];
          const info=title+' · Step '+(i+1)+' · '+names[k]+' · '+fmt(displayedSpan(t,t+ms))+' ms ('+fmt(t)+'–'+fmt(t+ms)+' ms)';
          // The mixed-depth core uses the color of the step in this three-step window.
          const colorKey = k==='core' ? 'core'+(i+1) : k;
          if(ms>0)work+=rect(x(t),top+row*dy,x(t+ms)-x(t),h,fill(colorKey),info,1.7);
          t+=ms;
        }
        const edge=x(t);
        const increment=displayedSpan(cumulative,cumulative+step.tokens);
        cumulative+=step.tokens;
        const emitted={tree:isTree,time:t,amount:increment};
        events.push(emitted);
        work+=line(edge,top-4,edge,bottom+3,'hair');
        const marker=title+' · Step '+(i+1)+' · '+fmt(increment)+' equivalent tokens';
        work+=rect(edge-1.3,bottom-1,2.6,7,'var(--label)',marker,1);
        // Labels switch on at the end of each step. Nothing is credited mid-step.
        ground+='<g data-count="'+(events.length-1)+'">'+txt(mid,bottom+20,'+'+fmt(increment)+(narrow?'':' tokens'),'bold-number','middle')+'</g>';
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
      c+' concurrent request'+(c==='1'?'':'s')+' per GPU. Scaled stages. DFlash2 and 2DSD average '+fmt(plain.round_tokens)+' and '+fmt(tree.round_tokens)+' equivalent tokens per round in '+fmt(plain.round_ms)+' and '+fmt(tree.round_ms)+' milliseconds respectively.');
    const figure=el.closest('figure'),counter=figure.querySelector('.commits');
    const counts=el.querySelectorAll('[data-count]');
    const ratio=k=>(tree[k]/plain[k]).toFixed(2)+'×';
    figure.querySelector('.comparison').innerHTML='At C = '+c+', 2DSD averages <b>'+ratio('round_tokens')+'</b> as many equivalent tokens per round as DFlash2, but takes <b>'+ratio('round_ms')+'</b> as long. It delivers <b>'+ratio('decode_tps')+'</b> the decode throughput.';
    let last=-1;
    return {...view,unit:'ms',label:t=>t.toFixed(2)+' ms',update(t){
      view.update(t);
      const hit=e=>t+1e-7>=e.time;
      const done=events.filter(hit);
      if(last===done.length)return;
      last=done.length;
      counts.forEach((node,j)=>node.setAttribute('visibility',hit(events[j])?'visible':'hidden'));
      const value=k=>fmt(sum(done.filter(e=>e.tree===k).map(e=>e.amount)));
      counter.innerHTML='<span>Equivalent tokens so far</span><span>DFlash2 <b>'+value(false)+'</b></span><span>2DSD <b>'+value(true)+'</b></span>';
    }};
  }

  function dualGpuLegend(el){
    const swatch=color=>'<i style="--ink:var('+color+')"></i>';
    el.closest('figure').querySelector('.lesson-key').innerHTML=key.slice(0,-2).map(k=>
      '<span>'+swatch(ink[k])+names[k]+'</span>').join('')+
      '<span>'+swatch('--review')+preVerify+'</span><span>'+swatch(ink.tail)+finalVerify+'</span>'+
      '<span>'+swatch(ink.other)+'Other</span><span><i class="hatch"></i>Waiting</span>';
  }

  // Four lanes in each schedule, ordered A/R1, A/R2, B/R1, B/R2.
  // A missing row waits for the next handoff while its peer can keep running.
  const scenarios=['Both hit','One miss','Both miss'];
  function batchSchedule(misses,lockstep){
    const {draft,pre,pass,readout}=dualGpuStageWidths;
    const widths={draft,pre,core1:pass,core2:pass,core3:pass,review:readout,tail:readout,ship:5,write:4};
    const stages=[],cursor=[0,0,0,0],requests=[0,1];
    const A=[0,1],B=[2,3];
    function run(lane,block,...kinds){
      for(const kind of kinds){
        const from=cursor[lane],to=from+widths[kind];
        stages.push({lane,block,kind,from,to});
        cursor[lane]=to;
      }
    }
    function wait(lane,to,reason,label=''){
      if(cursor[lane]>=to)return;
      stages.push({lane,block:'',kind:'wait',from:cursor[lane],to,reason,label});
      cursor[lane]=to;
    }
    const write=()=>B.forEach(lane=>run(lane,'','write'));
    const prepare=(r,block)=>run(B[r],block,'draft','pre','core1');
    const partial=misses===1&&!lockstep;
    const recoverFirst=misses>0&&!partial;
    if(recoverFirst){
      write();
      if(misses===2)prepare(0,'X₁');
      prepare(1,'X₂');
      wait(B[0],cursor[B[1]],'X₁ is ready and waits for X₂','X₁ ready');
      for(const lane of A){
        const label=misses===2?'Waiting for both':'Waiting for X₂';
        wait(lane,cursor[B[1]],label,label);
      }
    }

    // Only ready rows take part in A's verification and B's Pre-verify.
    // Both rows then share B's draft, Pre-Loop and Loop 1, including rebuilds.
    function advance(current,next,writeBack){
      const handoff=cursor[A[0]];
      for(const r of requests){
        if(!current[r])continue;
        run(A[r],current[r],'ship','core2','core3','tail');
        run(B[r],current[r],'ship');
      }
      const commit=cursor[A[0]];
      if(!current[1]){
        wait(A[1],commit,'X₂ can join A at the next handoff','Waiting for next batch');
        wait(B[1],cursor[B[0]],'B hands off X₁');
      }
      if(writeBack)write();
      for(const r of requests){
        if(current[r])run(B[r],current[r],'review');
        else wait(B[r],cursor[B[0]],'B checks X₁ before batching both drafts');
      }
      const draftAt=cursor[B[0]];
      for(const r of requests){
        prepare(r,next[r]);
        wait(B[r],commit,'Waiting for A to finish verification');
      }
      return {handoff,commit,draftAt,draftEnd:draftAt+draft};
    }
    const next=['Y₁',partial?'X₂':'Y₂'];
    const first=advance(['X₁',partial?null:'X₂'],next,!(lockstep&&recoverFirst));
    // The same time window in all three examples, through a lockstep recovery
    // and verification. Subsequent predictions hit, so Y₁ can run with X₂.
    const end=widths.write+draft+pre+pass+widths.ship+2*pass+readout;
    const second=first.commit<end ? advance(next,['Z₁',partial?'Y₂':'Z₂'],true) : null;
    return {stages,first,second,end};
  }

  function batchTimeline(el,W,scenario){
    const misses=scenarios.indexOf(scenario);
    const lock=batchSchedule(misses,true),async=batchSchedule(misses,false);
    const end=lock.end,narrow=W<560,tiny=W<355;
    const L=tiny?58:narrow?70:87,R=W-4,x=t=>L+(R-L)*t/end;
    const h=narrow?23:27,pitch=4*h+82;
    const ranges=[],notes=[],stops=[];
    let base='',work='',overlay='';
    dualGpuLegend(el);
    const phases={...names,review:preVerify,tail:finalVerify,ship:'Handoff',write:'Write back context'};
    for(const [i,schedule] of [lock,async].entries()){
      const {stages,first}=schedule,top=i*pitch,title=i?'Async':'Lockstep';
      const edge=x(first.commit);
      const y=[0,1,2,3].map(lane=>top+38+lane*(h+2)+(lane>=2?7:0)),bottom=y[3]+h;
      base+=txt(0,top+17,title,'series-name');
      for(const [lane,yy] of y.entries()){
        if(lane%2===0)base+=txt(0,yy+h+5,lane===0?'GPU A':'GPU B','strong');
        base+=txt(L-5,yy+h/2+4,lane%2?'R2':'R1','axis','end')+track(L,yy,R-L,h);
      }
      if(i===0)base+=line(0,bottom+12,W,bottom+12,'hair');
      ranges.push([y[0]-4,bottom+2]);
      for(const {lane,kind,from,to,block,reason,label} of stages){
        if(from>=end)continue;
        const left=x(from),width=x(Math.min(to,end))-left;
        const k=kind==='ship'||kind==='write'?'other':kind;
        const device=(lane<2?'GPU A':'GPU B')+' · Request '+(lane%2+1);
        const activity=kind==='draft'&&block.startsWith('X')?'Rebuild':phases[kind];
        const tip=title+' · '+device+' · '+(block?block+' · ':'')+(reason||activity);
        const color=k==='review'?'var(--review)':fill(k,'batch-policy');
        work+=rect(left,y[lane],width,h,color,tip,k==='other'||k==='wait'?0:2.8)
          .replace('<rect ','<rect data-stage="'+kind+'" data-lane="'+lane+'" data-block="'+block+'" ');
        const mid=left+width/2,cy=y[lane]+h/2;
        if(k==='wait'){
          if(label&&width>label.length*(narrow?5:6.5)+2)work+=txt(mid,cy,label,'wait-id','middle');
        }else if(k!=='other'&&block){
          work+=txt(mid,cy,block,'block-id'+(k==='tail'||k==='review'?' on-orange':''),'middle');
        }
      }
      overlay+='<g class="verified" data-at="'+first.commit+'">'+
        txt(edge-6,top+17,'X₁ commits','bold-number','end')+
        line(edge,top+10,edge,bottom,'finish-edge')+'</g>';
      if(i===1&&first.commit<lock.first.commit){
        // Keep the lead above the lanes so it never hides the following batch.
        const right=x(lock.first.commit),mid=(edge+right)/2,cy=top+25;
        const a=edge+4,b=right-4;
        overlay+='<g class="lead" data-at="'+first.commit+'">'+
          line(right,38+h,right,bottom,'finish-guide')+
          '<path class="lead-arrow" d="M'+a+' '+cy+'H'+b+' M'+(a+5)+' '+(cy-4)+'l-5 4 5 4 M'+(b-5)+' '+(cy-4)+'l5 4 -5 4"/>'+
          txt(mid,top+15,right-edge<143?'1 rebuild':'One rebuild earlier','lead-title','middle')+'</g>';
      }
    }
    const axisY=2*pitch-9;
    base+=line(L,axisY,R-98,axisY,'hair')+txt(R,axisY+4,'Relative time →','axis','end');
    if(misses===1){
      notes.push([0,'X₁ is ready.','Lockstep makes both rows on A wait. Async starts X₁ on A while request 2 waits for the next handoff.'],
        [async.first.draftAt,'One batch on GPU B.','B drafts Y₁ and rebuilds X₂ together while A verifies X₁.'],
        [lock.first.handoff,'Lockstep hands off X₁ and X₂.','In async, A is already finishing X₁.'],
        [async.first.commit,'Async commits X₁.','The prediction for Y₁ holds. A can verify Y₁ alongside the rebuilt X₂ while B runs Pre-verify on both.'],
        [async.second.draftAt,'B starts Z₁ and Y₂ together.','Request 1 is now one block ahead of request 2. In lockstep, B is still preparing Y₁ and Y₂.'],
        [end,'Lockstep commits X₁.','By now, async has drafted Z₁ and started its first loop. A is already running Loop 3 on Y₁ and X₂.']);
      for(const at of [async.first.draftAt,lock.first.handoff,async.first.commit,async.second.draftEnd]){
        stops.push({at,ms:at===async.first.commit?1800:1000});
      }
    }else if(misses===2){
      notes.push([0,'Both requests need a rebuild.','B rebuilds X₁ and X₂ together. Neither schedule has work for A yet.'],
        [lock.first.handoff,'Both rebuilds are ready.','A can now start Loop 2 for both requests.'],
        [end,'Both finish together.','With no ready request, GPU A had to wait for the rebuild in both schedules.']);
    }else{
      notes.push([0,'Both requests are ready.','A verifies X₁ and X₂ while B uses their Loop 1 outputs to prepare Y₁ and Y₂.'],
        [lock.first.commit,'Both schedules commit X₁ and X₂ together.','A moves on to Y₁ and Y₂ while B prepares Z₁ and Z₂.']);
    }
    const view=paint(el,W,pitch*2,L,R,end,base,work,ranges,
      'Lockstep and async, two requests on each GPU. '+notes.map(n=>n[2]).join(' '),overlay);
    const marks=el.querySelectorAll('[data-at]'),cursors=el.querySelector('[data-cursor]');
    const readout=el.closest('figure').querySelector('.readout');
    let last;
    return {...view,unit:'units',stops,label:()=>last[1],update(t){
      view.update(t);
      cursors.setAttribute('visibility',t===end?'hidden':'visible');
      marks.forEach(m=>m.setAttribute('visibility',t>=+m.dataset.at?'visible':'hidden'));
      const note=notes.findLast(([at])=>t>=at);
      if(note!==last){readout.innerHTML='<b>'+note[1]+'</b> '+note[2];last=note;}
    }};
  }

  // One continuous illustration. Reference: GSM8K, C=16, adaptive steps 25–28.
  // Compute widths are shared. Only exposed handoffs, dispatch and readback
  // use schematic spacing. All lengths below are drawing units, not ms.
  function handoffSchedule(){
    const {draft,pre,pass,readout}=dualGpuStageWidths;
    const widths={draft,pre,core1:pass,core2:pass,core3:pass,tail:readout};
    const rows=[],turns=[];
    function add(gpu,id,job,start,...parts){
      let end=start;
      const stages=[];
      for(const part of parts){
        const [kind,duration,detail]=typeof part==='string'?[part,widths[part]]:part;
        stages.push({kind,detail,from:end,to:end+duration});
        end+=duration;
      }
      rows.push({gpu,id,job,start,end,stages});
      return end;
    }
    const other=(dt,detail)=>['other',dt,detail];
    // A single visible handoff separates consecutive final and shallow readouts.
    const exchange=other(8,'Read back the result and hand off the next block');
    const readback=other(2,'Read back the result');
    let available=add(1,'W','previous',0,'core3','tail',exchange);
    let firstEnd=add(0,'X','first',10,'pre','core1');
    let parent='X',verifier=0,afterKeep=false;
    // Y's verdict arrives before the new P1. Its receiver runs after the wait.
    for(const [child,finish] of [['Y',exchange],['Z',readback],['U',exchange]]){
      const producer=1-verifier;
      // Consecutive local passes run directly. Only a remote P1 needs a receive.
      const p2Start=afterKeep?available:firstEnd;
      const p2End=add(verifier,parent,'second',p2Start,
        ...(afterKeep?[other(2,'Receive Loop 1 state')]:[]),'core2');
      if(p2End<available)add(verifier,parent,'wait',p2End,['wait',available-p2End,'Parent verdict']);
      // Compare the two compute edges. The following transfer still takes time.
      const verifyEnd=add(verifier,parent,'final',Math.max(p2End,available),'core3','tail');
      const ready=add(verifier,parent,'handoff',verifyEnd,finish);
      // The reviewer needs both the actual P1 output and the parent verdict.
      const reviewStart=Math.max(firstEnd,available);
      const draftStart=add(producer,parent,'review',reviewStart,
        ...(afterKeep?[other(8,'Update the retained state')]:[]),'tail');
      const first=add(producer,child,'draft',draftStart,'draft','pre','core1');
      const swap=first<verifyEnd;
      if(ready<first)add(verifier,child,'wait',ready,['wait',first-ready,'Wait for Loop 1 of '+child]);
      if(swap)verifier=producer;
      turns.push({parent,child,first,verifyEnd,swap,verifier:verifier?'B':'A'});
      afterKeep=!swap;
      firstEnd=first;
      available=Math.max(first,ready);
      parent=child;
    }
    // Cut both lanes at the end of U's review, partway through U's second pass.
    add(verifier,parent,'second',firstEnd,'core2');
    const end=add(1-verifier,parent,'review',available,'tail');
    return {end,rows,turns};
  }
  function roleTimeline(el,W){
    const panel=el.closest('figure');
    const {end,rows,turns}=handoffSchedule();
    // Crop both lanes together. B is still completing the preceding handoff.
    const origin=rows.find(r=>r.job==='second').start;
    const duration=end-origin,narrow=W<580,tiny=W<400;
    const L=tiny?39:narrow?51:63,R=W-4,scale=(R-L)/duration;
    const x=t=>L+scale*(t-origin);
    const top=42,h=narrow?32:40,gap=24,bottom=top+h*2+gap;
    const decisionY=bottom+36;
    dualGpuLegend(el);
    let ground=txt(0,16,'ContinuousLoop','series-name')+txt(R,16,'Relative time →','axis','end');
    let work='',overlay='';
    for(const gpu of [0,1]){
      const y=top+gpu*(h+gap),device=gpu?'GPU B':'GPU A';
      ground+=txt(0,y+h/2+4,device,'strong')+track(L,y,R-L,h);
      for(const {id,job,stages} of rows.filter(r=>r.gpu===gpu)){
        for(const {kind:k,detail,from,to} of stages){
          if(to<=origin||from>=end)continue;
          const left=x(Math.max(origin,from)),width=x(to)-left;
          const shallow=k==='tail'&&job==='review';
          const phase=k==='tail'?(shallow?preVerify:finalVerify):detail||names[k];
          const tip=device+' · '+(job==='previous'?'Handoff':id)+' · '+phase;
          const color=shallow?'var(--review)':fill(k,'handoff');
          const bar=rect(left,y,width,h,color,tip,k==='other'||k==='wait'?0:Math.min(2.8,width*.09));
          work+=bar.replace('<rect ','<rect data-stage="'+k+'" data-block="'+(job==='previous'?'':id)+'" data-job="'+job+'" ');
          if(k==='other'||k==='wait')continue;
          work+=txt((left+Math.min(R,x(to)))/2,y+h/2,id,'block-id'+(k==='tail'?' on-orange':''),'middle');
        }
      }
    }
    const stops=[],steps=[[0,0,'Two blocks in flight.','A starts Loop 2 of X. B runs Pre-verify on X to decide where to start Y.']];
    const revealDelay=430;
    const guide=(at,kind,gpu)=>
      '<g class="boundary '+kind+'" data-at="'+(at-origin)+'">'+
      line(x(at),top-7,x(at),bottom+9,'guide')+
      '<circle cx="'+x(at)+'" cy="'+(top+h+(gpu?gap-5:5))+'" r="'+(narrow?1.9:2.5)+'" fill="var(--label)"/></g>';
    const labels=[];
    for(const [i,{parent,child,first,verifyEnd,swap,verifier}] of turns.entries()){
      const review=rows.find(r=>r.id===parent&&r.job==='review');
      const drafter=review.gpu?'B':'A',checker=review.gpu?'A':'B';
      const early=Math.min(first,verifyEnd),late=Math.max(first,verifyEnd);
      const action=swap?'Switch Loop 2 to '+verifier:'Keep Loop 2 on '+verifier;
      const order=swap?'Loop 1 first':'Final-verify first';
      labels.push(child+'. '+order+'. '+action+'.');
      // Pre-verify leads straight into drafting. Pause only on the two comparison edges.
      stops.push({at:early-origin,ms:750},{at:late-origin,ms:1700});
      overlay+=guide(first,'pass-edge',review.gpu)+guide(verifyEnd,'verify-edge',1-review.gpu);
      const center=(x(early)+x(late))/2;
      const half=narrow?(tiny?32:39):66;
      const labelX=Math.min(center,R-half-(turns.length-1-i)*(2*half+(tiny?3:6)));
      const cls=swap?'switch':'keep';
      overlay+='<g class="handoff-mark '+cls+'" data-at="'+(late-origin)+'">'+
        '<path class="decision-pin" d="M'+x(early)+' '+(bottom+9)+'v4H'+x(late)+'v-4M'+center+' '+(bottom+13)+'L'+labelX+' '+(decisionY-13)+'"/>'+
        txt(labelX,decisionY,order,'order','middle')+
        (narrow?txt(labelX,decisionY+15,swap?'Switch':'Keep','action','middle')+
          txt(labelX,decisionY+29,'Loop 2 on '+verifier,'action','middle'):
          txt(labelX,decisionY+18,action,'action','middle'))+'</g>';
      steps.push(
        [review.end-origin,0,'Pre-verify sets up '+child+'.',drafter+' drafts '+child+' and runs Pre-Loop and Loop 1 while '+checker+' finishes '+parent+'.'],
        [early-origin,0,swap?'Loop 1 of '+child+' complete.':'Final-verify of '+parent+' complete.',
          swap?checker+' is still running Final-verify on '+parent+'.':checker+' waits for '+drafter+' to finish Loop 1 of '+child+'.'],
        [late-origin,0,'Compare the two lines.','Which ended first, Loop 1 of '+child+' or Final-verify of '+parent+'?'],
        [late-origin,revealDelay,order+'. '+action+'.',
          swap?drafter+' continues with Loop 2 of '+child+'. '+checker+' takes over drafting.':
               checker+' takes '+child+' for Loop 2. '+drafter+' keeps drafting.']
      );
    }
    steps.push([duration,0,'Pre-verify of U complete.','B can start the next draft while A continues Loop 2 of U.']);
    // Show only the leading edge of the last P2 without shrinking the pass.
    ground+='<defs><clipPath id="handoff-window"><rect x="'+L+'" y="'+top+'" width="'+(R-L)+'" height="'+(bottom-top)+'"/></clipPath></defs>';
    work='<g clip-path="url(#handoff-window)">'+work+'</g>';
    const view=paint(el,W,decisionY+(narrow?40:31),L,R,duration,ground,work,[[top-7,bottom+9]],
      'ContinuousLoop. A starts Loop 2 of X while B prepares to run Pre-verify on X. '+labels.join(' '),overlay);
    const cursorLine=el.querySelector('[data-cursor] .now');
    const guides=el.querySelectorAll('.boundary'),markers=el.querySelectorAll('.handoff-mark');
    const note=panel.querySelector('.readout');
    let prev;
    return {...view,stops,unit:'units',label:()=>prev[2],update(t,held=Infinity){
      view.update(t);
      // Leave only the playhead triangle at a pause or at the end of the crop.
      cursorLine.classList.toggle('pending',t===duration||stops.some(stop=>stop.at===t));
      for(const edge of guides){
        edge.classList.toggle('pending',t<+edge.dataset.at);
      }
      for(const marker of markers){
        const at=+marker.dataset.at;
        marker.classList.toggle('pending',t<at||(t===at&&held<revealDelay));
      }
      const item=steps.findLast(([at,delay])=>t>at||(t===at&&held>=delay));
      if(item!==prev){note.innerHTML='<b>'+item[2]+'</b> '+item[3];prev=item;}
    }};
  }

  function player(id,layout,seconds,choices=Object.keys(metrics),initial=choices[0]){
    const fig=document.getElementById(id),el=fig.querySelector('.lesson-canvas');
    const play=fig.querySelector('.play'),range=fig.querySelector('input'),clock=fig.querySelector('output');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const picker=fig.querySelector('.segmented');
    let c=initial,view,t=0,frame=0,epoch=0,started=false,drag=null,held=Infinity;
    function seek(next,hold=Infinity){
      t=clamp(next,0,view.end);
      held=hold;
      view.update(t,held);
      clock.textContent=view.label(t);
      range.value=String(t);
      range.setAttribute('aria-valuetext',view.label(t));
      const label=frame?'Pause':t>=view.end&&held===Infinity?'Replay':'Play';
      if(play.textContent!==label)play.textContent=label;
    }
    function pause(){
      cancelAnimationFrame(frame);
      frame=0;
      started=true;
      seek(t,held);
    }
    // Optional stops affect playback only. The slider always follows diagram time.
    let lastFrame=0;
    function advance(now){
      // A delayed frame must not skip the comparison before the answer appears.
      if(view.stops){
        epoch+=Math.max(0,now-lastFrame-50);
        lastFrame=now;
      }
      let elapsed=now-epoch;
      for(const {at,ms} of view.stops||[]){
        const hold=elapsed-1000*seconds*at/view.end;
        if(hold<0)break;
        if(hold<ms){
          seek(at,hold);
          frame=requestAnimationFrame(advance);
          return;
        }
        elapsed-=ms;
      }
      seek(view.end*elapsed/(1000*seconds));
      if(t<view.end)frame=requestAnimationFrame(advance);
      else pause();
    }
    function start(fromStart=false){
      cancelAnimationFrame(frame);
      started=true;
      if(fromStart||(t>=view.end&&held===Infinity)){t=0;held=Infinity;}
      lastFrame=performance.now();
      epoch=lastFrame-seconds*1000*t/view.end;
      for(const {at,ms} of view.stops||[]){
        if(at>t)break;
        epoch-=at===t?Math.min(ms,held):ms;
      }
      frame=requestAnimationFrame(advance);seek(t,held);
    }
    function redraw(){
      const atEnd=!view||t>=view.end;
      view=layout(el,Math.max(204,el.clientWidth),c);
      range.max=String(view.end);range.step='any';
      seek(atEnd?view.end:t,held);
    }
    if(picker){
      for(const option of choices){
        const b=document.createElement('button');
        b.type='button';b.textContent=option;
        if(layout===measured)b.dataset.width=option;
        b.classList.toggle('on',option===c);
        b.setAttribute('aria-pressed',String(option===c));
        b.onclick=()=>{
          if(option===c)return;
          const running=!!frame;
          pause();c=option;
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
  player('batch-policy',batchTimeline,10,scenarios,'One miss');
  player('handoff',roleTimeline,11);
  const factor=(c,k)=>(metrics[c]['2dsd'][k]/metrics[c].plain[k]).toFixed(2);
  const high=Math.max(...Object.keys(metrics).map(Number));
  const coreTime=(c,method)=>fmt(sum(metrics[c][method].slots.map(slot=>
    sum(Object.entries(slot.ms).filter(([k])=>k.startsWith('core')).map(([,ms])=>ms)))));
  document.getElementById('round-takeaway').textContent=
    'As concurrency rises from 1 to '+high+', the ratio of tokens per round changes from '+factor(1,'round_tokens')+'× to '+factor(high,'round_tokens')+'×. The time ratio grows from '+factor(1,'round_ms')+'× to '+factor(high,'round_ms')+'×. Look at the core alone. At '+high+' requests, the three mixed batches account for an estimated '+coreTime(high,'2dsd')+' ms, compared with '+coreTime(high,'plain')+' ms for the three loops of DFlash2.';
})();
