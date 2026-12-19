/* The public export and browser search share one card template. */
/* eslint-disable @next/next/no-img-element -- Static previews and public GitHub avatars. */
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {ArrowRight,ChevronDown,Search,SlidersHorizontal,Star,X} from 'lucide-react'
import {discoveryIcons} from '@/components/discovery-navigation'
import {getGitHubAvatarUrl,getGitHubOwner} from '@/lib/github-owner'
import {directoryCopy} from '@/lib/i18n/directory-copy'
import {directoryFilterCopy} from '@/lib/i18n/directory-filter-copy'
import {discoveryCopy} from '@/lib/discovery'
import {SKILL_CATEGORIES,OUTPUT_RULES,categoryLabel} from '@/lib/skills/taxonomy'
import type {BrowseSkill} from '@/lib/readonly/types'

type Language='en'|'zh'
const base=(locale:Language)=>locale==='zh'?'/zh/skills':'/skills'
export const pageSize=16

function Filters({locale}:{locale:Language}) {
  const c=directoryCopy(locale), f=directoryFilterCopy(locale), d=discoveryCopy(locale)
  const choices=SKILL_CATEGORIES.map(([key,,,icon])=>{
    const Icon=discoveryIcons[icon]
    return <a key={key} className="directory-choice" href={base(locale)+'?category='+key} data-category={key}>
      <Icon size={15} className="shrink-0" aria-hidden="true"/>{categoryLabel(key,locale)}
    </a>
  })
  return <div className="space-y-5" data-directory-filter-panel>
    <fieldset>
      <legend className="mb-2.5 text-xs font-medium text-secondary">{f.access}</legend>
      <div className="grid grid-cols-2 gap-2">
        {(['all','free','paid','unknown'] as const).map(value=><label key={value} className="directory-choice justify-center border">
          <input type="radio" className="sr-only" name="access" value={value} defaultChecked={value==='all'}/>
          {value==='unknown'?(locale==='zh'?'待确认':'Unconfirmed'):f[value]}
        </label>)}
      </div>
    </fieldset>
    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 border-t border-border pt-4 text-sm">
      <input id="ro-examples" type="checkbox" className="h-4 w-4 accent-[#006b4f]"/>{d.withExamples}
    </label>
    <nav className="border-t border-border pt-4" aria-label={c.category} data-directory-categories>
      <h3 className="mb-2 text-xs font-medium text-secondary">{c.category}</h3>
      <a className="directory-choice" href={base(locale)} data-category="all"><Search size={15}/>{locale==='zh'?'全部分类':'All categories'}</a>
      {choices.slice(0,6)}
      <details className="group">
        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between px-2.5 text-xs text-secondary">{f.moreCategories}<ChevronDown size={14} className="group-open:rotate-180"/></summary>
        {choices.slice(6)}
      </details>
    </nav>
    <label className="grid gap-2 border-t border-border pt-4 text-xs font-medium text-secondary">{d.output}
      <select id="ro-output" className="min-h-11 rounded-lg border border-border bg-card px-2 text-sm">
        <option value="all">{f.all}</option>
        {OUTPUT_RULES.map(([key,en,zh])=><option key={key} value={key}>{locale==='zh'?zh:en}</option>)}
      </select>
    </label>
    <a id="ro-reset" href={base(locale)} className="inline-flex min-h-10 items-center text-xs text-[#006b4f] underline underline-offset-4">{c.reset}</a>
  </div>
}

