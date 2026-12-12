"use client";

/* eslint-disable @next/next/no-html-link-for-pages -- internal anchors preserve the session-local demo state. */
import Image from "next/image";
import {PublicShell,TrialFlow} from "./public-pages";
import {useDemo,type ImageFraming,type PortraitFramings} from "./demo-context";

const time=(value:string)=>{const[h,m]=value.split(":").map(Number);return new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"2-digit"}).format(new Date(2026,0,1,h,m))};
const framingStyle=(frame?:ImageFraming)=>({objectPosition:`${frame?.positionX??50}% ${frame?.positionY??35}%`,transform:`scale(${frame?.zoom??1})`});
const framingFor=(frames:PortraitFramings|undefined,context:keyof PortraitFramings,fallback?:ImageFraming)=>frames?.[context]||fallback;

export function CoachProfileV7({coachId}:{coachId:string}){
 const {state}=useDemo(),coach=state.coaches.find(x=>x.id===coachId);
 if(!coach)return <PublicShell active="/coaches"><section className="v5-profile-page"><div className="v4-empty"><strong>That coach profile is not available.</strong><p>The coach may be hidden or archived in this demo session.</p></div><a className="v3-button red" href="/coaches">Back to Coaches</a></section></PublicShell>;
 const programs=state.programs.filter(x=>coach.programIds.includes(x.id)&&x.status!=="archived"),classes=state.classes.filter(x=>x.status!=="archived"&&x.coachIds.includes(coach.id));
 return <PublicShell active="/coaches"><section className="v5-profile-page v7-coach-profile"><a className="v3-text-link" href={`/coaches?coach=${coach.id}`}>← Back to Coaches</a><div className="v5-profile-hero"><span className="v5-portrait"><Image src={coach.photo} alt={`Fictional coach ${coach.name}`} fill priority sizes="(max-width:760px) 100vw, 48vw" style={framingStyle(framingFor(coach.photoFramings,"profile",coach.photoFraming))} unoptimized={coach.photo.startsWith("data:")}/></span><div><p className="v3-eyebrow">{coach.discipline}</p><h1>{coach.name}</h1><strong>{coach.role}</strong><small>{coach.experience}</small><p>{coach.bio}</p><div className="v4-chips">{coach.disciplines.map(x=><span key={x}>{x}</span>)}</div><div className="v3-actions"><TrialFlow label="Request a Trial" initialProgram={programs[0]?.id}/><a className="v3-button ghost" href={`/schedule?coach=${coach.id}`}>View Coach Classes</a></div></div></div><div className="v5-profile-grid"><article><p className="v3-eyebrow">Associated programs</p><h2>Where {coach.name.split(" ")[0]} coaches</h2>{programs.map(x=><a className="v7-profile-link" href={`/programs?program=${x.id}`} key={x.id}><strong>{x.name}</strong><span>{x.short}</span></a>)}</article><article className="wide"><p className="v3-eyebrow">Current classes</p><h2>Train with this coach</h2>{classes.length?classes.map(x=><a className="v5-result" href={`/schedule?coach=${coach.id}`} key={x.id}><strong>{state.programs.find(p=>p.id===x.programId)?.name}</strong><span>{x.day} · {time(x.time)} · {x.duration} minutes · {x.room}</span><b>{x.level}</b></a>):<p>No published classes right now.</p>}</article></div></section></PublicShell>
}
