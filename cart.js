;(() => {
  const byKey = new Map(orderCatalog.map(item => [item.key,item]));
  const storage = 'ropiroll-basket-v1';
  let rows = new Map(), removedCrustFromBasket=false;
  try {
    for(const [savedKey,n] of JSON.parse(localStorage.getItem(storage) || '[]')){
      if(!Number.isInteger(n)||n<1||n>99)continue;
      let key=savedKey;
      if(!resolveOrderedItem(byKey,key)){
        // Keep a saved shawarma and its other toppings if it had a now-unavailable crust.
        let parts;
        try{parts=JSON.parse(key)}catch{continue}
        if(!Array.isArray(parts)||parts.length!==3||!Array.isArray(parts[2]))continue;
        const [name,variant,ids]=parts,baseKey=JSON.stringify([name,variant]);
        if(!byKey.get(baseKey)?.shawarma||ids.some(id=>!pizzaAddons.some(a=>a.id===id))||new Set(ids).size!==ids.length||key!==orderItemKey(baseKey,ids))continue;
        const allowed=ids.filter(id=>!pizzaAddons.some(a=>a.id===id&&a.crust));
        if(ids.length-allowed.length!==1)continue;
        key=orderItemKey(baseKey,allowed);
        if(!resolveOrderedItem(byKey,key))continue;
        removedCrustFromBasket=true;
      }
      rows.set(key,Math.min(99,(rows.get(key)||0)+n));
    }
    if(removedCrustFromBasket)localStorage.setItem(storage,JSON.stringify([...rows]));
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
    .rr-line-addons{display:block;color:#654f41;margin-top:3px;line-height:1.35}
    .rr-pizza-open .dishPhotoPizza{aspect-ratio:1.8/1;max-height:290px}
    .approved-site .dishModal.rr-pizza-open .dishClose{position:sticky;z-index:5;display:block;margin:10px 10px -52px auto;top:10px;right:auto;background:#fff8f1;color:#291c14!important;box-shadow:0 2px 8px #2b140044}
    .rr-pizza-open .dishInfo{padding-bottom:10px}
    .rr-pizza-open .rr-size{margin:0 0 16px}
    .rr-toppings{margin-top:12px;padding:12px;border-radius:16px;background:#1a1918;color:#fff4ea}
    .approved-site .dishInfo .rr-toppings h3{margin:2px 0 3px!important;font-size:19px!important;color:#fff4ea!important}
    .rr-toppings-hint{margin-bottom:13px;font-size:12px;color:#c5b8af}
    .rr-toppings-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
    .rr-topping{padding:7px;display:flex;flex-direction:column;min-width:0;background:#24211f;border:1px solid #3d342d;border-radius:12px}
    .rr-topping-art{height:clamp(66px,17vw,108px);position:relative;display:grid;place-items:center;overflow:hidden;background:#202020;border-radius:8px;font-size:clamp(29px,8vw,52px)}
    .rr-topping-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0}
    .rr-topping-art.has-photo{color:transparent}.rr-topping-art.has-photo img{opacity:1}
    .rr-topping-title{flex:1;margin:7px 0 3px;color:#fff6ee;font:700 13px/1.26 Arial;overflow-wrap:anywhere}
    .rr-topping-portion{color:#d5c7bc;font:12px/1.3 Arial}
    .rr-topping-price{margin:5px 0;color:#ffaf7a;font-weight:800;font-size:14px}
    .rr-topping button{border:1px solid #794329;border-radius:8px;background:#3a261c;color:#ffd2b6;min-height:44px;width:100%;padding:4px 2px;font:700 12px/1.2 Arial;cursor:pointer}
    .rr-topping button[aria-pressed=true]{background:#923706;border-color:#ef985e;color:white}
    .rr-pizza-total{position:sticky;bottom:0;padding:8px 18px max(10px,env(safe-area-inset-bottom));background:#221916;z-index:2;border-top:1px solid #67422d}
    .rr-pizza-total .rr-buy{margin:0}
    @media(max-width:480px){.rr-pizza-open .dishInfo{padding-inline:10px}.rr-toppings{padding:8px}.rr-topping{padding:5px}.rr-toppings-grid{gap:5px}.rr-topping-title{font-size:12px}.rr-topping button{font-size:11px}}
    .rr-sheet a{color:#a0370c}.rr-sheet [hidden]{display:none!important}
  `;
  document.head.append(style);
  const dialog=el('dialog'); dialog.className='rr-sheet'; dialog.setAttribute('aria-labelledby','rr-cart-title');
  const heading=el('h2','Корзина');heading.id='rr-cart-title';
  const header=el('header');header.append(heading,button('Закрыть',()=>dialog.close()));
  const list=el('div'), total=el('p'), form=el('form'), label=el('label','Номер телефона');
  const phone=el('input');Object.assign(phone,{type:'tel',required:true,autocomplete:'tel',placeholder:'+7 (___) ___-__-__'}); label.append(phone);
  const status=el('p',removedCrustFromBasket?'Бортик убран из шаурмы: теперь он доступен только для пиццы. Остальные добавки сохранены.':'');status.setAttribute('role','status');
  const submit=el('button','Отправить заказ');submit.type='submit';
  const call=el('a','Позвонить в РопиРолл');call.href='tel:+79632375357';
  const note=el('p','Оператор перезвонит, чтобы подтвердить заказ и уточнить детали.');
  const consentLabel=el('label');consentLabel.style.cssText='display:flex;align-items:flex-start;gap:8px;margin:12px 0;font-size:13px';const consent=el('input');consent.type='checkbox';consent.required=true;consent.style.cssText='width:auto;margin:3px 0;flex:none';const consentText=el('span','Я даю ');const consentLink=el('a','согласие на обработку персональных данных');consentLink.href='/legal/consent';consentLink.target='_blank';consentLink.rel='noopener';consentText.append(consentLink,document.createTextNode(' для оформления заказа.'));consentLabel.append(consent,consentText);const privacyLink=el('a','Политика обработки персональных данных');privacyLink.href='/legal/privacy';privacyLink.target='_blank';privacyLink.rel='noopener';form.append(label,note,consentLabel,privacyLink,submit);dialog.append(header,list,total,form,status,call);
  const launcher=button('Корзина',()=>{draw();dialog.showModal()});launcher.className='rr-basket';
  document.body.append(dialog,launcher);
  let busy=false,available=false,requestId='',lastPayload='';
  fetch('/api/checkout-status',{cache:'no-store'}).then(r=>r.json()).then(data=>{
    available=data.available===true;draw();
  }).catch(()=>draw());
  function change(key,delta){
    if(busy||!resolveOrderedItem(byKey,key))return;
    const count=Math.min(99,(rows.get(key)||0)+delta);
    if(count>0)rows.set(key,count);else rows.delete(key);
    try{localStorage.setItem(storage,JSON.stringify([...rows]))}catch{}
    status.textContent='';draw();
  }
  function draw(){
    list.replaceChildren();let sum=0,count=0;
    for(const [key,n] of rows){
      const item=resolveOrderedItem(byKey,key),line=el('div'), controls=el('div');
      line.className='rr-line';controls.className='rr-controls';
      const minus=button('−',()=>change(key,-1)),plus=button('+',()=>change(key,1));
      minus.setAttribute('aria-label','Уменьшить количество: '+item.name);
      plus.setAttribute('aria-label','Увеличить количество: '+item.name);
      minus.disabled=busy;plus.disabled=busy||n>=99;
      controls.append(minus,el('span',String(n)),plus);
      const details=el('div');details.append(el('span',item.name+' · '+money(item.price*n)));
      if(item.toppings){const note=el('small','Добавки: '+item.toppings.join(', '));note.className='rr-line-addons';details.append(note);}
      line.append(details,controls);list.append(line);
      sum+=n*item.price;count+=n;
    }
    launcher.textContent=count?'Корзина · '+count+' · '+money(sum):'Корзина';
    total.textContent=count?'Сумма блюд: '+money(sum):'Корзина пуста';
    form.hidden=!count||!available;submit.disabled=busy;phone.disabled=busy;
    if(count&&!available)status.textContent='Онлайн-заказ временно недоступен. Заказ можно оформить по телефону.';
  }
  const showDish=openDish;
  openDish=function(id){
    dishModal.classList.remove('rr-pizza-open');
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
    const pizza=p.cat==='Пицца';
    const shawarma=p.cat==='Шаурма';
    const hasExtras=pizza||shawarma;
    const selected=new Set();
    const pizzaKey=()=>orderItemKey(JSON.stringify([p.name,size?.value||'']),[...selected]);
    let cards;
    if(hasExtras){
      dishModal.classList.add('rr-pizza-open');
      dishModal.scrollTop=0;
      const originalActions=target.querySelector('.dishActions');
      if(originalActions)originalActions.remove();
      const panel=el('section'); panel.className='rr-toppings';panel.setAttribute('aria-label',pizza?'Добавки к пицце':'Добавки к шаурме');
      panel.append(el('h3',pizza?'Добавки к пицце':'Добавки к шаурме'));
      const hint=el('div',pizza?'По желанию · один бортик на пиццу':'По желанию · выберите дополнительные ингредиенты');hint.className='rr-toppings-hint';panel.append(hint);
      cards=el('div');cards.className='rr-toppings-grid';panel.append(cards);target.append(panel);
      for(const a of pizzaAddons.filter(a=>pizza||!a.crust)){
        const card=el('div');card.className='rr-topping';
        const visual=el('div',a.illustration);visual.className='rr-topping-art';visual.setAttribute('aria-hidden','true');
        const image=el('img');image.alt='';image.loading='lazy';image.decoding='async';image.src='/api/pizza-addon-photo/'+a.id;
        image.addEventListener('load',()=>visual.classList.add('has-photo'));
        image.addEventListener('error',()=>image.remove());visual.append(image);
        const title=el('div',a.name);title.className='rr-topping-title';
        const portion=el('div',a.portion||'На пиццу');portion.className='rr-topping-portion';
        const price=el('div',money(a.price));price.className='rr-topping-price';
        const toggle=button('Добавить',()=>{
          if(selected.has(a.id))selected.delete(a.id);
          else {
            if(a.crust)for(const other of pizzaAddons.filter(x=>x.crust))selected.delete(other.id);
            selected.add(a.id);
          }
          refreshPizza();
        });
        toggle.setAttribute('aria-label',a.name);toggle.dataset.addon=a.id;
        toggle.setAttribute('aria-pressed','false');
        card.append(visual,title,portion,price,toggle);cards.append(card);
      }
    }
    const buy=button('В корзину',()=>{
      let variant='';
      if(p.classicGroup)variant=dishContent.querySelector('.classic-choice').dataset.variant;
      else if(size)variant=size.value;
      else if(canChoosePreparation(p))variant=selectedPreparationLabel(p,dishContent.querySelector('input[name="roll-preparation"]:checked').value!=='cold');
      change(hasExtras?pizzaKey():JSON.stringify([p.name,variant]),1);closeDish();
    });
    buy.className='rr-buy';
    function refreshPizza(){
      const item=resolveOrderedItem(byKey,pizzaKey());
      buy.textContent='В корзину · '+money(item?.price);
      for(const toggle of cards.querySelectorAll('button')){
        const on=selected.has(toggle.dataset.addon);
        toggle.setAttribute('aria-pressed',String(on));
        toggle.textContent=on?'✓ Добавлено':'Добавить';
      }
    }
    if(hasExtras){
      const footer=el('div');footer.className='rr-pizza-total';footer.append(buy);dishContent.append(footer);
      size?.addEventListener('change',refreshPizza);
      refreshPizza();
    }else{
      dishModal.classList.remove('rr-pizza-open');
      target.append(buy);
    }
  };
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!rows.size||!available||!consent.checked)return;
    let digits=phone.value.replace(/\D/g,'');
    if(digits.length===10)digits='7'+digits;
    if(/^8\d{10}$/.test(digits))digits='7'+digits.slice(1);
    if(!/^7\d{10}$/.test(digits)){status.textContent='Проверьте номер телефона, например +7 900 123-45-67.';phone.focus();return}
    const payload={consent:true,consentVersion:'2026-12-23',phone:'+'+digits,items:[...rows].map(([key,qty])=>({key,qty}))};
    const signature=JSON.stringify(payload);
    if(signature!==lastPayload){requestId=crypto.randomUUID();lastPayload=signature}
    busy=true;draw();status.textContent='Отправляем заказ…';
    try {
      const res=await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId})});
      if(!res.ok)throw Error();
      const result=await res.json();if(result.sent!==true)throw Error();
      rows.clear();try{localStorage.removeItem(storage)}catch{}phone.value='';consent.checked=false;lastPayload='';
      status.textContent='Заявка № '+result.number+' отправлена! Оператор скоро перезвонит, чтобы подтвердить заказ.';
    }catch{status.textContent='Отправку подтвердить не удалось. Попробуйте ещё раз или позвоните нам.'}
    finally{busy=false;draw()}
  });
  draw();
})();
