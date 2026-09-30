import { ReviewsClient } from "@/components/admin/reviews/ReviewsClient";
import { getAdminReviewsAction } from "@/actions/reviews";

const ReviewsPage = async () => {
  const res = await getAdminReviewsAction({ page: 1, limit: 15 });

  return <ReviewsClient initialData={res.success ? res.data : null} />;
};

export default ReviewsPage;
