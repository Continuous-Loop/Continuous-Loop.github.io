(() => {
  'use strict';
  const {date,counts,values}=window.measurements;
  const names=['GSM8K','MATH-500','AIME25','HumanEval','MBPP','MT-Bench','LiveCodeBench'];
  const methods=['AR','DFlash2 plain','2DSD','SSD','RelayLoop · lockstep','Async · fixed roles','Async + switching','Async + switching + pruning'];
  const widths=Object.keys(values);
  const el=id=>document.getElementById(id);
  const mean=list=>list.length?list.reduce((a,b)=>a+b,0)/list.length:null;
  const all=names.map((_,i)=>i);
  const shared=cols=>all.filter(j=>cols.every(c=>values[c].every(row=>row[j]!==null)));
  const common=shared(widths);
  const num=v=>v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  let width='16';
  const totalTPS=(c,i)=>mean(common.map(j=>values[c][i][j][1]));
  const gain=(c,i,k)=>((totalTPS(c,i)/totalTPS(c,k)-1)*100).toFixed(1);
  const series=[
    [4,'Lockstep','#909096','4 5'],
    [5,'Async · fixed roles','#8b48ad',''],
    [6,'+ Switching','#178f81',''],
    [7,'+ Pruning','var(--brand)','']
  ];
  const ratios=series.map(([i])=>widths.map(c=>totalTPS(c,i)/totalTPS(c,1)));
  const completed=Object.values(values).flat(2).filter(Boolean).length;
  const max=widths.length*names.length*methods.length;
  el('finding').innerHTML='At 16 concurrent requests, total throughput rises from '+num(totalTPS('16',4))+' tok/s with lockstep to '+num(totalTPS('16',5))+' with async and '+num(totalTPS('16',6))+' with conditional switching. With pruning we reach <b>'+num(totalTPS('16',7))+' tok/s</b>, '+gain('16',7,4)+'% above lockstep and '+gain('16',7,1)+'% above two plain DFlash2 replicas on the same '+common.length+' benchmarks.';
  el('workloads').textContent=names.map((v,i)=>v+' ('+counts[i].toLocaleString('en-US')+')').join(' · ')+'.';
  el('plot-key').innerHTML=series.map(([,label,color,dash])=>'<span><i style="'+(dash?'border-top:2px dashed '+color:'background:'+color)+'"></i>'+label+'</span>').join('');
  el('plot-caption').innerHTML='<b>Speedup over plain DFlash2.</b> At each concurrency, we divide each method’s mean total throughput (tok/s) by that of plain DFlash2. Both means give equal weight to '+common.map(i=>names[i]).join(', ')+'. Total time includes prefill, refills and the final partial batch. DFlash2 uses one GPU for a single request and two independent replicas otherwise. Select a request count to see its table.';
  function chart(){
    const parent=el('plot');
    const W=Math.max(280,parent.clientWidth),H=W<520?270:314,left=46,right=23,top=45,bottom=H-40;
    const lo=Math.floor((Math.min(1,...ratios.flat())-.024)*10),hi=Math.ceil((Math.max(1,...ratios.flat())+.025)*10);
    const delta=(W-left-right)/(widths.length-1);
    const x=j=>left+delta*j,y=r=>top+(hi-r*10)*(bottom-top)/(hi-lo);
    const label=(x,y,v,cls='tick',anchor='middle')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'">'+v+'</text>';
    let svg=label(1,17,'Speedup vs. DFlash2','plot-name','start')+label(W-1,17,W<500?'Requests →':'Concurrent requests →','tick','end');
    svg+='<rect x="'+(x(widths.indexOf(width))-16)+'" y="'+(top-12)+'" width="32" height="'+(bottom-top+22)+'" rx="6" fill="var(--brand-tint)"/>';
    for(let tick=lo;tick<=hi;tick++){
      const Y=y(tick/10);
      svg+=label(left-12,Y+4,(tick/10).toFixed(1)+'×','tick','end')+
        '<path d="M'+left+' '+Y+'H'+(W-right+8)+'" stroke="'+(tick===10?'var(--label-2)':'var(--separator)')+'" stroke-opacity="'+(tick===10?1:.52)+'" '+(tick===10?'stroke-dasharray="4 3"':'')+'/>';
    }
    for(const [k,[,,color,dash]] of series.entries()){
      const pts=ratios[k].map((r,j)=>x(j)+','+y(r)).join(' ');
      svg+='<polyline points="'+pts+'" fill="none" stroke="'+color+'" stroke-width="'+(k===3?3:2.25)+'" stroke-linejoin="round" stroke-dasharray="'+(dash||'none')+'"/>';
      svg+=ratios[k].map((r,j)=>'<circle cx="'+x(j)+'" cy="'+y(r)+'" fill="'+color+'" stroke="var(--bg)" stroke-width="1.5" r="4.6"/>').join('');
    }
    widths.forEach((c,j)=>{
      const tooltip=c+' concurrent request'+(c==='1'?'':'s')+' · Total throughput\nDFlash2 plain  1.000×  ('+num(totalTPS(c,1))+' tok/s)\n'+series.map(([i],k)=>methods[i]+'  '+ratios[k][j].toFixed(3)+'×  ('+num(totalTPS(c,i))+' tok/s)').join('\n');
      svg+=label(x(j),H-13,c,c===width?'tick selected':'tick')+
        '<rect class="pointhit" data-c="'+c+'" x="'+(x(j)-delta/2)+'" y="'+(top-11)+'" width="'+delta+'" height="'+(H-top+10)+'" fill="transparent"><title>'+tooltip+'</title></rect>';
    });
    parent.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Speedup over plain DFlash2 based on total tokens per second at 1, 2, 4, 8 and 16 concurrent requests">'+svg+'</svg>';
    parent.querySelectorAll('[data-c]').forEach(node=>node.onclick=()=>select(node.dataset.c));
  }
  function matrix(){
    const k=+el('metric').value;
    const covered=values[width].map(row=>all.filter(j=>row[j]!==null));
    const sameSet=covered.every(js=>js.join()===covered[0].join());
    const coverage=i=>covered[i].length+'/'+names.length;
    const rows=values[width].map((row,i)=>{
      const v=row.map((x,j)=>x===null?null:k!==4?x[k]:values[width][0][j]===null?null:x[0]/values[width][0][j][0]);
      // As in the report, a row includes every completed benchmark for that method.
      // A speedup mean is pending until the matching AR measurements are available.
      const scores=covered[i].map(j=>v[j]);
      return v.concat(scores.includes(null)?null:mean(scores));
    });
    const labels=names.concat(sameSet?'Mean · '+coverage(0):'Mean');
    const best=labels.map((_,j)=>(j<names.length||sameSet)&&rows.every(r=>r[j]!==null)?(k===3?Math.min:Math.max)(...rows.map(r=>r[j])):null);
    const fmt=v=>num(v)+(k===4?'×':'');
    el('matrix').innerHTML='<thead><tr><th scope="col">Method</th>'+labels.map(v=>'<th class="n" scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map((r,i)=>'<tr class="'+(i>=4?'family':'')+'"><th scope="row">'+methods[i]+(sameSet?'':' <span class="coverage">'+coverage(i)+'</span>')+'</th>'+
        r.map((v,j)=>'<td class="n'+(v!==null&&v===best[j]?' best':'')+(j===7?' mean':'')+'"'+(v===null?' aria-label="Pending"':'')+'>'+(v===null?'':fmt(v))+'</td>').join('')+'</tr>').join('')+'</tbody>';
    const note=sameSet
      ? 'All rows give equal weight to '+covered[0].map(j=>names[j]).join(', ')+'.'
      : 'Each mean gives equal weight to all completed benchmarks for that method. Counts next to the methods show coverage. The chart above uses only benchmarks shared across all methods and request counts.';
    el('legend').textContent=note+' Blue marks the '+(k===3?'shortest time':'highest value')+' in each complete benchmark column'+(sameSet?' and the mean.':'.');
    el('progress').textContent='Snapshot · '+date+' UTC+8 · '+completed+' of '+max+' measurements complete.'+(completed<max?' Blank cells are pending.':'');
  }
  function select(c){
    width=c;
    el('width').querySelectorAll('button').forEach(b=>{
      b.classList.toggle('on',b.textContent===width);
      b.setAttribute('aria-pressed',b.textContent===width);
    });
    matrix();chart();
  }
  widths.forEach(c=>{
    const button=document.createElement('button');
    button.textContent=c;
    button.onclick=()=>select(c);
    el('width').appendChild(button);
  });
  el('metric').onchange=matrix;
  select(width);
  new ResizeObserver(chart).observe(el('plot'));
})();
