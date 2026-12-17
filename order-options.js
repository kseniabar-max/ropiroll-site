function orderOptions(p) {
 if (p.classicGroup) return classicVariants.flatMap(v => [false,true].map(warm => ({
   label:v.item.name+' · '+(warm?'запечённые':'холодные'), price:v.item.price+(warm?50:0)
 })));
 if (p.prices) return Object.entries(p.prices).map(([label,price]) => ({label,price}));
 if (canChoosePreparation(p)) return preparationOptions(p).map(([value]) => ({
   label:selectedPreparationLabel(p,value!=='cold'), price:rollPreparationPrice(p,value!=='cold')
 }));
 return [{label:'',price:p.price}];
}
const orderCatalog = menu.flatMap(p => orderOptions(p).filter(o => Number.isFinite(o.price) && o.price>0)
 .map(o => ({key:JSON.stringify([p.name,o.label]),name:p.classicGroup?o.label:[p.name,o.label || (p.cat==='Пицца'?p.weight.split(' · ')[0]:'')].filter(Boolean).join(' · '),price:o.price,pizza:p.cat==='Пицца',shawarma:p.cat==='Шаурма'})));
