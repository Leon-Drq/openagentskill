import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {I18nProvider} from '@/lib/i18n/context'
import {ShowcaseGallery} from '@/components/showcase-gallery'
import {getShowcaseCardData,getShowcaseTags,getShowcaseSkill,type ShowcaseCase} from '@/lib/showcase-shared'
import {getShowcasePrice} from '@/lib/showcase-pricing'
import {MembershipPage,StudioSkillPage} from '@/components/studio/studio-pages'
import {ContactContent,SponsorContent} from '@/components/partnership-pages'
import {MarketingHero,MarketingButtonLink} from '@/components/marketing-page'
import {GitHubPopularityList} from '@/components/github-popularity-list'
import {renderShowcaseTaskMarkdown} from '@/lib/showcase-task'
import {ShowcaseDetail} from '@/components/showcase-detail'
import {localizeShowcase,getShowcaseImageSrc} from '@/lib/showcase-shared'
import {SKILL_STACKS} from '@/lib/collections'
import AgentsHubPage from '@/app/agents/page'
import {AGENT_PROFILES,rankSkillsForAgent} from '@/lib/seo/growth-directories'
import {AGENT_TASKS} from '@/lib/agent-tasks'
import {getAllSkills} from '@/lib/db/skills'
import CreatorKit from '@/app/creator-kit/page'
import Creators from '@/app/creators/page'
import {creatorHref} from '@/lib/creator-directory'
import {NavigationHubLinks} from '@/components/navigation-hub-links'
import Docs from '@/app/docs/page'
import CLI from '@/app/cli/page'
import API from '@/app/api-docs/page'
import UseCases from '@/app/use-cases/page'
import Packs from '@/app/skill-packs/page'
import {SKILL_PACKS} from '@/lib/skill-packs'
import {USE_CASES} from '@/lib/use-cases'
import type {BrowseSkill} from '@/lib/readonly/types'
import {StaticRoute,getCreatorDirectory} from './home-adapters'

type Language='en'|'zh'
function markup(locale:Language,path:string,children:React.ReactNode){
  return renderToStaticMarkup(<I18nProvider initialLocale={locale}><StaticRoute.Provider value={{path,language:locale,translated:false}}>{children}</StaticRoute.Provider></I18nProvider>)
}

// The shared shell is emitted by documentPage. Preserve each original main's styles
// and content while omitting the live site's offer metadata and duplicate navigation.
function pageContent(locale:Language,path:string,children:React.ReactNode){
  const document=markup(locale,path,children)
  const match=document.match(/<main([^>]*)>([\s\S]*?)<\/main>/)
  if(!match)throw new Error('Expected a main landmark for '+path)
  const body=match[2].replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g,'')
  if(/<script\b(?![^>]*type="application\/ld\+json")|\/_next\//i.test(body))throw new Error('Live runtime in '+path)
  return '<div'+match[1]+'>'+body+'</div>'
}

export function galleryBody(locale:Language,examples:ShowcaseCase[]){
  const categoryCounts:Record<string,number>={},tagCounts:Record<string,number>={}
  const filters=examples.map(item=>{
    categoryCounts[item.category]=(categoryCounts[item.category]||0)+1
    const tags=getShowcaseTags(item).map(tag=>tag.id)
    for(const tag of tags)tagCounts[tag]=(tagCounts[tag]||0)+1
    return {slug:item.slug,category:item.category,tags,creator:getShowcaseSkill(item.skillSlug).creatorId,
      price:getShowcasePrice(item.skillSlug),updated:item.updatedAt}
  })
  const total=examples.length
  const data={total,priceTotal:total,totalMatches:total,workflowCount:new Set(examples.map(item=>item.skillSlug)).size,
    hasPaid:filters.some(row=>row.price==='paid'),pagination:{page:1,pageCount:1,offset:0,total},categoryCounts,tagCounts,
    cases:examples.map(getShowcaseCardData)}
  return markup(locale,'/showcase',<template data-gallery={JSON.stringify(filters)}/>)
    +pageContent(locale,'/showcase',<ShowcaseGallery data={data}/>)
}