export function Card({locale,skill}:{locale:Language;skill?:BrowseSkill}){
  const detail=skill?base(locale)+'/'+skill.slug:undefined
  const owner=skill?getGitHubOwner({github_repo:skill.repository}):''
  const author=owner||skill?.author
  const label=skill?categoryLabel(skill.category,locale):''
  const zh=locale==='zh'
  return <article className="group flex min-w-0 flex-col overflow-hidden rounded-[12px] border border-border bg-card transition-colors hover:border-[#006b4f]/50" data-directory-skill>
    <div className="flex min-h-12 items-center justify-between gap-2 border-b border-border px-4 py-1">
      <a data-part="category" href={skill?base(locale)+'?category='+skill.category:undefined} className="min-w-0 text-[10px] font-medium text-[#006b4f]">{label}</a>
      <span data-part="price" className="text-[11px] text-secondary">{skill&&(skill.price==='unknown'?(zh?'价格待确认':'Price unconfirmed'):skill.price==='free'?(zh?'免费':'Free'):skill.price==='paid'?(zh?'付费':'Paid'):skill.price)}</span>
    </div>
    {(!skill||skill.image)&&<a data-part="preview-link" href={detail&&detail+'#examples'} hidden={!skill}>
      <img data-part="preview" className="aspect-[8/5] w-full object-cover" src={skill?.image||undefined} alt={skill?.name||''} width="480" height="300" loading="lazy"/>
    </a>}
    <div className="flex min-w-0 items-start gap-3 p-5 pb-0">
      <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-card font-mono text-xs font-semibold uppercase text-secondary" aria-hidden="true">
        <span data-part="initial">{author?.slice(0,1)}</span>
        <img data-part="avatar" src={owner?getGitHubAvatarUrl(owner,80):undefined} hidden={!owner} loading="lazy" alt="" className="absolute inset-0 h-full w-full object-cover"/>
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="break-words text-base font-semibold leading-snug [overflow-wrap:anywhere]"><a data-part="name" href={detail} className="hover:text-[#006b4f]">{skill?.name}</a></h3>
        <p className="mt-1 truncate font-mono text-[11px] text-secondary" data-part="author">{author}</p>
      </div>
    </div>
    <div className="flex-1 p-5 pt-3">
      <p className="line-clamp-3 min-h-[4.5rem] break-words text-sm leading-6 text-secondary" data-part="description">{skill?.description}</p>
      <div data-part="tags" className="mt-3 flex flex-wrap gap-2">{skill?.tags.slice(0,2).map((tag,i)=><span key={i}>{tag}</span>)}</div>
      <a data-part="examples" hidden={!skill?.exampleCount} href={detail&&detail+'#examples'} className="mt-3 inline-flex min-h-10 items-center gap-2 text-xs font-medium text-[#006b4f]">{skill?.exampleCount} {zh?'个示例':'examples'} →</a>
    </div>
    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background/45 px-5 py-3">
      <span className="inline-flex items-center gap-1.5 font-mono text-sm"><Star size={14} aria-hidden="true"/><span data-part="stars">{skill?.stars==null?'—':Intl.NumberFormat(locale,{notation:'compact',maximumFractionDigits:1}).format(skill.stars)}</span><span className="text-[10px] text-secondary">GitHub</span></span>
      <a data-part="details" href={detail} className="inline-flex min-h-10 items-center gap-1 text-xs text-[#006b4f]">{directoryCopy(locale).details}<ArrowRight size={14}/></a>
    </div>
  </article>
}

