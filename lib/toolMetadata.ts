import type { Metadata } from "next";
import { tools } from "@/lib/tools";

/** Title, description and canonical link for a tool page, from lib/tools.ts. */
export function toolMetadata(slug: string): Metadata {
  const tool = tools.find((t) => t.slug === slug);
  if (!tool) throw new Error(`Unknown tool: ${slug}`);
  const title = `${tool.name} | Salary-Tools`;
  const description = `${tool.shortDesc} Free ${tool.name} for India.`;
  const url = `https://salary-tools.com/tools/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" },
  };
}
