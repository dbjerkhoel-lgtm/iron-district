import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root=process.cwd();
const source=async path=>readFile(join(root,path),"utf8");
test("demo state is browser-session isolated and resettable",async()=>{const text=await source("app/demo-context.tsx");assert.match(text,/sessionStorage\.getItem/);assert.match(text,/sessionStorage\.setItem/);assert.match(text,/sessionStorage\.removeItem/);assert.doesNotMatch(text,/localStorage/)});
test("all requested gym programs and inquiry states are seeded",async()=>{const text=await source("app/demo-context.tsx");for(const value of ["Boxing","Mixed Martial Arts","Brazilian Jiu-Jitsu","Strength & Conditioning","Youth Training","New","Contacted","Scheduled","Completed","Closed / Not Proceeding"])assert.match(text,new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")))});
test("customer journeys disclose simulation and expose sample data",async()=>{const text=await source("app/public-experience.tsx");for(const value of ["Use sample data","No class spot is reserved","No real email or SMS will be sent","illustrative example","Demonstration link only"])assert.match(text,new RegExp(value,"i"))});
test("owner tools cover core HITS workflows",async()=>{const text=await source("app/admin/page.tsx");for(const value of ["Internal note","Activity history","Mark confirmed","Add a class","Show this class","Move up","Demo-safe photo","Publish website changes"])assert.match(text,new RegExp(value,"i"))});
test("admin metadata is not indexable and social card is configured",async()=>{const admin=await source("app/admin/layout.tsx"),layout=await source("app/layout.tsx");assert.match(admin,/index:false/);assert.match(admin,/canonical:null/);assert.match(layout,/og\.png/);assert.match(layout,/1200/);assert.match(layout,/630/)});
test("no live payment, messaging, or production auth integration is present",async()=>{const files=["app/demo-context.tsx","app/public-experience.tsx","app/admin/page.tsx"];const text=(await Promise.all(files.map(source))).join("\n");for(const forbidden of ["stripe.com","twilio.com","resend.com","sendgrid.com","NEXTAUTH_SECRET","process.env.SECRET"])assert.doesNotMatch(text,new RegExp(forbidden,"i"))});
