import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/equipe", "/api/"]
      }
    ],
    sitemap: "https://vibetech-solutions-enterprise.onrender.com/sitemap.xml"
  };
}
