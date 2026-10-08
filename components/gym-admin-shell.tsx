"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- Sites-hosted routes retain native anchor fallbacks. */
import type { ReactNode } from "react";
import { SidebarProvider,Sidebar,SidebarContent,SidebarHeader,SidebarGroup,SidebarGroupLabel,SidebarMenu,SidebarMenuButton,SidebarMenuItem,SidebarInset,SidebarTrigger,useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

const items=[{id:"overview",label:"Today",icon:"⌂"},{id:"inquiries",label:"Inquiries",icon:"✉"},{id:"trials",label:"Trial requests",icon:"◎"},{id:"schedule",label:"Class schedule",icon:"▦"},{id:"programs",label:"Programs",icon:"◫"},{id:"coaches",label:"Coaches",icon:"◉"},{id:"website",label:"Website content",icon:"✎"}];

function OwnerSidebar({section,setSection,onReset}:{section:string;setSection:(id:string)=>void;onReset:()=>void}){
  const {isMobile,setOpenMobile}=useSidebar();
  function choose(id:string){setSection(id);if(isMobile)setOpenMobile(false)}
  return <Sidebar collapsible="offcanvas"><SidebarHeader><div className="admin-brand"><span>ID</span><div><strong>IRON DISTRICT</strong><small>Owner command center</small></div></div></SidebarHeader><SidebarContent><nav aria-label="Owner dashboard sections"><SidebarGroup><SidebarGroupLabel>Run the gym</SidebarGroupLabel><SidebarMenu>{items.slice(0,4).map(item=><SidebarMenuItem key={item.id}><SidebarMenuButton asChild isActive={section===item.id} title={item.label}><button onClick={()=>choose(item.id)}><span aria-hidden="true">{item.icon}</span><span>{item.label}</span></button></SidebarMenuButton></SidebarMenuItem>)}</SidebarMenu></SidebarGroup><SidebarGroup><SidebarGroupLabel>Manage the website</SidebarGroupLabel><SidebarMenu>{items.slice(4).map(item=><SidebarMenuItem key={item.id}><SidebarMenuButton asChild isActive={section===item.id} title={item.label}><button onClick={()=>choose(item.id)}><span aria-hidden="true">{item.icon}</span><span>{item.label}</span></button></SidebarMenuButton></SidebarMenuItem>)}</SidebarMenu></SidebarGroup></nav></SidebarContent><div className="sidebar-foot"><Button variant="outline" onClick={()=>{onReset();if(isMobile)setOpenMobile(false)}}>Reset Demo</Button><small>Only this browser session changes.</small></div></Sidebar>
}

export function GymAdminShell({section,setSection,onReset,children}:{section:string;setSection:(id:string)=>void;onReset:()=>void;children:ReactNode}){
  return <SidebarProvider className="admin-shell"><OwnerSidebar section={section} setSection={setSection} onReset={onReset}/><SidebarInset><header className="admin-topbar"><SidebarTrigger aria-label="Toggle owner navigation"/><span className="demo-pill">DEMO MODE</span><span>Fictional data only</span><a href="/">Return to Website</a></header><main className="admin-main">{children}</main></SidebarInset></SidebarProvider>
}
