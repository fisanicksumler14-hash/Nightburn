// Build a separate, same-origin web asset tree for the offline Android package.
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'game'), out=path.join(path.resolve(process.argv[2]||path.resolve(__dirname,'../Nightburn-2.0.1-build')),'www');
fs.mkdirSync(path.join(out,'assets'),{recursive:true});
const get=f=>fs.readFileSync(path.join(base,f),'utf8');
const ext=f=>fs.readFileSync(path.join(__dirname,'web',f),'utf8');
const put=(name,data)=>fs.writeFileSync(path.resolve(out,name),data);
const replace=(src,find,val)=>{
 if(!src.includes(find))throw new Error('Source mismatch at '+find);
 return src.replace(find,()=>val);
};
for(const file of ['monaco.png','cars.png','weather.png',...Array.from({length:22},(_,i)=>'course'+i+'.jpg')])
 fs.copyFileSync(path.join(base,'assets',file),path.join(out,'assets',file));

fs.copyFileSync(path.join(base,'vendor/racing.woff2'),path.join(out,'assets/racing.woff2'));
for(const f of ['THREE-LICENSE.txt','FONT-LICENSE.txt'])put(f,get('vendor/'+f));
let css=get('night.css').replace('__CARS__','assets/cars.png').replace('__FONT__','assets/racing.woff2').replace('__COVER__','assets/monaco.png');
put('night.css',css+'\n'+ext('mobile.css'));
let html=get('template.html').replace('<style>/*__STYLE__*/</style>','<link rel="stylesheet" href="night.css">');
html=html.replace('__WEATHER__','assets/weather.png').replace('<!--__VENUE_STILLS__-->','');
html=html.replace('<script>/*__SCRIPTS__*/</script>','<script src="game.js"></script>');
if(/__[A-Z_]+__/.test(html))throw Error('Missed a template marker');
put('index.html',html);
let world=get('world.js');
world=replace(world,'this.cityMat=new T.MeshBasicMaterial({map:atlas(),vertexColors:true,side:T.DoubleSide});','this.cityMat=null;');
world=replace(world,'this.road=road;',[
 'this.road=road;',
 '   if(!road.closed&&!this.cityMat)this.cityMat=new T.MeshBasicMaterial({map:atlas(),vertexColors:true,side:T.DoubleSide});'
].join('\n'));
world=replace(world,'this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:\'high-performance\'});',
 'this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:\'high-performance\'});\n  if(!this.renderer.capabilities.isWebGL2){this.renderer.dispose();throw Error("WebGL 2 required")}');
world=replace(world,'[.86,1.2,1.65]','[1.13,1.38,1.7]');
world=replace(world,'[950000,2100000,3950000]','[640000,1280000,2073600]');
world=replace(world,"canvas.width=w;canvas.height=h;\n draw(canvas.getContext('2d'),w,h);",
 "const k=w>2048 ? 2/3 : w===2048 ? 0.75 : 1;\n canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);\n const ctx=canvas.getContext('2d');ctx.scale(k,k);draw(ctx,w,h);");
const cinema=replace(get('cinema.js'),'this.w.renderer.capabilities.isWebGL2&&q>=1?Math.min(q===2?4:2,this.w.renderer.capabilities.maxSamples):0','q===2?Math.min(2,this.w.renderer.capabilities.maxSamples):0');
let scenery=get('scenery.js');
scenery=scenery.replace("brand.replaceAll(' ','')","brand.split(' ').join('')");
const car=replace(get('car.js'),'ctx.roundRect(9,9,622,194,15);','if(ctx.roundRect)ctx.roundRect(9,9,622,194,15);else ctx.rect(9,9,622,194);');
let app=replace(get('app.js'),'请在支持 WebGL 的 Chrome 或 Edge 中开启图形加速，重启浏览器后重试。','赛道加载失败。请使用支持 WebGL 2 的设备，更新 Android 系统 WebView 后再试。');
app=replace(app,'function downloadStill(){','function downloadStill(){\n if(window.NativeAlbum){window.NightburnHost.save();return}');
const tour=replace(get('tour.js'),"const img=$('course'+id).cloneNode();","const img=new Image();img.src='assets/course'+id+'.jpg';");
const scripts=[get('vendor/three.min.js'),get('fleet.js'),get('tracks.js'),get('sim.js'),car,get('fx.js'),get('audio.js'),world,scenery,get('landscape.js'),get('sunlight.js'),get('air.js'),get('horizon.js'),get('foothills.js'),get('street.js'),cinema,tour,app,ext('mobile.js'),ext('host.js')];
const combined=scripts.join('\n;\n');
new Function(combined);
put('game.js',combined);
console.log('Offline game ready',out);
