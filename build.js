import fs from 'node:fs'
import {context,build} from 'esbuild'
const read=f=>fs.readFileSync(f,'utf8')
const out=(name,str)=>fs.writeFileSync('dist/'+name,str)
fs.mkdirSync('dist/fonts',{recursive:true})
const opts={entryPoints:['src/main.js'],bundle:true,format:'iife',platform:'browser',target:'es2022',outfile:'dist/app.js',minify:true,legalComments:'none'}
for(const name of ['index.html','theme.js','style.css','favicon.ico','site.webmanifest','yunha-geumsu.webp'])fs.copyFileSync('src/'+name,'dist/'+name)
fs.cpSync('src/icons','dist/icons',{recursive:true})
const sans='node_modules/@fontsource-variable/noto-sans-kr',serif='node_modules/@fontsource/noto-serif-kr'
let fontCSS=''
for(const [folder,sheet] of [[sans,'index.css'],[serif,'600.css']]){
 const styles=read(folder+'/'+sheet)
 for(const m of styles.matchAll(/@font-face\s*{[^}]*}/g)){
   const rule=m[0], src=rule.match(/url\(\.\/files\/([^)]+\.woff2)\)/)?.[1]
   if(!src)continue
   fontCSS+=rule.replace(/src:.*?;/,'src:url(./fonts/'+src+') format("woff2");')+'\n'
   fs.copyFileSync(folder+'/files/'+src,'dist/fonts/'+src)
 }
}
out('fonts.css',fontCSS)
out('licenses.txt',[read('node_modules/@fullstackfamily/manseryeok/LICENSE'),read('node_modules/astronomy-engine/astronomy.js').split('*/')[0]+'*/',read(sans+'/LICENSE'),read(serif+'/LICENSE')].join('\n\n'))
out('_headers',`/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  X-Robots-Tag: noindex, nofollow
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`)
if(process.argv.includes('--serve')){
 const ctx=await context(opts)
 await ctx.watch()
 const server=await ctx.serve({host:'127.0.0.1',port:4309,servedir:'dist'})
 console.log('http://127.0.0.1:'+server.port)
}else await build(opts)
