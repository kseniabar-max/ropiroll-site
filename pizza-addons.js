export const pizzaAddons = [
  ['olives','Маслины','15 г',55,'🫒'],
  ['chicken','Курица холодного копчения','50 г',50,'🍗'],
  ['jalapeno','Перец халапеньо','20 г',60,'🌶️'],
  ['mozzarella','Сыр моцарелла','40 г',69,'🧀'],
  ['parmesan','Сыр пармезан','20 г',65,'🧀'],
  ['green-onion','Лук зелёный','10 г',19,'🌱'],
  ['pickles','Огурцы маринованные','20 г',30,'🥒'],
  ['tomatoes','Помидоры','40 г',39,'🍅'],
  ['mushrooms','Грибы шампиньоны','40 г',60,'🍄'],
  ['bacon','Бекон свиной','40 г',95,'🥓'],
  ['ham','Ветчина','30 г',40,'🍖'],
  ['pepperoni','Пепперони','40 г',54,'🍕'],
  ['pineapple','Ананасы','35 г',79,'🍍'],
  ['shrimp','Креветки','80 г',249,'🍤'],
  ['cheese-crust','Сырный бортик','',209,'🧀',true],
  ['sausage-crust','Колбасный бортик','',209,'🌭',true],
  ['cheddar','Сыр Чеддер','2 ломтика',65,'🧀'],
  ['onion','Лук репчатый','15 г',10,'🧅']
].map(([id,name,portion,price,illustration,crust])=>({id,name,portion,price,illustration,crust:Boolean(crust)}));

const pizzaAddonsById = new Map(pizzaAddons.map(a=>[a.id,a]));
export function orderItemKey(baseKey, additions) {
  return additions.length ? JSON.stringify([...JSON.parse(baseKey),additions.slice().sort()]) : baseKey;
}

export function resolveOrderedItem(catalog, key) {
  if(typeof key!=='string' || key.length>500)return null;
  if(catalog.has(key))return catalog.get(key);
  let parts;
  try { parts=JSON.parse(key); } catch { return null; }
  if(!Array.isArray(parts)||parts.length!==3||typeof parts[0]!=='string'||typeof parts[1]!=='string')return null;
  const [name,variant,ids]=parts;
  const baseKey=JSON.stringify([name,variant]);
  const base=catalog.get(baseKey);
  if(!(base?.pizza || base?.shawarma) || !Array.isArray(ids) || !ids.length || ids.length>pizzaAddons.length) return null;
  if(ids.some(id=>typeof id!=='string') || new Set(ids).size!==ids.length || key!==orderItemKey(baseKey,ids))return null;
  const chosen=ids.map(id=>pizzaAddonsById.get(id));
  if(chosen.some(x=>!x) || chosen.filter(x=>x.crust).length>1 || (!base.pizza && chosen.some(x=>x.crust)))return null;
  const toppings=chosen.map(x=>[x.name,x.portion].filter(Boolean).join(' '));
  return {key,name:base.name,price:base.price+chosen.reduce((sum,x)=>sum+x.price,0),toppings};
}
