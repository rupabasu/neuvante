import { FinanceClient } from "@/components/admin/finance/FinanceClient";
import {
  getCashFlowAction,
  getPartnerContributionsAction,
  getProfitSplitAction,
  getLoansAction,
  getLoanRepaymentsAction,
} from "@/actions/finance";

export const metadata = {
  title: "Finance & Capital | Admin Dashboard",
  description: "Treasury management, partner equity contributions, dynamic profit splits, and loan tracking",
};

export default async function FinancePage() {
  const [cfRes, capRes, psRes, loanRes, repRes] = await Promise.all([
    getCashFlowAction("all"),
    getPartnerContributionsAction(),
    getProfitSplitAction("all"),
    getLoansAction(),
    getLoanRepaymentsAction(),
  ]);

  return (
    <FinanceClient
      initialData={{
        cashFlow: cfRes.success ? cfRes.data : null,
        contributions:
          capRes.success && capRes.data ? capRes.data.contributions : [],
        totalCapital: capRes.success && capRes.data ? capRes.data.totalCapital : 0,
        profitSplit: psRes.success ? psRes.data : null,
        loans: loanRes.success && loanRes.data ? loanRes.data.loans : [],
        totalOutstanding:
          loanRes.success && loanRes.data ? loanRes.data.totalOutstanding : 0,
        repayments: repRes.success && repRes.data ? repRes.data.repayments : [],
      }}
    />
  );
}
