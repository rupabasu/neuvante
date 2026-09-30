import { CouponsClient } from "@/components/admin/coupons/CouponsClient";
import { getCouponsAction } from "@/actions/coupons";

const CouponsPage = async () => {
  const res = await getCouponsAction();

  return <CouponsClient initialCoupons={res.success ? res.data : null} />;
};

export default CouponsPage;

