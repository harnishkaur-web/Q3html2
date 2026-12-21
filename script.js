(function(){
  /* ---------- sound effects (Web Audio, no files) ---------- */
  var AC=null, muted=false;
  try{ muted=localStorage.getItem('sfxMuted')==='1'; }catch(e){}
  function ctx(){
    if(!AC){ var C=window.AudioContext||window.webkitAudioContext; if(!C) return null; AC=new C(); }
    if(AC.state==='suspended') AC.resume();
    return AC;
  }
  function tone(f,t,d,type,v,slide){
    var c=ctx(); if(!c||muted) return;
    var o=c.createOscillator(), g=c.createGain(), s=c.currentTime+(t||0);
    o.type=type||'sine';
    o.frequency.setValueAtTime(f,s);
    if(slide) o.frequency.exponentialRampToValueAtTime(slide,s+d);
    g.gain.setValueAtTime(0.0001,s);
    g.gain.exponentialRampToValueAtTime(v||0.12,s+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001,s+d);
    o.connect(g); g.connect(c.destination);
    o.start(s); o.stop(s+d+0.03);
  }
  var sfx={
    tap:function(){ tone(700,0,.07,'triangle',.07); },
    next:function(){ tone(520,0,.08,'sine',.1); tone(780,.07,.13,'sine',.1); },
    back:function(){ tone(780,0,.08,'sine',.09); tone(520,.07,.13,'sine',.09); },
    ok:function(){ tone(660,0,.12,'sine',.12); tone(880,.1,.12,'sine',.12); tone(1320,.2,.2,'sine',.11); },
    bad:function(){ tone(240,0,.2,'sawtooth',.06,140); },
    flip:function(){ tone(320,0,.18,'sine',.1,760); },
    reveal:function(){ tone(540,0,.1,'triangle',.1); tone(810,.08,.14,'triangle',.1); },
    alarm:function(){ tone(440,0,.14,'square',.06); tone(330,.16,.2,'square',.06); },
    win:function(){ [523,659,784,1047].forEach(function(f,k){ tone(f,k*.11,.22,'sine',.12); }); }
  };

  var snd=document.getElementById('snd'), sndUse=document.getElementById('sndUse');
  function paintSnd(){
    sndUse.setAttribute('href',muted?'#i-mute':'#i-vol');
    snd.setAttribute('aria-pressed',muted?'false':'true');
    snd.setAttribute('aria-label',muted?'Sound effects off. Tap to turn on':'Sound effects on. Tap to turn off');
  }
  paintSnd();
  snd.addEventListener('click',function(){
    muted=!muted; try{ localStorage.setItem('sfxMuted',muted?'1':'0'); }catch(e){}
    paintSnd(); if(!muted) sfx.tap();
  });
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('button,.rc');
    if(!b||b.id==='next'||b.id==='back'||b.id==='snd'||b.id==='startBtn'||b.classList.contains('flip')) return;
    sfx.tap();
  },true);

  /* ---------- slides ---------- */
  var slides=[].slice.call(document.querySelectorAll('.slide'));
  var i=0,total=slides.length;
  var back=document.getElementById('back'),next=document.getElementById('next'),
      pos=document.getElementById('pos'),fill=document.getElementById('fill');

  /* Next stays locked until the task on the current slide is done.
     Slides with no task (title, intro text, Stop and ask, prompts) are never locked. */
  var done={0:1,2:1,5:1,8:1};
  function updNext(){
    var locked=(i!==total-1)&&!done[i];
    next.disabled=locked;
    pos.textContent=(i+1)+' / '+total+(locked?' · Finish the task to continue':'');
  }
  function pass(k){ if(k<0) return; if(!done[k]){ done[k]=1; updNext(); } }
  function idxOf(el){ return slides.indexOf(el.closest('.slide')); }

  function show(n,push){
    i=Math.max(0,Math.min(total-1,n));
    slides.forEach(function(s,k){s.classList.toggle('on',k===i)});
    back.disabled=i===0;
    next.textContent=i===total-1?'Start over':'Next';
    document.body.classList.toggle('intro-on',i===0);
    updNext();
    fill.style.width=((i+1)/total*100)+'%';
    window.scrollTo(0,0);
    if(push!==false){try{history.replaceState(null,'','#'+(i+1));}catch(e){}}
  }
  document.getElementById('startBtn').addEventListener('click',function(){sfx.next();show(1)});
  back.addEventListener('click',function(){sfx.back();show(i-1)});
  next.addEventListener('click',function(){
    sfx.next();
    if(i===total-1){try{history.replaceState(null,'','#1');}catch(e){} location.reload();}
    else show(i+1);
  });
  document.addEventListener('keydown',function(e){
    var t=(e.target.tagName||'').toLowerCase();
    if(t==='input'||t==='select'||t==='textarea')return;
    if(e.key==='ArrowRight'&&i<total-1&&!next.disabled){sfx.next();show(i+1);}
    if(e.key==='ArrowLeft'&&i>0){sfx.back();show(i-1);}
  });

  /* flip cards */
  var flips=[].slice.call(document.querySelectorAll('.flip'));
  flips.forEach(function(f){
    f.addEventListener('click',function(){
      f.setAttribute('aria-pressed',f.getAttribute('aria-pressed')==='true'?'false':'true'); sfx.flip();
      f.setAttribute('data-seen','1');
      if(flips.every(function(x){return x.hasAttribute('data-seen')})) pass(idxOf(f));
    });
  });

  /* tabs */
  document.querySelectorAll('[data-tabs]').forEach(function(list){
    var g=list.getAttribute('data-tabs');
    var tabs=[].slice.call(list.querySelectorAll('.tab'));
    var panels=[].slice.call(list.parentNode.querySelectorAll('.panel[data-group="'+g+'"]'));
    var visited={};
    function pick(k){
      visited[k]=1;
      if(Object.keys(visited).length===tabs.length) pass(idxOf(list));
      tabs.forEach(function(t,j){t.setAttribute('aria-selected',j===k?'true':'false');t.tabIndex=j===k?0:-1;});
      panels.forEach(function(p,j){p.classList.toggle('on',j===k)});
    }
    tabs.forEach(function(t,k){
      t.addEventListener('click',function(){pick(k)});
      t.addEventListener('keydown',function(e){
        var m=tabs.length;
        if(e.key==='ArrowRight'){e.stopPropagation();pick((k+1)%m);tabs[(k+1)%m].focus();}
        if(e.key==='ArrowLeft'){e.stopPropagation();pick((k+m-1)%m);tabs[(k+m-1)%m].focus();}
      });
    });
    pick(0);
  });

  /* quiz */
  var sets={stakes:['Low','Medium','High']};
  (function(){
    var slide=document.getElementById('sRate'),sc=document.getElementById('scoreR');
    var qs=[].slice.call(slide.querySelectorAll('.q')),right=0;
    qs.forEach(function(q){
      var box=q.querySelector('.opts'),fb=q.querySelector('.fb'),ans=q.getAttribute('data-answer');
      sets[q.getAttribute('data-set')].forEach(function(o){
        var b=document.createElement('button');b.type='button';b.className='opt';b.textContent=o;
        b.addEventListener('click',function(){
          if(o===ans){
            b.classList.add('right');q.classList.add('done');fb.textContent=q.getAttribute('data-ok');fb.className='fb good';
            right++;sfx.ok();
            if(right===qs.length){sc.textContent='All '+qs.length+' correct. Well done.';pass(slides.indexOf(slide));setTimeout(sfx.win,350);}
          }else{
            b.classList.add('wrong');fb.textContent='Not quite. Ask: what happens if this is wrong? Try again.';fb.className='fb bad';sfx.bad();
          }
        });
        box.appendChild(b);
      });
    });
  })();

  /* record explainer */
  var recInfo=[
    ['Claim','Write the exact claim you are checking.','The workshop file must have at most 10 pages.'],
    ['Stakes rating','Write Low, Medium or High, and why.','Medium, as marks depend on it.'],
    ['Source','Name the source you used and where you found it.',"Training Notice 5, on the institute's official page."],
    ['Comparison','Write what the source says next to the claim.','The notice says 15 pages.'],
    ['Correction','Write what you changed. Name the problem: fabricated, unsupported, outdated, contested or inaccurate.','Replace 10 with 15. The claim was inaccurate, not fabricated.'],
    ['Final decision','Write what you will do now.','Use 15 pages.']
  ];
  var rb=[].slice.call(document.querySelectorAll('#recList button')),box=document.getElementById('recBox'),
      recCount=document.getElementById('recCount'),recSeen={0:1};
  function showRec(k){
    rb.forEach(function(b,j){b.setAttribute('aria-pressed',j===k?'true':'false')});
    box.textContent='';
    var p1=document.createElement('p'),s=document.createElement('strong');s.textContent=recInfo[k][0]+': ';
    p1.appendChild(s);p1.appendChild(document.createTextNode(recInfo[k][1]));
    var p2=document.createElement('p');p2.className='muted';p2.textContent='Example: '+recInfo[k][2];
    box.appendChild(p1);box.appendChild(p2);
    recSeen[k]=1;
    var c=Object.keys(recSeen).length;
    recCount.textContent=c+' of 6 seen'+(c===6?'. Well done.':'');
    rb[k].classList.add('seen');
    if(c===6){pass(idxOf(box));}
  }
  rb.forEach(function(b,k){b.addEventListener('click',function(){showRec(k);sfx.reveal();})});
  showRec(0);

  /* copyable prompts */
  var prompts=[
    'List every source, number and date in your answer. Do not add new ones.',
    'Which parts of your answer have no named source? Mark each one as unsupported.',
    'For each claim in your answer, tell me what kind of document would confirm it.',
    'Answer only from the text below. If the text does not say it, write "not in the text". Text: [paste your text here]'
  ];
  var pbox=document.getElementById('prompts');
  prompts.forEach(function(t,k){
    var row=document.createElement('div');row.className='pr';
    var n=document.createElement('span');n.className='n';n.textContent=(k+1);
    var p=document.createElement('p');p.textContent=t;
    var b=document.createElement('button');b.type='button';b.className='copy';b.textContent='Copy';
    b.setAttribute('aria-label','Copy prompt '+(k+1));
    b.addEventListener('click',function(){
      function ok(){b.textContent='Copied';b.classList.add('ok');sfx.ok();setTimeout(function(){b.textContent='Copy';b.classList.remove('ok')},1500);}
      function fallback(){
        var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';
        document.body.appendChild(ta);ta.select();
        try{document.execCommand('copy');ok();}catch(e){b.textContent='Select and copy';}
        document.body.removeChild(ta);
      }
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,fallback);}else{fallback();}
    });
    row.appendChild(n);row.appendChild(p);row.appendChild(b);pbox.appendChild(row);
  });

  /* try it: task + stakes cards */
  var f1=document.getElementById('f1'), cards=document.getElementById('stakesCards'),
      alertEl=document.getElementById('alertHigh'), planBox=document.getElementById('planBox'),
      planLv=document.getElementById('planLv'), planTxt=document.getElementById('planTxt'), planUse=document.getElementById('planUse');
  var plans={
    Low:['Level 1 · Quick check','Reread it. Search the main claim once.','#i-bolt','low'],
    Medium:['Level 2 · Source check','Check every name, number and date in a trusted source.','#i-book','med'],
    High:['Level 3 · Expert check','Find it in the official document. Then ask a qualified person. Do not act on AI alone.','#i-expert','high']
  };
  var picked=null;
  function tryDone(){ if(picked&&f1.value.trim().length>0) pass(idxOf(cards)); }
  f1.addEventListener('input',tryDone);
  [].forEach.call(document.querySelectorAll('#ex .chip2'),function(c){
    c.addEventListener('click',function(){ f1.value=c.textContent; tryDone(); });
  });
  [].forEach.call(cards.querySelectorAll('input'),function(r){
    r.addEventListener('change',function(){
      var v=r.value; picked=v;
      [].forEach.call(cards.querySelectorAll('.rc'),function(c){c.classList.remove('sel')});
      r.closest('.rc').classList.add('sel');
      alertEl.classList.toggle('on',v==='High');
      planBox.style.display='flex'; planBox.className='plan '+plans[v][3];
      planLv.textContent=plans[v][0]; planTxt.textContent=plans[v][1]; planUse.setAttribute('href',plans[v][2]);
      if(v==='High') sfx.alarm(); else sfx.reveal();
      tryDone();
    });
  });

  document.getElementById('printBtn').addEventListener('click',function(){window.print()});

  var h=parseInt((location.hash||'').replace('#',''),10);
  show(isNaN(h)?0:h-1,false);
})();
