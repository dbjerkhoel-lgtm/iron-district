"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- Document navigation preserves the Sites demo session. */

import Image from "next/image";
import {useEffect, useMemo, useState} from "react";
import {IronFightRoom, type FightPoster} from "@/components/iron-fight-room";
import {fighterRecord, useDemo, type FightEvent, type ImageFraming, type Matchup, type Program} from "./demo-context";
import {eventTiming, eventGroup} from "./demo-calendar";
import {AthletePortrait} from "./v5-pages";

const disciplines = ["mma", "boxing", "bjj", "strength"];
const disciplineNames: Record<string, string> = {mma: "MMA", boxing: "Boxing", bjj: "Jiu-Jitsu", strength: "Strength"};
const disciplineArt: Record<string, [string, string]> = {
  mma: ["/coach-evan.png", "/iron-discipline-mma.webp"],
  boxing: ["/coach-nico.png", "/iron-discipline-boxing.webp"],
  bjj: ["/coach-amara.png", "/bjj-coaching.png"],
  strength: ["/hero-training.png", "/iron-discipline-strength.webp"],
};

function framePosition(frame?: ImageFraming) {
  return `${frame?.positionX ?? 50}% ${frame?.positionY ?? 35}%`;
}

export function IronDisciplines({items, initialId}: {items: Program[]; initialId: string}) {
  const [selection, setSelection] = useState(initialId);
  const selected = items.find(item => item.id === selection) ?? items[0];
  if (!selected) return null;
  return <section id="disciplines" className="iron-section iron-disciplines" aria-labelledby="iron-disciplines-heading">
    <div className="iron-section-top"><div><p className="iron-kicker">Training floor</p><h2 id="iron-disciplines-heading">Choose the work.</h2></div><a className="iron-text-link" href="/programs">All training programs</a></div>
    <div className="iron-discipline-panels">
      {items.map(program => {
        const active = selected.id === program.id;
        const art = disciplineArt[program.id];
        const artSrc = art && art[0] === program.image ? art[1] : program.image;
        return <article className="iron-discipline" data-selected={active} key={program.id}>
          <Image src={artSrc} alt="" fill sizes="(max-width: 700px) 100vw, 56vw" style={{objectPosition: framePosition(program.imageFraming), transform: `scale(${program.imageFraming?.zoom ?? 1})`}} unoptimized={artSrc.startsWith("data:")}/>
          <h3><button type="button" aria-expanded={active} aria-controls={`iron-discipline-${program.id}`} onClick={() => setSelection(program.id)}>{disciplineNames[program.id] ?? program.name}<span aria-hidden="true">{active ? "−" : "+"}</span></button></h3>
          <div id={`iron-discipline-${program.id}`} className="iron-discipline-content" hidden={!active}><p>{program.short} {program.description}</p><a className="iron-text-link" href={`/programs?program=${program.id}`}>Explore program</a></div>
        </article>;
      })}
    </div>
  </section>;
}

export function ironProgramOrder(programs: Program[], featuredIds: string[]) {
  const ids = [...new Set([...disciplines, ...featuredIds])];
  return ids.flatMap(id => programs.filter(item => item.id === id && item.visible && item.status === "published"));
}

export function FighterFiles({featuredId}: {featuredId?: string}) {
  const {state} = useDemo();
  const published = state.fighters.filter(fighter => fighter.status === "published");
  const featured = published.find(fighter => fighter.id === featuredId);
  const fighters = [...(featured ? [featured] : []), ...published.filter(fighter => fighter.id !== featuredId)].slice(0, 3);
  if (!fighters.length) return null;
  return <section className="iron-section iron-scouting" aria-labelledby="iron-fighter-heading">
    <div className="iron-section-top"><div><p className="iron-kicker">Fight Team</p><h2 id="iron-fighter-heading">The fight roster.</h2></div><a className="iron-text-link" href="/fight-team">Explore Fight Team</a></div>
    <div className="iron-scout-grid iron-fighter-grid">{fighters.map((fighter, index) => {
      const record = fighterRecord(state, fighter.id);
      const frame = fighter.portraitFramings?.card ?? fighter.portraitFraming;
      return <article className="iron-scout-card" key={fighter.id} data-lead={index === 0}>
        <div className="iron-scout-photo">{fighter.portraitPosition
          ? <AthletePortrait fighter={fighter} alt={`Fictional fighter ${fighter.name}`}/>
          : <Image src={fighter.portrait} alt={`Fictional fighter ${fighter.name}`} fill sizes="(max-width: 700px) 55vw, 32vw" style={{objectPosition: framePosition(frame), transform: `scale(${frame?.zoom ?? 1})`}} unoptimized={fighter.portrait.startsWith("data:")}/>
        }<span>{fighter.level}</span></div>
        <div className="iron-scout-copy"><p className="iron-kicker">{fighter.weightDivision}</p><h3>{fighter.name}</h3><em>“{fighter.nickname}”</em><p>{fighter.bio}</p><dl><div><dt>Record</dt><dd>{record.wins}–{record.losses}–{record.draws}</dd></div><div><dt>Style</dt><dd>{fighter.disciplines.join(" · ")}</dd></div></dl><a className="iron-text-link" href={`/fight-team/${fighter.id}`}>View Fighter Profile</a></div>
      </article>;
    })}</div>
  </section>;
}

