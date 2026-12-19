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
import styles from '@/components/site-header.module.css'

export const useRouter=()=>({prefetch(){},push(){},replace(){}})
export const StaticRoute=React.createContext({path:'/',language:'',translated:false})
export const usePathname=()=>React.useContext(StaticRoute).path
export const useSearchParams=()=>new URLSearchParams()
export const useLinkStatus=()=>({pending:false})
export function StaticLink({href,prefetch: _prefetch,replace: _replace,scroll: _scroll,...props}:ComponentProps<'a'>&{href:string;prefetch?:boolean;replace?:boolean;scroll?:boolean}) {
  void [_prefetch,_replace,_scroll]
  const route=href.replace(/^\/zh(?=\/|$)/,'').split(/[?#]/)[0]||'/'
  const creator=route.match(/^\/creators\/github\/([A-Za-z0-9-]+)$/)
  if(creator)return <a {...props} href={`https://github.com/${creator[1]}`} target="_blank" rel="noopener noreferrer"/>
  const available=/^(?:\/|\/skills(?:\/[^/]+)?|\/showcase(?:\/[^/]+)?|\/blog(?:\/[^/]+)?|\/guides(?:\/[^/]+)?|\/best(?:\/[^/]+)?|\/rankings(?:\/(?:most-starred-agent-skills|highest-quality-agent-skills|recently-updated-agent-skills))?|\/trending|\/agent-skill)$/.test(route)
  if(href.startsWith('/')&&!available)return <a {...props} role="link" aria-disabled="true" tabIndex={-1} title="Temporarily unavailable · 暂时关闭"/>
  return <a {...props} href={href}/>
}
export function StaticImage({src,alt='',fill,priority: _priority,unoptimized: _unoptimized,quality: _quality,style,...props}:Omit<ComponentProps<'img'>,'src'>&{src:string|{src:string};fill?:boolean;priority?:boolean;unoptimized?:boolean;quality?:number}) {
  void [_priority,_unoptimized,_quality]
  const fillStyle:CSSProperties=fill?{position:'absolute',inset:0,width:'100%',height:'100%'}:{}
  return <img {...props} src={typeof src==='string'?src:src.src} alt={alt} style={{...fillStyle,...style}}/>
}
export function EditorialLink({eventName: _eventName,eventData: _eventData,...props}:ComponentProps<typeof StaticLink>&{eventName?:string;eventData?:unknown}) {void [_eventName,_eventData];return <StaticLink {...props}/>}
export function CreatorMenuProfile(){return null}
export function ConnectAiInline(){return null}
export function NavUserMenu({mobile=false}:{mobile?:boolean}){
  const {locale}=useI18n(), copy=getNavigationAccountCopy(locale)
  const paused=locale==='zh'?'账户服务暂时关闭':'Account services are paused'
  return <div className={mobile?styles.mobileAuth:styles.authLinks}>
    <button type="button" disabled className={styles.login} title={paused}>{copy.login}</button>
    <button type="button" disabled className={styles.signup} title={paused}>{copy.signup}</button>
  </div>
}
export function GitHubStarButton(){
  return <a href="https://github.com/Leon-Drq/openagentskill" target="_blank" rel="noopener noreferrer" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg text-sm font-medium text-foreground transition-colors hover:text-[#006b4f]"><Github className="h-4 w-4" aria-hidden="true"/>GitHub</a>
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
