import type { Metadata } from "next";
import { LegalPage } from "@/views/legal";

export const metadata:Metadata={
    title:"Публичная оферта",
    alternates:{canonical:"/offer"},
    robots:{index:false,follow:true},
};
export default function Page(){return <LegalPage kind="offer" />}
