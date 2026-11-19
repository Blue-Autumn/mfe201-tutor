(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MFENoteStore=api;})(typeof window!=='undefined'?window:globalThis,()=>{
'use strict';const LEGACY='mfe201.study.notes.v1',PREFIX='mfe201.study.note.v2.';
function valid(n){return !!n&&typeof n==='object'&&['id','page','section','text','quote'].every(k=>typeof n[k]==='string')&&(!('correction'in n)||typeof n.correction==='string')&&(!('section_hash'in n)||typeof n.section_hash==='string')&&(!('deleted'in n)||typeof n.deleted==='boolean');}
class Store{
constructor(storage){this.storage=storage;this.problems=[];}
read(){const map=new Map();this.problems=[];try{const raw=this.storage.getItem(LEGACY);if(raw){try{const list=JSON.parse(raw);if(!Array.isArray(list)||!list.every(valid))throw Error('legacy format');list.forEach(n=>map.set(n.id,n));}catch(e){this.problems.push({key:LEGACY,raw,error:e.message});}}const keys=[];for(let i=0;i<this.storage.length;i++){const k=this.storage.key(i);if(k?.startsWith(PREFIX))keys.push(k);}for(const k of keys){const raw=this.storage.getItem(k);try{const n=JSON.parse(raw);if(!valid(n)||k!==PREFIX+n.id)throw Error('record format');map.set(n.id,n);}catch(e){this.problems.push({key:k,raw,error:e.message});}}}catch(e){this.problems.push({key:'storage-access',raw:null,error:e.message});}return [...map.values()];}
save(changed){if(!changed.every(valid))return {ok:false,error:'笔记格式不完整，请导出备份。'};try{for(const n of changed)this.storage.setItem(PREFIX+n.id,JSON.stringify(n));return {ok:true};}catch(e){return {ok:false,error:'本地保存失败，记录仍在内存，请立即导出备份。'};}}
}
return {Store,valid,PREFIX,LEGACY};});
