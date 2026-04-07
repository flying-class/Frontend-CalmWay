import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { Send, User, Trash2 } from 'lucide-react';
import { axiosClient } from '@shared/api/axiosClient';
import toast from 'react-hot-toast';
import { ParticipantAvatarGroup } from './components/ParticipantAvatarGroup';
import { MemberModal } from './components/MemberModal';
import { getClassMembersApi, removeClassMemberApi } from '@features/teacher/members/api';
import { StudentDetailModal } from '@features/teacher/students/ui/StudentDetailModal';

interface Message {
  id: string;
  content: string;
  createdAt: string;
  senderId: string;
  sender: {
    id: string;
    email: string;
    profile: {
      fullName: string;
      avatar: string;
    };
  };
}

interface ChatTabProps {
  classId: string;
}

export function ChatTab({ classId }: ChatTabProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  
  // State lưu trữ user thực tế từ Backend (UUID)
  const [realUser, setRealUser] = useState<{ id: string; fullName: string; avatar: string } | null>(null);
  
  // State cho Modal thành viên
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [participants, setParticipants] = useState<any[]>([]);

  // State cho Chi tiết học sinh
  const [isStudentDetailOpen, setIsStudentDetailOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // 1. Fetch Profile thực tế để lấy UUID chính xác (Tránh lỗi FK Prisma)
  useEffect(() => {
    const fetchRealProfile = async () => {
      try {
        const res: any = await axiosClient.get('/teachers/me/profile');
        const data = res?.data || res;
        const profile = data?.profile || data;
        
        if (profile && profile.userId) {
          setRealUser({
            id: profile.userId,
            fullName: profile.fullName || 'Giáo viên',
            avatar: profile.avatar || ''
          });
          
          setParticipants(prev => {
            const otherMembers = prev.filter(p => p.role !== 'Giáo viên');
            return [
              { 
                id: profile.userId, 
                fullName: profile.fullName || 'Giáo viên', 
                avatar: profile.avatar || '',
                role: 'Giáo viên'
              },
              ...otherMembers
            ];
          });
        }
      } catch (error) {
        console.error('❌ Lỗi khi lấy profile thực tế:', error);
      }
    };

    fetchRealProfile();
  }, []);

  // 1.5 Fetch danh sách học sinh thực tế của lớp
  const fetchMembers = async () => {
    if (!classId) return;
    try {
      const res: any = await getClassMembersApi(classId);
      const memberList = res?.data || res;
      
      if (Array.isArray(memberList)) {
        const students = memberList.map((m: any) => ({
          id: m.studentId,
          fullName: m.student?.fullName || 'Học sinh',
          avatar: m.student?.avatar || '',
          role: 'Học sinh'
        }));
        
        setParticipants(prev => {
          const teacher = prev.find(p => p.role === 'Giáo viên');
          return teacher ? [teacher, ...students] : students;
        });
      }
    } catch (error) {
      console.error('❌ Lỗi khi lấy danh sách thành viên:', error);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [classId]);

  // Handler Xóa thành viên
  const handleRemoveMember = async (studentId: string, fullName: string) => {
    if (!classId) return;
    
    if (window.confirm(`Bạn có chắc chắn muốn xóa học sinh "${fullName}" khỏi lớp học này?`)) {
      try {
        await removeClassMemberApi(classId, studentId);
        toast.success(`Đã xóa ${fullName} khỏi lớp.`);
        // Refresh lại danh sách
        fetchMembers();
      } catch (error) {
        console.error('Lỗi khi xóa thành viên:', error);
        toast.error('Không thể xóa học sinh. Vui lòng thử lại.');
      }
    }
  };

  // Handler Xem hồ sơ
  const handleViewProfile = (studentId: string) => {
    setSelectedStudentId(studentId);
    setIsStudentDetailOpen(true);
  };

  // 2. Lấy lịch sử tin nhắn qua REST API
  useEffect(() => {
    const fetchChatHistory = async () => {
      try {
        setLoading(true);
        const res: any = await axiosClient.get(`/classes/${classId}/chat-history`);
        setMessages(res || []);
      } catch (error) {
        console.error('Lỗi khi tải lịch sử chat:', error);
        toast.error('Không thể tải lịch sử tin nhắn');
      } finally {
        setLoading(false);
      }
    };

    if (classId) {
      fetchChatHistory();
    }
  }, [classId]);

  // 3. Kết nối Socket.io và xử lý các sự kiện Realtime
  useEffect(() => {
    // Chỉ kết nối khi đã có thông tin user ID thực tế
    if (!classId || !realUser?.id) return;

    const socket = io('http://localhost:3000', {
      transports: ['websocket'],
    });
    socketRef.current = socket;

    // Khi kết nối thành công, báo danh vào phòng lớp học bằng UUID chính xác
    socket.on('connect', () => {
      console.log('🚀 Socket connected:', socket.id);
      socket.emit('joinClassRoom', { classId, userId: realUser.id });
    });

    // Lắng nghe tin nhắn mới
    const handleNewMessage = (newMessage: Message) => {
      setMessages((prev) => [...prev, newMessage]);
    };
    socket.on('newMessage', handleNewMessage);

    // Lắng nghe sự kiện thu hồi/xóa tin nhắn
    const handleMessageDeleted = (deletedMessageId: string) => {
      setMessages((prev) => prev.filter((msg) => msg.id !== deletedMessageId));
    };
    socket.on('messageDeleted', handleMessageDeleted);

    // Lắng nghe lỗi từ server
    const handleSocketError = (errorMessage: string) => {
      toast.error(errorMessage);
    };
    socket.on('error', handleSocketError);

    // Cleanup: Ngắt kết nối và gỡ bỏ các listener
    return () => {
      socket.off('newMessage', handleNewMessage);
      socket.off('messageDeleted', handleMessageDeleted);
      socket.off('error', handleSocketError);
      socket.disconnect();
    };
  }, [classId, realUser?.id]);

  // 4. Tự động cuộn xuống tin nhắn mới nhất
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  // 5. Gửi tin nhắn dùng senderId là UUID thực
  const handleSendMessage = () => {
    if (!inputValue.trim() || !socketRef.current || !realUser?.id) {
      if (!realUser?.id) toast.error('Lỗi xác thực người dùng. Hãy thử tải lại trang.');
      return;
    }

    const payload = {
      classId,
      senderId: realUser.id, // Đã sửa: Gửi đúng UUID lấy từ API Profile
      content: inputValue.trim(),
    };

    socketRef.current.emit('sendMessage', payload);
    setInputValue('');
  };

  // 6. Xóa/Thu hồi tin nhắn dùng userId là UUID thực
  const handleDeleteMessage = (messageId: string) => {
    if (!socketRef.current || !realUser?.id) return;

    if (window.confirm('Bạn có chắc chắn muốn thu hồi tin nhắn này?')) {
      socketRef.current.emit('deleteMessage', { 
        classId, 
        messageId, 
        userId: realUser.id // Đã sửa: Gửi đúng UUID
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (loading || !realUser) {
    return (
      <div className="flex flex-col items-center justify-center p-20 bg-white rounded-3xl border border-gray-100 shadow-sm h-[600px]">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-indigo-600"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[10px] font-bold text-indigo-600 uppercase">Chat</span>
          </div>
        </div>
        <p className="mt-6 text-gray-500 font-bold tracking-tight animate-pulse">
          {!realUser ? 'Đang xác thực danh tính...' : 'Đang tải hội thoại...'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-white rounded-3xl border border-gray-200 shadow-2xl overflow-hidden max-w-5xl mx-auto h-[750px]">
      {/* Header */}
      <div className="p-5 border-b border-gray-100 bg-indigo-50/40 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-100 rotate-3 transition-transform hover:rotate-0">
            <User size={24} />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-gray-900 leading-tight">Phòng Thảo Luận</h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <p className="text-[11px] text-emerald-600 font-black uppercase tracking-widest leading-none">Socket Active</p>
            </div>
          </div>
        </div>
        <ParticipantAvatarGroup 
          participants={participants} 
          onClick={() => setIsMemberModalOpen(true)} 
        />
      </div>

      {/* Danh sách tin nhắn */}
      <div 
        ref={scrollRef}
        className="flex-1 p-6 overflow-y-auto space-y-6 bg-gray-50/50 scroll-smooth"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full opacity-60">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4 border-2 border-dashed border-gray-300">
              <User size={40} className="text-gray-300" />
            </div>
            <p className="text-gray-400 font-bold uppercase tracking-tighter">Bắt đầu cuộc trò chuyện ngay</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === realUser.id;
            
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} items-end gap-3 group`}>
                {!isMe && (
                  <button 
                    onClick={() => handleViewProfile(msg.senderId)}
                    className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 border-2 border-white shadow-sm mb-1 bg-white hover:scale-110 hover:shadow-md transition-all active:scale-95 cursor-pointer outline-none"
                    title={`Xem hồ sơ ${msg.sender?.profile?.fullName || 'học sinh'}`}
                  >
                    {msg.sender?.profile?.avatar ? (
                      <img src={msg.sender.profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-sm font-bold">
                        {msg.sender?.profile?.fullName?.charAt(0) || 'U'}
                      </div>
                    )}
                  </button>
                )}
                
                <div className={`flex flex-col max-w-[75%] ${isMe ? 'items-end' : 'items-start'}`}>
                  {!isMe && (
                    <span 
                      onClick={() => handleViewProfile(msg.senderId)}
                      className="text-[11px] font-black text-gray-400 mb-1 ml-1 uppercase tracking-tight cursor-pointer hover:text-indigo-600 transition-colors"
                    >
                      {msg.sender?.profile?.fullName || 'Ẩn danh'}
                    </span>
                  )}
                  
                  <div className="flex items-center gap-2">
                    {isMe && (
                      <button
                        onClick={() => handleDeleteMessage(msg.id)}
                        className="opacity-0 group-hover:opacity-100 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all duration-200"
                        title="Thu hồi tin nhắn"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}

                    <div className={`relative py-3 px-5 rounded-2xl shadow-sm border transition-all duration-200 ${
                      isMe 
                      ? 'bg-indigo-600 border-indigo-700 text-white rounded-br-none shadow-indigo-100' 
                      : 'bg-white border-gray-200 text-gray-800 rounded-bl-none shadow-gray-100'
                    }`}>
                      <p className="text-[14.5px] leading-relaxed whitespace-pre-wrap font-medium">{msg.content}</p>
                    </div>
                  </div>

                  <span className="text-[10px] text-gray-400 mt-1.5 font-bold tabular-nums">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Thanh nhập liệu */}
      <div className="p-5 bg-white border-t border-gray-100">
        <div className="flex items-end gap-3 bg-gray-50 p-3 rounded-2xl border-2 border-transparent focus-within:border-indigo-100 focus-within:bg-white transition-all shadow-inner">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Viết tin nhắn của bạn..."
            className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-1.5 px-2 text-sm text-gray-800 font-medium max-h-40 min-h-[44px]"
            rows={1}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim()}
            className={`p-3.5 rounded-xl transition-all shadow-lg active:scale-95 ${
              inputValue.trim() 
              ? 'bg-indigo-600 text-white shadow-indigo-200 hover:bg-indigo-700' 
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            <Send size={20} />
          </button>
        </div>
        <p className="text-[10px] text-gray-400 mt-2 text-center font-bold uppercase tracking-widest opacity-50">
          Nhấn Enter để gửi tin • Shift + Enter để xuống dòng
        </p>
      </div>

      {/* Modal danh sách thành viên */}
      <MemberModal 
        isOpen={isMemberModalOpen} 
        onClose={() => setIsMemberModalOpen(false)} 
        participants={participants}
        onRemoveMember={handleRemoveMember}
        onViewProfile={handleViewProfile}
      />

      {/* Modal chi tiết học sinh */}
      <StudentDetailModal
        isOpen={isStudentDetailOpen}
        onClose={() => setIsStudentDetailOpen(false)}
        studentId={selectedStudentId}
      />
    </div>
  );
}
