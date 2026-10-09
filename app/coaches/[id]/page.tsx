import type {Metadata} from "next";
import {CoachProfileV7} from "../../v7-pages";

export const metadata:Metadata={title:"Coach Profile · IRON DISTRICT",description:"Meet a fictional IRON DISTRICT coach in this Hands in the Smoke interactive demonstration."};
export default async function CoachProfilePage({params}:{params:Promise<{id:string}>}){const {id}=await params;return <CoachProfileV7 coachId={id}/>}
