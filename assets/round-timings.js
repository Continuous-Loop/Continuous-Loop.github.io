// The single-GPU profiles supply relative stage widths and step token shares only.
window.roundTimings = (() => {
  'use strict';
  const profiles = {
    "1": {
      "plain": [
        {
          "ms": {
            "draft": 1.9817237151240723,
            "pre": 1.9745881904201483,
            "core1": 3.6480383068720452,
            "core2": 4.819644168684171,
            "core3": 4.831618501948096,
            "tail": 2.0903212852605386,
            "head": 0.6053862218096525,
            "other": 0.38788899773876806
          },
          "tokens": 3.8720536972612614
        }
      ],
      "2dsd": [
        {
          "ms": {
            "draft": 2.8972594042653466,
            "pre": 2.080794789138614,
            "core": 6.012274724835408,
            "tail": 3.0885424093706195,
            "head": 0.7726691227558478,
            "other": 0.9580490430522209
          },
          "tokens": 2.7133698337009826
        },
        {
          "ms": {
            "draft": 2.9076069289836157,
            "pre": 2.0715048210566627,
            "core": 6.026254092207113,
            "tail": 3.0905447401084336,
            "head": 0.7749994255767834,
            "other": 0.9496490349291342
          },
          "tokens": 2.719477372387275
        },
        {
          "ms": {
            "draft": 2.868931101220008,
            "pre": 2.0667731523790516,
            "core": 6.060472131325227,
            "tail": 3.1061439544517113,
            "head": 0.7750588163572969,
            "other": 0.9488590901961894
          },
          "tokens": 2.8632840641732735
        }
      ]
    },
    "2": {
      "plain": [
        {
          "ms": {
            "draft": 2.182184577310526,
            "pre": 2.371724799509214,
            "core1": 4.339711217770778,
            "core2": 5.663345171034428,
            "core3": 5.697586278085886,
            "tail": 2.6105938191630984,
            "head": 0.7326635198135247,
            "other": 0.41833069906299153
          },
          "tokens": 7.671408672766402
        }
      ],
      "2dsd": [
        {
          "ms": {
            "draft": 4.035116577118053,
            "pre": 2.7935549506806945,
            "core": 8.840439725565524,
            "tail": 4.513684397685653,
            "head": 0.9276410203835767,
            "other": 1.496370304418442
          },
          "tokens": 5.50298864310758
        },
        {
          "ms": {
            "draft": 4.020584698082642,
            "pre": 2.7852442112196605,
            "core": 8.855308341723022,
            "tail": 4.520697285274164,
            "head": 0.9281910880794525,
            "other": 1.484994421791536
          },
          "tokens": 5.5697802968553525
        },
        {
          "ms": {
            "draft": 4.033186383329915,
            "pre": 2.784885582347088,
            "core": 8.875158930531178,
            "tail": 4.529639637985057,
            "head": 0.9289497713873818,
            "other": 1.5112145177692369
          },
          "tokens": 5.865328224800233
        }
      ]
    },
    "4": {
      "plain": [
        {
          "ms": {
            "draft": 2.1950494064386374,
            "pre": 3.017940826518026,
            "core1": 5.597802961179242,
            "core2": 7.231584523311745,
            "core3": 7.254652937407313,
            "tail": 3.366370885417277,
            "head": 0.6877082072462198,
            "other": 0.4773420032978044
          },
          "tokens": 15.46602069182341
        }
      ],
      "2dsd": [
        {
          "ms": {
            "draft": 6.122208362696342,
            "pre": 3.88801211098572,
            "core": 14.25920337030408,
            "tail": 7.077731802260464,
            "head": 1.3112200003495906,
            "other": 2.813918143765207
          },
          "tokens": 10.954293664579815
        },
        {
          "ms": {
            "draft": 6.123894678230646,
            "pre": 3.87959502785852,
            "core": 14.257560559884288,
            "tail": 7.079438846222854,
            "head": 1.3094603581986246,
            "other": 2.6730304517873757
          },
          "tokens": 11.229164440690365
        },
        {
          "ms": {
            "draft": 6.03174332045102,
            "pre": 3.864476355785625,
            "core": 14.26490344926383,
            "tail": 7.081811801291303,
            "head": 1.3103610584917407,
            "other": 2.7403655498239914
          },
          "tokens": 11.548907228160063
        }
      ]
    },
    "8": {
      "plain": [
        {
          "ms": {
            "draft": 2.419979323058847,
            "pre": 3.8707418084500382,
            "core1": 7.399213585226933,
            "core2": 9.144740279383964,
            "core3": 9.186505899097513,
            "tail": 4.387572723031027,
            "head": 0.723679563810013,
            "other": 0.5582789988362921
          },
          "tokens": 30.80252802841405
        }
      ],
      "2dsd": [
        {
          "ms": {
            "draft": 9.474039910058819,
            "pre": 6.094018861470404,
            "core": 24.083318412528847,
            "tail": 11.6012658964637,
            "head": 2.281325492517306,
            "other": 5.561342059272773
          },
          "tokens": 22.116676108374385
        },
        {
          "ms": {
            "draft": 9.582983564883252,
            "pre": 6.102322091108817,
            "core": 24.10440149088501,
            "tail": 11.610677763842634,
            "head": 2.2847583559630076,
            "other": 5.187650057594138
          },
          "tokens": 22.028753305677988
        },
        {
          "ms": {
            "draft": 9.333348211503694,
            "pre": 6.0556081062753115,
            "core": 24.05908429327534,
            "tail": 11.59104618935103,
            "head": 2.282701915327757,
            "other": 5.153616120827555
          },
          "tokens": 22.676479215279578
        }
      ]
    }
  };

  // The six shared benchmarks run from GSM8K through MT-Bench. Exclude
  // LiveCodeBench even when its cell has completed for a particular method.
  const mean=(rows,column)=>rows.reduce((s,row)=>s+row[column],0)/rows.length;
  function scale(c,index,profile){
    const rows=window.measurements.values[2*Number(c)][index].slice(0,6);
    const total_tps=mean(rows,1)/2;
    const round_ms=mean(rows,3);
    const round_tokens=total_tps*round_ms/1000;
    const profiledMs=profile.reduce((t,step)=>t+Object.values(step.ms).reduce((s,v)=>s+v,0),0);
    const profiledTokens=profile.reduce((n,step)=>n+step.tokens,0);
    const slots=profile.map(step=>({
      ms:Object.fromEntries(Object.entries(step.ms).map(([k,v])=>[k,v*round_ms/profiledMs])),
      tokens:step.tokens*round_tokens/profiledTokens
    }));
    return {total_tps,round_ms,round_tokens,slots};
  }
  return Object.fromEntries(Object.entries(profiles).map(([c,p])=>[c,{
    plain:scale(c,1,p.plain),
    '2dsd':scale(c,2,p['2dsd'])
  }]));
})();
