/* Drawing units for the two-GPU handoff. */
const dualGpuStageWidths=Object.freeze({draft:17,pre:20,pass:45,readout:24});

// Shared labels for the single-GPU and two-GPU timelines.
const loopStageNames=Object.freeze({
  pre:'Pre-Loop',core1:'Loop 1',core2:'Loop 2',core3:'Loop 3',tail:'Post-Loop'
});

(() => {
  'use strict';
  const byId = id => document.getElementById(id);

  function controls(el,change){
    const buttons=[...el.querySelectorAll('[data-case]')];
    const choose=b=>{
      buttons.forEach(t=>{t.classList.toggle('on',b===t);t.setAttribute('aria-pressed',b===t);});
      change(b.dataset.case);
    };
    buttons.forEach(b=>b.onclick=()=>choose(b));
    choose(buttons.find(b=>b.classList.contains('on')));
  }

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
