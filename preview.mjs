import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, extname, sep } from 'node:path'
import { execFile } from 'node:child_process'
const root = fileURLToPath(new URL('./dist/',import.meta.url))
const types = {'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.pdf':'application/pdf','.wasm':'application/wasm','.json':'application/json'}
const server = createServer((req,res)=>{
  try {
    if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end()
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    let path=resolve(root,'.'+pathname)
    if(path!==resolve(root)&&!path.startsWith(resolve(root)+sep))return res.writeHead(403).end()
    if(!statSync(path,{throwIfNoEntry:false})?.isFile()){
      if(extname(path)&&!req.headers.accept?.includes('text/html'))return res.writeHead(404).end()
      path=resolve(root,'index.html')
    }
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-cache'})
    if(req.method==='HEAD')return res.end()
    createReadStream(path).on('error',()=>res.destroy()).pipe(res)
  } catch {res.writeHead(400).end()}
})
server.on('error',e=>{console.error(e.message);process.exitCode=1})
server.listen(5173,'127.0.0.1',()=>{
  console.log('TechRoots is running at http://localhost:5173/  Press Ctrl+C to stop.')
  if(process.platform==='win32')execFile('explorer.exe',['http://localhost:5173/'],()=>{})
})
