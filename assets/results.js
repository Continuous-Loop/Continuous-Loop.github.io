(() => {
  'use strict';
  const {values} = window.measurements;
  const benchmarks = ['GSM8K', 'MATH-500', 'AIME25', 'HumanEval', 'MBPP', 'MT-Bench'];
  const average = benchmarks.length;
  const categories = [...benchmarks, 'Average'];
  const concurrency = [1, 2, 4, 8, 16];
  const ar=0, dflash=1, tree=2, ssd=3, lock=4, fixed=5, switching=6, pruning=7, loopspec=8;
  const methods = [ar, loopspec, dflash, tree, ssd, pruning];
  const names = ['AR', 'LoopSpec', 'DFlash2', '2DSD', 'SSD', 'RelayLoop'];
  const stages = [lock, fixed, switching, pruning];
  const stageLabels = ['RelayLoop lockstep', 'Async · fixed roles', 'Async + switching', 'Async + switching + pruning'];
  const el = id => document.getElementById(id);
  const decimal = new Intl.NumberFormat('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
  const fmt = n => decimal.format(n);
  const times = n => fmt(n)+'×';
  const withMean = a => [...a, a.reduce((x,y)=>x+y,0)/a.length];

  // The first measurement is full-concurrency decode tok/s. Compute each
  // benchmark's speedup before averaging, independently of mean throughput.
  const decodeRate = ([fullDecode]) => fullDecode;
  function summarize(label, indices, read) {
    const rates = {}, speedups = {};
    for (const c of concurrency) {
      const t = rates[c] = {}, s = speedups[c] = {};
      indices.forEach((method,i)=>{ t[method] = withMean(read(c,method,i)); });
      indices.forEach(method=>{
        s[method] = withMean(benchmarks.map((_,b)=>t[method][b]/t[ar][b]));
      });
    }
    return {label, rates, speedups};
  }
  const varloop = summarize('VarLoop · Loop 3 · Early 1', values[1].map((_,i)=>i),
    (c,m)=>values[c][m].slice(0,average).map(decodeRate));
  const {rates, speedups} = varloop;
  const dory = [1,2].map(depth=>summarize('Dory-1.0-4B · Loop 4 · Early '+depth, methods,
    (c,m,i)=>window.doryDecode['early'+depth][c][names[i]]));

  // These are full-concurrency, two-step decode rounds across all hit patterns.
  const roundMs = method => withMean(benchmarks.map((_,b)=>values[2][method][b][3]))[average];
  const lockMs = roundMs(lock), asyncMs = roundMs(fixed);
  el('async-round').innerHTML = 'Across our six benchmarks with two concurrent requests, a full decode round (two steps) takes <b>'+
    fmt(lockMs)+' ms in lockstep</b> and <b>'+fmt(asyncMs)+' ms in async</b> on average. That’s '+
    ((1-asyncMs/lockMs)*100).toFixed(1)+'% less time per round. The smaller verification batches also commit fewer tokens per round.';
  const gain = c => ((rates[c][fixed][average]/rates[c][lock][average]-1)*100).toFixed(1)+'%';
  el('async-takeaway').innerHTML = 'At full concurrency, decode throughput rises by <b>'+gain(2)+'</b> with two requests and <b>'+gain(8)+
    '</b> with eight (from '+fmt(rates[8][lock][average])+' to '+fmt(rates[8][fixed][average])+
    ' tok/s). Both GPUs keep their roles in this <a href="#ablation">comparison</a>.';

  function renderTable() {
    const table = el('single-table');
    function cells(source, method, format) {
      return source[method].map((value,b) => {
        const best = value === Math.max(...methods.map(i => source[i][b]));
        return '<td>'+(best ? '<strong>'+format(value)+'</strong>' : format(value))+'</td>';
      }).join('');
    }
    methods.forEach((method,i)=>{
      const body = table.createTBody();
      body.innerHTML = '<tr><th scope="rowgroup" rowspan="'+(method===ar?1:2)+'">'+names[i]+'</th>'+
        '<th scope="row" class="decode-unit">Decode tok/s</th>'+cells(rates[1],method,fmt)+'</tr>'+
        (method===ar ? '' : '<tr class="speed"><th scope="row">Speedup</th>'+cells(speedups[1],method,times)+'</tr>');
    });
    const gains = speedups[1][pruning];
    el('single-note').innerHTML = 'RelayLoop averages <b>'+fmt(rates[1][pruning][average])+
      ' decode tok/s</b> and <b>'+times(gains[average])+'</b> the speed of AR. Its speedup ranges from '+
      times(gains[5])+' on MT-Bench to '+times(gains[1])+' on MATH-500.';
  }
  renderTable();

  function renderComparison() {
    const table = el('model-table');
    const pair = label => '<th colspan="2" scope="colgroup">'+label+'</th>';
    const header = table.tHead;
    header.insertRow().innerHTML = benchmarks.map(pair).join('')+pair('Avg.');
    header.insertRow().innerHTML = '<th scope="col">tok/s</th><th scope="col">Speedup</th>'.repeat(categories.length);
    const shown = methods.filter(m=>m!==ar);
    for (const model of [varloop, ...dory]) {
      const body = table.createTBody();
      body.insertRow().innerHTML = '<th colspan="15" scope="rowgroup"><span>'+model.label+'</span></th>';
      const throughput = model.rates[1], relative = model.speedups[1];
      function cell(source,m,b,format) {
        const value = source[m][b];
        const rank = shown.filter(other=>source[other][b]>value).length;
        const label = format(value);
        return '<td>'+(rank===0 ? '<strong>'+label+'</strong>' :
          rank===1 ? '<span class="runner-up">'+label+'</span>' : label)+'</td>';
      }
      shown.forEach(m=>{
        const row = body.insertRow();
        if(m===pruning) row.className='relay-row';
        row.innerHTML='<th scope="row">'+names[methods.indexOf(m)]+'</th>'+
          categories.map((_,b)=>cell(throughput,m,b,fmt)+cell(relative,m,b,times)).join('');
      });
    }
  }
  renderComparison();

  const multiSeries = [
    {method:ar, name:'AR + DP2'},
    {method:tree, name:'2DSD + DP2', color:'var(--series-teal)'},
    {method:loopspec, name:'LoopSpec + DP2', color:'var(--series-slate)'},
    {method:ssd, name:'SSD', color:'var(--series-gold)'},
    {method:dflash, name:'DFlash2 + DP2', color:'var(--series-purple)'},
    {method:pruning, name:'RelayLoop', color:'var(--series-blue)'}
  ];
  // AR appears as the reference line, with its own entry in the legend and tooltip.
  const barSeries = multiSeries.filter(p => p.method !== ar);
  const barCount = barSeries.length;
  const relayBar = barSeries.findIndex(p => p.method === pruning);
  // Keep the original VarLoop scale. Share a second scale across both Dory panels.
  function barLimit(models) {
    const peak = Math.max(...models.flatMap(model=>concurrency.slice(1).flatMap(c=>
      barSeries.flatMap(p=>model.speedups[c][p.method]))));
    return Math.ceil(peak*2)/2;
  }
  const varloopMax = barLimit([varloop]), doryMax = barLimit(dory);
  const lineColors = ['var(--series-slate)','var(--series-purple)','var(--series-teal)','var(--series-gold)','var(--series-blue)'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function multi(c, model=varloop) {
    const t = model.rates[c], s = model.speedups[c];
    const note = model===varloop ? 'At <b>C = '+c+'</b>, RelayLoop averages <b>'+times(s[pruning][average])+
      '</b> the speed of AR + DP2, compared with '+times(s[dflash][average])+' for DFlash2 + DP2. '+
      'RelayLoop delivers '+fmt(t[pruning][average])+' decode tok/s on average, '+
      ((t[pruning][average]/t[dflash][average]-1)*100).toFixed(1)+'% more than DFlash2 + DP2 ('+fmt(t[dflash][average])+' tok/s).' :
      'At <b>C = '+c+'</b>, RelayLoop averages <b>'+fmt(t[pruning][average])+' decode tok/s</b> across the six benchmarks, '+
      '<b>'+times(s[pruning][average])+'</b> the speed of AR + DP2. DFlash2 + DP2 averages '+times(s[dflash][average])+'.';
    return {
      title:model.label+' · Decode speedup at '+c+' concurrent requests', note,
      barMax:model===varloop ? varloopMax : doryMax,
      groups: categories.map((name,b)=>{
        const readings = multiSeries.map(p=>({...p,y:s[p.method][b],rate:t[p.method][b]}));
        return {name, readings, points:readings.filter(p=>p.method!==ar)};
      })
    };
  }
  function ablation(b) {
    // Match the measured AR baseline used by the single table and multi bars.
    const speed = (c,m) => speedups[c][m][b];
    const where = b===average ? 'Across the six benchmarks' : 'On '+benchmarks[b];
    const note = where+', speedup at <b>C = 16</b> rises from '+times(speed(16,lock))+
      ' in lockstep to <b>'+times(speed(16,pruning))+'</b> with all three changes. '+
      'At C = 1, it goes from '+times(speed(1,lock))+' to '+times(speed(1,pruning))+'.';
    return {
      title:'RelayLoop decode speedup over AR · '+categories[b], note,
      groups: stages.map((m,i)=>({
        name:stageLabels[i], points:concurrency.map((c,j)=>({
          name:'C = '+c, color:lineColors[j], y:speed(c,m), rate:rates[c][m][b]
        }))
      }))
    };
  }

  // A group is the touch and keyboard target, so even narrow bars can be compared.
  function inspectors(plot, groups, bars) {
    const tip = plot.querySelector('.result-tip');
    const hits = [...plot.querySelectorAll('.inspect')];
    const hide = () => {
      tip.hidden = true;
      hits.forEach(hit=>hit.classList.remove('active'));
    };
    hits.forEach((hit,index)=>{
      const g=groups[index];
      const rows = (g.readings || g.points).map(p=>{
        const swatch = p.method===ar ? '<i class="baseline-key"></i>' : '<i style="background:'+p.color+'"></i>';
        return '<div><span>'+swatch+p.name+'</span><span>'+times(p.y)+'</span><span>'+fmt(p.rate)+'</span></div>';
      }).join('');
      const content = '<b>'+g.name+'</b><div class="units"><span>'+(bars?'Method':'Concurrency')+
        '</span><span>Speedup</span><span>Decode tok/s</span></div>'+rows;
      function show() {
        hide();
        hit.classList.add('active');
        tip.innerHTML=content;
        tip.hidden=false;
        const box=hit.getBoundingClientRect(), root=plot.getBoundingClientRect();
        const pos = box.left-root.left+box.width/2;
        const x = pos < root.width/2 ? pos+18 : pos-18-tip.offsetWidth;
        const edge=pos<root.width/2 ? box.right-root.left+6 : box.left-root.left-tip.offsetWidth-6;
        const fits=edge>=0 && edge+tip.offsetWidth<=root.width;
        tip.style.left = Math.max(0,Math.min(root.width-tip.offsetWidth,fits?edge:x))+'px';
      }
      hit.addEventListener('pointerenter',show);
      hit.addEventListener('pointerdown',show);
      hit.addEventListener('focus',show);
      hit.addEventListener('blur',hide);
      hit.addEventListener('keydown',e=>{
        if(e.key==='Escape') hide();
        if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault();
          hits[(index+(e.key==='ArrowRight'?1:-1)+hits.length)%hits.length].focus();
        }
      });
    });
    plot.onpointerleave=e=>{if(e.pointerType!=='touch')hide();};
    return hide;
  }

  const text = (x,y,s,cls='',anchor='middle') =>
    '<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'">'+s+'</text>';
  const axis = (x1,x2,y,cls='rule')=>'<line class="'+cls+'" x1="'+x1+'" x2="'+x2+'" y1="'+y+'" y2="'+y+'"/>';
  // Center five half-unit intervals on the selected benchmark's extrema.
  // Keep the same vertical scale per unit, expanding only if the data outgrow it.
  function lineRange(groups) {
    const values=groups.flatMap(group=>group.points.map(p=>p.y));
    const low=Math.min(...values), high=Math.max(...values);
    const span=Math.max(2.5,Math.ceil((high-low)*2)/2+.5);
    const min=Math.round(low+high-span)/2;
    return [min,min+span];
  }

  function plotChart(plot,data,bars,previous) {
    const W=plot.clientWidth, small=W<555, tiny=W<365;
    const left=small?35:49, right=small?6:15;
    const top=16, bottom=top+(bars ? (small?225:283) : (small?270:330));
    const H=bottom+(bars?(small?82:37):(small?52:60));
    const groups=data.groups;
    const tick=.5;
    const [min,max]=bars?[0,data.barMax]:lineRange(groups);
    const scale=(lo,hi)=>v=>bottom-(bottom-top)*(v-lo)/(hi-lo);
    const y=scale(min,max);
    const span=W-left-right, band=span/groups.length;
    const compact=W<625;
    const first=compact?(tiny?7:14):36;
    const last=compact?(tiny?19:32):70;
    const x=i=>bars?left+(i+.5)*band:left+first+i*(span-first-last)/3;
    let grid='',marks='',labels='',targets='';
    for(let v=min;v<=max;v+=tick) {
      if(bars&&v===1)continue;
      grid+=axis(left,W-right,y(v),v===min?'zero':'rule');
      grid+=text(left-7,y(v)+4,v.toFixed(1)+'×','tick','end');
    }
    const fullLabels = [['RelayLoop','lockstep'],['RelayLoop async','fixed roles'],
      ['RelayLoop async','+ switching'],['RelayLoop async','+ switching + pruning']];
    const shortLabels = [['Lockstep'],['Async','fixed roles'],[W<290?'Switching':'+ Switching'],[W<290?'Pruning':'+ Pruning']];
    if (bars) {
      const avgStart=left+band*average;
      grid='<rect class="avg-zone" x="'+avgStart+'" y="'+(top-10)+'" width="'+band+'" height="'+
        (bottom-top+10)+'" rx="6"/>'+grid;
      const gap=small?Math.min(1.25,band*.027):Math.min(4,band*.033);
      const width=(band*(small ? .86 : .78)-(barCount-1)*gap)/barCount;
      groups.forEach((g,i)=>{
        const cls=i===average?'xlabel avg':'xlabel';
        if(small)labels+='<g transform="translate('+x(i)+' '+(bottom+13)+') rotate(-54)">'+text(0,0,g.name,cls,'end')+'</g>';
        else labels+=text(x(i),bottom+23,g.name,cls);
        g.points.forEach((p,j)=>{
          const bx=x(i)+(j-(barCount-1)/2)*(width+gap)-width/2;
          const h=bottom-y(p.y);
          marks+='<rect class="bar" x="'+bx+'" width="'+width+'" height="'+h+'" y="'+y(p.y)+
            '" rx="'+Math.min(width/4,3)+'" fill="'+p.color+'"/>';
          if(j===relayBar && W>=640)labels+=text(bx+width/2,y(p.y)-7,times(p.y),'bar-value');
        });
      });
      labels+=axis(left,W-right,y(1),'reference')+text(left-7,y(1)+4,'1.0×','tick baseline','end');
    } else {
      groups.forEach((g,i)=>{
        const lines=(compact?shortLabels:fullLabels)[i];
        lines.forEach((line,k)=>labels+=text(x(i),bottom+22+k*16,line,'xlabel'));
      });
      lineColors.forEach((color,j)=>{
        const points=groups.map((g,i)=>x(i)+','+y(g.points[j].y)).join(' ');
        marks+='<g class="line-series"><polyline class="curve" fill="none" stroke="'+color+'" points="'+points+'"/>';
        groups.forEach((g,i)=>{
          marks+='<circle class="point" r="'+(small?3.5:4.4)+'" cx="'+x(i)+'" cy="'+y(g.points[j].y)+'" fill="'+color+'"/>';
        });
        marks+='</g>';
      });
    }
    groups.forEach((g,i)=>{
      const x0=i===0?left:(x(i-1)+x(i))/2;
      const x1=i===groups.length-1?W-right:(x(i)+x(i+1))/2;
      const description=(g.readings || g.points).map(p=>p.name+' '+times(p.y)+', '+fmt(p.rate)+' decode tok/s').join('. ');
      targets+='<rect class="inspect" tabindex="0" role="img" aria-label="'+g.name+'. '+description+
        '" x="'+x0+'" width="'+(x1-x0)+'" y="0" height="'+H+'"/>';
    });
    plot.innerHTML='<svg class="'+(tiny?'tiny':small?'small':'wide')+'" viewBox="0 0 '+W+' '+H+
      '" role="group" aria-label="'+data.title+'">'+grid+marks+labels+targets+
      '</svg><div class="result-tip" hidden></div>';
    const hide=inspectors(plot,groups,bars);
    if(!previous || reduced.matches) return hide;
    const columns=[...plot.querySelectorAll('.bar')];
    const values=[...plot.querySelectorAll('.bar-value')];
    const lines=[...plot.querySelectorAll('.curve')];
    const dots=[...plot.querySelectorAll('.point')];
    const svg=plot.firstChild;
    const previousY=bars ? y : scale(...lineRange(previous.groups));
    const start=performance.now();
    function animate(now) {
      if(!svg.isConnected)return;
      const t=Math.min(1,Math.max(0,(now-start)/350));
      const progress=1-(1-t)**3;
      const height=(i,j)=>{
        const prev=previousY(previous.groups[i].points[j].y);
        return prev+(y(groups[i].points[j].y)-prev)*progress;
      };
      if(bars){
        columns.forEach((col,k)=>{
          const h=height(Math.floor(k/barCount),k%barCount);
          col.setAttribute('y',h);
          col.setAttribute('height',bottom-h);
        });
        values.forEach((label,i)=>label.setAttribute('y',height(i,relayBar)-7));
      }else{
        lines.forEach((line,j)=>{
          const pts=groups.map((_,i)=>{
            const h=height(i,j);
            dots[4*j+i].setAttribute('cy',h);
            return x(i)+','+h;
          });
          line.setAttribute('points',pts.join(' '));
        });
      }
      if(t<1)requestAnimationFrame(animate);
    }
    animate(start);
    return hide;
  }

  function mount({id,picker,items,initial,load,bars=false}) {
    const root=el(id+'-results');
    const plot=root.querySelector('.result-plot');
    const note=el(id+'-note');
    const key=root.querySelector('.chart-key');
    let restoreHighlight=()=>{};
    if (bars) {
      key.innerHTML=multiSeries.map(p=>{
        const swatch = p.method===ar ? '<i class="baseline-key"></i>' : '<i style="--ink:'+p.color+'"></i>';
        return '<span>'+swatch+p.name+'</span>';
      }).join('');
    } else {
      // Some speedups nearly coincide. Highlight one line without removing the others.
      key.innerHTML=concurrency.map((c,i)=>'<button type="button" aria-pressed="false" title="Highlight C = '+c+'"><i style="--ink:'+
        lineColors[i]+'"></i>C = '+c+'</button>').join('');
      const keys=[...key.children];
      let selected=-1;
      function highlight(index) {
        plot.querySelectorAll('.line-series').forEach((line,j)=>{
          line.classList.toggle('muted-line',index>=0 && j!==index);
        });
      }
      keys.forEach((button,i)=>{
        button.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(i);};
        button.onpointerleave=()=>highlight(selected);
        button.onclick=()=>{
          selected=selected===i?-1:i;
          keys.forEach((k,j)=>k.setAttribute('aria-pressed',String(selected===j)));
          highlight(selected);
        };
      });
      restoreHighlight=()=>highlight(selected);
    }
    let current, hide, width;
    const buttons=items.map(([value,label])=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      button.addEventListener('click',()=>select(value));
      el(picker).append(button);
      return button;
    });
    function select(value) {
      buttons.forEach((button,i)=>{
        const selected=items[i][0]===value;
        button.classList.toggle('on',selected);
        button.setAttribute('aria-pressed',String(selected));
      });
      const next=load(value);
      width=plot.clientWidth;
      hide=plotChart(plot,next,bars,current);
      restoreHighlight();
      note.innerHTML=next.note;
      current=next;
    }
    select(initial);
    document.addEventListener('pointerdown',e=>{if(!plot.contains(e.target))hide();});
    new ResizeObserver(()=>{
      if(plot.clientWidth!==width && plot.clientWidth>0){
        width=plot.clientWidth;
        hide=plotChart(plot,current,bars);
        restoreHighlight();
      }
    }).observe(plot);
  }
  const barOptions = {bars:true, items:concurrency.slice(1).map(c=>[c,c]), initial:16};
  mount({...barOptions,id:'multi',picker:'concurrency-picker',load:multi});
  dory.forEach((model,i)=>{
    const id = 'dory-early'+(i+1);
    mount({...barOptions,id,picker:id+'-picker',load:c=>multi(c,model)});
  });
  mount({id:'ablation',picker:'benchmark-picker',items:categories.map((b,i)=>[i,b]),initial:average,load:ablation});
})();
