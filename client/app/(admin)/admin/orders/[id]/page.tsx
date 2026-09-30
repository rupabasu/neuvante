import { OrderDetailClient } from "@/components/admin/orders/OrderDetailClient";
import { getOrderAction } from "@/actions/orders";

interface OrderDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = await params;
  const res = await getOrderAction(id);

  return (
    <OrderDetailClient orderId={id} initialOrder={res.success ? res.data : null} />
  );
}
