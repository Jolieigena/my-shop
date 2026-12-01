import createClient from 'openapi-fetch';
import type {paths,components} from './api/schema';
import {authorizedFetch,baseUrl} from './api/session';
import type {Row} from './components/DataTable';
import type {Schema} from './components/ModelForm';
export const client=createClient<paths>({baseUrl,fetch:authorizedFetch});
export type QueryFilter=Record<string,unknown>;
export type QueryOptions={sort?:Record<string,1|-1>;skip?:number;limit?:number;projection?:Record<string,unknown>};
export type QueryPage={items:Row[];hasMore:boolean;nextAfter:string|null;total?:number};
export type ModuleClient={query:(filter?:QueryFilter,options?:QueryOptions)=>Promise<Row[]>;aggregate:(pipeline:Record<string,unknown>[])=>Promise<Record<string,unknown>[]>;count:(filter?:QueryFilter)=>Promise<number>;page:(options?:{filter?:QueryFilter;size?:number;after?:string;total?:boolean})=>Promise<QueryPage>;key:string;service:string;name:string;path:string;schema:Schema;list:()=>Promise<Row[]>;detail:(id:string)=>Promise<Row>;create:(body:Record<string,unknown>)=>Promise<Row>;update:(id:string,body:Record<string,unknown>)=>Promise<Row>;remove:(id:string)=>Promise<void>};

export const module0:ModuleClient={key:"catalog__product",service:"catalog",name:"product",path:"/catalog/product",schema:{"type": "object", "properties": {"name": {"type": "string"}, "serviceName": {"type": "string", "default": "catalog", "example": "catalog", "description": "Editable initial-generation metadata; remove when no longer needed."}, "modelName": {"type": "string", "default": "product", "example": "product", "description": "Editable initial-generation metadata; remove when no longer needed."}}, "required": ["name"], "x-huza-placeholder": true},
query:async(filter={},options={})=>{const r=await client.POST("/api/catalog/product/_query",{body:{filter,options}});return r.data as Row[];},
aggregate:async(pipeline)=>{const r=await client.POST("/api/catalog/product/_aggregate",{body:{pipeline}});return r.data as Record<string,unknown>[];},
count:async(filter={})=>{const rows=await module0.aggregate([{$match:filter},{$count:'total'}]);return Number(rows[0]?.total||0);},
page:async(options={})=>{const size=options.size??50;if(!Number.isInteger(size)||size<1||size>999)throw new Error('Page size must be between 1 and 999');const filter=options.filter??{},predicate=options.after?{$and:[filter,{id:{$gt:options.after}}]}:filter;const rows=await module0.query(predicate,{sort:{id:1},limit:size+1}),items=rows.slice(0,size),hasMore=rows.length>size;const page:QueryPage={items,hasMore,nextAfter:hasMore?String(items[items.length-1].id):null};if(options.total)page.total=await module0.count(filter);return page;},
list:async()=>{const r=await client.GET("/api/catalog/product/");return r.data as Row[];},
detail:async(id)=>{const r=await client.GET("/api/catalog/product/{id}",{params:{path:{id}}});return r.data as Row;},
create:async(body)=>{const r=await client.POST("/api/catalog/product/",{body:body as components['schemas']["catalog__productInput"]});return r.data as Row;},
update:async(id,body)=>{const r=await client.PUT("/api/catalog/product/{id}",{params:{path:{id}},body:body as components['schemas']["catalog__productInput"]});return r.data as Row;},
remove:async(id)=>{await client.DELETE("/api/catalog/product/{id}",{params:{path:{id}}});}
};

export const module1:ModuleClient={key:"catalog__category",service:"catalog",name:"category",path:"/catalog/category",schema:{"type": "object", "properties": {"name": {"type": "string"}, "serviceName": {"type": "string", "default": "catalog", "example": "catalog", "description": "Editable initial-generation metadata; remove when no longer needed."}, "modelName": {"type": "string", "default": "category", "example": "category", "description": "Editable initial-generation metadata; remove when no longer needed."}}, "required": ["name"], "x-huza-placeholder": true},
query:async(filter={},options={})=>{const r=await client.POST("/api/catalog/category/_query",{body:{filter,options}});return r.data as Row[];},
aggregate:async(pipeline)=>{const r=await client.POST("/api/catalog/category/_aggregate",{body:{pipeline}});return r.data as Record<string,unknown>[];},
count:async(filter={})=>{const rows=await module1.aggregate([{$match:filter},{$count:'total'}]);return Number(rows[0]?.total||0);},
page:async(options={})=>{const size=options.size??50;if(!Number.isInteger(size)||size<1||size>999)throw new Error('Page size must be between 1 and 999');const filter=options.filter??{},predicate=options.after?{$and:[filter,{id:{$gt:options.after}}]}:filter;const rows=await module1.query(predicate,{sort:{id:1},limit:size+1}),items=rows.slice(0,size),hasMore=rows.length>size;const page:QueryPage={items,hasMore,nextAfter:hasMore?String(items[items.length-1].id):null};if(options.total)page.total=await module1.count(filter);return page;},
list:async()=>{const r=await client.GET("/api/catalog/category/");return r.data as Row[];},
detail:async(id)=>{const r=await client.GET("/api/catalog/category/{id}",{params:{path:{id}}});return r.data as Row;},
create:async(body)=>{const r=await client.POST("/api/catalog/category/",{body:body as components['schemas']["catalog__categoryInput"]});return r.data as Row;},
update:async(id,body)=>{const r=await client.PUT("/api/catalog/category/{id}",{params:{path:{id}},body:body as components['schemas']["catalog__categoryInput"]});return r.data as Row;},
remove:async(id)=>{await client.DELETE("/api/catalog/category/{id}",{params:{path:{id}}});}
};

