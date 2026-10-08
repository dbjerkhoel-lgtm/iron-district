import type {Metadata} from "next";
import {EventsPage} from "../v4-pages";
export const metadata:Metadata={title:"Events & Tournaments · IRON DISTRICT",description:"Explore fictional IRON DISTRICT fight cards, seminars, competitions, and results.",alternates:{canonical:"/events"},openGraph:{url:"/events"}};
export default function Page(){return <EventsPage/>}
