import type {Metadata} from "next";
import {FightTeamV5} from "../v5-pages";
export const metadata:Metadata={title:"Fight Team · IRON DISTRICT",description:"Meet the entirely fictional IRON DISTRICT competition team, records, and champions.",alternates:{canonical:"/fight-team"},openGraph:{url:"/fight-team"}};
export default function Page(){return <FightTeamV5/>}
