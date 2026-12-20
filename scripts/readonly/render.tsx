/* Build-time renderer only. No Next server, database or analytics clients. */
/* eslint-disable @next/next/no-img-element -- Media is pre-optimized and served without an image transformation service. */
import fs from 'node:fs'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {GitHubOwnerAvatar} from '@/components/github-owner-avatar'
import {getGitHubOwner} from '@/lib/github-owner'
import {GitHubPopularityList} from '@/components/github-popularity-list'
import {MarketingHero, MarketingMetricStrip} from '@/components/marketing-page'
import {NavigationHubLinks} from '@/components/navigation-hub-links'
import {galleryBody,showcaseBody} from './pages'
import {BrandMark} from '@/components/brand-mark'
import {HeaderNavigationContent} from '@/components/header-navigation-content'
import {HEADER_NAVIGATION} from '@/lib/site-navigation'
import {SiteHeader} from '@/components/site-header'
import {SiteFooter} from '@/components/site-footer'
import {I18nProvider} from '@/lib/i18n/context'
import {StaticRoute,setSnapshot} from './home-adapters'
import {SKILL_CATEGORIES,normalizeSkillCategory,classifySkill,categoryLabel} from '@/lib/skills/taxonomy'
import {getSkillCommerce} from '@/lib/skills/commerce'
import {getSkillSourcePreview} from '@/lib/skill-previews'
import {SHOWCASE_CASES,getShowcasesForSkill,getShowcaseImageSrc} from '@/lib/showcase'
import {getShowcaseEvidenceLabel,localizeShowcase} from '@/lib/showcase-shared'
import {previewText} from '@/lib/skill-preview-shared'
import {GROWTH_GUIDES} from '@/lib/seo/growth-guides'
import {BEST_SKILL_PAGES} from '@/lib/seo/growth-pages'
import {getPresentationPage,getPresentationSources,presentationSourceUrl} from '@/lib/seo/presentation-pages'
import {STATIC_BLOG_POSTS} from '@/lib/blog/static-posts'
import {reaArticleMarkdown,REA_ARTICLE_COPY} from '@/lib/blog/rea-guide'
import {creatorArticleMarkdown,CREATOR_ARTICLE_COPY} from '@/lib/blog/creator-workflows'
import {CREATOR_BLOG_SLUG,REA_BLOG_SLUG,BLOG_LOCALES,type BlogLocale} from '@/lib/blog/routes'
import {safeUrl} from '@/lib/readonly/catalog.mjs'
import type {BrowseSkill,PublicSkill,PublicCatalog,PublicPost} from '@/lib/readonly/types'