export function CoachFiles({featuredId}: {featuredId: string}) {
  const {state} = useDemo();
  const published = state.coaches.filter(coach => coach.visible && coach.status === "published").sort((a, b) => a.order - b.order);
  const featuredCoach = published.find(coach => coach.id === featuredId);
  const coaches = featuredCoach ? [featuredCoach, ...published.filter(coach => coach.id !== featuredId)] : published;
  if (!coaches.length) return null;
  return <section className="iron-section iron-scouting iron-coaches" aria-labelledby="iron-coach-heading">
    <div className="iron-section-top"><div><p className="iron-kicker">Meet your corner</p><h2 id="iron-coach-heading">Choose your coach.</h2></div><a className="iron-text-link" href={`/coaches?coach=${coaches[0].id}`}>Explore Coaches</a></div>
    <div className="iron-scout-grid iron-coach-grid">{coaches.map(coach => {
      const frame = coach.photoFramings?.card ?? coach.photoFraming;
      return <article className="iron-scout-card" key={coach.id}>
        <div className="iron-scout-photo"><Image src={coach.photo} alt={`Fictional coach ${coach.name}`} fill sizes="(max-width: 700px) 48vw, 24vw" style={{objectPosition: framePosition(frame), transform: `scale(${frame?.zoom ?? 1})`}} unoptimized={coach.photo.startsWith("data:")}/><span>{coach.experience}</span></div>
        <div className="iron-scout-copy"><p className="iron-kicker">{coach.role}</p><h3>{coach.name}</h3><p>{coach.bio}</p><a className="iron-text-link" href={`/coaches/${coach.id}`}>View Coach Profile</a></div>
      </article>;
    })}</div>
  </section>;
}

function Bout({matchup, past, lead = false}: {matchup: Matchup; past: boolean; lead?: boolean}) {
  const {state} = useDemo();
  const athletes = [matchup.redFighterId, matchup.blueFighterId].map(id => state.fighters.find(fighter => fighter.id === id));
  const title = state.championships.find(championship => championship.id === matchup.titleId);
  const winner = state.fighters.find(fighter => fighter.id === matchup.winnerId);
  return <article className="iron-bout" data-main={lead}>
    <header><strong>{matchup.cardSection}</strong><span>{matchup.weightDivision}</span>{title && <span>{title.name}</span>}</header>
    <div className="iron-faceoff">{athletes.map((fighter, index) => {
      if (!fighter) return <div key={index} className="iron-corner-empty">Fighter unavailable</div>;
      const record = fighterRecord(state, fighter.id);
      return <a key={fighter.id} className="iron-corner" href={`/fight-team/${fighter.id}`}>
        <div className="iron-corner-photo"><AthletePortrait fighter={fighter}/></div>
        <div><h3>{fighter.name}</h3><dl aria-label="Tale of the tape"><div><dt>Record</dt><dd>{record.wins}–{record.losses}–{record.draws}</dd></div><div><dt>Style</dt><dd>{fighter.disciplines.join(" · ")}</dd></div><div><dt>Level</dt><dd>{fighter.level}</dd></div></dl></div>
      </a>;
    })}<span className="iron-versus" aria-hidden="true">VS</span></div>
    <footer>{past && matchup.status === "Scheduled" ? "Result not recorded" : matchup.status}{winner && ` · Winner: ${winner.name}`}{matchup.method && ` · ${matchup.method}`}{matchup.round && ` · Round ${matchup.round}`}</footer>
  </article>;
}

