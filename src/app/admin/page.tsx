import type { Metadata } from "next";
import { SiteAdmin } from "@/components/admin/SiteAdmin";
import "./admin.css";
export const metadata: Metadata = {
  title: "Administrar site | Olimpus",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function Admin() {
  return <SiteAdmin />;
}
