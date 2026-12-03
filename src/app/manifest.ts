import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "أكاديمية ورتل - تحصيل الاشتراكات",
    short_name: "ورتل",
    description:
      "نظام تحصيل اشتراكات طلاب أكاديمية ورتل لتحفيظ القرآن الكريم بإشراف الشيخ محمود إبراهيم",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    dir: "rtl",
    lang: "ar",
    background_color: "#FAF9F6",
    theme_color: "#065F46",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
