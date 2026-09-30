import { OrdersClient } from "@/components/admin/orders/OrdersClient";
import { getOrdersAction } from "@/actions/orders";

const OrdersPage = async () => {
  const res = await getOrdersAction({ page: 1, limit: 15 });

  return <OrdersClient initialData={res.success ? res.data : null} />;
};

export default OrdersPage;
