import React, { useState, useRef } from 'react';
import { Sparkles, UploadCloud, FileText, Send, AlertCircle, Copy, Check, Wand2, Zap } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { chatWithAIApi } from '../api';

interface AIAssistantWizardProps {
  classId: string;
}

export const AIAssistantWizard: React.FC<AIAssistantWizardProps> = ({ classId }) => {
  // --- States ---
  const [activeTab, setActiveTab] = useState<'text' | 'pdf'>('text');
  const [textInput, setTextInput] = useState('');
  const [fileInput, setFileInput] = useState<File | null>(null);
  const [instruction, setInstruction] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [aiResult, setAiResult] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Handlers ---
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        toast.error('Chỉ hỗ trợ định dạng PDF thôi pháp sư ơi!');
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        toast.error('File này "năng lượng" quá lớn (>20MB), AI không "nuốt" nổi!');
        return;
      }
      setFileInput(file);
      setError(null);
    }
  };

  const handleMagicSpark = async () => {
    // Validation
    if (activeTab === 'text' && !textInput.trim()) {
      toast.error('Hãy ban cho AI một ít nội dung văn bản!');
      return;
    }
    if (activeTab === 'pdf' && !fileInput) {
      toast.error('Vui lòng triệu hồi một file PDF!');
      return;
    }

    setIsLoading(true);
    setError(null);
    setAiResult(''); // Clear previous result

    try {
      const formData = new FormData();
      
      if (activeTab === 'text') {
        formData.append('message', textInput);
      } else {
        // Tab PDF: Gửi instruction kèm file
        formData.append('message', instruction || 'Hãy tóm tắt và bóc tách các ý chính trong tài liệu PDF này.');
        formData.append('file', fileInput!);
      }

      // Thêm classId để AI có context (tùy backend)
      formData.append('classId', classId);

      const res: any = await chatWithAIApi(formData);
      
      const reply = res?.data?.reply || res?.reply;
      if (reply) {
        setAiResult(reply);
        toast.success('AI đã thi triển phép thuật thành công!');
      } else {
        throw new Error('AI không trả về lời giải nào...');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Phép thuật bị gián đoạn. Vui lòng thử lại sau!';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(aiResult);
    setCopied(true);
    toast.success('Đã sao chép "Thần chú" vào bộ nhớ tạm!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* 1. Header with Glassmorphism */}
      <div className="relative group overflow-hidden bg-gradient-to-r from-indigo-900 via-purple-900 to-indigo-900 p-10 rounded-3xl text-white shadow-2xl">
        <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:opacity-40 transition-opacity">
           <Wand2 size={120} className="stroke-[1px]" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-4xl font-black tracking-tight flex items-center gap-3">
              Pháp Sư AI <Sparkles className="text-yellow-400 animate-pulse" />
            </h2>
            <p className="text-indigo-200 text-lg font-medium max-w-lg leading-relaxed">
              Triệu hồi sức mạnh của AI để nghiền nát dữ liệu, tạo bộ đề, hoặc trả lời bất kỳ thắc mắc nào của pháp sư.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Main Interaction Area */}
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden transform transition-all">
        {/* Tabs */}
        <div className="flex p-2 bg-gray-100/50">
          <button
            onClick={() => setActiveTab('text')}
            className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-bold transition-all ${
              activeTab === 'text' 
                ? 'bg-white text-indigo-600 shadow-md scale-100' 
                : 'text-gray-500 hover:text-gray-700 scale-95 opacity-70'
            }`}
          >
            <Zap size={18} /> Dán Văn Bản (Nhanh)
          </button>
          <button
            onClick={() => setActiveTab('pdf')}
            className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-bold transition-all ${
              activeTab === 'pdf' 
                ? 'bg-white text-purple-600 shadow-md scale-100' 
                : 'text-gray-500 hover:text-gray-700 scale-95 opacity-70'
            }`}
          >
            <FileText size={18} /> Quét PDF Nâng Cao
          </button>
        </div>

        <div className="p-8 space-y-6">
          {/* Tab 1: Text */}
          {activeTab === 'text' && (
            <div className="space-y-4 animate-in fade-in duration-500">
              <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest pl-1">Nguyên liệu văn bản</label>
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Hãy nhập hoặc dán nội dung bài học, tóm tắt, hoặc yêu cầu cụ thể vào đây... AI sẽ dựa vào đây để thi triển phép thuật!"
                className="w-full h-64 p-5 bg-indigo-50/30 border-2 border-transparent border-dashed focus:border-indigo-400 focus:bg-white rounded-2xl outline-none transition-all text-gray-800 leading-relaxed font-medium placeholder:text-gray-400"
              />
            </div>
          )}

          {/* Tab 2: PDF */}
          {activeTab === 'pdf' && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div 
                className={`group w-full h-56 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center transition-all cursor-pointer ${
                  fileInput 
                    ? 'border-purple-500 bg-purple-50/50' 
                    : 'border-gray-200 bg-gray-50/80 hover:border-purple-400 hover:bg-purple-50/30'
                }`}
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  hidden 
                  accept=".pdf" 
                  onChange={handleFileChange} 
                />
                {fileInput ? (
                  <div className="flex flex-col items-center animate-bounce">
                    <FileText size={48} className="text-purple-600 mb-2" />
                    <p className="font-black text-purple-900">{fileInput.name}</p>
                    <p className="text-xs text-purple-600 font-bold uppercase mt-1 tracking-tighter">{(fileInput.size / (1024 * 1024)).toFixed(2)} MB - Đã sẵn sàng</p>
                  </div>
                ) : (
                  <>
                    <div className="p-4 bg-white rounded-full shadow-sm mb-4 group-hover:scale-110 transition-transform">
                      <UploadCloud size={40} className="text-purple-500" />
                    </div>
                    <p className="font-bold text-gray-700">Kéo thả hoặc Triệu hồi file PDF</p>
                    <p className="text-xs text-gray-400 mt-2 font-medium">Hỗ trợ tối đa 20MB cho mỗi tệp tin</p>
                  </>
                )}
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest pl-1">Câu lệnh phụ trợ (Optional)</label>
                <input 
                  type="text"
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  placeholder="VD: Hãy tạo 5 câu trắc nghiệm từ PDF này, kèm theo giải thích chi tiết."
                  className="w-full px-5 py-4 bg-gray-50 border-2 border-transparent focus:border-purple-400 focus:bg-white rounded-2xl outline-none transition-all font-medium text-gray-800"
                />
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm font-medium animate-shake">
              <AlertCircle size={20} />
              {error}
            </div>
          )}

          {/* Action Button */}
          <div className="pt-4">
            <button
              onClick={handleMagicSpark}
              disabled={isLoading || (activeTab === 'text' && !textInput.trim()) || (activeTab === 'pdf' && !fileInput)}
              className={`w-full group relative overflow-hidden flex items-center justify-center gap-3 py-5 rounded-2xl text-xl font-bold text-white transition-all shadow-xl hover:shadow-indigo-200 ${
                isLoading 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 hover:scale-[1.01] active:scale-[0.98]'
              }`}
            >
              <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out" />
              {isLoading ? (
                <>
                  <div className="w-6 h-6 border-4 border-white/50 border-t-white rounded-full animate-spin"></div>
                  <span className="italic">Đang làm phép... 🪄</span>
                </>
              ) : (
                <>
                  <Send size={24} className="group-hover:rotate-12 transition-transform" />
                  <span>Nghiền Dữ Liệu - Gọi Hồn AI</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Result Section (Markdown Card) */}
      {(aiResult || isLoading) && (
        <div className="bg-white rounded-3xl shadow-2xl border border-indigo-50 overflow-hidden animate-in zoom-in-95 duration-500">
          <div className="px-8 py-5 border-b border-gray-100 flex items-center justify-between bg-indigo-50/30">
            <div className="flex items-center gap-2">
               <Sparkles className="text-yellow-500" size={20} />
               <h3 className="font-black text-indigo-900 uppercase tracking-tighter text-lg">Phản hồi từ Linh Hồn AI</h3>
            </div>
            
            {aiResult && (
              <button 
                onClick={handleCopy}
                className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl text-xs font-bold text-gray-500 hover:text-indigo-600 border border-gray-100 shadow-sm transition-all"
              >
                {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                {copied ? 'Đã lưu' : 'Sao chép'}
              </button>
            )}
          </div>
          
          <div className="p-8 md:p-10 min-h-[200px]">
             {isLoading && !aiResult ? (
               <div className="space-y-4">
                  <div className="h-4 bg-gray-100 rounded w-3/4 animate-pulse"></div>
                  <div className="h-4 bg-gray-100 rounded w-full animate-pulse delay-75"></div>
                  <div className="h-4 bg-gray-100 rounded w-5/6 animate-pulse delay-150"></div>
                  <div className="h-4 bg-gray-100 rounded w-1/2 animate-pulse delay-200"></div>
               </div>
             ) : (
                <div className="prose prose-indigo max-w-none prose-sm md:prose-base text-gray-800 leading-relaxed font-medium markdown-content">
                  <ReactMarkdown>{aiResult}</ReactMarkdown>
                </div>
             )}
          </div>
        </div>
      )}

      {/* Styles for Markdown and Shakes */}
      <style>{`
        .markdown-content ul { list-style-type: disc; padding-left: 1.5rem; margin-bottom: 1rem; }
        .markdown-content ol { list-style-type: decimal; padding-left: 1.5rem; margin-bottom: 1rem; }
        .markdown-content p { margin-bottom: 1rem; }
        .markdown-content h1, .markdown-content h2, .markdown-content h3 { font-weight: 800; margin-top: 1.5rem; margin-bottom: 1rem; color: #312e81; }
        .markdown-content code { background: #f3f4f6; padding: 0.2rem 0.4rem; border-radius: 0.4rem; font-family: monospace; }
        .markdown-content pre { background: #1e293b; color: #f8fafc; padding: 1.5rem; border-radius: 1rem; overflow-x: auto; margin: 1rem 0; }
        
        @keyframes shake {
          0% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          50% { transform: translateX(5px); }
          75% { transform: translateX(-5px); }
          100% { transform: translateX(0); }
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }

        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e0e7ff; border-radius: 10px; }
      `}</style>
    </div>
  );
};
