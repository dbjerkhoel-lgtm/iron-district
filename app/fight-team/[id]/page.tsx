import type {Metadata} from "next";
import {FighterProfileV5} from "../../v5-pages";
export const metadata:Metadata={title:"Fighter Profile · IRON DISTRICT",description:"Explore a fictional IRON DISTRICT athlete profile, competition record, results, and related events."};
export default async function FighterProfile({params}:{params:Promise<{id:string}>}){const {id}=await params;return <FighterProfileV5 fighterId={id}/>}