export function showcaseBody(locale:Language,item:ShowcaseCase,examples:ShowcaseCase[]){
  const related=examples.filter(other=>other.slug!==item.slug&&other.category===item.category).slice(0,3)
  const media=item.media.map(m=>({src:m.src,preview:getShowcaseImageSrc(m.src,'preview'),alt:localizeShowcase(m.alt,locale),width:m.width,height:m.height}))
  const task=renderShowcaseTaskMarkdown(item,locale).replaceAll('/api/agent/skills/','/skills/')
  return markup(locale,'/showcase',<template data-previews={JSON.stringify(media)} data-task={task}/>)
    +pageContent(locale,'/showcase/'+item.slug,<ShowcaseDetail item={item} related={related.map(getShowcaseCardData)}/>)
}

export async function resourcePages(locale:Language,rows:BrowseSkill[],capturedAt:string,manifest:string){
  const zh=locale==='zh',base=zh?'/zh':''
  const pages:{path:string;title:string;body:string}[]=[]
  function original(path:string,title:string,content:React.ReactNode,archive=false){
    const note=archive?markup(locale,path,<div className="catalog-date">{zh?'接入文档存档 · 在线 API 与自动服务已暂停':'Documentation archive · Live API and automation are paused'}</div>):''
    pages.push({path,title,body:note+pageContent(locale,path,content)})
  }
  original('/membership',zh?'价格方案':'Pricing',<MembershipPage locale={locale}/>)
  original('/studio/launch-card-studio','Launch Card Studio',<StudioSkillPage locale={locale}/>)
  original('/contact',zh?'联系我们':'Contact',<ContactContent locale={locale} schema={null}/>)
  original('/sponsor',zh?'赞助':'Sponsor',<SponsorContent locale={locale} schema={null}/>)
  original('/docs','Documentation',<Docs/>,true)
  original('/api-docs','API reference',<API/>,true)
  original('/cli','CLI',<CLI/>,true)
  original('/creator-kit','Creator growth kit',await CreatorKit(),true)
  original('/use-cases','Use cases',await UseCases())
  original('/skill-packs','Skill packs',await Packs())
  function add(path:string,title:string,content:React.ReactNode){
    pages.push({path,title,body:markup(locale,path,content)})
  }
  original('/agents','AI Agent Skills by Agent',await AgentsHubPage())
  const candidates=await getAllSkills('quality',undefined,1200)
  for(const profile of AGENT_PROFILES){
    const items=rankSkillsForAgent(candidates,profile).map(({rank,skill,reason})=>({
      rank,slug:skill.slug,name:skill.name,description:skill.description,reason,githubStars:skill.github_stars||0,
      githubRepo:skill.github_repo,authorName:skill.author_name,category:skill.category
    }))
    add('/agents/'+profile.slug,profile.name,<div lang="en">
      <MarketingHero eyebrow={profile.eyebrow} title={profile.name+' Skills'} description={profile.description}
        actions={<MarketingButtonLink href={base+'/agents'}>All agents</MarketingButtonLink>}/>
      <div className="mx-auto max-w-6xl px-6 py-12"><GitHubPopularityList locale={locale} items={items}/></div>
    </div>)
  }
  add('/tasks','AI Agent Tasks',<div lang="en">
    <MarketingHero eyebrow="Agent tasks" title="Start from the job your agent needs to do." description="Explore task prompts, success criteria and related skills."/>
    <div className="mx-auto grid max-w-6xl gap-6 px-6 py-12 md:grid-cols-2">
      {AGENT_TASKS.map(task=><a key={task.slug} href={base+'/tasks/'+task.slug} className="border border-border p-6 hover:border-foreground">
        <h2 className="font-display text-3xl">{task.shortTitle} →</h2><p className="mt-3 leading-7 text-secondary">{task.intent}</p>
      </a>)}
    </div>
  </div>)
  for(const group of [...USE_CASES,...SKILL_PACKS,...SKILL_STACKS,...AGENT_TASKS]){
    const pack='workflowSteps' in group
    const task='agentPrompt' in group
    const stack='useCaseSlug' in group&&!task
    const path=(task?'/tasks/':stack?'/collections/':pack?'/skill-packs/':'/use-cases/')+group.slug
    const steps=pack?group.workflowSteps:(task?group.successCriteria:group.workflows).map(title=>({title,description:''}))
    const picks=rows.filter(row=>group.featuredSlugs?.includes(row.slug))
    const more:BrowseSkill[]=[]
    const curated=('curatedOnly' in group&&group.curatedOnly)||('featuredOnly' in group&&group.featuredOnly)
    if(!curated)for(const row of rows){
      if(more.length>=10)break
      const search=(row.name+' '+row.description+' '+row.tags.join(' ')).toLowerCase()
      if(!picks.includes(row)&&group.keywords.some(key=>search.includes(key.toLowerCase())))more.push(row)
    }
    const items=[...picks,...more].slice(0,12).map((row,index)=>({...row,rank:index+1,githubStars:row.stars||0,githubRepo:row.repository}))
    add(path,group.title,<div lang="en"><MarketingHero eyebrow={task?'Agent tasks':stack?'Workflow recipes':pack?'Skill packs':group.eyebrow} title={group.title} description={group.description}
      actions={<MarketingButtonLink href={base+(task?'/tasks':stack?'/collections':pack?'/skill-packs':'/use-cases')}>{task?'All tasks':stack?'Workflow recipes':pack?'Browse packs':'All use cases'}</MarketingButtonLink>}/>
      <div className="mx-auto max-w-6xl px-6 py-12">
        {task&&<section className="mb-10">
          <h2 className="font-display text-3xl">Agent prompt</h2>
          <p id="task-prompt" className="my-4 max-w-3xl leading-7 text-secondary">{group.agentPrompt}</p>
          <button type="button" className="ro-button" data-copy="task-prompt">Copy task</button>
          <h2 className="mt-10 font-display text-3xl">Success criteria</h2>
        </section>}
        <ol className="mb-12 grid gap-6 sm:grid-cols-3">{steps.map(({title,description},i)=><li key={title} className="border-t border-border pt-5">
          <span className="font-mono text-xs text-secondary">{String(i+1).padStart(2,'0')}</span><h2 className="mt-3 font-display text-2xl">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-secondary">{description}</p></li>)}</ol>
        {items.length>0&&<GitHubPopularityList locale={locale} items={items}/>}
      </div></div>)
  }
  const {entries}=await getCreatorDirectory()
  const info=entries.map(({owner,area,updatedAt})=>({owner:owner.toLowerCase(),area,updatedAt}))
  original('/creators','Skill Creators',await Creators({searchParams:Promise.resolve({lang:locale})}))
  pages[pages.length-1].body+=markup(locale,'/creators',<template data-creators={JSON.stringify(info)}/>)
  for(const entry of entries){
    add(creatorHref(entry.owner),entry.name,<><NavigationHubLinks hub="creators"/>
      <MarketingHero eyebrow={entry.area} title={entry.name} description={'@'+entry.owner}
        actions={<><MarketingButtonLink href={entry.githubUrl}>GitHub ↗</MarketingButtonLink>
        <MarketingButtonLink href={base+'/creators'} variant="secondary">{zh?'全部创作者':'All creators'}</MarketingButtonLink></>}/>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="mb-6 font-display text-3xl">{zh?'项目与技能':'Projects and skills'}</h2>
        <div className="mb-8 grid gap-4 md:grid-cols-3">{entry.repositories.map(repo=><a key={repo.fullName} className="break-all border border-border p-5 hover:text-[#006b4f]" href={'https://github.com/'+repo.fullName}>{repo.fullName} ↗</a>)}</div>
        {entry.skills.length>0&&<GitHubPopularityList locale={locale} items={entry.skills.map((skill,index)=>({
          rank:index+1,name:skill.name,slug:skill.slug,githubStars:skill.github_stars||0,githubRepo:skill.github_repo,description:skill.github_repo||entry.name
        }))}/>}
      </div></>)
  }
  add('/collections','Workflow recipes',<><MarketingHero eyebrow="Collections" title={zh?'技能工作流':'Workflow recipes'}/>
    <div className="mx-auto grid max-w-6xl gap-6 px-6 py-12 md:grid-cols-2">{SKILL_STACKS.map(group=>
      <a key={group.slug} className="border border-border p-6 hover:border-foreground" href={base+'/collections/'+group.slug}>
        <h2 className="font-display text-3xl">{group.title} →</h2>
        <p className="mt-3 leading-7 text-secondary">{group.description}</p>
      </a>)}</div></>)
  const t=(en:string,cn:string)=>zh?cn:en
  const search=<form role="search" className="flex w-full gap-3" action={base+'/skills'}>
    <input type="search" name="q" aria-label={t('Search','搜索')} placeholder={t('Describe a task or enter a skill name','输入任务或技能名称')} className="min-w-0 flex-1 rounded-lg border border-border bg-card p-4"/>
    <button type="submit" className="rounded-lg bg-[#006b4f] px-6 text-white">{t('Find skills','查找技能')}</button>
  </form>
  add('/resolve',t('Find a skill','查找技能'),<>
    <MarketingHero eyebrow="OpenAgentSkill / Search" title={t('What should your agent do?','你的 Agent 要做什么？')}
      description={t('Search the saved catalog by keyword. AI matching is paused.','按关键词搜索目录快照。AI 自动匹配已暂停。')} actions={search}/>
    <NavigationHubLinks hub="useCases"/></>)
  add('/agent','Agent integration',<>
    <NavigationHubLinks hub="developers"/>
    <MarketingHero eyebrow="For agents" title={t('Connect your AI to OpenAgentSkill.','让 AI 使用 OpenAgentSkill。')}
      description={t('Live agent connections are paused. Find a skill and share its page with your assistant for review.','在线接入已暂停。可以将技能详情页分享给自己的 AI，先了解依赖、用途和使用方法。')}
      actions={<><MarketingButtonLink href={base+'/docs'}>{t('Documentation','接入文档')}</MarketingButtonLink>
      <MarketingButtonLink variant="secondary" href={base+'/api-docs'}>API</MarketingButtonLink></>}/>
    <div className="mx-auto max-w-6xl px-6 py-12">{search}</div></>)
  add('/compare',t('Skill comparison','技能对比'),<div data-compare={manifest}>
    <MarketingHero eyebrow={t('Skill comparison','技能对比')} title={t('Compare agent skills before installing.','安装前，先比较技能。')}
      description={t('Enter two names or slugs to compare sources, stars, and the latest recorded updates.','输入两个技能名称或标识，对比来源、星标和最近更新时间。')}/>
    <div className="mx-auto max-w-6xl px-6 py-12">
      <form className="grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
        {['left','right'].map((name,i)=><label className="grid min-w-0 gap-2" key={name}>{t('Skill','技能')} {i+1}
          <input name={name} type="search" required maxLength={160} placeholder={rows[i]?.name} className="min-w-0 rounded-lg border border-border bg-card p-4"/></label>)}
        <button type="submit" className="min-h-14 rounded-lg bg-[#006b4f] px-6 text-white">{t('Compare','对比')}</button>
      </form>
      <p role="status" className="mt-5 text-sm text-secondary"/>
      <div data-comparison="" className="mt-8 grid gap-6 md:grid-cols-2"/>
    </div>
  </div>)
  const since=Date.parse(capturedAt)-7*86400000
  const weekly=rows.filter(row=>Date.parse(row.updated)>=since&&row.updated<=capturedAt).sort((a,b)=>b.updated.localeCompare(a.updated))
  add('/reports/weekly',t('Weekly report','每周报告'),<>
    <MarketingHero eyebrow={'Weekly report / '+capturedAt.slice(0,10)} title={t('What changed in agent skills this week.','本周技能更新。')}
      description={t('Source updates in the seven days ending on the snapshot date.','目录记录日期之前七天内有来源更新的技能。')}/>
    <div className="mx-auto max-w-6xl px-6 py-12">
      {weekly.length?<GitHubPopularityList locale={locale} items={weekly.slice(0,25).map((row,i)=>({...row,rank:i+1,githubStars:row.stars||0,githubRepo:row.repository}))}/>:<p>{t('No updates recorded during this period.','本期暂无更新记录。')}</p>}
      <a className="mt-6 block text-[#006b4f]" href={base+'/rankings/recently-updated-agent-skills'}>{t('Recently updated projects','最近更新的项目')} →</a>
    </div></>)
  return pages
}
