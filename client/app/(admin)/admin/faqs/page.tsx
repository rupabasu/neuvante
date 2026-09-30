import { FaqsClient } from "@/components/admin/faqs/FaqsClient";
import { getAdminFaqsAction } from "@/actions/faqs";
import type { FaqItem } from "@/components/admin/faqs/FaqModal";

const FaqsPage = async () => {
  const res = await getAdminFaqsAction();
  const initialFaqs: FaqItem[] =
    res.success && res.data
      ? res.data.map((f) => ({
          id: f.id,
          title: f.question,
          description: f.answer,
        }))
      : [];

  return <FaqsClient initialFaqs={initialFaqs} />;
};

export default FaqsPage;
