import {z} from 'zod'
import {type SQL} from './db'
import {type Member,manager} from './session'
import {Failure} from './http'
const version=z.number().int().positive()
const note=z.string().trim().max(500)
export async function lock(sql:SQL,id:string,n:number){
 const [lead]=await sql`select * from kh.leads where id=${id} for update`
 if(!lead)throw new Failure(404,'Enquiry unavailable')
 if(n!==lead.version)throw new Failure(409,'This enquiry changed. Reload to continue.')
 return lead
}
export async function record(sql:SQL,id:string,action:string,message:string){
 await sql`update kh.leads set version=version+1,responded=coalesce(responded,now()) where id=${id}`
 const [event]=await sql`insert into kh.events(lead,actor,action,note) values(${id},kh.actor(),${action},${message}) returning id`
 return event.id as string
}
export async function decide(sql:SQL,me:Member,id:string,data:unknown){
 manager(me)
 const b=z.object({version,decision:z.enum(['accept','known','dispute']),reason:note.default(''),manual:z.boolean().default(false),evidence:note.default('')}).parse(data)
 if((b.decision!=='accept'&&!b.reason)||(b.manual&&!b.evidence))throw new Failure(422,'Provide a reason or manual evidence.')
 const lead=await lock(sql,id,b.version)
 await sql`insert into kh.decisions(lead,actor,decision,reason,evidence) values(${id},kh.actor(),${b.decision},${b.reason},${b.manual?b.evidence:null})`
 const event=await record(sql,id,(b.manual?'Manual decision · ':'Decision · ')+b.decision,b.reason)
 if(lead.representative)await sql`insert into kh.outbox(event,recipient,kind) select ${event},id,'decision' from kh.members where id=${lead.representative}`
 return {ok:true}
}
