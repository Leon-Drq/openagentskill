/* Build-time adapters only. They never ship React, Next, auth or telemetry clients. */
/* eslint-disable @next/next/no-img-element -- Existing optimized media uses ordinary static files. */
import React, {type ComponentProps, type CSSProperties} from 'react'
import {Globe2, Github, Menu, X, ChevronDown, Plus} from 'lucide-react'
import {useI18n} from '@/lib/i18n/context'
import {getLocalizedNavigationHref} from '@/lib/i18n/market-routing'
import {HEADER_NAVIGATION, navigationLabel, getNavigationCopy, isNavigationSectionActive} from '@/lib/site-navigation'
import {getShowcaseNavLabel} from '@/lib/i18n/showcase-label'
import {BrandMark} from '@/components/brand-mark'
import {getNavigationAccountCopy} from '@/lib/i18n/navigation-account-copy'
import {getShellCopy} from '@/lib/i18n/shell-content'
import {localeNativeNames,localeShortLabels,type Locale} from '@/lib/i18n/config'
import {BLOG_LOCALES} from '@/lib/blog/routes'
import {buildCreatorDirectory,FEATURED_CREATORS} from '@/lib/creator-directory'
import type {PublicSkill} from '@/lib/readonly/types'
import {getShowcaseImageSrc,localizeShowcase,type ShowcaseCardData} from '@/lib/showcase-shared'
import styles from '@/components/site-header.module.css'

