import type { Metadata } from "next";
import { LegalPage } from "@/views/legal";

export const metadata:Metadata={
    title:"Политика конфиденциальности",
    alternates:{canonical:"/privacy"},
    robots:{index:false,follow:true},
};
export default function Page(){return <LegalPage kind="privacy" />}
