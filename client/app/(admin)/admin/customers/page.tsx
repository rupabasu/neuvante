import { CustomerClient } from "@/components/admin/customer/CustomerClient";
import { getCustomersAction } from "@/actions/customers";

const CustomerPage = async () => {
  const res = await getCustomersAction();

  return <CustomerClient initialData={res.success ? res.data : null} />;
};

export default CustomerPage;