export function directoryBody(locale:Language,rows:BrowseSkill[],page:number,searchManifest:string,capturedAt:string){
  const pages=Math.ceil(rows.length/pageSize),visible=rows.slice((page-1)*pageSize,page*pageSize)
  const zh=locale==='zh', c=directoryCopy(locale), f=directoryFilterCopy(locale), d=discoveryCopy(locale)
  const path=base(locale)
  return renderToStaticMarkup(<div className="skills-directory mx-auto max-w-[1440px] px-4 pb-16 sm:px-6" data-directory data-search-manifest={searchManifest} data-initial-page={page} data-total={rows.length}>
    <header className="border-b border-border pb-5 pt-6 sm:pb-9 sm:pt-14" data-directory-hero>
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#006b4f]">OPENAGENTSKILL / DIRECTORY</p>
      <h1 className="mt-3 font-display text-3xl font-normal tracking-tight sm:text-6xl">AI Agent <em className="font-normal text-[#006b4f]">Skills</em></h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-secondary sm:text-base">{c.intro}</p>
      <p className="mt-3 hidden max-w-3xl text-xs leading-6 text-secondary sm:block">{d.directoryNote}</p>
    </header>
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-8">
      <aside className="directory-desktop-filters hidden min-w-0 lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto" aria-label={d.filters}>
        <div data-directory-filters className="rounded-[12px] border border-border bg-card/40 p-4"><Filters locale={locale}/></div>
      </aside>
      <section aria-labelledby="directory-results-heading" className="relative min-w-0" data-directory-results>
        <form id="ro-search" role="search" action={path} className="mb-4 flex min-w-0 flex-1 items-center gap-2 rounded-[12px] border border-border bg-card p-1.5 focus-within:border-[#006b4f]">
          <Search size={18} className="ml-2 shrink-0 text-secondary" aria-hidden="true"/>
          <input id="skill-search" type="search" name="q" maxLength={160} placeholder={c.placeholder} aria-label={c.search} className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-base outline-none sm:text-sm"/>
          <button type="submit" className="min-h-10 shrink-0 rounded-[8px] bg-[#006b4f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00533d] sm:px-6">{c.search}</button>
        </form>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-[80px] flex-1">
            <h2 id="directory-results-heading" className="line-clamp-2 break-words text-sm font-semibold sm:text-base">{c.all}</h2>
            <p className="mt-1 text-xs tabular-nums text-secondary" id="ro-count">{rows.length.toLocaleString()} Skills</p>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <select id="ro-sort" className="min-h-11 w-[150px] rounded-full border border-border bg-card px-3 text-xs sm:w-44 sm:text-sm" aria-label={c.sort} defaultValue="quality">
              {Object.entries({quality:c.quality,stars:c.stars,fresh:c.fresh,new:c.new,downloads:zh?'站内下载':'Site downloads'}).map(([value,name])=><option key={value} value={value}>{name}</option>)}
            </select>
            <button type="button" data-mobile-filter-trigger className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium lg:hidden"><SlidersHorizontal size={15}/>{d.filters}</button>
          </div>
        </div>
        <dialog data-mobile-filter-sheet aria-label={d.filters}>
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-lg font-semibold">{d.filters}</h2><button type="button" data-cancel aria-label={f.close} className="grid size-11 place-items-center"><X size={20}/></button>
          </div>
          <div data-filter-host className="min-h-0 overflow-y-auto overscroll-contain px-5 py-5"/>
          <div className="flex gap-4 border-t border-border bg-background px-5 py-4">
            <button type="button" data-reset className="min-h-12 px-2 text-sm text-secondary underline">{c.reset}</button>
            <button type="button" data-apply className="min-h-12 flex-1 rounded-full bg-[#006b4f] px-5 text-sm font-semibold text-white">{f.apply}</button>
          </div>
        </dialog>
        <p id="ro-status" className="mt-3 text-xs leading-6 text-secondary" role="status">{zh?'目录记录日期':'Catalog captured'} · {capturedAt.slice(0,10)}</p>
        <div id="ro-results" className="mt-5 scroll-mt-24"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-skill-list>{visible.map(row=><Card key={row.slug} locale={locale} skill={row}/>)}</div></div>
        <nav className="ro-pagination" id="ro-pagination" aria-label={zh?'分页':'Pagination'}>
          {page>1&&<a className="ro-button" href={page===2?path:path+'/page/'+(page-1)}>{c.previous}</a>}
          <span>{page} / {pages}</span>
          {page<pages&&<a className="ro-button" href={path+'/page/'+(page+1)}>{c.next}</a>}
        </nav>
        <noscript>{zh?'搜索需要 JavaScript，可使用分页浏览目录。':'Search requires JavaScript. Browse using the page links.'}</noscript>
      </section>
    </div>
    <template id="ro-card-template"><Card locale={locale}/></template>
  </div>)
}
