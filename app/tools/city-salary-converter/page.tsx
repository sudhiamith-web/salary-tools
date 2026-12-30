import type { Metadata } from "next";
import CityConverter from "@/components/city-converter/CityConverter";

const title = "City-to-City Salary Converter India (Purchasing Power)";
const description =
  "Find the pay you need in Mumbai, Pune, Hyderabad, Delhi NCR and other cities to keep the same savings, after rent, tax and Professional Tax.";
const url = "https://salary-tools.com/tools/city-salary-converter";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "City-to-City Salary Converter",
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
      <CityConverter />
    </>
  );
}
