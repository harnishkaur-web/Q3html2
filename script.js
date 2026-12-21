(function(){
  var slides=[].slice.call(document.querySelectorAll('.slide'));
  var i=0,total=slides.length;
  var back=document.getElementById('back'),next=document.getElementById('next'),
      pos=document.getElementById('pos'),fill=document.getElementById('fill');

  function show(n,push){
    i=Math.max(0,Math.min(total-1,n));
    slides.forEach(function(s,k){s.classList.toggle('on',k===i)});
    back.disabled=i===0;
    next.textContent=i===total-1?'Start over':'Next';
    pos.textContent=(i+1)+' / '+total;
    fill.style.width=((i+1)/total*100)+'%';
    window.scrollTo(0,0);
    if(push!==false){try{history.replaceState(null,'','#'+(i+1));}catch(e){}}
  }
  back.addEventListener('click',function(){show(i-1)});
  next.addEventListener('click',function(){
    if(i===total-1){try{history.replaceState(null,'','#1');}catch(e){} location.reload();}
    else show(i+1);
  });
  document.addEventListener('keydown',function(e){
    var t=(e.target.tagName||'').toLowerCase();
    if(t==='input'||t==='select'||t==='textarea')return;
    if(e.key==='ArrowRight'&&i<total-1)show(i+1);
    if(e.key==='ArrowLeft'&&i>0)show(i-1);
  });

  /* tabs */
  document.querySelectorAll('[data-tabs]').forEach(function(list){
    var g=list.getAttribute('data-tabs');
    var tabs=[].slice.call(list.querySelectorAll('.tab'));
    var panels=[].slice.call(list.parentNode.querySelectorAll('.panel[data-group="'+g+'"]'));
    function pick(k){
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
            b.classList.add('right');q.classList.add('done');fb.textContent=q.getAttribute('data-ok');
            right++;if(right===qs.length)sc.textContent='All '+qs.length+' correct. Well done.';
          }else{
            b.classList.add('wrong');fb.textContent='Not quite. Ask: what happens if this is wrong? Try again.';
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
  var rb=[].slice.call(document.querySelectorAll('#recList button')),box=document.getElementById('recBox');
  function showRec(k){
    rb.forEach(function(b,j){b.setAttribute('aria-pressed',j===k?'true':'false')});
    box.textContent='';
    var p1=document.createElement('p'),s=document.createElement('strong');s.textContent=recInfo[k][0]+': ';
    p1.appendChild(s);p1.appendChild(document.createTextNode(recInfo[k][1]));
    var p2=document.createElement('p');p2.className='muted';p2.textContent='Example: '+recInfo[k][2];
    box.appendChild(p1);box.appendChild(p2);
  }
  rb.forEach(function(b,k){b.addEventListener('click',function(){showRec(k)})});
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
      function done(){b.textContent='Copied';b.classList.add('ok');setTimeout(function(){b.textContent='Copy';b.classList.remove('ok')},1500);}
      function fallback(){
        var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';
        document.body.appendChild(ta);ta.select();
        try{document.execCommand('copy');done();}catch(e){b.textContent='Select and copy';}
        document.body.removeChild(ta);
      }
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,fallback);}else{fallback();}
    });
    row.appendChild(n);row.appendChild(p);row.appendChild(b);pbox.appendChild(row);
  });

  /* try it */
  var sel=document.getElementById('f2'),alertEl=document.getElementById('alertHigh'),
      planBox=document.getElementById('planBox'),planLv=document.getElementById('planLv'),planTxt=document.getElementById('planTxt');
  var plans={
    Low:['Level 1: Quick check','Reread the answer. Search the main claim once. Write one line in your notes.'],
    Medium:['Level 2: Source check','Check each name, number and date in a trusted source. Record the claim, source and result.'],
    High:['Level 3: Expert check','Find the claim in the official document. Then ask a qualified or authorised person before acting. Record the full details with their name and the date.']
  };
  sel.addEventListener('change',function(){
    var v=sel.value;
    alertEl.classList.toggle('on',v==='High');
    if(plans[v]){planBox.style.display='block';planLv.textContent=plans[v][0];planTxt.textContent=plans[v][1];}
    else planBox.style.display='none';
  });

  document.getElementById('printBtn').addEventListener('click',function(){window.print()});

  var h=parseInt((location.hash||'').replace('#',''),10);
  show(isNaN(h)?0:h-1,false);
})();
