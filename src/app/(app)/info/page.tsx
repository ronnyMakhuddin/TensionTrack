import { PageHeader } from "@/components/page-header";
import { InfoHub } from "@/components/info/info-hub";

export const metadata = { title: "Info Sehat" };

export default async function InfoPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return (
    <>
      <PageHeader title="Info sehat" description="Edukasi, resep rendah garam, latihan, dan relaksasi untuk tensi yang lebih terkendali." />
      <InfoHub initialTab={tab} />
    </>
  );
}
