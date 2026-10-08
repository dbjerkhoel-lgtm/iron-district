import type {Metadata} from "next";
import {EventsV5} from "../v5-pages";
export const metadata:Metadata={title:"Events & Tournaments · IRON DISTRICT",description:"Explore fictional IRON DISTRICT fight cards, seminars, competitions, and results.",alternates:{canonical:"/events"},openGraph:{url:"/events"}};
export default function Page(){return <EventsV5/>}
