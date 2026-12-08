'use strict';
const DOTS={a:[1],b:[1,2],c:[1,4],d:[1,4,5],e:[1,5],f:[1,2,4],g:[1,2,4,5],h:[1,2,5],i:[2,4],j:[2,4,5],k:[1,3],l:[1,2,3],m:[1,3,4],n:[1,3,4,5],o:[1,3,5],p:[1,2,3,4],q:[1,2,3,4,5],r:[1,2,3,5],s:[2,3,4],t:[2,3,4,5],u:[1,3,6],v:[1,2,3,6],w:[2,4,5,6],x:[1,3,4,6],y:[1,3,4,5,6],z:[1,3,5,6]};
const toChar=d=>String.fromCharCode(0x2800+d.reduce((s,n)=>s+(1<<(n-1)),0));
const $=id=>document.getElementById(id);

// Feature 1: High-contrast theme toggle (saved in localStorage)
const themeBtn=$('themeBtn');
if(localStorage.getItem('hc')==='1')document.body.classList.add('hc');
themeBtn.addEventListener('click',()=>{
  const on=document.body.classList.toggle('hc');
  localStorage.setItem('hc',on?'1':'0');
});

// Alphabet table (DOM creation)
if($('alphaTable')){
  const tb=$('alphaTable').tBodies[0];
  Object.keys(DOTS).forEach(l=>{
    const tr=tb.insertRow();
    tr.insertCell().textContent=l.toUpperCase();
    tr.insertCell().textContent=toChar(DOTS[l]);
    tr.insertCell().textContent=DOTS[l].join(', ');
  });
}

// Feature 2: Interactive dot builder
if($('builder')){
  const sel=new Set(),box=$('builder');
  [1,2,3,4,5,6].forEach(n=>{
    const b=document.createElement('button');
    b.type='button';b.className='d';b.textContent=n;
    b.setAttribute('aria-pressed','false');
    b.addEventListener('click',()=>{
      sel.has(n)?sel.delete(n):sel.add(n);
      b.classList.toggle('on',sel.has(n));
      b.setAttribute('aria-pressed',sel.has(n));
      update();
    });
    box.appendChild(b);
  });
  const update=()=>{
    const arr=[...sel].sort().join();
    const hit=Object.keys(DOTS).find(l=>DOTS[l].join()===arr);
    $('builderResult').textContent=hit?hit.toUpperCase():(sel.size?'No match':'–');
    $('builderChar').textContent=sel.size?toChar([...sel]):'';
  };
  $('builderClear').addEventListener('click',()=>{
    sel.clear();box.querySelectorAll('.d').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed','false')});update();
  });
}

// Feature 3: Live text-to-Braille converter
if($('convInput')){
  const inp=$('convInput');
  const conv=()=>{
    const t=inp.value.toLowerCase();
    $('convOutput').textContent=[...t].map(c=>DOTS[c]?toChar(DOTS[c]):(c===' '?' ':c)).join('');
    $('convCount').textContent=t.length;
  };
  inp.addEventListener('input',conv);conv();
  $('copyBtn').addEventListener('click',()=>{
    navigator.clipboard.writeText($('convOutput').textContent)
      .then(()=>$('copyMsg').textContent=' Copied!')
      .catch(()=>$('copyMsg').textContent=' Copy not supported.');
  });
}

// Feature 4: Quiz
if($('qChar')){
  let score=0,total=0,answer='',locked=false;
  const keys=Object.keys(DOTS);
  const next=()=>{
    locked=false;$('qFeedback').textContent='';
    answer=keys[Math.floor(Math.random()*keys.length)];
    $('qChar').textContent=toChar(DOTS[answer]);
    const opts=new Set([answer]);
    while(opts.size<4)opts.add(keys[Math.floor(Math.random()*keys.length)]);
    const box=$('qOptions');box.innerHTML='';
    [...opts].sort(()=>Math.random()-.5).forEach(l=>{
      const b=document.createElement('button');
      b.textContent=l.toUpperCase();
      b.addEventListener('click',()=>{
        if(locked)return;locked=true;total++;
        if(l===answer){score++;b.classList.add('right');$('qFeedback').textContent='Correct! 🎉';}
        else{b.classList.add('wrong');$('qFeedback').textContent='Wrong. Answer: '+answer.toUpperCase();}
        $('qScore').textContent=score;$('qTotal').textContent=total;
      });
      box.appendChild(b);
    });
  };
  $('qNext').addEventListener('click',next);
  $('qReset').addEventListener('click',()=>{score=total=0;$('qScore').textContent=0;$('qTotal').textContent=0;next();});
  next();
}

// Feature 5: Load and parse XML
if($('xmlBtn')){
  $('xmlBtn').addEventListener('click',async()=>{
    const st=$('xmlStatus');
    try{
      const res=await fetch('braille.xml');
      const doc=new DOMParser().parseFromString(await res.text(),'application/xml');
      if(doc.querySelector('parsererror'))throw new Error('XML is not well-formed');
      const tb=$('xmlTable').tBodies[0];tb.innerHTML='';
      doc.querySelectorAll('symbol').forEach(s=>{
        const tr=tb.insertRow();
        ['character','dots','group'].forEach(t=>tr.insertCell().textContent=s.querySelector(t).textContent);
      });
      $('xmlTable').hidden=false;
      st.textContent='XML is well-formed. Loaded '+doc.querySelectorAll('symbol').length+' symbols.';
    }catch(e){
      st.textContent='Could not load XML ('+e.message+'). Open the site through a local server (e.g. VS Code Live Server) or GitHub Pages.';
    }
  });
}

// Form validation with DOM error messages
if($('contactForm')){
  const f=$('contactForm');
  const setErr=(el,msg)=>{
    const holder=el.closest('.field');
    holder.querySelector('.err').textContent=msg;
    if(el.classList)el.classList.toggle('bad',!!msg);
    return !msg;
  };
  f.addEventListener('submit',e=>{
    e.preventDefault();
    let ok=true;
    const name=f.name_||f.elements['name'],email=f.elements['email'],age=f.elements['age'],level=f.elements['level'],msg=f.elements['msg'];
    ok&=setErr(name,/^[A-Za-z ]{3,}$/.test(name.value.trim())?'':'Enter at least 3 letters (letters only).');
    ok&=setErr(email,/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)?'':'Enter a valid email address.');
    ok&=setErr(age,(age.value>=5&&age.value<=100)?'':'Age must be between 5 and 100.');
    ok&=setErr(level,level.value?'':'Please select a level.');
    const fmt=f.querySelector('input[name=fmt]:checked');
    ok&=setErr(f.querySelector('input[name=fmt]'),fmt?'':'Choose a format.');
    ok&=setErr(msg,msg.value.trim().length>=10?'':'Message must be at least 10 characters.');
    const out=$('formOk');
    out.hidden=!ok;
    if(ok){out.textContent='Thank you, '+name.value.trim()+'! Your request has been submitted.';f.reset();}
  });
}
