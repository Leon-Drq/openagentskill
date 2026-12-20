import {creatorCitation} from '../../lib/creator-citation.ts'
const zh=document.body.dataset.locale==='zh'
const gallery=document.querySelector('[data-gallery]')
if(gallery){
  const metadata=new Map(JSON.parse(gallery.dataset.gallery).map(row=>[row.slug,row]))
  const cards=[...document.querySelectorAll('[data-showcase-card]')].map(node=>({
    node,info:metadata.get(node.dataset.showcaseCard),text:node.textContent.toLowerCase()
  }))
  const filters=document.querySelector('[data-gallery-filters]')
  const desktop=matchMedia('(min-width:1024px)')
  const expand=()=>{filters.open=desktop.matches}
  expand()
  desktop.addEventListener('change',expand)
  const form=document.querySelector('main form[role=search]'),q=form.elements.q
  const [pricing,tag,creator,sort]=document.querySelectorAll('main select')
  const params=new URLSearchParams(location.search)
  const choices=[...filters.querySelectorAll('nav:first-child a')]
  const status=document.querySelector('main [role=status]')
  sort.lastElementChild.value='recent'
  sort.lastElementChild.textContent=zh?'最近更新':'Recently updated'
  q.value=params.get('q')||''
  const controls={pricing,tag,creator,sort}
  for(const [name,input] of Object.entries(controls)){
    if([...input.options].some(item=>item.value===params.get(name)))input.value=params.get(name)
    input.addEventListener('change',apply)
  }
  let category=params.get('category')||'all'
  const container=cards[0]?.node.parentElement
  function apply(){
    const query=q.value.toLowerCase().trim()
    const url=new URL(location.href)
    url.search=''
    for(const [name,value] of Object.entries({category,q:q.value.trim(),pricing:pricing.value,tag:tag.value,creator:creator.value,sort:sort.value})){
      if(value&&value!=='all'&&value!=='curated')url.searchParams.set(name,value)
    }
    history.replaceState(null,'',url)
    for(const link of choices){
      const active=(new URL(link.href).searchParams.get('category')||'all')===category
      if(active)link.setAttribute('aria-current','page')
      else link.removeAttribute('aria-current')
      for(const cls of ['bg-[#006b4f]/10','font-semibold','text-[#006b4f]'])link.classList.toggle(cls,active)
      link.classList.toggle('text-secondary',!active)
    }
    let count=0
    const ordered=sort.value==='recent'?[...cards].sort((a,b)=>b.info.updated.localeCompare(a.info.updated)):cards
    for(const {node,info,text} of ordered){
      node.hidden=Boolean((category!=='all'&&info.category!==category)||(query&&!text.includes(query))||
        (creator.value&&creator.value!==info.creator)||(pricing.value!=='all'&&pricing.value!==info.price)||(tag.value&&!info.tags.includes(tag.value)))
      if(!node.hidden)count++
      container.append(node)
    }
    status.textContent=count+(zh?' 个案例':' examples')
  }
  for(const link of choices)link.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey)return
    event.preventDefault()
    category=new URL(link.href).searchParams.get('category')||'all'
    apply()
    if(!desktop.matches)filters.open=false
  })
  form.addEventListener('submit',event=>{event.preventDefault();apply()})
  q.addEventListener('search',apply)
  const reset=document.createElement('a')
  reset.href=location.pathname
  reset.className='text-xs text-[#006b4f] underline underline-offset-4'
  reset.textContent=zh?'清除筛选':'Clear filters'
  status.after(reset)
  if(location.search)apply()
}

const creators=document.querySelector('[data-creators]')
if(creators){
  const entries=JSON.parse(creators.dataset.creators)
  const cards=[...document.querySelectorAll('main [data-creator]')].map(node=>({node,entry:entries.findIndex(row=>row.owner===node.dataset.creator)}))
  const form=document.querySelector('main form[action="/creators"]'),params=new URLSearchParams(location.search)
  const {q,area,sort}=form.elements
  q.value=params.get('q')||''
  if(params.get('area'))area.value=params.get('area')
  if(params.get('sort'))sort.value=params.get('sort')
  const status=document.createElement('p')
  status.className='my-4 text-sm text-secondary'
  status.setAttribute('role','status')
  form.after(status)
  function filter(){
    const url=new URL(location.href)
    url.search=new URLSearchParams(new FormData(form))
    history.replaceState(null,'',url)
    const ordered=[...cards]
    if(sort.value==='editorial')ordered.sort((a,b)=>a.entry-b.entry)
    if(sort.value==='recent')ordered.sort((a,b)=>entries[b.entry].updatedAt.localeCompare(entries[a.entry].updatedAt))
    let count=0
    for(const {node,entry} of ordered){
      node.hidden=Boolean((area.value&&entries[entry].area!==area.value)||!node.textContent.toLowerCase().includes(q.value.toLowerCase().trim()))
      if(!node.hidden)count++
      node.parentElement.append(node)
    }
    status.textContent=count+(zh?' 位创作者':' creators')
  }
  form.addEventListener('submit',event=>{event.preventDefault();filter()})
  form.addEventListener('change',filter)
  if(location.search)filter()
}

