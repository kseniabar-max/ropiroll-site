;(() => {
  const byKey = new Map(orderCatalog.map(item => [item.key,item]));
  const storage = 'ropiroll-basket-v1';
  let rows = new Map();
  try {
    rows = new Map(JSON.parse(localStorage.getItem(storage) || '[]').filter(([key,n]) =>
      byKey.has(key) && Number.isInteger(n) && n>0 && n<=99));
  } catch {}
  const el = (tag, label) => Object.assign(document.createElement(tag),{textContent:label || ''});
  const button = (label, click) => {
    const b=el('button',label); b.type='button'; b.addEventListener('click',click); return b;
  };
  const style=el('style');
  style.textContent=`
    .rp-sticky-call{display:none!important}
    body{padding-bottom:76px}
    .rr-buy,.rr-basket,.rr-sheet button[type=submit]{background:#c94111!important;color:white!important;border:0;border-radius:12px;padding:12px 18px;font:bold 16px/1.3 Arial;cursor:pointer}
    .rr-buy{display:block;width:100%;margin-top:12px}
    .rr-size{width:100%;padding:10px;font:inherit;border-radius:8px}
    .rr-basket{position:fixed;bottom:calc(12px + env(safe-area-inset-bottom));right:max(16px,calc((100vw - 1120px)/2));z-index:42;box-shadow:0 4px 16px #35130033}
    .dishLocked .rr-basket{display:none}
    .rr-sheet{width:min(480px,calc(100vw - 24px));max-height:85vh;box-sizing:border-box;padding:22px;border:0;border-radius:18px;background:white;color:#231d19;font:16px/1.45 Arial;margin:auto}
    .rr-sheet::backdrop{background:#170f0bbb}.rr-sheet h2{font-size:25px;margin:0}
    .rr-sheet header,.rr-line{display:flex;align-items:center;justify-content:space-between;gap:12px}
    .rr-line{border-bottom:1px solid #ebe4de;padding:12px 0}.rr-controls{display:flex;align-items:center;gap:7px;white-space:nowrap}
    .rr-sheet button[type=button]{min-width:36px;min-height:36px;border:1px solid #dfd6ce;background:#fff8f3;color:#271e17;border-radius:8px;font-size:16px}
    .rr-sheet input{box-sizing:border-box;margin:6px 0;width:100%;padding:12px;border:1px solid #a99c92;border-radius:8px;font:inherit}
    .rr-sheet button[type=submit]{width:100%;margin:8px 0}.rr-sheet :disabled{opacity:.55}
    .rr-sheet a{color:#a0370c}.rr-sheet [hidden]{display:none!important}
  `;
  document.head.append(style);
  const dialog=el('dialog'); dialog.className='rr-sheet'; dialog.setAttribute('aria-labelledby','rr-cart-title');
  const heading=el('h2','Корзина');heading.id='rr-cart-title';
  const header=el('header');header.append(heading,button('Закрыть',()=>dialog.close()));
  const list=el('div'), total=el('p'), form=el('form'), label=el('label','Номер телефона');
  const phone=el('input');Object.assign(phone,{type:'tel',required:true,autocomplete:'tel',placeholder:'+7 (___) ___-__-__'}); label.append(phone);
  const status=el('p');status.setAttribute('role','status');
  const submit=el('button','Отправить заказ');submit.type='submit';
  const call=el('a','Позвонить в РопиРолл');call.href='tel:+79632375357';
  const note=el('p','Оператор перезвонит, чтобы подтвердить заказ и уточнить детали.');
  form.append(label,note,submit);dialog.append(header,list,total,form,status,call);
  const launcher=button('Корзина',()=>{draw();dialog.showModal()});launcher.className='rr-basket';
  document.body.append(dialog,launcher);
  let busy=false,available=false,requestId='',lastPayload='';
  fetch('/api/checkout-status',{cache:'no-store'}).then(r=>r.json()).then(data=>{
    available=data.available===true;draw();
  }).catch(()=>draw());
  function change(key,delta){
    if(busy)return;
    const count=Math.min(99,(rows.get(key)||0)+delta);
    if(count>0)rows.set(key,count);else rows.delete(key);
    try{localStorage.setItem(storage,JSON.stringify([...rows]))}catch{}
    status.textContent='';draw();
  }
  function draw(){
    list.replaceChildren();let sum=0,count=0;
    for(const [key,n] of rows){
      const item=byKey.get(key),line=el('div'), controls=el('div');
      line.className='rr-line';controls.className='rr-controls';
      const minus=button('−',()=>change(key,-1)),plus=button('+',()=>change(key,1));
      minus.setAttribute('aria-label','Уменьшить количество: '+item.name);
      plus.setAttribute('aria-label','Увеличить количество: '+item.name);
      minus.disabled=busy;plus.disabled=busy||n>=99;
      controls.append(minus,el('span',String(n)),plus);
      line.append(el('span',item.name+' · '+money(item.price*n)),controls);list.append(line);
      sum+=n*item.price;count+=n;
    }
    launcher.textContent=count?'Корзина · '+count+' · '+money(sum):'Корзина';
    total.textContent=count?'Сумма блюд: '+money(sum):'Корзина пуста';
    form.hidden=!count||!available;submit.disabled=busy;phone.disabled=busy;
    if(count&&!available)status.textContent='Онлайн-заказ временно недоступен. Заказ можно оформить по телефону.';
  }
  const showDish=openDish;
  openDish=function(id){
    showDish(id);
    const p=menu.find(item=>item.id===id);
    if(!p)return;
    const options=orderOptions(p).filter(o=>Number.isFinite(o.price)&&o.price>0);
    if(!options.length)return;
    const target=dishContent.querySelector('.cc-info,.dishInfo');
    let size;
    if(p.prices){
      size=el('select');size.className='rr-size';size.setAttribute('aria-label','Выберите размер порции');
      for(const o of options)size.add(new Option(o.label+' · '+money(o.price),o.label));
      target.append(size);
    }
    const buy=button('В корзину',()=>{
      let variant='';
      if(p.classicGroup)variant=dishContent.querySelector('.classic-choice').dataset.variant;
      else if(size)variant=size.value;
      else if(canChoosePreparation(p))variant=selectedPreparationLabel(p,dishContent.querySelector('input[name="roll-preparation"]:checked').value!=='cold');
      change(JSON.stringify([p.name,variant]),1);closeDish();
    });
    buy.className='rr-buy';target.append(buy);
  };
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!rows.size||!available)return;
    let digits=phone.value.replace(/\D/g,'');
    if(digits.length===10)digits='7'+digits;
    if(/^8\d{10}$/.test(digits))digits='7'+digits.slice(1);
    if(!/^7\d{10}$/.test(digits)){status.textContent='Проверьте номер телефона, например +7 900 123-45-67.';phone.focus();return}
    const payload={phone:'+'+digits,items:[...rows].map(([key,qty])=>({key,qty}))};
    const signature=JSON.stringify(payload);
    if(signature!==lastPayload){requestId=crypto.randomUUID();lastPayload=signature}
    busy=true;draw();status.textContent='Отправляем заказ…';
    try {
      const res=await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId})});
      if(!res.ok)throw Error();
      const result=await res.json();if(result.sent!==true)throw Error();
      rows.clear();try{localStorage.removeItem(storage)}catch{}phone.value='';lastPayload='';
      status.textContent='Заявка № '+result.number+' отправлена! Оператор скоро перезвонит, чтобы подтвердить заказ.';
    }catch{status.textContent='Отправку подтвердить не удалось. Попробуйте ещё раз или позвоните нам.'}
    finally{busy=false;draw()}
  });
  draw();
})();
