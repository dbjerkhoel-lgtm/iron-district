import type { Metadata } from "next";
import "../iron-admin.css";
export const metadata:Metadata={title:"Owner Command Center · IRON DISTRICT",robots:{index:false,follow:false},alternates:{canonical:null},openGraph:{url:undefined,images:[]},twitter:{images:[]}};
export default function AdminLayout({children}:{children:React.ReactNode}) {
  return <div className="iron-owner-page">{children}</div>;
}
