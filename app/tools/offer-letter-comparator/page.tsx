import type { Metadata } from "next";
import OfferComparator from "@/components/offer-comparator/OfferComparator";

const title = "Offer Letter Comparator & Real Take-Home Decoder (FY 2026-27)";
const description =
  "Compare two Indian job offers side by side: monthly in-hand salary, 3-year net cash after FY 2026-27 income tax, PF, Professional Tax, joining bonus and ESOPs.";
const url = "https://salary-tools.com/tools/offer-letter-comparator";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Offer Letter Comparator & Real Take-Home Decoder",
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
      <OfferComparator />
    </>
  );
}
