/* Advance on decision events. The intervals between scenes are reading time. */
(() => {
  'use strict';
  const panel=document.getElementById('decision');
  const find=s=>panel.querySelector(s);
  const options=[...panel.querySelectorAll('[data-scenario]')];
  const stages=['Start','Compare','Pass 2','Match','Advance'];
  const devices=panel.querySelectorAll('.jobs');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const buttons=stages.map((s,i)=>{
    const b=document.createElement('button');
    b.type='button';
    b.textContent=s;
    b.addEventListener('click',()=>go(i));
    find('.turns').append(b);
    return b;
  });
  let scene=0,mode='miss',timer=0,started=false;
  const last=stages.length-1;
  const finished=()=>scene===last;
  function status(el,ready,phase,won){
    el.classList.toggle('ready',ready);
    el.textContent=ready?(won?'Ready first':'Ready') : phase;
  }
  function draw(){
    const keep=mode==='stay',miss=mode==='miss';
    const first=scene>0&&(!keep||scene>=2);
    const verdict=scene>=(keep?1:3);
    const changed=!keep&&verdict;
    const checking=scene>=3;
    const settled=finished();
    const inSecond=scene>=2&&!settled;
    const reviewStarted=keep||changed;
    const owner=changed?'B':'A';
    status(find('#verdict-signal'),verdict,'Pending',keep);
    status(find('#pass-signal'),first,'Running',!keep);
    const line=find('.verdict-line');
    const label=scene===0?'Compare the two signals':keep?'Verdict first → keep roles':
      changed?'Roles switched → B verifies Y':'Pass 1 first → B takes pass 2';
    line.textContent=label;
    line.classList.toggle('chosen',scene>0);
    find('.machines').classList.toggle('exchanged',changed);
    const setJob=(i,name,color,items)=>{
      const content='<div class="task-name">'+name+'</div><div class="packets">'+items.map(([id,caption,drop])=>
        '<span class="packet '+(drop?'dropped':color)+'"><b>'+id+'</b><span>'+caption+'</span></span>').join('')+'</div>';
      if(devices[i].innerHTML!==content)devices[i].innerHTML=content;
    };
    const pair=(x,a)=>[[x+'₁',a],[x+'₂',a]];
    const confirm=()=>setJob(0,verdict?'Verdict on X':'Finishing X','head',pair('X',verdict?'Confirmed':'Readout'));
    const prepare=()=>setJob(1,'First pass of Y','pass1',pair('Y',first?'Ready':'Pass 1'));
    const check=(i)=>{
      const items=[['Y₁','Review']];
      if(!miss)items.push(['Y₂','Review']);
      setJob(i,'Reviewing Y','review',items);
    };
    const second=(i)=>{
      const items=[['Y₁','Pass 2']];
      items.push(['Y₂',miss&&checking?'Discard':'Pass 2',miss&&checking]);
      setJob(i,'Second pass of Y','pass2',items);
    };
    if(settled){
      const f=changed?1:0;
      setJob(f,'Final pass of Y','pass3',miss?[['Y₁','Pass 3']]:pair('Y','Pass 3'));
      setJob(1-f,miss?'Draft and rebuild':'Drafting Z','draft',
        [['Z₁','Draft'],miss?['Y₂′','From J']:['Z₂','Draft']]);
    }else if(inSecond){
      second(keep?0:1);
      if(reviewStarted)check(keep?1:0);else confirm();
    }else{
      confirm();prepare();
    }
    const tokenRow=(id,prefix,guess,actual)=>{
      const hit=guess===actual;
      const action=!verdict?'Pending':hit?'Keep Y'+id:'Rebuild Y'+id;
      const verdictCell=verdict?prefix+' <b>'+actual+'</b>':'<span class="pending">···</span>';
      return '<tr class="'+(verdict?(hit?'hit':'miss'):'')+'"><th scope="row">'+(id==='₁'?'1':'2')+
        '</th><td>'+prefix+' <b>'+guess+'</b></td><td>'+verdictCell+'</td><td>'+action+'</td></tr>';
    };
    find('tbody').innerHTML=tokenRow('₁','D E','M','M')+tokenRow('₂','A B','K',miss?'J':'K');
    const captions=[
      'A verifies X for two requests. B uses its review of X to prepare Y₁ and Y₂. The last letter in each review is the predicted anchor.',
      keep?'A’s verdict is already available. Both reviews match. A waits for B to finish pass 1, then takes the two ready blocks.':
        'B has finished pass 1 of Y. A has not returned the verdict on X. B can start pass 2 before either guess is confirmed.',
      keep?'A runs pass 2 of Y. B uses those same first-pass states to review Y. The GPUs keep their original jobs.':
        'B runs pass 2 on both requests. A is still finishing X, so both results from B are provisional.',
      miss?'A confirms D E M but returns A B J for request 2. Pass 2 is already in flight. Its Y₂ result is discarded, and A reviews only Y₁.':
        keep?'Both predicted anchors match. A keeps both requests for pass 3 while B prepares to draft Z.':
        'Both reviews match. A takes the first-pass states of Y₁ and Y₂ for review. B keeps both second-pass results.',
      miss?'B takes only Y₁ into pass 3. A batches two jobs together, drafting Z₁ and rebuilding Y₂ from J. Request 2 stays active.':
        'GPU '+owner+' runs pass 3 on both requests. GPU '+(changed?'A':'B')+' drafts Z₁ and Z₂. The next pair of signals will decide who verifies Z.'
    ];
    find('.readout').textContent=captions[scene];
    find('.step-name').textContent=(scene+1)+' / '+stages.length+' · '+stages[scene];
    for(const b of options){
      const on=mode===b.dataset.scenario;
      b.setAttribute('aria-pressed',String(on));
      b.classList.toggle('on',on);
    }
    for(const [i,b] of buttons.entries()){
      b.setAttribute('aria-current',i===scene?'step':'false');
      b.classList.toggle('passed',i<scene);
    }
    find('.previous').disabled=scene===0;
    find('.next').disabled=settled;
    updateButton();
  }
  function updateButton(){
    find('.play').textContent=timer?'Pause':finished()?'Replay':'Play';
  }
  function stop(){
    clearTimeout(timer);
    timer=0;started=true;updateButton();
  }
  function go(i){
    stop();scene=Math.min(last,Math.max(0,i));draw();
  }
  function run(rewind){
    stop();
    if(rewind||finished())scene=0;
    const advance=()=>{
      if(!finished())timer=setTimeout(()=>{timer=0;scene++;advance();},[3900,3650,3850,4750][scene]);
      draw();
    };
    advance();
  }
  options.forEach(b=>b.onclick=()=>{
    if(mode===b.dataset.scenario)return;
    mode=b.dataset.scenario;
    if(reduce.matches)go(0);else run(true);
  });
  find('.previous').onclick=()=>go(scene-1);
  find('.next').onclick=()=>go(scene+1);
  find('.play').onclick=()=>timer?stop():run(false);
  find('.replay').onclick=()=>run(true);
  find('.turns').addEventListener('keydown',e=>{
    const move={ArrowLeft:scene-1,ArrowRight:scene+1,Home:0,End:last};
    if(Object.hasOwn(move,e.key)){e.preventDefault();go(move[e.key]);buttons[scene].focus();}
  });
  draw();
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting&&timer)stop();
    if(!started&&entry.intersectionRatio>=.5&&!reduce.matches)run(true);
  },{threshold:[0,.5]}).observe(panel.querySelector('.instrument'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer)stop();});
  window.addEventListener('beforeprint',()=>go(last));
})();
