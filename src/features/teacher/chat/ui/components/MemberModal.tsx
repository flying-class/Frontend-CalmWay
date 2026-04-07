import { motion, AnimatePresence } from 'framer-motion';
import { X, User, GraduationCap, Trash2 } from 'lucide-react';

interface Participant {
  id: string;
  fullName: string;
  avatar?: string;
  role: string;
}

interface MemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  participants: Participant[];
  onRemoveMember: (studentId: string, fullName: string) => void;
  onViewProfile: (studentId: string) => void;
}

export function MemberModal({ isOpen, onClose, participants, onRemoveMember, onViewProfile }: MemberModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          
          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-white/20 overflow-hidden"
          >
            {/* Header */}
            <div className="p-8 border-b border-gray-50 flex flex-col items-center justify-center bg-gradient-to-b from-indigo-50/50 to-white relative">
              <h3 className="text-2xl font-black text-gray-900 leading-tight text-center">Thành Viên Nhóm</h3>
              <p className="text-[11px] text-indigo-600 font-bold uppercase tracking-widest mt-2 px-4 py-1.5 bg-white rounded-full shadow-sm border border-indigo-100/50">
                Thành viên: {participants.length} người
              </p>
              
              {/* Nút đóng */}
              <button 
                onClick={onClose}
                className="absolute right-6 top-6 p-2 rounded-2xl hover:bg-white hover:shadow-lg transition-all text-gray-400 hover:text-gray-600 border border-transparent hover:border-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            {/* List Body */}
            <div className="max-h-[450px] overflow-y-auto p-4 space-y-2 thin-scrollbar bg-white">
              {participants.map((participant) => (
                <div 
                  key={participant.id}
                  className="flex items-center gap-4 p-3.5 rounded-2xl hover:bg-indigo-50/40 transition-all group border border-transparent hover:border-indigo-50"
                >
                  <div className="relative">
                    <div className="w-12 h-12 rounded-xl border-2 border-white shadow-md overflow-hidden flex-shrink-0 bg-white group-hover:scale-105 transition-transform">
                      {participant.avatar ? (
                        <img 
                          src={participant.avatar} 
                          alt={participant.fullName} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center text-indigo-600 text-lg font-black uppercase">
                          {participant.fullName.charAt(0)}
                        </div>
                      )}
                    </div>
                    {/* Active Status Badge */}
                    <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full shadow-sm"></div>
                  </div>

                  <div className="flex-1">
                    <h4 className="text-[15px] font-extrabold text-gray-900 leading-none group-hover:text-indigo-600 transition-colors">
                      {participant.fullName}
                    </h4>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      {participant.role.toLowerCase() === 'giáo viên' ? (
                        <GraduationCap size={14} className="text-indigo-500" />
                      ) : (
                        <User size={14} className="text-emerald-500" />
                      )}
                      <span className={`text-[10px] font-black uppercase tracking-widest ${
                        participant.role.toLowerCase() === 'giáo viên' ? 'text-indigo-500' : 'text-emerald-500'
                      }`}>
                        {participant.role}
                      </span>
                    </div>
                  </div>

                  {participant.role.toLowerCase() !== 'giáo viên' && (
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => onViewProfile(participant.id)}
                        className="px-4 py-2 text-[10px] font-black uppercase tracking-[0.05em] text-gray-400 hover:text-white hover:bg-indigo-600 rounded-xl transition-all shadow-sm hover:shadow-indigo-200"
                      >
                        Hồ sơ
                      </button>
                      
                      <button 
                        onClick={() => onRemoveMember(participant.id, participant.fullName)}
                        className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                        title="Xóa học sinh khỏi lớp"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="p-6 bg-gray-50/50 border-t border-gray-50 flex justify-center">
               <button 
                onClick={onClose}
                className="w-full py-4 bg-white border border-gray-200 text-gray-800 rounded-2xl text-[11px] font-black uppercase tracking-[0.1em] hover:border-indigo-600 hover:text-indigo-600 hover:shadow-xl hover:shadow-indigo-100 transition-all active:scale-[0.98]"
               >
                 Đóng lại
               </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
