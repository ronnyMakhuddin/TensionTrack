import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { ReportActions } from "@/components/report-actions";
import { ReportView, getReport } from "@/components/report-view";
import { getUserById } from "@/lib/admin";

export const metadata = { title: "Laporan" };

export default async function LaporanPage() {
  const user = await requireUser();
  const [report, nurse] = await Promise.all([getReport(user), user.nurse_id ? getUserById(user.nurse_id) : null]);
  const nursePhone = nurse?.phone || user.nurse_phone || "";
  return (
    <>
      <PageHeader className="no-print" title="Laporan kesehatan" description="Ringkasan 30 hari untuk dibawa ke dokter atau dikirim ke Ners Counselor."
        actions={<ReportActions summary={report.summary} nursePhone={nursePhone} />} />
      <ReportView user={user} report={report} />
    </>
  );
}
