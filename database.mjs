import {DatabaseSync} from 'node:sqlite'
const db=new DatabaseSync(process.env.DATABASE||'rooms.sqlite')
import {readFileSync} from 'node:fs'
db.exec(readFileSync(new URL('./drizzle/0000_rooms.sql',import.meta.url),'utf8'))
const DB={prepare(q){const t=db.prepare(q);return {args:[],bind(...args){this.args=args;return this},first(){return t.get(...this.args)},run(){return {meta:t.run(...this.args)}}}}}
export default DB
