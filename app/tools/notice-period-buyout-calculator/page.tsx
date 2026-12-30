import type { Metadata } from "next";
import NoticeBuyout from "@/components/notice-buyout/NoticeBuyout";

const title = "Notice Period Buyout Calculator (India, FY 2026-27)";
const description =
  "Calculate notice period recovery on Basic or gross salary, the leave offset, and the grossed-up reimbursement to ask your new employer for.";
const url = "https://salary-tools.com/tools/notice-period-buyout-calculator";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Notice Period Buyout Calculator",
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  description,
  url,
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <NoticeBuyout />
    </>
  );
}
