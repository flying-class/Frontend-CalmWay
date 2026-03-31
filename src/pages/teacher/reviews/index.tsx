import { ReviewList } from '../dashboard/ui/ReviewList';

export function TeacherReviewsPage() {
  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Quản lý đánh giá</h1>
        <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-semibold">
          Tổng quan
        </span>
      </div>
      <p className="text-gray-600 mb-8">
        Xem tất cả phản hồi và đánh giá từ học viên cho các lớp học của bạn. 
        Những đánh giá này giúp bạn hiểu rõ hơn trải nghiệm của học viên và cải thiện chất lượng giảng dạy.
      </p>

      {/* Tái sử dụng component ReviewList */}
      <ReviewList />
    </div>
  );
}
