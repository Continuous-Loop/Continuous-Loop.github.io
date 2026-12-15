/* Relative time only. The time axes below do not read benchmark results. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const parts = {
    d:['Draft','--draft','light'], p:['Pre','--pre','light'], one:['P1','--core','light'],
    two:['P2','--core','light'], three:['P3','--core','light'],
    c:['C','--read','dark'],h:['H','--read','dark'], w:['Wait','','waiting']
  };
  const legend = [['--draft','Draft'],['--pre','Prelude'],['--core','Core pass 1 / 2 / 3'],['--read','Coda (C) / head (H)'],['','Wait']];
  const verify = [['two',4.6],['three',4.6],['c',2.45],['h',1.05]];
  const review = [['c',2.25],['h',1.05]];
  const draft = [['d',2.55],['p',2.35],['one',3.4]];
  const span = tasks => tasks.reduce((t,[,s])=>t+s,0);
  const put = (lane,at,steps,note) => {
    const start=at;
    steps.forEach(([kind,len]) => {
      if(len>0)lane.blocks.push({kind,start:at,end:at+len,note});
      at+=len;
    });
    if(note)lane.notes.push({start,end:at,note});
    return at;
  };
  const lane=()=>({blocks:[],notes:[]});
  const wait=(l,a,b)=>{if(b>a)put(l,a,[['w',b-a]],'');};
  function race(choice){
    const miss=choice!=='all', none=choice==='none', hit=choice==='one';
    const T=span(verify), D=span(draft);
    const tracks=[];
    for(const lock of [true,false]){
      const a=lane(),b=lane(), offset=none||lock&&miss?D:0;
      if(offset){
        wait(a,0,D);
        put(b,0,draft,none?'Rebuild Y₁ + Y₂':'Rebuild Y₂');
      }
      const single=hit&&!lock;
      const current=single?'Y₁':'Y₁ + Y₂';
      const next=single?'Z₁ + Y₂':'Z₁ + Z₂';
      const after=single?'U₁ + Z₂':'U₁ + U₂';
      for(let j=0;j<2;j++){
        const at=offset+j*T, node=j?next:current;
        put(a,at,verify,'Verify '+node);
        const r=put(b,at,review,'Review');
        const end=put(b,r,draft,(single&&!j?'Draft + rebuild':'Draft')+' '+(j?after:next));
        wait(b,end,at+T);
      }
      tracks.push({a,b,title:lock?'Lockstep':'Async',events:[offset,offset+T,offset+2*T],offset});
    }
    const end=T*2+(miss?D:0);
    const message=t=>{
      if(none)return t<D?'<b>Neither block is ready.</b> Both schedules wait while B rebuilds both requests from their confirmed anchors.':'<b>Both requests are back.</b> The two schedules coincide because there was no ready work for A to take early.';
      if(!miss)return '<b>Both guesses hit.</b> A can immediately verify Y₁ and Y₂ together in either schedule. B reviews them and prepares Z₁ and Z₂.';
      if(t<span(review))return '<b>One guess missed.</b> Lockstep holds Y₁ back. Async sends Y₁ straight to A while B reviews it.';
      if(t<D)return '<b>Look at GPU B.</b> Lockstep rebuilds Y₂ on its own. Async batches that same repair with a new draft for request 1.';
      if(t<T)return '<b>Lockstep starts verifying both requests.</b> In the async schedule, A is already finishing Y₁. B is preparing Z₁ and Y₂.';
      if(t<T+D)return '<b>Async has advanced one request.</b> Y₁ was confirmed. GPU A can now verify Z₁ and the rebuilt Y₂ together.';
      if(t<2*T)return '<b>Both GPUs are working.</b> The lockstep requests are on the same block. The async requests are one block apart.';
      return '<b>Count the blocks.</b> After two verification batches, lockstep has checked four request blocks. Async has checked three but finishes those batches earlier. Throughput depends on both effects.';
    };
    return {tracks,end,message,description:'Two schedules after the previous block. '+(hit?'Only request 2 needs a rebuild.':none?'Both requests need rebuilding.':'Both requests are ready.')};
  }
  function handoff(choice){
    const swap=choice==='swap',a=lane(),b=lane();
    const verdict=put(a,0,swap?verify:[['two',3.25],['three',3.35],['c',2.15],['h',1.05]],'Verify X₁ + X₂');
    const reviewed=put(b,0,review,'Review X');
    const first=put(b,reviewed,draft,'Draft Y₁ + Y₂');
    const early=Math.min(verdict,first),late=Math.max(verdict,first);
    const f=swap?b:a, d=swap?a:b;
    if(!swap)wait(a,verdict,first);
    const second=put(f,first,[['two',4.6]],swap?'Y₁ + Y₂':'Y₁');
    const done=put(f,second,verify.slice(1),'Verify Y₁');
    const r=put(d,late,review,'Review Y₁');
    const next=put(d,r,draft,'Draft Z₁ + rebuild Y₂');
    const end=Math.max(next,done);
    // End the example when the new first pass or its parent verdict finishes.
    // No later role decision is implied by the blank space on either lane.
    const tracks=[{a,b,title:swap?'Switch roles':'Keep roles',events:[early,late,second],transfer:late,swap}];
    const message=t=>{
      if(t<early)return '<b>Watch the two finish lines.</b> A verifies X. B reviews X, drafts Y, and runs its first pass. The earlier event decides who runs Y’s second pass.';
      if(t<late)return swap?'<b>B finishes first.</b> It starts pass 2 for both requests before the verdict on X is known.':'<b>A finishes first.</b> X confirms request 1 and rejects request 2. A waits for B to hand over the surviving first pass.';
      if(t<second)return swap?'<b>X confirms only request 1.</b> A starts the review of Y₁. B finishes the already launched pass 2 for both requests.':'<b>Keep roles.</b> A runs pass 2 only for Y₁. B uses the same pass-1 state for its review.';
      return swap?'<b>Roles switched.</b> B runs pass 3 and the readout only for Y₁. A prepares Z₁ and rebuilds Y₂ from the true anchor.':'<b>Roles unchanged.</b> A finishes Y₁. B batches the lookahead for request 1 with the rebuild for request 2.';
    };
    return {tracks,end,message,description:'A verifies X, B prepares Y. '+(swap?'B wins and takes pass 2 for both requests.':'A wins and takes pass 2 for the survivor.')};
  }
  const text=(x,y,str,cls='',anchor='middle')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'">'+str+'</text>';
  const rect=(x,y,w,h,fill,r=4)=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" rx="'+r+'" fill="'+fill+'"/>';
  function render(box,model){
    const el=box.querySelector('.diagram'),id=box.id;
    const {end,tracks}=model;
    const mobile=el.clientWidth<610;
    const W=mobile?328:884, H=mobile?(tracks.length===2?487:370):(tracks.length===2?334:196);
    const start=mobile?51:78, scale=((mobile?H:W)-start-(mobile?16:6))/end;
    const at=t=>start+t*scale;
    let out='<defs><pattern id="wait-'+id+'" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 7L7 0M6 8L8 6" stroke="var(--separator)" stroke-width="1.45"/></pattern><marker id="tip-'+id+'" markerWidth="5" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L5 3L0 6Z" fill="var(--label-2)"/></marker></defs>';
    const place=(l,x,y,w,h)=>{
      for(const p of l.blocks){
        const s=at(p.start),sz=at(p.end)-s, pad=mobile?.68:1.1;
        const [label,color,ink]=parts[p.kind];
        const fill=color?'var('+color+')':'url(#wait-'+id+')';
        const middle=s+sz/2;
        const tooltip=(p.note?p.note+' · ':'')+({d:'Draft',p:'Prelude',one:'Core pass 1',two:'Core pass 2',three:'Core pass 3',c:'Coda',h:'Vocabulary head',w:'Wait'}[p.kind]);
        out+='<g class="block" data-kind="'+p.kind+'" data-s="'+p.start+'" data-e="'+p.end+'"><title>'+tooltip+'</title>';
        out+=mobile?rect(x,s+pad,w,sz-2*pad,fill,3):rect(s+pad,y,sz-2*pad,h,fill);
        const show=p.kind==='w'?sz>37:true;
        let tag=label;
        if(mobile){
          if(p.kind==='d'&&sz>23)tag=p.note.replace('Draft + rebuild ','').replace('Draft ','').replace('Rebuild ','');
          if(p.kind==='two')tag=p.note.replace('Verify ','');
          if(p.kind==='c'&&p.note.startsWith('Review'))tag='Review';
        }
        if(show){
          if(mobile && ['d','two'].includes(p.kind)&&sz>25){
            out+=text(x+w/2,middle-2,p.note.startsWith('Rebuild')?'Rebuild':label,'stage narrow '+ink)+text(x+w/2,middle+10,tag,'stage narrow '+ink);
          }else out+=text(mobile?x+w/2:middle,mobile?middle+4:y+h/2+4,tag,'stage '+(mobile?'narrow ':'')+ink);
        }
        out+='</g>';
      }
    };
    if(mobile){
      const group=W/tracks.length,w=group/2-7;
      tracks.forEach((track,i)=>{
        const left=i*group;
        out+=text(left+group/2,17,track.title,'lane-title');
        [track.a,track.b].forEach((l,j)=>{
          const x=left+j*group/2+3.5;
          out+=text(x+w/2,40,'GPU '+(j?'B':'A'),'minor');
          place(l,x,0,w,0);
        });
        for(const t of track.events)out+='<path d="M'+(left+1)+' '+at(t)+'h'+(group-2)+'" class="mark"/>';
      });
      out+=text(4,H-2,'Time ↓','minor','start');
    }else{
      tracks.forEach((track,i)=>{
        const y=51+i*164;
        out+=text(0,y-32,track.title,'lane-title','start');
        if(tracks.length===1)out+=text(W-6,19,track.swap?'B finishes pass 1 first':'A finishes X first','minor','end');
        if(tracks.length===2&&i===0)out+=text(W-6,19,'Relative time  →','minor','end');
        [track.a,track.b].forEach((l,j)=>{
          const top=y+j*(tracks.length===1?66:44);
          out+=text(0,top+21,'GPU '+(j?'B':'A'),'caps','start');
          place(l,0,top,0,33);
          l.notes.forEach(n=>{out+=text((at(n.start)+at(n.end))/2,top+(j?50:-8),n.note,'minor');});
        });
        for(const t of track.events)out+='<path class="mark" d="M'+at(t)+' '+(y-2)+'v'+(tracks.length===1?103:81)+'"/>';
        if(track.transfer){
          const x=at(track.transfer),y1=y+64,y2=y+36;
          out+='<path class="link-line" d="M'+(x-9)+' '+y1+' Q '+(x-9)+' '+(y1-14)+' '+x+' '+(y1-14)+' T '+(x+9)+' '+y2+'" marker-end="url(#tip-'+id+')"/>';
        }
      });
    }
    out+='<line class="cursor"/>';
    el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+model.description+'">'+out+'</svg>';
    const cursor=el.querySelector('.cursor'),blocks=[...el.querySelectorAll('.block')];
    return (progress,active)=>{
      const time=progress*end;
      const attrs=mobile?{x1:1,x2:W-1,y1:at(time),y2:at(time)}:{x1:at(time),x2:at(time),y1:28,y2:H-11};
      for(const [k,v] of Object.entries(attrs))cursor.setAttribute(k,v);
      cursor.style.display=active?'':'none';
      for(const b of blocks){
        b.classList.toggle('future',active && +b.dataset.s>time);
        b.classList.toggle('hot',active && +b.dataset.s<=time && time<+b.dataset.e);
      }
    };
  }
  function controls(el,change){
    const buttons=[...el.querySelectorAll('[data-case]')];
    const choose=b=>{
      buttons.forEach(t=>{t.classList.toggle('on',b===t);t.setAttribute('aria-pressed',b===t);});
      change(b.dataset.case);
    };
    buttons.forEach(b=>b.onclick=()=>choose(b));
    choose(buttons.find(b=>b.classList.contains('on')));
  }
  function schedule(id,factory){
    const box=byId(id),bar=box.querySelector('input'),btn=box.querySelector('.play'),output=box.querySelector('.readout');
    box.querySelector('.stages').innerHTML=legend.map(([ink,label])=>'<span><i class="'+(ink?'':'stripes')+'" style="--ink:var('+ink+')"></i>'+label+'</span>').join('');
    let draw,model,frame=0,pos=0,active=false,last='',base=0;
    const duration=14000;
    function tick(){
      draw(pos,active);
      bar.value=String(Math.round(1000*pos));
      const content=model.message(pos*model.end);
      if(last!==content){output.innerHTML=content;last=content;}
    }
    function stop(){cancelAnimationFrame(frame);frame=0;btn.textContent=pos===1?'Replay':'Play';}
    function advance(t){
      pos=Math.min(1,Math.max(0,(t-base)/duration));tick();
      if(pos<1)frame=requestAnimationFrame(advance);else stop();
    }
    function play(){
      if(pos>=1)pos=0;
      active=true;base=performance.now()-duration*pos;
      btn.textContent='Pause';frame=requestAnimationFrame(advance);
    }
    btn.onclick=()=>frame?stop():play();
    bar.oninput=()=>{pos=+bar.value/1000;stop();active=true;tick();};
    box.querySelector('.replay').onclick=()=>{stop();pos=0;play();};
    controls(box,k=>{pos=0;active=false;stop();model=factory(k);draw=render(box,model);tick();});
    const watcher=new ResizeObserver(()=>{draw=render(box,model);tick();});
    watcher.observe(box.querySelector('.strip'));
    new IntersectionObserver(([e])=>{if(!e.isIntersecting&&frame)stop();}).observe(box);
  }
  schedule('race',race);
  schedule('handoff',handoff);
  byId('all-miss').onclick=()=>byId('race').querySelector('[data-case=none]').click();
  let route;
  const slider=byId('cut');
  function pack(){
    const cuts=[1,4,7,+slider.value];
    const widths=cuts.map(n=>Math.min(n+2,8));
    const total=widths.reduce((a,b)=>a+b,0),bucket=Math.ceil(total/8)*8;
    const shorten=route!=='late'&&bucket<32;
    const actual=shorten?bucket:32;
    const core=route==='core'?actual:32;
    const row=(title,items)=>'<span>'+title+'</span>'+items.join('');
    const cell=(cn,str,desc)=>'<b class="'+cn+'" title="'+desc+'">'+str+'</b>';
    let grid='',stream=[],spare=actual-total;
    for(let i=0;i<4;i++){
      let chunks=[];
      for(let j=1;j<=8;j++){
        const desc='Request '+(i+1)+', prediction '+j;
        const kind=j<=cuts[i]?'keep':j<=widths[i]?'margin':'omit';
        chunks.push(cell(kind,j,desc));
        if(!shorten || kind!=='omit')stream.push(cell(shorten?kind:'keep','R'+(i+1),desc));
        else if(spare>0){stream.push(cell('fillrow','·','Alignment position'));spare--;}
      }
      grid+=row('Request '+(i+1),chunks);
    }
    let batches='';
    for(let j=0;j<actual;j+=8)batches+=row((j+1)+'–'+(j+8),stream.slice(j,j+8));
    const gridbox=(title,cl,content,note)=>'<div class="'+cl+'"><h4>'+title+'</h4><div class="pack-grid">'+content+'</div><p class="pack-caption">'+note+'</p></div>';
    const n=(name,t)=>'<span>'+name+' <b>'+t+' / 32</b></span>';
    byId('pack-grid').innerHTML='<div class="pack-lines">'+gridbox('Review predictions','pack-block',grid,total+' positions requested across four blocks.')+
      gridbox('Readout · physical positions','pack-out',batches,shorten?total+' kept + '+(actual-total)+' for alignment.':'All 32 predictions are used.')+'</div><div class="counts">'+n('Pass 3',core)+n('Coda',actual)+n('Head',actual)+'</div>';
    byId('cut-label').textContent=slider.value==='8'?'All pass':'Draft '+slider.value;
    byId('packing').querySelector('.readout').innerHTML=route==='late'?'<b>The coda has started.</b> The review arrived too late to change any of the three stages.':!shorten?'<b>Same physical width.</b> Rounding up would still use 32 positions. Keep the full blocks.':(route==='core'?'<b>Prune before pass 3.</b> All three stages':'<b>Pass 3 is already running.</b> Only the coda and head')+' process '+actual+' positions each. '+(32-actual)+' positions per affected stage are saved.';
  }
  slider.oninput=pack;
  controls(byId('packing'),k=>{route=k;pack();});
})();