export const useRouter=()=>({prefetch(){},push(){},replace(){}})
export const StaticRoute=React.createContext({path:'/',language:'',translated:false})
export const usePathname=()=>React.useContext(StaticRoute).path
export const useSearchParams=()=>new URLSearchParams()
export const useLinkStatus=()=>({pending:false})
export function StaticLink({href,prefetch: _prefetch,replace: _replace,scroll: _scroll,...props}:ComponentProps<'a'>&{href:string;prefetch?:boolean;replace?:boolean;scroll?:boolean}) {
  void [_prefetch,_replace,_scroll]
  const {locale}=useI18n()
  const route=href.replace(/^\/zh(?=\/|$)/,'').split(/[?#]/)[0]||'/'
  const skill=route.match(/^\/skills\/([\w-]+)$/)
  if(skill&&slugs.size&&!slugs.has(skill[1])&&skill[1]!=='new'){
    return <a {...props} href={(locale==='zh'?'/zh':'')+'/skills?q='+encodeURIComponent(skill[1])}/>
  }
  const creator=route.match(/^\/creators\/github\/([A-Za-z0-9-]+)$/)
  if(creator&&!FEATURED_CREATORS.some(entry=>entry.owner.toLowerCase()===creator[1].toLowerCase()))return <a {...props} href={`https://github.com/${creator[1]}`} target="_blank" rel="noopener noreferrer"/>
  const available=/^(?:\/(?:membership|studio\/launch-card-studio|creators|contact|sponsor|agent|docs|cli|api-docs|creator-kit|resolve|compare|reports\/weekly|(?:use-cases|skill-packs|collections|agents|tasks)(?:\/[^/]+)?)|\/|\/skills(?:\/[^/]+)?|\/showcase(?:\/[^/]+)?|\/blog(?:\/[^/]+)?|\/guides(?:\/[^/]+)?|\/best(?:\/[^/]+)?|\/rankings(?:\/(?:most-starred-agent-skills|new-agent-skills-this-week|highest-quality-agent-skills|recently-updated-agent-skills))?|\/trending|\/agent-skill)$/.test(route)
  if(href.startsWith('/')&&!available&&!creator)return <a {...props} role="link" aria-disabled="true" tabIndex={-1} title="Temporarily unavailable · 暂时关闭"/>
  const localized=locale==='zh'&&/^\/(?!zh(?:\/|$)|\/)/.test(href)?'/zh'+(href==='/'?'':href):href
  return <a {...props} href={localized.replace(/^([/]zh[/][^?]+)\?lang=zh$/,'$1')}/>
}
export function StaticImage({src,alt='',fill,preload,priority: _priority,unoptimized: _unoptimized,quality: _quality,style,...props}:Omit<ComponentProps<'img'>,'src'>&{src:string|{src:string};fill?:boolean;preload?:boolean;priority?:boolean;unoptimized?:boolean;quality?:number}) {
  void [_priority,_unoptimized,_quality]
  const fillStyle:CSSProperties=fill?{position:'absolute',inset:0,width:'100%',height:'100%'}:{}
  return <img loading={preload?'eager':'lazy'} {...props} src={typeof src==='string'?src:src.src} alt={alt} style={{...fillStyle,...style}}/>
}
export function EditorialLink({eventName: _eventName,eventData: _eventData,...props}:ComponentProps<typeof StaticLink>&{eventName?:string;eventData?:unknown}) {void [_eventName,_eventData];return <StaticLink {...props}/>}
export function CreatorMenuProfile(){return null}
export function ConnectAiInline({label,locale}:{label:string;locale:Locale}){
  const zh=locale==='zh'
  return <details className="group min-w-0 basis-full sm:basis-auto sm:open:basis-full">
    <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 font-medium text-[#006b4f] hover:underline underline-offset-4 [&::-webkit-details-marker]:hidden">
      {label}<span aria-hidden="true" className="transition-transform group-open:rotate-45">+</span>
    </summary>
    <div className="mt-3 rounded-lg border border-border bg-[#fffdf8] p-4">
      <p>{zh?'在线接入已暂停。可以将技能详情链接和下面的提示词一起发给自己的 AI。':'Online integration is paused. Share a skill page link and this prompt with your assistant.'}</p>
      <p id="share-prompt" className="my-3 text-secondary">{zh?'请阅读这个技能的说明，概括用途、依赖和所需权限。请在安装或执行前征得我的同意。':'Read this skill page and summarize its use, dependencies and permissions. Ask before installing or running anything.'}</p>
      <button type="button" className="font-semibold text-brand underline underline-offset-4" data-copy="share-prompt">{zh?'复制给 AI':'Copy for AI'}</button>
    </div>
  </details>
}
export function NavUserMenu({mobile=false}:{mobile?:boolean}){
  const {locale}=useI18n(), copy=getNavigationAccountCopy(locale)
  const paused=locale==='zh'?'账户服务暂时关闭':'Account services are paused'
  return <div className={mobile?styles.mobileAuth:styles.authLinks}>
    <button type="button" data-pause="" aria-haspopup="dialog" className={styles.login} title={paused}>{copy.login}</button>
    <button type="button" data-pause="" aria-haspopup="dialog" className={styles.signup} title={paused}>{copy.signup}</button>
  </div>
}
export function GitHubStarButton(){
  return <a href="https://github.com/Leon-Drq/openagentskill" target="_blank" rel="noopener noreferrer" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg text-sm font-medium text-foreground transition-colors hover:text-[#006b4f]"><Github className="h-4 w-4" aria-hidden="true"/>GitHub<span className="font-mono text-[11px] text-secondary" title="GitHub stars · 2026-12-20">376</span></a>
}
export function LanguageSwitcher({className='',showName=true}:{className?:string;showName?:boolean}){
  const {locale}=useI18n(), route=React.useContext(StaticRoute)
  const language=(route.language||locale) as Locale
  const languages=route.translated?BLOG_LOCALES:['en','zh'] as const
  return <div className={className}>
    <label className="static-language">
      <Globe2 size={15} aria-hidden="true"/>
      <span>{showName?localeNativeNames[language]:localeShortLabels[language]}</span>
      <select data-language defaultValue={language} aria-label={locale==='zh'?'语言':'Language'}>
        {languages.map(key=><option value={key} key={key}>{localeNativeNames[key]}</option>)}
      </select>
    </label>
  </div>
}

export function MobileNav(){
  const {locale,t}=useI18n(),href=(path:string)=>getLocalizedNavigationHref(path,locale)
  const shell=getShellCopy(locale),path=usePathname()
  return <>
    <button type="button" className={styles.mobileTrigger} aria-controls="mobile-navigation-panel" aria-expanded="false" aria-label={shell.openMenu} data-home-mobile><Menu size={21}/></button>
    <dialog id="mobile-navigation-panel" aria-label={shell.mobileNavigation} className={styles.mobilePanel}>
      <div className={styles.mobileTop}>
        <StaticLink href={href('/')} className={styles.brand}><BrandMark className="h-7 w-7"/><span>OpenAgentSkill</span></StaticLink>
        <button type="button" data-home-mobile-close className={styles.mobileClose} aria-label={shell.closeMenu}><X size={21}/></button>
      </div>
      <nav className={styles.mobileBody} aria-label={shell.mobileNavigation}>
        <div className={styles.mobileSections}>
          {HEADER_NAVIGATION.map(section=>{
            const label=navigationLabel(section,locale,t.nav,getShowcaseNavLabel(locale))
            const id='mobile-nav-'+section.id
            return <div key={section.id} data-mobile-section={section.id}>
              <div className={styles.mobileSectionRow}>
                <StaticLink href={href(section.href)} className={isNavigationSectionActive(path,section)?styles.mobileActive:undefined}>{label}</StaticLink>
                {section.items&&<button type="button" aria-controls={id} className={styles.mobileClose} aria-expanded="false" aria-label={getNavigationCopy(locale).toggle+': '+label}><ChevronDown size={18} className={styles.chevron}/></button>}
              </div>
              {section.items&&<div id={id} className={styles.mobileContent} hidden/>}
            </div>
          })}
        </div>
        <div className={styles.mobileBottom}>
          <NavUserMenu mobile/>
          <div className={styles.mobileUtilities}>
            <StaticLink href={href('/submit')} className={styles.mobileSubmit}><Plus size={17}/>{t.nav.submitSkill}</StaticLink>
            <GitHubStarButton/>
          </div>
          <div className={styles.mobileLanguage}><span>{shell.mobileLanguage}</span><LanguageSwitcher/></div>
        </div>
      </nav>
    </dialog>
  </>
}

// The shared server pages only see the reviewed public projection of the snapshot.
let slugs=new Set<string>()
let catalog:PublicSkill[]=[]
export function setSnapshot(rows:PublicSkill[]){catalog=rows;slugs=new Set(rows.map(row=>row.slug))}
export async function getAllSkills(sort:string,_category:unknown,limit:number){
  const by=sort==='stars'?'github_stars':'quality_score'
  return [...catalog].sort((a,b)=>(b[by]||0)-(a[by]||0)).slice(0,limit)
}
export async function getSkillsBySlugs(slugs:string[]){
  const wanted=new Set(slugs)
  return catalog.filter(row=>wanted.has(row.slug))
}
export async function getAgentOutcomeStatsMap(){return {}}
export function trackAnalyticsEvent(){}
export function ShowcaseEngagementProvider({children}:{children:React.ReactNode}){return children}
export function useShowcaseEngagement(){return {stats:{},ready:false,failed:false}}
export function ShowcaseActions(){return null}
export function ShowcaseVideoPlayer({item,locale}:{item:ShowcaseCardData;locale:Locale}){
  return <video className="aspect-video w-full bg-black" preload="none" controls playsInline src={item.videoUrl}
    aria-label={localizeShowcase(item.title,locale)} poster={getShowcaseImageSrc(item.media[0].src,'card')}/>
}
export function usePurchaseStatus(){return {state:null,error:null}}
export function PurchaseActions({locale}:{locale:Locale}){
  return <button type="button" data-pause="" aria-haspopup="dialog" className="min-h-11 w-full rounded-lg bg-[#006b4f] px-4 py-3 text-sm font-semibold text-white">
    {locale==='zh'?'购买已暂停':'Checkout paused'}
  </button>
}
export async function getSkillBySlugStrict(slug:string){return catalog.find(row=>row.slug===slug)||null}
export async function getCreatorDirectory(){
  const repos=new Set(FEATURED_CREATORS.flatMap(e=>e.repositories.map(r=>r.fullName.toLowerCase())))
  const skills=catalog.filter(row=>repos.has(row.github_repo?.toLowerCase())).map(row=>({...row,last_synced_at:null}))
  return {entries:buildCreatorDirectory(skills),registryAvailable:true,ownershipAvailable:false,profiles:[]}
}
