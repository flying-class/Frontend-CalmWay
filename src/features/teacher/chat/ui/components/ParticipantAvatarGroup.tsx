import { motion } from 'framer-motion';

interface Participant {
  id: string;
  fullName: string;
  avatar?: string;
  role: string;
}

interface ParticipantAvatarGroupProps {
  participants: Participant[];
  onClick: () => void;
  maxDisplay?: number;
}

export function ParticipantAvatarGroup({ participants, onClick, maxDisplay = 3 }: ParticipantAvatarGroupProps) {
  const displayParticipants = participants.slice(0, maxDisplay);
  const remainingCount = participants.length > maxDisplay ? participants.length - maxDisplay : 0;

  return (
    <div className="relative group/avatar-container">
      {/* Tooltip */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-gray-900 text-white text-[11px] font-bold rounded-lg opacity-0 group-hover/avatar-container:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-xl z-50">
        Nhấn để xem thành viên
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-gray-900"></div>
      </div>

      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        className="flex items-center -space-x-3 cursor-pointer outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 rounded-full p-1"
      >
        {displayParticipants.map((participant, index) => (
          <motion.div
            key={participant.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="relative"
            style={{ zIndex: displayParticipants.length - index }}
          >
            <div className="w-9 h-9 rounded-full border-2 border-white bg-white shadow-sm overflow-hidden flex items-center justify-center transition-transform hover:-translate-y-1">
              {participant.avatar ? (
                <img 
                  src={participant.avatar} 
                  alt={participant.fullName} 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                  {participant.fullName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {remainingCount > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="z-0"
          >
            <div className="w-9 h-9 rounded-full border-2 border-white bg-indigo-100 flex items-center justify-center text-[11px] font-black text-indigo-700 shadow-sm transition-transform hover:-translate-y-1">
              +{remainingCount}
            </div>
          </motion.div>
        )}
      </motion.button>
    </div>
  );
}
