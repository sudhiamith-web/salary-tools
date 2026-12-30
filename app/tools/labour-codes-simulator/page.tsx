import type { Metadata } from "next";
import LabourSimulator from "@/components/labour-simulator/LabourSimulator";

const title = "Indian Labour Codes Transition Simulator (50% Wage Rule & ₹25,000 EPF Cap)";
const description =
  "See how the Labour Codes 50% wage rule and the ₹25,000 EPF ceiling change your monthly in-hand salary, PF, gratuity and multi-year gain.";
const url = "https://salary-tools.com/tools/labour-codes-simulator";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Indian Labour Codes Transition Simulator",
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
      <LabourSimulator />
    </>
  );
}
