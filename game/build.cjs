const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const uri=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync(file).toString('base64');
let css=read('night.css').replace('__CARS__',uri('assets/cars.png','image/png')).replace('__FONT__',uri('vendor/racing.woff2','font/woff2')).replace('__COVER__',uri('assets/monaco.png','image/png'));
let js=['vendor/three.min.js','fleet.js','tracks.js','sim.js','car.js','fx.js','audio.js','world.js','scenery.js','landscape.js','sunlight.js','air.js','horizon.js','foothills.js','street.js','cinema.js','tour.js','app.js'].map(f=>read(f)).join('\n;\n');
new Function(js);
let license='/*\n'+read('vendor/THREE-LICENSE.txt')+'\n'+read('vendor/FONT-LICENSE.txt')+'\n*/\n';
let html=read('template.html').replace('__WEATHER__',uri('assets/weather.png','image/png')).replace('/*__STYLE__*/',()=>css).replace('/*__SCRIPTS__*/',()=>license+js.replace(/<\/script/ig,'<\\/script'));
html=html.replace('<!--__VENUE_STILLS__-->',()=>Array.from({length:22},(_,i)=>'<img id="course'+i+'" alt="" hidden src="'+uri('assets/course'+i+'.jpg','image/jpeg')+'">').join(''));
fs.writeFileSync('夜燃 · 巅峰之路.html',html);
console.log('NIGHTBURN',Buffer.byteLength(html),'bytes');