export const languages=['en','zh'] as const
type Language=typeof languages[number]
import {Card} from './directory'
export {directoryBody,pageSize} from './directory'
const origin='https://www.openagentskill.com'
const tx=(locale:Language,en:string,zh:string)=>locale==='zh'?zh:en
export const href=(locale:Language,path:string)=>`${locale==='zh'?'/zh':''}${path==='/'?'':path}`||'/'
export const text=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
const short=(value:string,length=220)=>value.length>length?value.slice(0,length-1)+'…':value
const exists=(src:string|undefined|null):src is string=>Boolean(src&&src.startsWith('/')&&!src.includes('..')&&fs.existsSync('public'+src)&&fs.statSync('public'+src).size<=25*1024*1024)
const compact=(n:number|null)=>n===null?'—':Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(n)
export const categoryName=(key:string,locale:Language)=>categoryLabel(key,locale)
const actualCases=SHOWCASE_CASES.filter(item=>item.media.some(media=>exists(getShowcaseImageSrc(media.src,'card'))||exists(media.src)))
export {setSnapshot as setPublicSkills}
function previewImage(row:PublicSkill) {
  const source=getSkillSourcePreview(row.slug)
  const media=source?.media.find(item=>exists(item.cardSrc))
  const examples=getShowcasesForSkill(row.slug),example=examples.flatMap(item=>item.media).find(media=>exists(getShowcaseImageSrc(media.src,'card')))
  const pictures=[...(source?.media.map(item=>item.previewSrc)||[]),...examples.flatMap(item=>item.media.map(media=>getShowcaseImageSrc(media.src,'preview')))].filter(exists)
  return {image:media?.cardSrc||(example?getShowcaseImageSrc(example.src,'card'):null),exampleCount:new Set(pictures).size}
}
export function browseRow(row:PublicSkill):BrowseSkill {
  const category=normalizeSkillCategory(row.primary_category||row.category)||classifySkill(row).primary_category,preview=previewImage(row)
  return {slug:row.slug,name:row.name,description:short(row.tagline||row.description,300),author:row.author_name,
    repository:row.github_repo,category,outputs:row.output_types,tags:[...row.tags,...row.taxonomy_tags].slice(0,12),
    stars:row.github_stars,quality:row.quality_score,downloads:row.site_downloads,created:row.created_at,
    updated:row.github_last_pushed_at||row.updated_at,price:getSkillCommerce(row.slug).type,
    listing:row.listing_status,...preview}
}
function A({to,children,className}:{to:string|undefined|null;children:React.ReactNode;className?:string}) {
  const valid=safeUrl(to)
  return valid?<a href={valid} className={className} {...(valid.startsWith('https:')?{target:'_blank',rel:'noopener noreferrer'}:{})}>{children}</a>:<span>{children}</span>
}
function Button({to,children,primary=false}:{to:string;children:React.ReactNode;primary?:boolean}) {
  return <a href={to} className={`ro-button${primary?' ro-button-primary':''}`}>{children}</a>
}
// Reuse the identical closed dropdown trees across all skill records. Only the
// site's own navigation JSX is compiled into the client, never catalog HTML.
const sharedMenus=new Map<Language,Record<string,string>>()
export function navigationMarkup(locale:Language) {
  if(!sharedMenus.has(locale))sharedMenus.set(locale,Object.fromEntries(
    HEADER_NAVIGATION.filter(section=>section.items).map(section=>[section.id,renderToStaticMarkup(
      <I18nProvider initialLocale={locale}><HeaderNavigationContent section={section} onNavigate={()=>{}}/></I18nProvider>
    )])
  ))
  return sharedMenus.get(locale)!
}
const shellCache=new Map<string,string>()
function chrome(locale:Language,path:string,language:string,translated:boolean,footer=false,shareMenus=false) {
  // Only the active navigation section changes across the thousands of detail pages.
  const section=footer?'/':'/'+path.replace(/^\/(ja|ko|es|de|fr|id)\//,'/').split('/')[1]
  const key=[locale,section,language,translated,footer,shareMenus].join(':')
  if(!shellCache.has(key)){
    let html=renderToStaticMarkup(
    <I18nProvider initialLocale={locale}>
      <StaticRoute.Provider value={{path:section,language,translated}}>
        {footer?<SiteFooter/>:<SiteHeader/>}
      </StaticRoute.Provider>
    </I18nProvider>
    )
    if(shareMenus)for(const [id,menu] of Object.entries(navigationMarkup(locale))){
      if(!html.includes(menu))throw new Error('Inconsistent navigation: '+id)
      html=html.replace(menu,'<template data-menu="'+id+'"></template>')
    }
    shellCache.set(key,html)
  }
  return shellCache.get(key)!
}
export function documentPage({locale,path,title,description,body,capturedAt,assets,jsonld,noindex=false,alternates=true,contentLanguage=locale,languageAlternates}:{locale:Language;path:string;title:string;description:string;body:string;capturedAt:string;assets:{css:string;js:string;homeCss?:string;homeJs?:string;shareMenus?:boolean};jsonld?:unknown;noindex?:boolean;alternates?:boolean;contentLanguage?:string;languageAlternates?:Record<string,string>}) {
  const canonical=origin+href(locale,path)
  const alternateLinks=languageAlternates?Object.entries(languageAlternates).map(([lang,url])=>`<link rel="alternate" hreflang="${text(lang)}" href="${text(url)}">`).join(''):alternates?languages.map(lang=>`<link rel="alternate" hreflang="${lang==='zh'?'zh-CN':'en'}" href="${text(origin+href(lang,path))}">`).join('')+`<link rel="alternate" hreflang="x-default" href="${text(origin+href('en',path))}">`:''
  const home=path==='/'&&Boolean(assets.homeCss)
  const article=/^\/(best|guides|blog|(?:ja|ko|de|es|fr|id)\/blog)\//.test(path)
  const contents=home?body:`<a class="ro-skip" href="#content">${tx(locale,'Skip to content','跳至正文')}</a>${chrome(locale,path,contentLanguage,Boolean(languageAlternates),false,assets.shareMenus&&path.startsWith('/skills/'))}<main id="content" class="${article?'ro-site':''}">${body}</main>${chrome(locale,path,locale,false,true)}`
  return `<!doctype html><html lang="${contentLanguage==='zh'?'zh-CN':contentLanguage}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${text(title)} | OpenAgentSkill</title><meta name="description" content="${text(short(description,170))}"><link rel="canonical" href="${text(canonical)}">${noindex?'<meta name="robots" content="noindex,follow">':''}${alternateLinks}<meta property="og:type" content="website"><meta property="og:title" content="${text(title)}"><meta property="og:description" content="${text(short(description,170))}"><meta property="og:url" content="${text(canonical)}"><meta name="twitter:card" content="summary"><link rel="icon" href="/icon.svg"><link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${home?assets.homeCss:assets.css}"><script defer src="${home?(assets.homeJs||assets.js):assets.js}"></script>${jsonld?`<script type="application/ld+json">${JSON.stringify(jsonld).replaceAll('<','\\u003c')}</script>`:''}</head><body class="readonly-home font-sans antialiased" data-locale="${locale}">${contents}<div class="catalog-date">${capturedAt.slice(0,10)} · ${tx(locale,'Catalog snapshot. Automated updates, AI, accounts and payments are paused.','目录快照。自动更新、AI、账户及支付服务暂停。')}</div></body></html>`
}
function Cards({rows,locale}:{rows:BrowseSkill[];locale:Language}) {return <div className="ro-grid skills-directory">{rows.map(row=><Card key={row.slug} skill={row} locale={locale}/>)}</div>}
function categoryLinks(locale:Language,rows:BrowseSkill[]) {
  const counts=new Map<string,number>();for(const row of rows)counts.set(row.category,(counts.get(row.category)||0)+1)
  return <div className="ro-categories">{SKILL_CATEGORIES.map(([key])=><a key={key} href={href(locale,`/best/${key}`)}>{categoryName(key,locale)}<small>{(counts.get(key)||0).toLocaleString()} Skills</small></a>)}</div>
}
function Markdown({content}:{content:string}) {
  return <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml urlTransform={value=>safeUrl(value)||''} components={{h1:({children})=><h2>{children}</h2>,img:({src,alt})=>exists(typeof src==='string'?src:null)?<img src={src} alt={alt||''} loading="lazy"/>:null,a:({href:to,children})=><A to={to} className="ro-link">{children}</A>}}>{content}</ReactMarkdown>
}
export function detailBody(locale:Language,row:PublicSkill,browse:BrowseSkill) {
  const source=getSkillSourcePreview(row.slug),examples=getShowcasesForSkill(row.slug).filter(item=>actualCases.some(valid=>valid.slug===item.slug))
  const githubRepository=/^[-\w.]+\/[-\w.]+$/.test(row.github_repo)?`https://github.com/${row.github_repo}`:null
  const repo=githubRepository||safeUrl(row.repository)
  const reference=row.source_commit_sha||row.source_ref
  const sourcePath=row.source_path&&!row.source_path.split('/').some(segment=>segment==='..'||segment==='.')?row.source_path:null
  const sourceUrl=githubRepository&&reference&&sourcePath?`${githubRepository}/blob/${encodeURIComponent(reference)}/${sourcePath.split('/').map(encodeURIComponent).join('/')}`:repo
  const state=row.ai_review_approved?tx(locale,'AI review on file','已有 AI 审核记录'):row.listing_status==='owner_published'?tx(locale,'Owner publication','站主发布'):tx(locale,'Static checks on file','已有静态检查记录')
  const t=(en:string,zh:string)=>tx(locale,en,zh)
  const owner=getGitHubOwner({github_repo:row.github_repo})
  const action='inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-semibold transition-colors hover:border-foreground'
  const section='scroll-mt-28 border-t border-border py-9 sm:py-12'
  const heading='mb-5 font-display text-3xl font-normal tracking-tight sm:text-4xl'
  return renderToStaticMarkup(<div data-skill-profile="v2" className="ro-detail mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-6 sm:pt-12">
    <nav aria-label={t('Breadcrumb','面包屑')} className="mb-8 flex flex-wrap gap-2 text-xs text-secondary sm:mb-12">
      <a href={href(locale,'/skills')}>{t('Skills','技能')}</a> /
      <a href={href(locale,'/skills?category='+browse.category)}>{categoryName(browse.category,locale)}</a> /
      <span className="break-all text-foreground">{row.name}</span>
    </nav>
    <header className="relative pb-10 sm:pb-14">
      <div className="mb-6 flex min-w-0 items-center gap-3">
        <GitHubOwnerAvatar owner={owner} label={row.author_name} size="lg"/>
        <div className="min-w-0 break-words text-sm">
          <A to={safeUrl(row.author_url)||repo} className="font-semibold hover:underline">{row.author_name||owner}</A>
          <p className="mt-1 text-xs text-secondary">{state}</p>
        </div>
      </div>
      <h1 className="min-w-0 max-w-5xl break-words font-display text-4xl font-normal leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl [overflow-wrap:anywhere]">{row.name}</h1>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-secondary sm:text-xl">{row.tagline||row.description}</p>
      <div data-skill-primary-actions="" className="mt-7 flex flex-wrap items-start gap-2 sm:gap-3">
        <a href="#install-options" className={action+' border-[#006b4f] bg-[#006b4f] text-white hover:bg-[#005841]'}>{t('Installation','安装与使用')} ↓</a>
        {repo&&<A to={repo} className={action}>GitHub ↗</A>}
        {browse.exampleCount>0&&<a href="#examples" className={action}>{t('View examples','查看示例')} →</a>}
        {sourceUrl&&sourceUrl!==repo&&<A to={sourceUrl} className={action}>{t('Read the source','阅读来源文件')} ↗</A>}
      </div>
      <div className="mt-3 flex items-center gap-4 text-xs text-secondary">
        <button type="button" className="min-h-11 cursor-pointer hover:underline" data-copy="skill-url">{t('Copy link','复制链接')}</button>
        <span hidden id="skill-url">{origin+href(locale,'/skills/'+row.slug)}</span>
        <a href={href(locale,'/compare?left='+row.slug)} className="hover:underline">{t('Compare','对比')} ↗</a>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-secondary">
        <span>{browse.price==='free'?t('Free','免费'):browse.price==='unknown'?t('Price unconfirmed','价格待确认'):browse.price}</span>
        <span>★ {(row.github_stars??0).toLocaleString(locale)} GitHub stars</span>
        <span>{t('Registry updated','目录更新')} · {row.updated_at.slice(0,10)}</span>
        {row.tags.slice(0,3).map(tag=><a key={tag} className="underline decoration-border underline-offset-4" href={href(locale,'/skills?q='+encodeURIComponent(tag))}>{tag}</a>)}
      </div>
    </header>
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-14">
      <div className="min-w-0">
        {browse.exampleCount>0&&<section id="examples" className={section}><h2 className={heading}>{tx(locale,'A closer look','先看看实际效果')}</h2>{source&&<><p className="ro-muted">{previewText(source.note,locale)}</p>{source.media.filter(media=>exists(media.previewSrc)).map(media=><figure className="ro-media" key={media.src}><img src={media.previewSrc} alt={previewText(media.alt,locale)} width={media.width} height={media.height} loading="lazy"/><figcaption>{previewText(media.title,locale)} · <A to={media.sourceUrl} className="ro-link">{tx(locale,'Source','原始来源')}</A> · {source.license} · <A to={source.licenseUrl} className="ro-link">{tx(locale,'License','许可')}</A>{source.notices?.map(notice=><React.Fragment key={notice.url}> · <A to={notice.url} className="ro-link">{notice.title}</A></React.Fragment>)}</figcaption></figure>)}</>}{examples.map(item=><div key={item.slug}><h3><a href={href(locale,`/showcase/${item.slug}`)}>{localizeShowcase(item.title,locale)}</a></h3><p className="ro-muted">{getShowcaseEvidenceLabel(item,locale)} · {localizeShowcase(item.productionNote,locale)}</p>{item.media.slice(0,2).map(media=>{const src=exists(getShowcaseImageSrc(media.src,'preview'))?getShowcaseImageSrc(media.src,'preview'):media.src;return exists(src)?<figure key={src} className="ro-media"><img src={src} alt={localizeShowcase(media.alt,locale)} width={media.width} height={media.height} loading="lazy"/><figcaption><a className="ro-link" href={href(locale,`/showcase/${item.slug}`)}>{tx(locale,'View example and attribution','查看案例和来源署名')} →</a></figcaption></figure>:null})}</div>)}</section>}
        <section id="overview" className={section}>
          <h2 className={heading}>{t('Overview','技能概览')}</h2>
          <p className="leading-7 text-secondary">{row.description}</p>
        </section>
        <section id="install-options" className={section}><h2 className={heading}>{tx(locale,'Installation','安装与使用')}</h2><p>{tx(locale,'Read the source and dependencies before running a command. Copying does not install or execute anything.','运行命令前先阅读来源与依赖说明。复制命令不会自动安装或执行。')}</p>{row.install_command?<div className="ro-install"><code className="ro-code" id="ro-install-command">{row.install_command}</code><button className="ro-button" data-copy="ro-install-command" type="button">{tx(locale,'Copy','复制')}</button></div>:<p><A to={sourceUrl} className="ro-link">{tx(locale,'See the author’s installation instructions','查看作者提供的安装说明')} ↗</A></p>}<p className="ro-status" id="ro-copy-status" role="status"/></section>
        {row.long_description&&<section className="ro-site ro-article border-t border-border"><h2>{tx(locale,'About this skill','技能说明')}</h2><Markdown content={row.long_description}/>{row.long_description.length>=6000&&<A to={sourceUrl} className="ro-link">{tx(locale,'Read the complete source','阅读完整来源')} ↗</A>}</section>}
      </div>
      <aside className="ro-panel min-w-0"><h2 className="font-display">{tx(locale,'Source record','来源记录')}</h2><dl><dt>GitHub stars</dt><dd>{(row.github_stars??0).toLocaleString()}</dd><dt>{tx(locale,'Publication','发布状态')}</dt><dd>{state}</dd><dt>{tx(locale,'License recorded','记录的许可')}</dt><dd>{row.license||tx(locale,'Not confirmed','未确认')}</dd><dt>{tx(locale,'Source activity recorded','记录的来源更新时间')}</dt><dd>{row.github_last_pushed_at?.slice(0,10)||'—'}</dd><dt>{tx(locale,'Version recorded','记录的版本')}</dt><dd>{row.version||'—'}</dd><dt>{tx(locale,'Price','价格')}</dt><dd>{browse.price==='unknown'?tx(locale,'Unconfirmed; check the author’s terms.','待确认；请查看作者的使用条件。'):browse.price==='free'?tx(locale,'Free source; dependencies may cost extra.','来源免费；依赖服务可能另收费。'):browse.price}</dd><dt>{tx(locale,'Review notes','审核提示')}</dt><dd>{row.ai_review_issues.length?row.ai_review_issues.join(' · '):tx(locale,'No additional notes recorded. This is not a runtime-test or safety guarantee.','未记录额外提示，不代表经过运行测试或提供安全保证。')}</dd></dl><div className="ro-tags">{row.tags.slice(0,8).map(tag=><span className="ro-tag" key={tag}>{tag}</span>)}</div></aside>
    </div>
  </div>)
}
export function rankProjects(rows:BrowseSkill[],metric:'stars'|'quality'|'updated'|'created') {
  const value=(row:BrowseSkill)=>metric==='updated'||metric==='created'?Date.parse(row[metric])||0:metric==='stars'?row.stars||0:row.quality||0
  const seen=new Set<string>()
  return [...rows].sort((a,b)=>value(b)-value(a)||a.slug.localeCompare(b.slug)).filter(row=>{const key=(row.repository||row.slug).toLowerCase();if(seen.has(key))return false;seen.add(key);return true})
}
export const rankings=[
  ['most-starred-agent-skills','stars','Most starred','GitHub 星标榜'],
  ['recently-updated-agent-skills','updated','Recently updated','最近更新'],
  ['new-agent-skills-this-week','created','New this week','本周新增'],
  ['highest-quality-agent-skills','quality','Quality','质量榜'],
] as const

export function rankingBody(locale:Language,rows:BrowseSkill[],capturedAt:string,slug?:string) {
  const t=(en:string,zh:string)=>tx(locale,en,zh)
  const definition=rankings.find(item=>item[0]===slug),metric=definition?.[1]||'stars'
  const projects=rankProjects(rows,metric)
  const selected=metric==='created'?projects.filter(row=>Date.parse(row.created)>=Date.parse(capturedAt)-7*86400000&&row.created<=capturedAt):projects
  const title=definition?t(definition[2],definition[3]):t('Ranked shortlists for choosing agent skills faster.','快速找到合适的 Agent Skill。')
  const totalStars=projects.reduce((sum,item)=>sum+(item.stars||0),0)
  const items=selected.slice(0,slug?100:10).map((row,i)=>({
    rank:i+1,slug:row.slug,name:row.name,description:row.description,githubStars:row.stars||0,githubRepo:row.repository,
    authorName:row.author,category:row.category,reason:metric==='stars'?undefined:
      (metric==='quality'?t('Quality ','质量 ')+(row.quality??'—'):row[metric]?.slice(0,10))+' · '+row.description,
  }))
  return renderToStaticMarkup(<I18nProvider initialLocale={locale}>
    <NavigationHubLinks hub="rankings"/>
    <MarketingHero eyebrow={t('Rankings','排行榜')} title={title}
      description={t('Use rankings when you already know the decision lens: quality, adoption, freshness, new arrivals, or a specific agent workflow.','按项目热度、质量、新增时间和最近更新筛选技能，或从具体工作流出发寻找合适的项目。')}
      aside={<MarketingMetricStrip columns="grid-cols-2" items={[
        {value:rows.length.toLocaleString(locale),label:t('Skills','技能')},{value:rankings.length,label:t('Lists','榜单')},
        {value:compact(totalStars),label:t('Unique project stars','项目总星标')},{value:projects.length.toLocaleString(locale),label:t('Projects','独立项目')},
      ]}/>}/>
    <div className="mx-auto max-w-6xl px-6">
      <section className="grid gap-px border-x border-b border-border bg-border sm:grid-cols-3">
        {[[t('Refresh cadence','更新状态'),t('Archived','已归档')],[t('Latest snapshot','快照日期'),capturedAt.slice(0,10)],[t('Methodology','统计方式'),t('One entry per repository','按仓库去重')]].map(([label,value])=>
          <div key={label} className="bg-background p-5"><p className="text-xs uppercase tracking-widest text-secondary">{label}</p><p className="mt-2 font-mono text-sm">{value}</p></div>)}
      </section>
      <section className="border-b border-border py-10">
        <div className="mb-6 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div><p className="text-xs uppercase tracking-widest text-secondary">{t('Project rankings','项目排行')}</p>
            <h2 className="mt-3 font-display text-3xl font-semibold">{definition?title:t('Most-starred agent skill projects','GitHub 星标最多的技能项目')}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-secondary">{t('GitHub stars measure project popularity. Each repository appears once. Quality scores and dates reflect the catalog snapshot.','GitHub 星标反映项目热度。每个仓库只保留一条记录，分数和日期来自目录快照。')}</p>
          </div>
          <a className="shrink-0 text-sm text-secondary underline underline-offset-4 hover:text-foreground" href={href(locale,slug?'/rankings':'/rankings/most-starred-agent-skills')}>{slug?t('All rankings','全部榜单'):t('Open full popularity ranking','查看完整人气榜')}</a>
        </div>
        <nav className="mb-6 flex flex-wrap gap-2 pb-1">
          {rankings.map(([path,key,en,zh])=><a key={key} href={href(locale,'/rankings/'+path)} aria-current={metric===key?'page':undefined}
            className={'shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors '+(metric===key?'border-[#006b4f] bg-[#006b4f] text-white':'border-border bg-background text-secondary hover:border-[#006b4f] hover:text-[#006b4f]')}>{t(en,zh)}</a>)}
        </nav>
        {items.length?<GitHubPopularityList items={items} locale={locale}/>:<p>{t('No entries in this snapshot week.','快照当周没有新增记录。')} <a href={href(locale,'/skills?sort=new')} className="underline">{t('All new arrivals','查看最近收录')}</a></p>}
      </section>
      <section className="py-10"><p className="mb-3 text-xs uppercase tracking-widest text-secondary">{t('Workflow rankings','工作流排行')}</p>
        <h2 className="mb-6 font-display text-2xl font-semibold">{t('Best skills by use case','按用途精选技能')}</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{SKILL_CATEGORIES.map(([key])=>
          <a key={key} className="border border-border bg-card p-5 transition-colors hover:border-foreground" href={href(locale,'/best/'+key)}>
            <span className="text-xs uppercase tracking-widest text-secondary">{key}</span>
            <h3 className="mt-2 font-display text-xl">{categoryName(key,locale)} →</h3>
            <p className="mt-5 truncate border-t border-border pt-4 text-xs text-secondary">{projects.find(row=>row.category===key)?.name}</p>
          </a>)}</div>
      </section>
    </div>
  </I18nProvider>)
}
export function categoryBody(locale:Language,rows:BrowseSkill[],slug?:string) {
  const taxonomy=SKILL_CATEGORIES.find(item=>item[0]===slug),definition=BEST_SKILL_PAGES.find(item=>item.slug===slug),presentation=slug?getPresentationPage(slug):undefined
  if(!slug)return renderToStaticMarkup(<><MarketingHero eyebrow="OpenAgentSkill / Best" title={tx(locale,'Skills by task','按任务寻找技能')}/><div className="ro-wrap ro-section"><h2 className="font-display text-3xl">{tx(locale,'Categories','分类')}</h2><div className="ro-section">{categoryLinks(locale,rows)}</div><h2>{tx(locale,'More shortlists','更多专题')}</h2><div className="ro-actions">{BEST_SKILL_PAGES.map(page=><Button key={page.slug} to={href(locale,`/best/${page.slug}`)}>{page.shortTitle}</Button>)}</div></div></>)
  const terms=(presentation?.sourceIds||[definition?.useCaseSlug||slug]).flatMap(s=>s.split('-')).filter(term=>term.length>2)
  const selected=taxonomy?rows.filter(row=>row.category===slug):rows.filter(row=>terms.some(term=>`${row.name} ${row.description} ${row.tags.join(' ')}`.toLowerCase().includes(term)))
  const title=presentation?.title||(taxonomy?categoryName(slug,locale):definition?.title||slug)
  return renderToStaticMarkup(<div className="ro-wrap ro-section"><span className="ro-kicker">{tx(locale,'Task shortlist','任务专题')}</span><h1>{title}</h1><p className="ro-lead">{presentation?.description||definition?.description||tx(locale,`Browse ${selected.length.toLocaleString()} published skills in this category.`,`本分类共 ${selected.length.toLocaleString()} 条公开技能。`)}</p>
    <div className="ro-actions"><Button primary to={href(locale,`/skills?${taxonomy?'category='+slug:'q='+encodeURIComponent(definition?.shortTitle||slug.replaceAll('-',' '))}`)}>{tx(locale,'Search the full directory','搜索完整目录')}</Button></div>
    {presentation&&<section className="ro-section ro-article" lang="en"><p>{presentation.intro}</p><h2>{presentation.selectionTitle}</h2>
      <ul>{presentation.quickPicks.map(pick=><li key={pick.task}><strong>{pick.task}</strong> — {pick.reason}</li>)}</ul>
      {presentation.sections.map(section=><section key={section.title}><h3>{section.title}</h3>{section.paragraphs.map(paragraph=><p key={paragraph}>{paragraph}</p>)}</section>)}
      {presentation.platformGuide&&<section><h2>{presentation.platformGuide.title}</h2><p>{presentation.platformGuide.intro}</p><ol>{presentation.platformGuide.steps.map(step=><li key={step}>{step}</li>)}</ol><pre><code>{presentation.platformGuide.prompt}</code></pre>{presentation.platformGuide.links.map(link=><p key={link.href}><A to={link.href}>{link.label}</A></p>)}</section>}
      <h2>{tx(locale,'Sources','来源')}</h2><ul>{getPresentationSources(presentation).map(source=><li key={source.id}><A to={presentationSourceUrl(source)}>{source.name}</A> — {source.summary}</li>)}</ul>
      {presentation.faq.map(faq=><section key={faq.question}><h3>{faq.question}</h3><p>{faq.answer}</p></section>)}</section>}
    <section className="ro-section"><Cards rows={selected.slice(0,48)} locale={locale}/>{!selected.length&&<p>{tx(locale,'Use the full catalog search to refine this task.','请使用完整目录搜索进一步查找。')}</p>}</section></div>)
}
export function examplePages() {return actualCases}
export function examplesBody(locale:Language,slug?:string) {
  const item=actualCases.find(item=>item.slug===slug)
  if(!item)return galleryBody(locale,actualCases)
  return showcaseBody(locale,item,actualCases)
}
export function publicPosts(catalog:PublicCatalog):PublicPost[] {
  const map=new Map(catalog.posts.map(post=>[post.slug,post]))
  for(const post of STATIC_BLOG_POSTS)map.set(post.slug,post)
  return [...map.values()].filter(post=>/^[a-z0-9][a-z0-9-]{0,239}$/.test(post.slug)).sort((a,b)=>b.published_at.localeCompare(a.published_at))
}
export function postBody(locale:Language,posts:PublicPost[],slug?:string,contentLanguage:BlogLocale=locale) {
  const post=posts.find(post=>post.slug===slug)
  if(!post)return renderToStaticMarkup(<><MarketingHero eyebrow="OpenAgentSkill / Blog" title={tx(locale,'Articles and practical notes','文章与实践笔记')}/><section className="ro-wrap ro-section ro-grid">{posts.map(post=><article className="ro-card" key={post.slug}><div className="ro-card-body"><small>{post.published_at.slice(0,10)}</small><h3><a href={href(locale,`/blog/${post.slug}`)}>{post.title}</a></h3><p className="ro-card-description">{post.summary}</p></div></article>)}</section></>)
  const copy=post.slug===REA_BLOG_SLUG?REA_ARTICLE_COPY[contentLanguage]:post.slug===CREATOR_BLOG_SLUG?CREATOR_ARTICLE_COPY[contentLanguage]:undefined
  const content=post.slug===REA_BLOG_SLUG?reaArticleMarkdown(contentLanguage):post.slug===CREATOR_BLOG_SLUG?creatorArticleMarkdown(contentLanguage):post.content
  return renderToStaticMarkup(<article className="ro-wrap ro-narrow ro-section" lang={copy?(contentLanguage==='zh'?'zh-CN':contentLanguage):''}><nav className="ro-breadcrumb"><a href={href(locale,'/blog')}>{tx(locale,'Blog','文章')}</a></nav><h1>{copy?.title||post.title}</h1><p className="ro-lead">{copy?.summary||post.summary}</p><p className="ro-muted">{post.published_at.slice(0,10)}</p>{!copy&&<p className="ro-muted">{tx(locale,'Original published text; no automatic translation.','保留发布时的原文，未自动翻译。')}</p>}<div className="ro-article"><Markdown content={content}/></div>{post.truncated&&<p>{tx(locale,'This archived article is abridged.','此归档文章已节选。')}</p>}</article>)
}
export const guidePages=GROWTH_GUIDES
export const categoryPages=[...new Set([...SKILL_CATEGORIES.map(item=>item[0]),...BEST_SKILL_PAGES.map(item=>item.slug)])]
export const brandIcon=()=>renderToStaticMarkup(<BrandMark/>).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
export function categoryMetadata(slug:string,locale:Language) {
  const definition=getPresentationPage(slug)||BEST_SKILL_PAGES.find(item=>item.slug===slug)
  return {title:definition?.title||categoryName(slug,locale),description:definition?.description||tx(locale,'Browse published skills in this category.','浏览此分类中的公开技能。'),updatedAt:definition?.updatedAt,localized:!definition}
}
export const translatedPostSlugs=[CREATOR_BLOG_SLUG,REA_BLOG_SLUG]
export const translatedPostLanguages=BLOG_LOCALES
export function postMetadata(post:PublicPost,locale:BlogLocale) {
  const copy=post.slug===REA_BLOG_SLUG?REA_ARTICLE_COPY[locale]:post.slug===CREATOR_BLOG_SLUG?CREATOR_ARTICLE_COPY[locale]:undefined
  return {title:copy?.title||post.title,description:copy?.summary||post.summary,
    languageAlternates:copy?{...Object.fromEntries(BLOG_LOCALES.map(lang=>[lang==='zh'?'zh-CN':lang,`${origin}${lang==='en'?'':'/'+lang}/blog/${post.slug}`])),'x-default':`${origin}/blog/${post.slug}`}:undefined}
}
export function guideBody(locale:Language,rows:BrowseSkill[],slug?:string) {
  const guide=GROWTH_GUIDES.find(item=>item.slug===slug)
  if(!guide)return renderToStaticMarkup(<><MarketingHero eyebrow="OpenAgentSkill / Guides" title={tx(locale,'Practical skill guides','实用技能指南')}/><section className="ro-wrap ro-section ro-grid">{GROWTH_GUIDES.map(item=><article className="ro-card" key={item.slug}><div className="ro-card-body"><h3><a href={href(locale,`/guides/${item.slug}`)}>{item.title}</a></h3><p className="ro-card-description">{item.description}</p></div></article>)}</section></>)
  const selected=rows.filter(row=>guide.primarySkillSlugs?.includes(row.slug)).slice(0,12)
  return renderToStaticMarkup(<article className="ro-wrap ro-narrow ro-section"><span className="ro-kicker">{guide.eyebrow}</span><h1>{guide.title}</h1><p className="ro-lead">{guide.description}</p><div className="ro-article" lang="en">{guide.sections.map(section=><section key={section.title}><h2>{section.title}</h2><p>{section.body}</p><ul>{section.bullets.map(bullet=><li key={bullet}>{bullet}</li>)}</ul></section>)}{guide.steps.length>0&&<section><h2>{tx(locale,'Steps','操作步骤')}</h2><ol>{guide.steps.map(step=><li key={step.title}><strong>{step.title}</strong><p>{step.description}</p></li>)}</ol></section>}{guide.faq.map(faq=><section key={faq.question}><h3>{faq.question}</h3><p>{faq.answer}</p></section>)}</div>{selected.length>0&&<section className="ro-section"><h2>{tx(locale,'Related published skills','相关公开技能')}</h2><Cards rows={selected} locale={locale}/></section>}</article>)
}
