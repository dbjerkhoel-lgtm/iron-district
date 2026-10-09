"use client";

import {useEffect,useMemo,useState} from "react";

export type GuidedTourState={active:boolean;step:number;phase:string;complete:boolean;returnUrl:string};
export const guidedTourStorageKey="hits_guided_iron_district_v2";
export const guidedTourStateEvent="hits-guided-tour-state";
const guidedTourControlEvent="hits-guided-tour-control";
const fallbackReturn="https://handsinthesmoke.com/showroom?demo=iron_district&tour=resume&tour_step=6&tour_version=2";
const initial:GuidedTourState={active:false,step:0,phase:"open",complete:false,returnUrl:fallbackReturn};
const steps=[
 {title:"Choose a training program",copy:"Select Request a Trial, then choose Boxing. The guide will stay with you inside the form."},
 {title:"Choose a session and sample details",copy:"Choose an available sample session, use the fictional sample information, and continue to review."},
 {title:"Confirm the fictional request",copy:"Review the details, then submit. Nothing is emailed and no real class spot is reserved."},
 {title:"Enter the Owner Command Center",copy:"Open the Owner Command Center to follow the same request into the gym workflow."},
 {title:"Find the trial request",copy:"Find the trial request you just submitted. Select it to see what the gym owner receives."},
 {title:"REVIEW THE CUSTOMER REQUEST",copy:"This is where the gym owner reviews the request, checks its status, and decides what happens next. You don't need to change anything to finish the tour."},
];

function safeReturn(value:string|null){try{const url=new URL(value||fallbackReturn);return url.origin==="https://handsinthesmoke.com"&&url.pathname==="/showroom"?url.toString():fallbackReturn}catch{return fallbackReturn}}
function emitProgress(detail:{action?:string}){window.dispatchEvent(new CustomEvent("hits-tour-action",{detail}))}
export function tourAction(action:string){if(typeof window!=="undefined")emitProgress({action})}
export function readGuidedTourState(){
 if(typeof window==="undefined")return null;
 try{return JSON.parse(sessionStorage.getItem(guidedTourStorageKey)||"null") as GuidedTourState|null}catch{return null}
}
function writeGuidedTourState(state:GuidedTourState|null){
 if(typeof window==="undefined")return;
 if(state)sessionStorage.setItem(guidedTourStorageKey,JSON.stringify(state));else sessionStorage.removeItem(guidedTourStorageKey);
 window.dispatchEvent(new CustomEvent(guidedTourStateEvent,{detail:state}));
}
function removeGuidedRequest(){
 if(typeof window==="undefined")return;
 const url=new URL(window.location.href);
 url.searchParams.delete("hits_guided");
 window.history.replaceState(window.history.state,"",`${url.pathname}${url.search}${url.hash}`);
}
function routeForTour(state:GuidedTourState){return state.step>=4?"/admin?section=trials&hits_guided=1":"/?hits_guided=1"}
export function launchGuidedTour(mode:"start"|"resume"|"restart"){
 if(typeof window==="undefined")return;
 const stored=readGuidedTourState();
 const next=mode==="resume"&&stored?{...stored,active:true,complete:false}:{...initial,active:true,complete:false};
 writeGuidedTourState(next);
 const destination=routeForTour(next),url=new URL(destination,window.location.origin);
 const correctRoute=next.step>=4?window.location.pathname.startsWith("/admin")&&new URLSearchParams(window.location.search).get("section")==="trials":window.location.pathname==="/";
 if(correctRoute)window.dispatchEvent(new CustomEvent(guidedTourControlEvent,{detail:next}));else window.location.assign(url.toString());
}

