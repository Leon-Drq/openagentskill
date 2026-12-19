import './reader-client.mjs'

const sections=[...document.querySelectorAll('[data-primary-navigation] [data-nav-section]')]
let active, timer
function show(section) {
  clearTimeout(timer)
  if (active===section) return
  active=section
  for(const item of sections) {
    const trigger=item.querySelector('button[aria-controls]')
    if(!trigger)continue
    const menu=document.getElementById(trigger.getAttribute('aria-controls'))
    const open=item===section
    trigger.setAttribute('aria-expanded',String(open))
    menu.toggleAttribute('data-home-menu-open',open)
    menu.setAttribute('aria-hidden',String(!open))
    menu.inert=!open
  }
}
for(const item of sections) {
  const trigger=item.querySelector('button[aria-controls]')
  item.addEventListener('pointerenter',event=>{
    clearTimeout(timer)
    if(event.pointerType==='mouse'&&!trigger)show(null)
  })
  if(!trigger)continue
  item.querySelector('a').addEventListener('pointerenter',event=>{
    if(event.pointerType==='mouse')show(item)
  })
  item.addEventListener('pointerleave',event=>{
    if(event.pointerType==='mouse'&&!item.contains(document.activeElement))timer=setTimeout(()=>show(null),150)
  })
  trigger.addEventListener('click',()=>show(active===item?null:item))
  item.addEventListener('focusout',event=>{if(active===item&&!item.contains(event.relatedTarget))show(null)})
  item.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&active===item){show(null);trigger.focus()}
    if(event.key==='ArrowDown'&&event.target===trigger){
      event.preventDefault();show(item)
      document.getElementById(trigger.getAttribute('aria-controls')).querySelector('a[href]')?.focus()
    }
  })
}
document.addEventListener('pointerdown',event=>{if(active&&!active.contains(event.target))show(null)})

const mobile=document.getElementById('mobile-navigation-panel')
const opener=document.querySelector('[data-home-mobile]')
if(mobile&&opener) {
  const toggles=[...mobile.querySelectorAll('[data-mobile-section] button[aria-controls]')]
  function expand(current) {
    for(const button of toggles){
      const panel=document.getElementById(button.getAttribute('aria-controls'))
      const open=button===current
      if(open&&!panel.childElementCount){
        // One copy of the original menu tree per document, including icons and shortcuts.
        const source=document.getElementById(panel.id.replace('mobile-nav-','desktop-nav-'))
        panel.replaceChildren(...Array.from(source.childNodes,node=>node.cloneNode(true)))
      }
      panel.hidden=!open
      button.setAttribute('aria-expanded',String(open))
    }
  }
  for(const button of toggles)button.addEventListener('click',()=>expand(button.getAttribute('aria-expanded')==='true'?null:button))
  const close=mobile.querySelector('[data-home-mobile-close]')
  opener.addEventListener('click',()=>{
    show(null);expand(null);mobile.showModal();opener.setAttribute('aria-expanded','true')
    mobile.scrollTop=0;close.focus()
  })
  close.addEventListener('click',()=>mobile.close())
  mobile.addEventListener('close',()=>{opener.setAttribute('aria-expanded','false');opener.focus()})
  matchMedia('(min-width:1280px)').addEventListener('change',()=>{show(null);if(mobile.open)mobile.close()})
}
