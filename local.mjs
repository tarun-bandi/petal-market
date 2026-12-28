import {createServer} from 'node:http'
import worker from './server.mjs'
import DB from './database.mjs'
import {LOGO_BODY_LIMIT} from './garden.mjs'
import {networkInterfaces} from 'node:os'
const server=createServer(async(req,res)=>{
 req.setEncoding('utf8')
 let data='';for await(const chunk of req){data+=chunk;if(data.length>LOGO_BODY_LIMIT){res.writeHead(413);return res.end()}}
 let r=await worker.fetch(new Request(new URL(req.url,'http://localhost/'),{method:req.method,headers:req.headers,body:data||undefined}),{DB})
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
})

const host=process.env.PETAL_HOST || '0.0.0.0'
server.listen(Number(process.env.PORT || 4173),host,()=>{
  const {port}=server.address()
  if(host!=='0.0.0.0'){
    console.log(`Listening on http://${host.includes(':')?'['+host+']':host}:${port}`)
    return
  }
  console.log(`This computer: http://localhost:${port}`)
  for(const x of Object.values(networkInterfaces()).flat()){
    if(!x.internal && x.family==='IPv4')console.log(`Phones on this Wi-Fi: http://${x.address}:${port}`)
  }
})