export function GuidedDemoTour(){
 const [tour,setTour]=useState<GuidedTourState>(initial),[target,setTarget]=useState<HTMLElement|null>(null),[engaged,setEngaged]=useState(false);
 useEffect(()=>{const query=new URLSearchParams(location.search),requested=query.get("hits_guided")==="1",stored=readGuidedTourState();const next=requested?{...(stored||initial),active:stored?.complete?false:true,complete:stored?.complete??false,returnUrl:safeReturn(query.get("hits_return")||stored?.returnUrl||null)}:stored;if(next)queueMicrotask(()=>{setTour(next);setEngaged(true)});},[]);
 useEffect(()=>{if(engaged)writeGuidedTourState(tour)},[engaged,tour]);
 useEffect(()=>{const handle=(event:Event)=>{const next=(event as CustomEvent<GuidedTourState>).detail;if(next){setTour(next);setEngaged(true)}};window.addEventListener(guidedTourControlEvent,handle);return()=>window.removeEventListener(guidedTourControlEvent,handle)},[]);
 const selector=useMemo(()=>{
  if(tour.step===0)return tour.phase==="open"?'.v3-hero-copy .v3-actions button,.v3-program-copy .v3-actions button':'.trial-dialog input[name="trial-program"][value="boxing"]';
  if(tour.step===1){if(tour.phase==="session")return '.trial-dialog input[name="trial-session"]';if(tour.phase==="details")return '.trial-dialog .sample-button,.trial-dialog .trial-primary';return '.trial-dialog .trial-primary';}
  if(tour.step===2)return '.trial-dialog .trial-primary';
  if(tour.step===3)return '.success-panel,[data-tour="trial-open-admin"]';
  if(tour.step===4)return tour.phase==="record"?'[data-tour="trial-record-new"]':location.pathname.startsWith("/admin")?'[data-tour="admin-trials-nav"]':'[data-tour="trial-open-admin"]';
  return '[data-slot="dialog-content"]:has([data-tour="trial-review"])';
 },[tour.step,tour.phase]);
 useEffect(()=>{if(!tour.active)return;let current:HTMLElement|null=null;const find=()=>{const next=document.querySelector<HTMLElement>(selector);if(next!==current){current?.removeAttribute("data-tour-active");current=next;current?.setAttribute("data-tour-active","true");setTarget(current);if(current){current.style.scrollMarginTop="140px";requestAnimationFrame(()=>current?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"}))}}};find();const observer=new MutationObserver(find);observer.observe(document.body,{subtree:true,childList:true,attributes:true});return()=>{observer.disconnect();if(current){current.removeAttribute("data-tour-active");current.style.removeProperty("scroll-margin-top")}}},[selector,tour.active]);
 useEffect(()=>{if(!tour.active)return;const click=(event:Event)=>{const element=event.target as HTMLElement;if(element.closest('.v3-hero-copy .v3-actions button,.v3-program-copy .v3-actions button'))tourAction("trial-open");if(element.closest('.sample-button'))tourAction("sample-used");if(element.closest('[data-tour="admin-trials-nav"]'))tourAction("trials-opened");if(element.closest('[data-tour="trial-record-new"]'))tourAction("trial-record-opened")};const change=(event:Event)=>{const input=event.target as HTMLInputElement;if(input.name==="trial-program")tourAction("program-selected");if(input.name==="trial-session")tourAction("session-selected")};document.addEventListener("click",click,true);document.addEventListener("change",change,true);const observer=new MutationObserver(()=>{if(tour.step===1&&document.querySelector('.review-card'))tourAction("review-ready");if(tour.step===2&&document.querySelector('.success-panel'))tourAction("trial-submitted")});observer.observe(document.body,{subtree:true,childList:true});return()=>{document.removeEventListener("click",click,true);document.removeEventListener("change",change,true);observer.disconnect()}},[tour.active,tour.step]);
 useEffect(()=>{if(tour.active&&tour.step===4&&tour.phase!=="record"&&location.pathname.startsWith("/admin")&&document.querySelector('[data-tour="trial-record-new"]'))tourAction("trials-opened")},[tour.active,tour.step,tour.phase]);
 useEffect(()=>{const reviewing=tour.active&&tour.step===5;document.body.classList.toggle("hits-tour-reviewing",reviewing);return()=>document.body.classList.remove("hits-tour-reviewing")},[tour.active,tour.step]);
 useEffect(()=>{if(!tour.active||tour.step!==5)return;let panel:HTMLElement|null=null,modal:HTMLElement|null=null;const mount=()=>{const review=document.querySelector<HTMLElement>('[data-tour="trial-review"]'),next=review?.closest<HTMLElement>('[data-slot="dialog-content"]')??null;if(!next||next===modal)return;panel?.remove();modal?.removeAttribute("data-tour-review-modal");modal=next;modal.setAttribute("data-tour-review-modal","true");panel=document.createElement("section");panel.className="hits-tour-modal-review";panel.setAttribute("aria-live","polite");const step=document.createElement("small");step.textContent="STEP 6 OF 6";const title=document.createElement("h3");title.textContent="REVIEW THE CUSTOMER REQUEST";const copy=document.createElement("p");copy.textContent="This is where the gym owner reviews the request, checks its status, and decides what happens next. You don't need to change anything to finish the tour.";const finish=document.createElement("button");finish.type="button";finish.className="v3-button red";finish.textContent="FINISH GUIDED EXPERIENCE";finish.addEventListener("click",()=>tourAction("tour-finish"));panel.appendChild(step);panel.appendChild(title);panel.appendChild(copy);panel.appendChild(finish);modal.insertBefore(panel,modal.firstChild)};mount();const observer=new MutationObserver(mount);observer.observe(document.body,{subtree:true,childList:true});return()=>{observer.disconnect();panel?.remove();modal?.removeAttribute("data-tour-review-modal")}},[tour.active,tour.step]);
 useEffect(()=>{const handle=(event:Event)=>{const action=(event as CustomEvent<{action:string}>).detail?.action;setTour(current=>{if(!current.active)return current;if(action==="trial-open")return {...current,phase:"program"};if(action==="program-selected")return {...current,step:1,phase:"session"};if(action==="session-selected")return {...current,phase:"details"};if(action==="sample-used")return {...current,phase:"continue"};if(action==="review-ready")return {...current,step:2,phase:"submit"};if(action==="trial-submitted")return {...current,step:3,phase:"admin"};if(action==="admin-opened")return {...current,step:4,phase:"trials"};if(action==="trials-opened")return {...current,step:4,phase:"record"};if(action==="trial-record-opened")return {...current,step:5,phase:"review"};if(action==="tour-finish")return {...current,active:false,complete:true};return current;});};window.addEventListener("hits-tour-action",handle);return()=>window.removeEventListener("hits-tour-action",handle)},[]);
 const clearTour=()=>{removeGuidedRequest();writeGuidedTourState(null);setEngaged(false);setTour(initial)};
 const pauseTour=()=>setTour(current=>{const paused={...current,active:false};removeGuidedRequest();writeGuidedTourState(paused);return paused});
 if(!tour.active&&!tour.complete)return null;
 if(tour.complete)return <aside className="hits-tour hits-tour-complete" role="dialog" aria-label="Guided experience complete"><button className="hits-tour-close" onClick={clearTour} aria-label="Close tour">×</button><small>GUIDED EXPERIENCE COMPLETE</small><h2>YOU&apos;VE SEEN HOW IT CONNECTS.</h2><p>You followed a fictional trial request from the public website into the owner&apos;s dashboard and saw how the gym team reviews the work behind it.</p><div><button onClick={clearTour}>EXPLORE FREELY</button><button onClick={()=>launchGuidedTour("restart")}>RESTART TOUR</button><a href="https://handsinthesmoke.com/websites?source=showroom&demo=iron_district&industry=Sports%20%26%20Organizations#project-inquiry">DISCUSS YOUR PROJECT</a><a href={tour.returnUrl}>RETURN TO SHOWROOM</a></div></aside>;
 const current=steps[tour.step];
 return <aside className="hits-tour" role="dialog" aria-label="IRON DISTRICT guided experience"><header><small>STEP {tour.step+1} OF {steps.length}</small><button className="hits-tour-close" onClick={pauseTour} aria-label="Exit tour">×</button></header><progress value={tour.step+1} max={steps.length}/><h2>{current.title}</h2><p>{current.copy}</p>{!target&&<p className="hits-tour-fallback">The highlighted control is on another screen. Use the action below to continue.</p>}{tour.step===3&&<a className="hits-tour-primary" href="/admin?section=trials&hits_guided=1" onClick={()=>tourAction("admin-opened")}>OPEN OWNER COMMAND CENTER</a>}<footer><button disabled={tour.step===0} onClick={()=>setTour({...tour,step:Math.max(0,tour.step-1),phase:"open"})}>BACK</button><button onClick={()=>launchGuidedTour("restart")}>RESTART</button><a href={tour.returnUrl}>RETURN TO HITS</a></footer></aside>;
}
