"use client";
/* eslint-disable @next/next/no-img-element -- session-local data URLs need a direct browser preview. */

import {useRef,useState,type ChangeEvent} from "react";
import {Button} from "@/components/ui/button";

export type ImageFraming={positionX:number;positionY:number;zoom:number};
export const recommendedFraming:ImageFraming={positionX:50,positionY:35,zoom:1};

export const demoImageLibrary=[
 {src:"/hero-training.png",label:"Training floor"},
 {src:"/bjj-coaching.png",label:"Grappling training"},
 {src:"/coach-nico.png",label:"Boxing coach"},
 {src:"/coach-amara.png",label:"Jiu-Jitsu coach"},
 {src:"/coach-evan.png",label:"Performance coach"},
 {src:"/coach-lena.png",label:"Youth coach"},
 {src:"/fighter-mara.png",label:"Mara Velez"},
 {src:"/fighter-darius.png",label:"Darius Cole"},
 {src:"/fighter-kenji.png",label:"Kenji Sato"},
 {src:"/fighter-roster-v5.png",label:"Fighter portrait collection"},
 {src:"/championship-belt.png",label:"Championship belt"},
 {src:"/merch-tee-v7.png",label:"Training tee"},
 {src:"/merch-hoodie-v7.png",label:"Corner hoodie"},
 {src:"/merch-wraps-v7.png",label:"Hand wraps"},
];

async function optimizeImage(file:File){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Choose a JPEG, PNG, or WebP image.");
 if(file.size>8*1024*1024)throw new Error("That photo is larger than 8 MB. Choose a smaller file.");
 const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error("The photo could not be read."));reader.readAsDataURL(file)});
 const image=await new Promise<HTMLImageElement>((resolve,reject)=>{const x=new Image();x.onload=()=>resolve(x);x.onerror=()=>reject(new Error("The photo could not be opened."));x.src=data});
 const max=1400,scale=Math.min(1,max/Math.max(image.width,image.height)),canvas=document.createElement("canvas");
 canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
 canvas.getContext("2d")?.drawImage(image,0,0,canvas.width,canvas.height);
 let quality=.84,result=canvas.toDataURL("image/webp",quality);
 while(result.length>900_000&&quality>.5){quality-=.08;result=canvas.toDataURL("image/webp",quality)}
 if(result.length>1_100_000)throw new Error("This photo is still too large for the temporary demo session. Try a simpler or smaller image.");
 return result;
}

export function ManagedImageEditor({value,framing=recommendedFraming,onChange,label="Change Photo",allowRemove=false,aspect="portrait"}:{value:string;framing?:ImageFraming;onChange:(src:string,framing:ImageFraming)=>void;label?:string;allowRemove?:boolean;aspect?:"hero"|"portrait"|"square"}){
 const input=useRef<HTMLInputElement>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 function frame(patch:Partial<ImageFraming>){onChange(value,{...framing,...patch})}
 async function upload(e:ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];if(!file)return;setBusy(true);setMessage("Optimizing photo…");try{const src=await optimizeImage(file);onChange(src,recommendedFraming);setMessage("Photo ready to preview. Save or publish when you are happy with the framing.")}catch(error){setMessage(error instanceof Error?error.message:"The photo could not be prepared.")}finally{setBusy(false);e.target.value=""}}
 return <section className="v7-image-editor">
  <div className={"v7-image-preview "+aspect}><img src={value||"/hero-training.png"} alt="Current demo image preview" style={{objectPosition:`${framing.positionX}% ${framing.positionY}%`,transform:`scale(${framing.zoom})`}}/></div>
  <div className="v7-image-controls">
   <strong>{label}</strong>
   <p>Temporary demo photos stay in this browser session. Reset Demo removes uploaded images.</p>
   <div className="dialog-actions"><Button type="button" onClick={()=>input.current?.click()} disabled={busy}>{busy?"Preparing…":"Upload Photo"}</Button><label className="v7-library-label">Use a demo image<select value={value.startsWith("data:")?"":value} onChange={e=>e.target.value&&onChange(e.target.value,recommendedFraming)}><option value="">Choose image</option>{demoImageLibrary.map(x=><option value={x.src} key={x.src}>{x.label}</option>)}</select></label></div>
   <input ref={input} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={upload}/>
   <div className="v7-crop-grid"><label>Horizontal position<input type="range" min="0" max="100" value={framing.positionX} onChange={e=>frame({positionX:Number(e.target.value)})}/></label><label>Vertical position<input type="range" min="0" max="100" value={framing.positionY} onChange={e=>frame({positionY:Number(e.target.value)})}/></label><label>Zoom<input type="range" min="1" max="1.8" step=".05" value={framing.zoom} onChange={e=>frame({zoom:Number(e.target.value)})}/></label></div>
   <div className="dialog-actions"><Button type="button" variant="outline" onClick={()=>onChange(value,recommendedFraming)}>Restore Recommended Framing</Button>{allowRemove&&<Button type="button" variant="outline" onClick={()=>onChange("",recommendedFraming)}>Remove Image</Button>}</div>
   {message&&<p className="v7-image-message" role="status">{message}</p>}
   <small>Best results: clear subject, generous headroom, and at least 1200 px on the longest edge.</small>
  </div>
 </section>
}
