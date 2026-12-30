import type { Metadata } from "next";
import EquityPlanner from "@/components/equity-planner/EquityPlanner";

const title = "ESOP & RSU Vesting Cashflow Planner (FY 2026-27)";
const description =
  "Four-year plan for start-up ESOPs and foreign RSUs: cash needed before sale, perquisite tax, capital gains tax and net cashflow.";
const url = "https://salary-tools.com/tools/esop-rsu-vesting-planner";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "ESOP & RSU Tax and Vesting Cashflow Planner",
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
      <EquityPlanner />
    </>
  );
}
