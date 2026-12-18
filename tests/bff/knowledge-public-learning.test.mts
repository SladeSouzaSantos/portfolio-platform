import assert from "node:assert/strict";
import test from "node:test";
import { GET, HEAD } from "../../src/app/api/knowledge/public/learning/[area]/route.ts";
import { isPublicLearningDevEnabled, readServerConfig } from "../../src/server/config/environment.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { BffFault } from "../../src/server/http/errors.ts";
import { executeHttpRequest, type HttpFetch } from "../../src/server/http/transport.ts";
import { getPublicLearning } from "../../src/server/knowledge/public-learning.ts";

const env = { NODE_ENV:"development",BFF_ENV:"dev",KNOWLEDGE_SERVICE_BASE_URL:"https://127.0.0.1:8084" };
const config = readServerConfig(env);
const context = createRequestContext();
const course = { id:"course-a",name:"Curso sintético",provider:"Plataforma A",status:"completed",hours:0,tracks:["Trilha A"] };
const skill = { id:"skill-a",name:"Competência sintética",kind:"skill",category:null,contexts:["study"] };
const page = { page:0,size:5,total:1,catalogTotal:8,filters:["completed"],tagOptions:["Trilha A"],items:[course] };
const fault = (code: string) => (error: unknown) => error instanceof BffFault && error.code === code;
const using = (fetch: HttpFetch) => ({
  transport: (config: Parameters<typeof executeHttpRequest>[0],request: Parameters<typeof executeHttpRequest>[1],
    context: Parameters<typeof executeHttpRequest>[2],signal?: AbortSignal) => executeHttpRequest(config,request,context,fetch,signal),
});

test("Cursos usam rota fixa e transportam situação, trilha, ordenação e busca",async()=>{
  const result=await getPublicLearning(config,"courses",{query:{page:1,size:5,q:" análise%_ ",filter:"completed",tag:"Trilha A",order:"nameDesc"}},
    context,using(async(target,init)=>{
      const url=new URL(target);
      assert.equal(url.origin+url.pathname,"https://127.0.0.1:8084/api/v1/public/courses");
      assert.deepEqual(Object.fromEntries(url.searchParams),{page:"0",size:"5",q:"análise%_",filter:"completed",tag:"Trilha A",order:"nameDesc"});
      assert.equal(init.cache,"no-store");
      assert.equal(init.method,"GET");
      assert.equal(new Headers(init.headers).has("Authorization"),false);
      return Response.json(page);
    }));
  assert.deepEqual(result,{...page,page:1,hasNext:false});
});

test("O detalhe de curso rejeita prova interna, links não públicos e certificação sem conclusão",async()=>{
  const checked={entry:course,details:{completedOn:"2025-01-31",certificateTitle:"Certificação autorizada",evidenceLabel:"Comprovante autorizado",evidenceUrl:"https://public.example.org/cert"}};
  const read=(changed:unknown)=>getPublicLearning(config,"courses",{id:course.id},context,using(async()=>{
    return Response.json(changed);
  }));
  assert.deepEqual(await read(checked),checked);
  for (const changed of [
    {...checked,details:{...checked.details,sourcePath:"internal"}},
    {...checked,details:{...checked.details,evidenceUrl:"https://user@public.example.org/cert"}},
    {...checked,details:{...checked.details,evidenceUrl:"https://127.0.0.1/internal"}},
    {...checked,details:{...checked.details,evidenceLabel:null}},
    {...checked,entry:{...course,status:"in_progress"}},
    {...checked,entry:{...course,actualHours:10}},
  ])await assert.rejects(read(changed),fault("UPSTREAM_RESPONSE_INVALID"));
});

test("Relações de competências mantêm base e área autorizadas e rejeitam metadados e inferências",async()=>{
  const linked={type:"education",id:"formation-a",name:"Formação pública",basis:"study"};
  const checked={entry:skill,details:{relations:[linked]}};
  const read=(changed:unknown)=>getPublicLearning(config,"competencies",{id:skill.id},context,using(async(target)=>{
    assert.equal(target,"https://127.0.0.1:8084/api/v1/public/competencies/skill-a");
    return Response.json(changed);
  }));
  assert.deepEqual(await read(checked),checked);
  for (const relation of [{...linked,basis:"verified_expert"},{...linked,type:"sources"},{...linked,path:"internal"},{...linked,id:"../private"}]) {
    await assert.rejects(read({...checked,details:{relations:[relation]}}),fault("UPSTREAM_RESPONSE_INVALID"));
  }
  await assert.rejects(read({...checked,details:{relations:[]}}),fault("UPSTREAM_RESPONSE_INVALID"));
  await assert.rejects(read({...checked,entry:{...skill,category:"framework"}}),fault("UPSTREAM_RESPONSE_INVALID"));
  await assert.rejects(getPublicLearning(config,"competencies",{id:skill.id},context,using(async()=>new Response("internal",{status:404}))),
    fault("PUBLIC_LEARNING_RECORD_NOT_FOUND"));
});

test("Paginação e facetas não podem contradizer registros nem totais",async()=>{
  for (const value of [
    {...page,total:2},{...page,catalogTotal:0},{...page,filters:[]},{...page,tagOptions:[]},
    {...page,items:[{...course,status:"declared"}]},
  ])await assert.rejects(getPublicLearning(config,"courses",{query:{size:5}},context,using(async()=>Response.json(value))),
    fault("UPSTREAM_RESPONSE_INVALID"));
});

test("As duas operações têm opt-in independente em DEV e rejeitam áreas e parâmetros desconhecidos",async()=>{
  const flag="BFF_KNOWLEDGE_PUBLIC_LEARNING_DEV_ENABLED";
  assert.equal(isPublicLearningDevEnabled(env),false);
  assert.equal(isPublicLearningDevEnabled({...env,[flag]:"true"}),true);
  assert.equal(isPublicLearningDevEnabled({...env,[flag]:"true",NODE_ENV:"production"}),false);
  assert.throws(()=>readServerConfig({...env,[flag]:"true",NODE_TLS_REJECT_UNAUTHORIZED:"0"}),fault("CONFIGURATION_INVALID"));
  const previous={...process.env};
  const base="http://localhost/api/knowledge/public/learning/";
  const args=(area:string,query="")=>[new Request(base+area+query),{params:Promise.resolve({area})}] as const;
  try{
    Object.assign(process.env,env);
    delete process.env[flag];
    assert.equal((await GET(...args("courses"))).status,404);
    process.env[flag]="true";
    for(const area of ["admin","projects","education"])assert.equal((await GET(...args(area))).status,404);
    for(const query of ["?page=1&page=2","?id=skill-a&size=5","?tag=expert","?destination=other","?filter=published"]) {
      const response=await GET(...args("competencies",query));
      assert.equal(response.status,400);
      assert.equal(response.headers.get("Cache-Control"),"no-store");
    }
    assert.equal((await HEAD(...args("courses"))).status,405);
  }finally{
    for(const key of [...Object.keys(env),flag]){
      if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];
    }
  }
});