export function IronFightCard({event}: {event: FightEvent}) {
  const {state, today} = useDemo();
  const bouts = useMemo(() => event.matchups.filter(matchup => matchup.published).sort((a, b) => a.order - b.order), [event.matchups]);
  const posters = useMemo<FightPoster[]>(() => bouts.map(bout => {
    const corner = (id: string) => {
      const fighter = state.fighters.find(item => item.id === id);
      if (!fighter) return undefined;
      const record = fighterRecord(state, id);
      return {name: fighter.name, record: `${record.wins}–${record.losses}–${record.draws}`, portrait: fighter.portrait,
        atlasPosition: fighter.portraitPosition, framing: fighter.portraitFramings?.card ?? fighter.portraitFraming};
    };
    return {id: bout.id, division: bout.weightDivision, billing: bout.cardSection,
      corners: [corner(bout.redFighterId), corner(bout.blueFighterId)]};
  }), [bouts, state]);
  const date = new Date(`${event.date}T12:00:00`).toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"});
  return <section id="fight-card" className="iron-section iron-card-section" aria-labelledby="iron-card-heading">
    <div className="iron-card-banner">
      {event.image && <div className="iron-card-art"><Image src={event.image} alt="" fill sizes="(max-width: 700px) 100vw, 75vw" style={{objectPosition: framePosition(event.imageFraming), transform: `scale(${event.imageFraming?.zoom ?? 1})`}} unoptimized={event.image.startsWith("data:")}/></div>}
      <div className="iron-card-banner-copy"><p className="iron-kicker">{event.type}{today && " · " + eventTiming(event, today)}</p><h2 id="iron-card-heading">{event.name}</h2><p>{event.description}</p><p className="iron-fight-date">{date} · {formatHour(event.time)}<br/>{event.venue}</p></div>
    </div>
    {bouts.length > 0 && <><IronFightRoom bouts={posters}/><div className="iron-bout-list">{bouts.map((bout, index) => <Bout key={bout.id} matchup={bout} past={eventGroup(event, today) === "Past"} lead={index === 0}/>)}</div></>}
    <a className="iron-text-link" href={`/events?event=${event.id}`}>Explore Fight Card</a>
  </section>;
}

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function formatHour(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

export function IronTonight() {
  const {state} = useDemo();
  const [weekday, setWeekday] = useState<number | null>(null);
  useEffect(() => {queueMicrotask(() => setWeekday(new Date().getDay()));}, []);
  const current = weekday ?? 1;
  const classes = state.classes.filter(item => item.published);
  const listedDays = weekdays.map((_, offset) => weekdays[(current + offset) % weekdays.length]);
  const boardDay = listedDays.find(day => classes.some(item => item.day === day && (day !== weekdays[current] || item.time >= "16:00")))
    ?? listedDays.find(day => classes.some(item => item.day === day));
  const upcoming = classes.filter(item => item.day === boardDay);
  const evening = upcoming.filter(item => item.time >= "16:00");
  const list = (boardDay === weekdays[current] ? evening.length ? evening : upcoming : upcoming)
    .sort((a, b) => a.time.localeCompare(b.time));
  return <section id="tonight" className="iron-section iron-tonight" aria-labelledby="iron-tonight-heading">
    <div className="iron-section-top"><div><p className="iron-kicker">Class board</p><h2 id="iron-tonight-heading">Tonight at the District.</h2></div><a className="iron-text-link" href="/schedule">Explore the weekly schedule</a></div>
    {list.length ? <div className="iron-board">
      <div className="iron-board-day"><strong>{boardDay}</strong><span>{boardDay === weekdays[current] && evening.length ? "Evening sessions" : boardDay === weekdays[current] ? "Scheduled sessions" : "Next sessions"}</span></div>
      <ul>{list.map(item => <li key={item.id}><time>{formatHour(item.time)}</time><div><strong>{state.programs.find(program => program.id === item.programId)?.name}</strong><span>{item.coachIds.map(id => state.coaches.find(coach => coach.id === id)?.name).filter(Boolean).join(" + ")}</span></div><div><b>{item.level}</b><span>{item.duration} min · {item.room}</span></div></li>)}</ul>
    </div> : <p>No published classes right now.</p>}
  </section>;
}
