import { test } from 'node:test'
import assert from 'node:assert/strict'
import { askGemini } from '../lib/insights/gemini.ts'

test('a model tool request runs a scoped reader then forwards its result and signature',async()=>{
  const seen=[]
  const fetchModel=async(_url,options)=>{
    const req=JSON.parse(options.body)
    seen.push(req)
    const content=seen.length===1
      ? {role:'model',parts:[{thoughtSignature:'test-signature',functionCall:{name:'get_low_stock_products',args:{},id:'stock-query'}}]}
      : {role:'model',parts:[{thought:true,text:'private'},{text:'Kho còn 2 mặt hàng sắp hết.'}]}
    return Response.json({candidates:[{content}]})
  }
  const result=await askGemini([{role:'user',text:'Kho sắp hết hàng nào?'}], async(name)=>{
    assert.equal(name,'get_low_stock_products')
    return {count:2}
  },{key:'test-only',model:'fixture',fetchModel,today:'2026-12-06'})
  assert.equal(result,'Kho còn 2 mặt hàng sắp hết.')
  const history=seen[1].contents
  assert.equal(history[1].parts[0].thoughtSignature,'test-signature')
  assert.deepEqual(history[2].parts[0].functionResponse,{name:'get_low_stock_products',id:'stock-query',response:{count:2}})
})

test('a provider error returns an actionable generic message without leaking its key or body',async()=>{
  await assert.rejects(askGemini([{role:'user',text:'Xin chào'}],async()=>({}),{
    today:'2026-12-06',key:'test-only',model:'fixture',fetchModel:async()=>new Response('internal detail',{status:429})
  }),/hạn mức/i)
})
