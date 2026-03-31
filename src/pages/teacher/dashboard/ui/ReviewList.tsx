import React, { useEffect, useState } from 'react';
import { fetchTeacherReviewsApi, type Review } from '@features/teacher/dashboard/api';

export function ReviewList() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReviews = async () => {
      try {
        setLoading(true);
        const res = await fetchTeacherReviewsApi();
        // Base structure: { status: 'success', data: [...] }
        const data = (res as any)?.data?.data || [];
        setReviews(data);
      } catch (error) {
        console.error('Lỗi khi fetch reviews:', error);
      } finally {
        setLoading(false);
      }
    };
    loadReviews();
  }, []);

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getAvatarUrl = (url?: string | null) => {
    if (!url) return 'https://ui-avatars.com/api/?name=User&background=random';
    if (url.startsWith('/uploads')) return `http://localhost:3000${url}`;
    return url;
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4 w-full">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-3 p-5 bg-white rounded-xl shadow-sm border border-gray-100 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
              <div className="flex flex-col gap-2 flex-1">
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/3"></div>
              </div>
            </div>
            <div className="h-16 bg-gray-100 rounded-lg w-full mt-2"></div>
          </div>
        ))}
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="w-full flex flex-col items-center justify-center p-12 bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="text-5xl mb-4">💬</div>
        <h3 className="text-xl font-medium text-gray-800">Hiện chưa có đánh giá nào từ học viên</h3>
        <p className="text-sm text-gray-500 mt-2">Khi học viên hoàn thành khóa học và đánh giá, phản hồi của họ sẽ xuất hiện tại đây.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 w-full">
      {reviews.map((review) => {
        const studentName = review.student?.profile?.fullName || review.student?.email || 'Học viên ẩn danh';
        const avatar = getAvatarUrl(review.student?.profile?.avatar);
        
        return (
          <div key={review.id} className="flex flex-col gap-3 p-5 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            {/* Header: User Info & Date */}
            <div className="flex justify-between items-start gap-4">
              <div className="flex items-center gap-3">
                <img src={avatar} alt={studentName} className="w-11 h-11 rounded-full object-cover border border-gray-200 bg-gray-50" />
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-900 leading-tight">{studentName}</span>
                  <div className="flex items-center gap-1.5 text-xs text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full w-fit mt-1.5 font-medium border border-purple-100">
                    📚 Đánh giá cho lớp: <span className="font-semibold">{review.class?.title || 'Lớp học không xác định'}</span>
                  </div>
                </div>
              </div>
              <span className="text-sm font-medium text-gray-400 whitespace-nowrap bg-gray-50 px-3 py-1 rounded-full border border-gray-100">
                {formatDate(review.createdAt)}
              </span>
            </div>

            {/* Rating Stars & Comment Body */}
            <div className="pl-[56px] mt-1 -mb-1">
              <div className="flex gap-1 text-yellow-400 text-[15px] mb-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className={i < review.rating ? 'opacity-100' : 'opacity-20 grayscale'}>
                    ⭐️
                  </span>
                ))}
              </div>
              
              <div className="text-gray-700 text-[15px] leading-relaxed bg-gray-50/80 p-4 rounded-lg border border-gray-100 relative">
                <div className="absolute top-3 left-3 text-2xl text-gray-300 font-serif leading-none opacity-50">"</div>
                <p className="indent-6 font-medium text-gray-600">{review.comment}</p>
                <div className="absolute bottom-1 right-3 text-2xl text-gray-300 font-serif leading-none opacity-50 rotate-180">"</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
