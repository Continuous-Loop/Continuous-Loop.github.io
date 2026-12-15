/* Drawing units for the two-GPU handoff. */
const dualGpuStageWidths=Object.freeze({draft:17,pre:20,pass:45,readout:24});

// Shared labels for the single-GPU and two-GPU timelines.
const loopStageNames=Object.freeze({
  pre:'Pre-Loop',core1:'Loop 1',core2:'Loop 2',core3:'Loop 3',tail:'Post-Loop'
});

(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const range = n => Array.from({length:n}, (_, i) => i);
  function onView(element, play) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .35) return;
      observer.disconnect();
      if (!reduced.matches) play();
    }, {threshold:.35});
    observer.observe(element);
  }

  // Equal mean of four within-benchmark conditional distributions. Row 8 is all pass.
  // Each row spans final minus predicted first error, from -7 through +7.
  const shiftPct = [
    [0.0,0.0,0.0,0.0,0.0,0.0,0.0,88.49240847876135,4.6230814832937766,2.656507769934762,1.5502338023399633,0.9962160595638748,0.5733861182882253,0.3719912636708663,0.7361750241471817],
    [0.0,0.0,0.0,0.0,0.0,0.0,6.771704570110002,84.36216796418745,3.5029246681381414,1.6629883521118374,1.5185462601446313,0.8845217067224548,0.43198919812027164,0.8651572804652106,0.0],
    [0.0,0.0,0.0,0.0,0.0,4.832957093366354,6.226262476687971,81.18376330119034,3.056761162087783,1.6402014867426575,0.9345032861744159,0.9926516111923123,1.1328995825581682,0.0,0.0],
    [0.0,0.0,0.0,0.0,3.331205950367141,4.366730103206174,3.6243871245173254,80.78482595421784,3.365867760380888,1.8972095111063623,0.7194475611158102,1.9103260350884583,0.0,0.0,0.0],
    [0.0,0.0,0.0,2.392550510076525,3.704783539097393,2.9838748855814132,4.383404244203673,80.457299491993,2.767543457724678,1.5466741768540906,1.7638696944692271,0.0,0.0,0.0,0.0],
    [0.0,0.0,2.5606769720143263,1.2960262586066573,2.2874288086647394,2.573379036766819,3.9849819716037667,81.11509174044664,2.705962238479577,3.476452973417474,0.0,0.0,0.0,0.0,0.0],
    [0.0,1.224591810408374,1.3114703118089341,1.2633375718708537,2.199720348665782,1.6980410585286747,3.550512310187233,83.48702638950317,5.26530019902698,0.0,0.0,0.0,0.0,0.0,0.0],
    [0.9350315517541732,0.6503223881380616,0.6715604341968091,0.9089324646997723,0.928348649389701,0.889719362342735,1.099555712613089,93.91652943686566,0.0,0.0,0.0,0.0,0.0,0.0,0.0]
  ];
  function heatmap() {
    const figure = document.querySelector('#cutoffs');
    const scroll = figure.querySelector('.heat-scroll');
    const table = scroll.querySelector('table');
    const tip = figure.querySelector('.tooltip');
    const pos = n => n === 8 ? 'All pass' : String(n);
    const shifts = range(15).map(j => j - 7);
    const signed = d => d < 0 ? '−'+(-d) : d > 0 ? '+'+d : '0';
    table.innerHTML = '<thead><tr><th scope="col">Pre-Verify</th>' +
      shifts.map(d => '<th scope="col">'+signed(d)+'</th>').join('') +
      '</tr></thead><tbody>' + shiftPct.map((row,i) => {
        const cells = shifts.map((d,j) => {
          const end = i+1+d;
          if (end < 1 || end > 8) return '<td class="impossible" aria-label="Impossible">–</td>';
          const pct = row[j], shade = 5 + 92*Math.sqrt(pct/100);
          const title = 'Pre-Verify '+pos(i+1)+' → Final-Verify '+pos(end)+' · '+pct.toFixed(2)+'%';
          return '<td class="shift'+(d===0?' match':'')+'" data-detail="'+title+
            '" style="--shade:'+shade.toFixed(2)+'%">'+pct.toFixed(1)+'</td>';
        });
        return '<tr><th scope="row">'+pos(i+1)+'</th>'+cells.join('')+'</tr>';
      }).join('') + '</tbody>';
    // Keep the zero shift in the middle of the visible columns on narrow screens.
    const center = () => { scroll.scrollLeft = (scroll.scrollWidth-scroll.clientWidth)/2; };
    center();
    new ResizeObserver(center).observe(scroll);
    function show(event) {
      const cell = event.target.closest('.shift');
      tip.hidden = !cell;
      if (!cell) return;
      const box = cell.getBoundingClientRect(), parent = figure.querySelector('.instrument').getBoundingClientRect();
      tip.textContent = cell.dataset.detail;
      tip.style.left = Math.max(4,Math.min(parent.width-tip.offsetWidth-6,
        box.left-parent.left+(box.width-tip.offsetWidth)/2))+'px';
      tip.style.top = (box.top-parent.top-tip.offsetHeight-5)+'px';
    }
    const hide = () => { tip.hidden=true; };
    table.addEventListener('pointerover',show);
    table.addEventListener('pointerleave',e=>{ if(e.pointerType!=='touch') hide(); });
    scroll.addEventListener('scroll',hide);
    document.addEventListener('pointerdown',e=>{ if(!table.contains(e.target)) hide(); else show(e); });
    onView(table, () => {
      for (const cell of table.querySelectorAll('.shift')) {
        cell.animate([{opacity:.12},{opacity:1}], {
          duration:250, delay:Math.abs(cell.cellIndex-8)*60, fill:'backwards'
        });
      }
    });
  }

  const width=8, defaults=[0,3,6,2];
  const full=width*defaults.length;
  // Slot 0 is the anchor. A cutoff of k keeps slots 0 through k, plus up to two more.
  function plan(cuts, route) {
    const wanted=cuts.map(cut => Math.min(width,cut+1+2));
    const total=wanted.reduce((sum,n)=>sum+n,0);
    const bucket=Math.ceil(total/8)*8;
    const prune=route!=='late' && bucket<full;
    const post=prune ? bucket : full;
    const core=route==='core' ? post : full;
    // Fill unused graph slots from real suffixes in request order, as in the runner.
    let spare=prune ? bucket-total : 0;
    const cells=[];
    wanted.forEach((n,r)=>{
      const fill=Math.min(width-n,spare);
      spare-=fill;
      const count=prune ? n+fill : width;
      for(let p=0;p<count;p++){
        const type=p>=n ? (prune ? 'pad' : 'dense') : p>cuts[r] ? 'extra' : 'prefix';
        cells.push({r,p,type});
      }
    });
    return {wanted,total,prune,core,post,cells};
  }

  function packing() {
    const panel=document.querySelector('#packing');
    const left=panel.querySelector('.cut-grid'),right=panel.querySelector('.pack-grid');
    const choices=Array.from(panel.querySelectorAll('[data-case]'));
    let route='core',cuts=defaults.slice();
    const labels=defaults.map((_,r)=>{
      const row=document.createElement('div');
      row.className='pack-row';
      row.setAttribute('role','radiogroup');
      row.setAttribute('aria-label','Request '+(r+1)+' · Pre-Verify cutoff');
      row.innerHTML='<span>Request '+(r+1)+'</span>';
      left.append(row);
      return range(width).map(i=>{
        const p=i,label=document.createElement('label');
        const detail=p===0 ? '0 · Anchor only. The first draft is wrong.' :
          p===7 ? '7 · All drafts pass. Predict the bonus token.' :
          p+' accepted draft'+(p===1?'':'s')+'. First error at '+(p+1)+'.';
        label.title=detail;
        label.innerHTML='<input type="radio" name="cut-'+r+'" value="'+p+
          '" aria-label="'+detail+'"><span>'+p+'</span>';
        label.firstChild.onchange=()=>{ cuts[r]=p; draw(); };
        row.append(label);
        return label;
      });
    });
    const slots=[];
    for(let first=0;first<full;first+=width) {
      const row=document.createElement('div');
      row.className='pack-row';
      row.innerHTML='<span>'+first+'–'+(first+width-1)+'</span>';
      for(let j=0;j<width;j++){
        const slot=document.createElement('span');
        row.append(slot);
        slots.push(slot);
      }
      right.append(row);
    }
    function draw(enter=false) {
      const {wanted,total,prune,core,post,cells}=plan(cuts,route);
      choices.forEach(button=>{
        const active=button.dataset.case===route;
        button.classList.toggle('on',active);
        button.setAttribute('aria-pressed',String(active));
      });
      labels.forEach((row,r)=>row.forEach((label,i)=>{
        label.firstChild.checked=i===cuts[r];
        label.lastChild.className=i<=cuts[r] ? 'prefix' : i<wanted[r] ? 'extra' : 'rest';
      }));
      // Move each surviving token from its previous physical slot. The input
      // controls stay mounted to preserve focus during arrow-key changes.
      const before=new Map();
      slots.forEach(slot=>{
        if(slot.dataset.key) before.set(slot.dataset.key,slot);
        slot.getAnimations().forEach(a=>a.cancel());
      });
      const moving=[];
      slots.forEach((slot,index)=>{
        const cell=cells[index];
        if(!cell){
          slot.className='unused';slot.textContent='';slot.removeAttribute('title');
          slot.removeAttribute('aria-label');delete slot.dataset.key;
          return;
        }
        const {r,p,type}=cell,key=r+'-'+p;
        const from=before.get(key);
        const changed=slot.className!==type || from!==slot;
        slot.dataset.key=key;
        slot.className=type;
        slot.title='Request '+(r+1)+(p===0?' · Anchor':' · Draft '+p)+(type==='pad'?' · Padding':'');
        slot.setAttribute('aria-label',slot.title);
        slot.textContent=type==='pad' ? '' : 'R'+(r+1);
        if((changed||enter) && !reduced.matches) moving.push({slot,from,index});
      });
      const caption=panel.querySelector('.pack-out .pack-caption');
      const pad=post-total;
      caption.textContent=prune ? (pad ? total+' kept + '+pad+' padding = '+post+' positions.' : post+' positions kept. No padding needed.') :
        'All 32 positions go through Post-Loop.';
      const readout=panel.querySelector('.readout');
      const note=route==='late' ?
        '<b>Post-Loop has started.</b> Pre-Verify arrived too late to shorten either stage.' :
        !prune ? '<b>Keep all four blocks.</b> '+total+' positions still need the 32-position CUDA Graph.' :
        route==='core' ? '<b>Prune before Loop 3.</b> Loop 3 and Post-Loop each skip '+(full-post)+' positions.' :
        '<b>Loop 3 is underway.</b> Only Post-Loop can skip '+(full-post)+' positions.';
      readout.innerHTML=note;
      panel.querySelectorAll('.pack-cost > div').forEach((el,i)=>{
        const size=i===0?core:post;
        el.querySelector('i').style.width=(size*100/full)+'%';
        el.querySelector('b').textContent=size+' / '+full;
      });
      for (const {slot,from,index} of moving) {
        const x=from&&!enter ? from.offsetLeft-slot.offsetLeft : 0;
        const y=from&&!enter ? from.offsetTop-slot.offsetTop : 6;
        slot.animate([{transform:'translate('+x+'px,'+y+'px)',opacity:.25},{transform:'none',opacity:1}],
          {duration:240,delay:enter?index*16:0,fill:'backwards',easing:'ease-out'});
      }
    }
    choices.forEach(b=>b.onclick=()=>{route=b.dataset.case;draw();});
    panel.querySelector('.pack-reset').onclick=()=>{cuts=defaults.slice();route='core';draw(true);};
    draw();
    onView(right,()=>draw(true));
  }
  heatmap();
  packing();
})();
