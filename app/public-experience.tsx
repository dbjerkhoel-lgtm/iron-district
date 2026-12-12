"use client";
/* eslint-disable react-hooks/set-state-in-effect -- CMS preview is derived from the hydrated URL. */

import Image from "next/image";
import {useEffect, useState} from "react";
import {IronRoom} from "@/components/iron-room";
import {useDemo, type ImageFraming} from "./demo-context";
import {PublicShell, TrialFlow} from "./public-pages";
import {CoachFiles, FighterFiles, IronDisciplines, IronFightCard, IronTonight, ironProgramOrder} from "./iron-home-beats";

function imageStyle(frame?: ImageFraming) {
  return {objectPosition: `${frame?.positionX ?? 50}% ${frame?.positionY ?? 35}%`, transform: `scale(${frame?.zoom ?? 1})`};
}

function useSiteContent(){const {state}=useDemo(),[preview,setPreview]=useState(false);useEffect(()=>setPreview(new URLSearchParams(window.location.search).get("preview")==="draft"),[]);return preview?state.contentDraft:state.content}

export default function PublicExperience(){
 const {state}=useDemo(),siteContent=useSiteContent(),content=siteContent.pages.home,[level,setLevel]=useState<"website"|"connected">("connected");
 const featuredFighter=state.fighters.find(x=>content.featuredIds.includes(x.id)&&x.status==="published");
 const featuredEvent=state.events.find(x=>content.featuredIds.includes(x.id)&&x.status==="published");
 const philosophy=siteContent.philosophy;
 const title=content.heroTitle==="BUILT THROUGH DISCIPLINE." ? ["Built through", "discipline."] : [content.heroTitle];
 return <PublicShell active="/">
  <div className="iron-public">
  <section className="v3-hero iron-hero iron-spatial-hero">
    <IronRoom src={content.heroImage} framing={content.heroFraming} title={content.heroTitle} alt="Adult athletes training inside a fictional industrial combat gym" intro/>
    <div className="v3-hero-shade"/>
    <div className="v3-hero-copy"><p className="v3-eyebrow">{content.heroEyebrow}</p><h1 aria-label={content.heroTitle}>{title.map(line=><span key={line}>{line}</span>)}</h1><p>{content.heroCopy}</p><div className="v3-actions"><a className="v3-button ghost" href="/programs">{content.ctaText}</a><TrialFlow label="Book a Trial" treatment="venom"/></div><small>Trial requests are demonstrations only. No class spot is reserved.</small></div>
    <div className="iron-spatial-hero__links">
      {featuredEvent && content.visibleSections.includes("events") && <a className="iron-spatial-hero__card" href="#fight-card">Fight card</a>}
      <a className="v3-hero-route" href="/schedule"><span>Tonight at the District</span><strong>Explore the weekly schedule</strong></a>
    </div>
  </section>
  <section className="iron-standard"><p className="iron-kicker">The standard</p><h2>{content.introTitle}</h2><p>{content.introCopy}</p></section>
  {content.visibleSections.includes("programs")&&<IronDisciplines items={ironProgramOrder(state.programs,content.featuredIds)} initialId={content.featuredId}/>}
  {content.visibleSections.includes("fighters")&&<FighterFiles featuredId={featuredFighter?.id}/>}
  {content.visibleSections.includes("coach")&&<CoachFiles featuredId={content.featuredId}/>}
  {content.visibleSections.includes("events")&&featuredEvent&&<IronFightCard event={featuredEvent}/>}
  <IronTonight/>
  {philosophy.visible&&<section className="v7-philosophy"><div className="v7-philosophy-image"><Image src={philosophy.image} alt="Fictional athletes training with disciplined focus" fill sizes="(max-width:760px) 100vw, 42vw" style={imageStyle(philosophy.imageFraming)}/></div><div><p className="v3-eyebrow">{philosophy.heading}</p><h2>{philosophy.motto.split("\n").map(x=><span key={x}>{x}</span>)}</h2><p>{philosophy.mission}</p></div></section>}
  <section className="v3-value-switch"><div><p className="v3-eyebrow">Choose the level</p><h2>Start with a great website. Connect the business when it helps.</h2></div><div className="v3-segmented" role="group" aria-label="Demonstration capability level"><button className={level==="website"?"active":""} onClick={()=>setLevel("website")}>Website Experience</button><button className={level==="connected"?"active":""} onClick={()=>setLevel("connected")}>Connected Business Experience</button></div><div><strong>{level==="website"?"A polished public presence":"One experience, front to back"}</strong><p>{level==="website"?"Brand presentation, programs, schedules, coaches, contact details, and merchandise links.":"Everything in the website experience, plus inquiry workflows, schedule editing, memberships, complete fight cards, financial visibility, audit history, and an owner command center."}</p>{level==="connected"&&<a className="v3-text-link" href="/admin">Open the Owner Experience</a>}</div><small>Demonstration capabilities, not fixed pricing packages.</small></section>
  <section className="iron-section iron-trial-showpiece"><div className="iron-trial-title"><p className="iron-kicker">First round</p><h2>See the room from both sides.</h2><p>Request a fictional trial, then open the Owner Command Center to watch the request enter the workflow.</p><small>Trial requests are demonstrations only. No class spot is reserved.</small></div><div className="iron-trial-ticket"><div><strong>The training floor</strong><TrialFlow label="Request a Trial" treatment="venom"/></div><div><strong>The owner desk</strong><a className="v3-button ghost" href="/admin">Explore Owner Dashboard</a></div></div></section>
  </div>
 </PublicShell>
}
