import data from "./site-data.json";
import type { SiteContent } from "@/lib/cms-schema";
import { sitePath } from "@/lib/cms-path";
export const content = data as SiteContent;
export const site = {
  ...content.site,
  domain: process.env.NEXT_PUBLIC_SITE_URL || "",
  logo: sitePath(content.site.logo),
  graduation: {
    ...content.site.graduation,
    photo: sitePath(content.site.graduation.photo),
  },
  links: {
    ...content.site.links,
    whatsapp: content.site.whatsappNumber
      ? `https://wa.me/${content.site.whatsappNumber}`
      : content.site.links.whatsapp,
  },
};
export const navigation = content.navigation
  .filter((n) => n.id !== "formaturas" || site.graduation.enabled)
  .map((n) => [n.id, n.label] as const);
export const photos = {
  ceremony: {
    ...content.photos.ceremony,
    src: sitePath(content.photos.ceremony.src),
  },
  car: { ...content.photos.car, src: sitePath(content.photos.car.src) },
  toast: { ...content.photos.toast, src: sitePath(content.photos.toast.src) },
};
