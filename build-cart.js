import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';

function replaceOnce(source, before, after) {
  if (!source.includes(before) || source.indexOf(before) !== source.lastIndexOf(before)) {
    throw new Error('Checkout integration could not locate a unique anchor: '+before.slice(0,55));
  }
  return source.replace(before, () => after);
}

const runtime = 'generated-site/server-delivery-live.js';
let server = fs.readFileSync(runtime,'utf8');
const declaration = 'const assets = ';
const start = server.indexOf(declaration);
const end = server.indexOf('\n', start);
if (start < 0 || end < 0) throw new Error('Missing generated site assets');
const assets = JSON.parse(server.slice(start+declaration.length,end).trimEnd().replace(/;$/, ''));
const readAsset = name => Buffer.from(assets[name].b64,'base64').toString('utf8');
const encode = source => Buffer.from(source).toString('base64');
const extras = fs.readFileSync('pizza-addons.js','utf8').replace(/^export /gm,'');
const toppingPhotos = Object.fromEntries(fs.readdirSync('assets/pizza-addons').filter(name=>/^[a-z-]+\.webp$/.test(name))
  .map(name=>[name.slice(0,-5),name]));
const photos = Object.keys(toppingPhotos);
for(const key of photos) assets['pizza-addon-'+key] = {type:'image/webp',
  b64:fs.readFileSync('assets/pizza-addons/'+toppingPhotos[key]).toString('base64')};
const options = extras+'\n'+fs.readFileSync('order-options.js','utf8');
let script = readAsset('js');
script = replaceOnce(script, "document.body.classList.add('photos-ready')","globalThis.document?.body.classList.add('photos-ready')");
script = replaceOnce(script, "}document.addEventListener('keydown'","}globalThis.document?.addEventListener('keydown'");
script = replaceOnce(script, "const amount=selected.item.price+(baked?50:0);",
  "wrap.dataset.variant=selected.item.name+' · '+(baked?'запечённые':'холодные');\n  const amount=selected.item.price+(baked?50:0);");
script = replaceOnce(script,'const rpMenuStyle=',options+"\nif(typeof document !== 'undefined'){\nconst rpMenuStyle=")+'\n}\n';
const catalog = vm.runInNewContext(script+'\norderCatalog');
const expectedPhotos = vm.runInNewContext(script+'\npizzaAddons.map(x=>x.id)');
if(photos.length!==expectedPhotos.length || expectedPhotos.some(id=>!photos.includes(id))) throw new Error('Missing pizza ingredient photo');
if (!catalog.length || new Set(catalog.map(x=>x.key)).size !== catalog.length) throw new Error('Invalid order catalog');
script += fs.readFileSync('cart.js','utf8');
assets.js.b64 = encode(script);
const version = createHash('sha256').update(script).digest('hex').slice(0,16);
assets.index.b64 = encode(readAsset('index').replace(/\/app\.js\?v=[^"']+/g,'/app.js?v='+version));
server = server.slice(0,start)+declaration+JSON.stringify(assets)+';'+server.slice(end);
const disabledRoute = 'app.all("/api/order", (_req,res) => res.status(405).json({error:"Заказы принимаются только по телефону",phone:"+79632375357"}));';
server = replaceOnce(server,disabledRoute,
  'app.get("/api/pizza-addon-photo/:key", (req,res) => {const a=assets["pizza-addon-"+String(req.params.key)];if(!a)return res.sendStatus(404);return send(res,a,"public, max-age=86400");});\n'+
  'import {registerOrders} from "../orders.js";\nregisterOrders(app,'+JSON.stringify(catalog)+');');
fs.writeFileSync(runtime,server);
