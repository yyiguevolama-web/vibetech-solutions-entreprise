import type { MetadataRoute } from "next";

const siteUrl = "https://vibetech-solutions-enterprise.onrender.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const publicRoutes = [
    "",
    "/agence",
    "/services",
    "/projets",
    "/methode",
    "/faq",
    "/contact"
  ];

  return publicRoutes.map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.7
  }));
}