export const module2:ModuleClient={key:"payment__payment",service:"payment",name:"payment",path:"/payment/payment",schema:{"type": "object", "properties": {"name": {"type": "string"}, "serviceName": {"type": "string", "default": "payment", "example": "payment", "description": "Editable initial-generation metadata; remove when no longer needed."}, "modelName": {"type": "string", "default": "payment", "example": "payment", "description": "Editable initial-generation metadata; remove when no longer needed."}}, "required": ["name"], "x-huza-placeholder": true},
query:async(filter={},options={})=>{const r=await client.POST("/api/payment/payment/_query",{body:{filter,options}});return r.data as Row[];},
aggregate:async(pipeline)=>{const r=await client.POST("/api/payment/payment/_aggregate",{body:{pipeline}});return r.data as Record<string,unknown>[];},
count:async(filter={})=>{const rows=await module2.aggregate([{$match:filter},{$count:'total'}]);return Number(rows[0]?.total||0);},
page:async(options={})=>{const size=options.size??50;if(!Number.isInteger(size)||size<1||size>999)throw new Error('Page size must be between 1 and 999');const filter=options.filter??{},predicate=options.after?{$and:[filter,{id:{$gt:options.after}}]}:filter;const rows=await module2.query(predicate,{sort:{id:1},limit:size+1}),items=rows.slice(0,size),hasMore=rows.length>size;const page:QueryPage={items,hasMore,nextAfter:hasMore?String(items[items.length-1].id):null};if(options.total)page.total=await module2.count(filter);return page;},
list:async()=>{const r=await client.GET("/api/payment/payment/");return r.data as Row[];},
detail:async(id)=>{const r=await client.GET("/api/payment/payment/{id}",{params:{path:{id}}});return r.data as Row;},
create:async(body)=>{const r=await client.POST("/api/payment/payment/",{body:body as components['schemas']["payment__paymentInput"]});return r.data as Row;},
update:async(id,body)=>{const r=await client.PUT("/api/payment/payment/{id}",{params:{path:{id}},body:body as components['schemas']["payment__paymentInput"]});return r.data as Row;},
remove:async(id)=>{await client.DELETE("/api/payment/payment/{id}",{params:{path:{id}}});}
};

export const module3:ModuleClient={key:"payment__refund",service:"payment",name:"refund",path:"/payment/refund",schema:{"type": "object", "properties": {"name": {"type": "string"}, "serviceName": {"type": "string", "default": "payment", "example": "payment", "description": "Editable initial-generation metadata; remove when no longer needed."}, "modelName": {"type": "string", "default": "refund", "example": "refund", "description": "Editable initial-generation metadata; remove when no longer needed."}}, "required": ["name"], "x-huza-placeholder": true},
query:async(filter={},options={})=>{const r=await client.POST("/api/payment/refund/_query",{body:{filter,options}});return r.data as Row[];},
aggregate:async(pipeline)=>{const r=await client.POST("/api/payment/refund/_aggregate",{body:{pipeline}});return r.data as Record<string,unknown>[];},
count:async(filter={})=>{const rows=await module3.aggregate([{$match:filter},{$count:'total'}]);return Number(rows[0]?.total||0);},
page:async(options={})=>{const size=options.size??50;if(!Number.isInteger(size)||size<1||size>999)throw new Error('Page size must be between 1 and 999');const filter=options.filter??{},predicate=options.after?{$and:[filter,{id:{$gt:options.after}}]}:filter;const rows=await module3.query(predicate,{sort:{id:1},limit:size+1}),items=rows.slice(0,size),hasMore=rows.length>size;const page:QueryPage={items,hasMore,nextAfter:hasMore?String(items[items.length-1].id):null};if(options.total)page.total=await module3.count(filter);return page;},
list:async()=>{const r=await client.GET("/api/payment/refund/");return r.data as Row[];},
detail:async(id)=>{const r=await client.GET("/api/payment/refund/{id}",{params:{path:{id}}});return r.data as Row;},
create:async(body)=>{const r=await client.POST("/api/payment/refund/",{body:body as components['schemas']["payment__refundInput"]});return r.data as Row;},
update:async(id,body)=>{const r=await client.PUT("/api/payment/refund/{id}",{params:{path:{id}},body:body as components['schemas']["payment__refundInput"]});return r.data as Row;},
remove:async(id)=>{await client.DELETE("/api/payment/refund/{id}",{params:{path:{id}}});}
};

export const modules:ModuleClient[]=[module0,module1,module2,module3];
