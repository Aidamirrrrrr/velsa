import "server-only";
import {randomUUID} from "node:crypto";
import type {PrismaClient} from "@/generated/prisma/client";
import {accountIdentity,sessionTag} from "@/shared/api/verifiedAccount";
import {withSqliteBusyRetry} from "@/shared/api/sqliteRetry";
import {nextStatuses} from "@/shared/lib/orderStatus";
import {filters,pageSize,type Search} from "../model/filters";

export type Result="idle"|"ok"|"denied"|"stale"|"unavailable";

export async function transition(db:PrismaClient,hash:string|null,form:FormData):Promise<Result>{
    if(!hash||!(form instanceof FormData)||form.get("sessionTag")!==sessionTag(hash,"staff"))return "denied";
    const entity=form.get("entity"),id=form.get("id"),previous=form.get("previous"),next=form.get("next");
    if((entity!=="order"&&entity!=="request")||typeof id!=="string"||typeof previous!=="string"||
       typeof next!=="string"||!nextStatuses(entity,previous).includes(next)||
       (entity==="order"?!/^[1-9]\d{0,9}$/.test(id)||Number(id)>2147483647:!/^[a-z0-9_-]{1,64}$/i.test(id)))return "denied";
    const requestId=randomUUID();
    return withSqliteBusyRetry(()=>db.$transaction(async(tx):Promise<Result>=>{
        const current=await accountIdentity(tx,hash);
        if(!current?.role)return "denied";
        const update=entity==="order"
            ?await tx.order.updateMany({where:{id:Number(id),status:previous},data:{status:next}})
            :await tx.callbackRequest.updateMany({where:{id,status:previous},data:{status:next}});
        if(!update.count)return "stale";
        await tx.staffEvent.create({
            data:{actorId:current.customerId,role:current.role,requestId,action:entity+".status",entity,entityId:id,previous,next}
        });
        return "ok";
    }));
}

const paging=<T,>(rows:T[])=>({rows:rows.slice(0,pageSize),more:rows.length>pageSize});

export async function staffQueue(db:PrismaClient,hash:string|null,search:Search,now=new Date()){
 if(!hash)return null;
 return db.$transaction(async tx=>{
    const current=await accountIdentity(tx,hash);
    if(!current?.role)return null;
    const f=filters(search,now);
    if(!f)return {tab:"invalid" as const};
    if(f.personal&&current.role!=="owner")return null;
    const base={role:current.role,tag:sessionTag(hash,"staff"),filters:f};
    const limit={take:pageSize+1,skip:f.skip};
    const where={createdAt:f.createdAt,...(f.status?{status:f.status}:{})};
    if(f.tab==="orders"){
        const rows=await tx.order.findMany({...limit,
            where:{...where,...(f.id?{id:Number(f.id)}:{})},orderBy:{id:"desc"},
            select:{id:true,createdAt:true,name:true,phone:true,status:true,total:true,
                delivery:true,payment:true,address:true,comment:true,
                items:{select:{id:true,name:true,quantity:true,size:true,price:true,preorder:true}}}
        });
        return {...base,tab:f.tab,...paging(rows)};
    }
    if(f.tab==="requests"){
        const rows=await tx.callbackRequest.findMany({...limit,
            where:{...where,...(f.id?{id:f.id}:{})},orderBy:[{createdAt:"desc"},{id:"desc"}],
            select:{id:true,name:true,phone:true,company:true,email:true,city:true,status:true,createdAt:true,source:true,message:true}
        });
        return {...base,tab:f.tab,...paging(rows)};
    }
    const match={createdAt:f.createdAt,...(f.actor?{actorId:f.actor}:{}),...(f.entity?{entity:f.entity}:{}),...(f.action?{action:f.action}:{})};
    if(f.tab==="activity"){
        const rows=await tx.staffEvent.groupBy({by:["actorId","action"],where:match,_count:{_all:true},
            orderBy:[{actorId:"asc"},{action:"asc"}],...limit});
        return {...base,tab:f.tab,...paging(rows)};
    }
    const rows=await tx.staffEvent.findMany({...limit,where:match,
      orderBy:[{createdAt:"desc"},{id:"desc"}],
      select:{id:true,actorId:true,role:true,entity:true,entityId:true,previous:true,next:true,createdAt:true,requestId:true,action:true}
    });
    return {...base,tab:"events" as const,...paging(rows)};
 });
}
