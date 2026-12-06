'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUpRight, LoaderCircle, RotateCcw, Send, Sparkles } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ChatTurn } from '@/lib/insights/gemini'

const suggestions=['Doanh thu tuần này là bao nhiêu?','Sản phẩm nào sắp hết hàng?','Ai mua nhiều nhất tháng này?']

function loadHistory(key:string):ChatTurn[] {
  try {
    const value=JSON.parse(sessionStorage.getItem(key)??'[]')
    return Array.isArray(value) && value.length%2===0 &&
      value.every((m,i)=>m?.role===(i%2===0?'user':'model') && typeof m.text==='string')?value:[]
  }catch{return []}
}

export function ChatRoom({storageKey}:{storageKey:string}) {
  const [history,setHistory]=useState<ChatTurn[]>([])
  const [prompt,setPrompt]=useState('')
  const [pending,setPending]=useState('')
  const [error,setError]=useState('')
  const [ready,setReady]=useState(false)
  const active=useRef<AbortController|null>(null)
  const bottom=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    setHistory(loadHistory(storageKey)); setReady(true)
    return ()=>active.current?.abort()
  },[storageKey])
  useEffect(()=>{
    if(pending || history.length) bottom.current?.scrollIntoView({block:'nearest'})
  },[history,pending])

  async function ask(raw:string) {
    const question=raw.trim()
    if(!ready || active.current || !question || question.length>2000) return
    const controller=new AbortController()
    active.current=controller
    setPending(question);setPrompt('');setError('')
    const user:ChatTurn={role:'user',text:question}
    try{
      const messages=[...history.slice(-14).map(m=>({...m,text:m.text.slice(0,10000)})),user]
      const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages}),signal:controller.signal})
      const body=await response.json()
      if(!response.ok || !body.answer) throw new Error(body.error || 'Chưa nhận được câu trả lời.')
      const next:ChatTurn[]=[...history.slice(-58),user,{role:'model',text:body.answer}]
      setHistory(next)
      try{sessionStorage.setItem(storageKey,JSON.stringify(next))}catch{}
    }catch(e){
      if(!controller.signal.aborted){
        setError(e instanceof Error?e.message:'Chưa gửi được câu hỏi.');setPrompt(question)
      }
    }finally{active.current=null;setPending('')}
  }
  function submit(e:FormEvent) {e.preventDefault();void ask(prompt)}
  function clear() {
    try{sessionStorage.removeItem(storageKey)}catch{}
    setHistory([]);setError('');setPrompt('')
  }
  return <section className="panel ins-chat">
    <div className="ins-chat-head"><span><Sparkles size={18}/> Gemini</span>{history.length>0&&<button type="button" className="ins-reset" disabled={!!pending} onClick={clear}><RotateCcw size={14}/> Hội thoại mới</button>}</div>
    <div className="ins-log" role="log" aria-live="polite" aria-label="Hội thoại">
      {!history.length&&!pending&&<div className="ins-chat-start"><Sparkles size={28}/><h2>Bạn muốn xem gì hôm nay?</h2><div className="ins-suggestions">{suggestions.map(q=><button key={q} type="button" disabled={!ready} onClick={()=>void ask(q)}>{q}<ArrowUpRight size={14}/></button>)}</div></div>}
      {history.map((m,i)=><div key={i} className={'ins-turn '+m.role}>
        <small>{m.role==='user'?'Bạn':'Gemini'}</small>
        {m.role==='user'?<p>{m.text}</p>:<ReactMarkdown remarkPlugins={[remarkGfm]} components={{img:()=>null,a:({children})=><>{children}</>}}>{m.text}</ReactMarkdown>}</div>)}
      {pending&&<><div className="ins-turn user"><small>Bạn</small><p>{pending}</p></div><div className="ins-thinking"><LoaderCircle size={16} className="ins-spin"/> Đang tra cứu…</div></>}
      <div ref={bottom}/>
    </div>
    <form className="ins-prompt" onSubmit={submit}>
      {error&&<p role="alert" className="ins-error">{error}</p>}
      <label htmlFor="shop-question">Câu hỏi của bạn</label>
      <div><textarea id="shop-question" rows={2} maxLength={2000} placeholder="Hỏi về cửa hàng…" value={prompt} onChange={e=>setPrompt(e.target.value)} disabled={!!pending}
        onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void ask(prompt)}}}/>
        <button type="submit" className="btn" aria-label="Gửi câu hỏi" disabled={!ready || !prompt.trim() || !!pending}><Send size={17}/></button></div>
    </form>
  </section>
}