const galleryTabs=document.querySelector('main [class*="studio_thumbnails"]')
if(galleryTabs){
  const stage=galleryTabs.previousElementSibling.firstElementChild
  const original=stage.firstElementChild
  const tabs=[...galleryTabs.querySelectorAll('button')]
  for(const tab of tabs)tab.onclick=()=>{
    for(const item of tabs)item.setAttribute('aria-pressed',String(item===tab))
    const source=tab.querySelector('img')
    if(!source){stage.replaceChildren(original);return}
    const image=source.cloneNode()
    image.alt=tab.textContent
    image.style.cssText='width:100%;height:100%;object-fit:contain;max-height:55vh'
    const link=document.createElement('a')
    link.href=source.src
    link.target='_blank'
    link.append(image)
    stage.replaceChildren(link)
  }
}
const planTabs=document.querySelectorAll('main aside [role=group] button')
if(planTabs.length===2)planTabs[1].onclick=()=>location.assign((zh?'/zh':'')+'/membership#plans')
const previews=document.querySelector('[data-previews]')
if(previews){
  const media=JSON.parse(previews.dataset.previews)
  const frame=document.querySelector('main figure')
  const buttons=[...frame.querySelectorAll('button[aria-pressed]')]
  const image=frame.querySelector('img')
  buttons.forEach((button,index)=>button.onclick=()=>{
    const item=media[index]
    if(!image||!item)return
    for(const tab of buttons)tab.setAttribute('aria-pressed',String(tab===button))
    Object.assign(image,{src:item.preview,alt:item.alt,width:item.width,height:item.height})
    frame.querySelector('figcaption a').href=item.src
    image.parentElement.scrollTop=0
  })
  const aside=document.querySelector('#make-your-own')
  const [copy,start]=aside.querySelectorAll('button')
  const prompt=aside.querySelector('textarea')
  prompt.id='case-prompt'
  copy.dataset.copy=prompt.id
  const handoff=document.createElement('section')
  handoff.className='mt-4 scroll-mt-24 rounded-lg border border-border bg-[#edf3ee] p-5'
  handoff.id='showcase-handoff'
  handoff.hidden=true
  const task=prompt.cloneNode(),copyTask=copy.cloneNode()
  task.id='case-task'
  task.textContent=previews.dataset.task
  task.setAttribute('aria-label',zh?'配置与任务完整文本':'Setup and task')
  copyTask.dataset.copy=task.id
  copyTask.textContent=zh?'复制配置与任务':'Copy setup and task'
  handoff.append(task,copyTask)
  aside.append(handoff)
  start.onclick=()=>{
    handoff.hidden=!handoff.hidden
    start.setAttribute('aria-expanded',String(!handoff.hidden))
    if(!handoff.hidden){task.focus({preventScroll:true});handoff.scrollIntoView({block:'nearest'})}
  }
}
const snippet=document.getElementById('citation-snippet')
if(snippet){
  const listing=document.getElementById('citation-listing'),name=document.getElementById('citation-name')
  const output=snippet.parentElement,button=output.querySelector('button')
  snippet.parentElement.querySelector('a')?.remove()
  const label=button.textContent
  function update(){
    const citation=creatorCitation(listing.value.replace('/zh/skills/','/skills/'),name.value)
    const format=output.querySelector('input[type=radio]:checked').value
    snippet.textContent=citation?.[format]||''
    snippet.value=snippet.textContent
    button.disabled=!citation
    button.textContent=label
    listing.setAttribute('aria-invalid',String(!citation&&Boolean(listing.value)))
  }
  output.addEventListener('input',update)
  button.dataset.copy=snippet.id
  update()
}
const resolve=document.querySelector('main form[role=search][action$="/skills"] input[name=q]')
if(resolve)resolve.value=new URLSearchParams(location.search).get('task')||''
function hideFailedAvatar(target){
  if(target instanceof HTMLImageElement&&target.matches('img[src^="https://github.com/"][alt=""]'))target.hidden=true
}
document.addEventListener('error',event=>hideFailedAvatar(event.target),true)
for(const image of document.images)if(image.complete&&!image.naturalWidth)hideFailedAvatar(image)
