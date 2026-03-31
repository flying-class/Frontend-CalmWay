import React, { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { Sparkles, UploadCloud, FileText, CheckCircle, Plus, Trash2, ArrowRight, Save } from 'lucide-react';
import { generateQuizFromAIApi, saveQuizToDBApi } from '../api';
import toast from 'react-hot-toast';

export interface QuizQuestion {
  question_text: string;
  type: 'multiple_choice';
  options: string[];
  correct_answer: string;
}

export interface QuizFormValues {
  title: string;
  questions: QuizQuestion[];
}

interface AIQuizGeneratorFormProps {
  classId: string;
  onSuccess?: () => void;
}

export const AIQuizGeneratorForm: React.FC<AIQuizGeneratorFormProps> = ({ classId, onSuccess }) => {
  const [phase, setPhase] = useState<'input' | 'generating' | 'editing'>('input');
  const [inputMethod, setInputMethod] = useState<'text' | 'pdf'>('text');
  
  // States for Phase 1
  const [inputText, setInputText] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  // React Hook Form for Phase 2
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<QuizFormValues>({
    defaultValues: {
      title: 'Bài Quizz Mới',
      questions: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'questions',
  });

  const handleGenerateAI = async () => {
    if (!inputText.trim() && !pdfFile) {
      toast.error('Vui lòng nhập văn bản hoặc tải file PDF lên!');
      return;
    }

    setPhase('generating');
    try {
      const formData = new FormData();
      if (pdfFile) {
        formData.append('document', pdfFile);
      } else {
        formData.append('text', inputText);
      }

      // Giả lập API AI (Trong thực tế thay bằng response từ API)
      const res: any = await generateQuizFromAIApi(formData);
      const generatedQuestions = res?.data?.questions || res?.questions;

      if (generatedQuestions && Array.isArray(generatedQuestions)) {
        setValue('questions', generatedQuestions);
        toast.success(`Đã sinh thành công ${generatedQuestions.length} câu hỏi!`);
      } else {
        // Fallback Mock Data để xem UI
        setValue('questions', [
          {
            question_text: 'Thủ đô của Việt Nam là gì?',
            type: 'multiple_choice',
            options: ['Hà Nội', 'TP Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng'],
            correct_answer: 'Hà Nội'
          },
          {
            question_text: 'React Hook Form sử dụng hook nào để thiết kế Form động?',
            type: 'multiple_choice',
            options: ['useFormState', 'useFieldArray', 'useDynamicForm', 'useEffect'],
            correct_answer: 'useFieldArray'
          }
        ]);
        toast.success('Sinh bộ câu hỏi mẫu thành công!');
      }
      setPhase('editing');
    } catch (error: any) {
      console.error('Lỗi khi gọi AI:', error);
      toast.error(error.response?.data?.message || 'Có lỗi khi AI xử lý tài liệu.');
      setPhase('input');
    }
  };

  const onSubmitFinal = async (data: QuizFormValues) => {
    try {
      await saveQuizToDBApi(classId, data);
      toast.success('Đã lưu bài Quiz vào hệ thống!');
      if (onSuccess) onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Lỗi lưu bài Quiz');
    }
  };

  if (phase === 'generating') {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100">
        <Sparkles size={48} className="text-purple-500 animate-pulse mb-6" />
        <h3 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-indigo-600 mb-2">Thần linh AI đang đọc thần chú...</h3>
        <p className="text-gray-500 max-w-md text-center">Đang nghiền nát dữ liệu. Quá trình này có thể tốn vài chục giây tùy thuộc vào độ dài của tài liệu!</p>
        
        <div className="relative mt-12 w-32 h-32 flex items-center justify-center">
           {/* Magic Glow Effect */}
           <div className="absolute inset-0 rounded-full border-t-4 border-l-4 border-purple-500 animate-spin" style={{ animationDuration: '1s' }}></div>
           <div className="absolute inset-0 rounded-full border-b-4 border-r-4 border-indigo-400 animate-spin" style={{ animationDuration: '1.5s', animationDirection: 'reverse' }}></div>
           <div className="absolute inset-2 rounded-full border-t-4 border-pink-500 animate-spin" style={{ animationDuration: '2s' }}></div>
           <Sparkles size={40} className="text-purple-600 animate-pulse absolute" />
        </div>
      </div>
    );
  }

  if (phase === 'editing') {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 xl:p-8">
        <div className="flex justify-between items-center mb-8 border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Sparkles className="text-purple-500" />
              Hiệu Đính Bộ Trắc Nghiệm
            </h2>
            <p className="text-gray-500 mt-1">AI đã quét và soạn xong. Hãy bổ sung, sửa đáp án và chốt bài thi!</p>
          </div>
          <button 
            type="button"
            onClick={() => setPhase('input')}
            className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Quay lại bước 1
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmitFinal)} className="space-y-8">
          
          <div className="bg-indigo-50/50 p-5 rounded-xl border border-indigo-100">
            <label className="block text-sm font-bold text-indigo-900 mb-2">Tiêu đề Bộ Trắc nghiệm</label>
            <input 
              {...register('title')} 
              className="w-full px-4 py-3 bg-white border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-lg font-semibold"
            />
          </div>

          <div className="space-y-6">
            {fields.map((field, index) => (
              <div key={field.id} className="relative bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:border-indigo-300 transition-colors group">
                {/* Góc phải Remove */}
                <button 
                   type="button" 
                   onClick={() => remove(index)}
                   className="absolute -top-3 -right-3 w-8 h-8 flex items-center justify-center bg-white border border-gray-200 rounded-full text-gray-400 hover:text-red-500 hover:border-red-500 shadow-sm opacity-0 group-hover:opacity-100 transition-all"
                   title="Xóa câu này"
                >
                  <Trash2 size={16} />
                </button>

                <div className="flex items-start gap-4 mb-5">
                   <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 font-bold flex items-center justify-center">
                     {index + 1}
                   </div>
                   <div className="flex-1">
                      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Nội dung câu hỏi</label>
                      <textarea 
                        {...register(`questions.${index}.question_text`)}
                        className="w-full px-3 py-2 bg-gray-50 border border-transparent rounded-lg focus:bg-white focus:border-indigo-300 focus:ring-0 resize-none font-medium text-gray-800"
                        rows={2}
                      />
                   </div>
                </div>

                {/* Danh sách 4 Options */}
                <div className="pl-12 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[0, 1, 2, 3].map((optIdx) => {
                     const label = ['A', 'B', 'C', 'D'][optIdx];
                     return (
                      <div key={optIdx} className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                           {/* Dùng register radio logic trực tiếp thông qua CSS trick, nhưng tốt nhất ta map thủ công input txt */}
                           <span className="text-xs font-bold text-gray-400 w-4">{label}</span>
                           <input 
                             {...register(`questions.${index}.options.${optIdx}`)}
                             className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-indigo-400 focus:outline-none"
                             placeholder={`Nhập đáp án ${label}`}
                           />
                        </div>
                      </div>
                     );
                  })}
                </div>

                {/* Chọn đáp án đúng */}
                <div className="pl-12 mt-4 flex items-center gap-3">
                   <span className="text-sm font-semibold text-green-600 flex items-center gap-1"><CheckCircle size={16}/> Đáp án đúng:</span>
                   <select 
                     {...register(`questions.${index}.correct_answer`)}
                     className="px-3 py-1.5 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg font-medium focus:outline-none cursor-pointer"
                   >
                     {[0, 1, 2, 3].map((optIdx) => (
                       <option key={optIdx} value={['A', 'B', 'C', 'D'][optIdx]}>
                         Theo ô {['A', 'B', 'C', 'D'][optIdx]}
                       </option>
                     ))}
                   </select>
                   <p className="text-xs text-gray-400 ml-2 italic">Chọn chữ cái (A,B,C,D) khớp với đáp án ở trên, không phải đoạn Text dài.</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center mt-6 pt-6 border-t border-gray-100">
            <button 
              type="button" 
              onClick={() => append({ question_text: '', type: 'multiple_choice', options: ['', '', '', ''], correct_answer: 'A' })}
              className="flex items-center gap-2 px-4 py-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg font-semibold transition-colors"
            >
              <Plus size={18} /> Thêm câu hỏi nội bộ
            </button>

            <button 
              type="submit" 
              disabled={isSubmitting}
              className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 transition-all disabled:opacity-70"
            >
              <Save size={20} />
              {isSubmitting ? 'Đang lưu...' : 'Xuất CSDL Trắc Nghiệm'}
            </button>
          </div>

        </form>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="bg-gradient-to-r from-indigo-900 to-purple-900 p-8 text-white relative">
        <Sparkles className="absolute top-6 right-8 text-yellow-300 opacity-50 w-12 h-12" />
        <h2 className="text-2xl font-bold mb-2">Pháp Sư AI Generator</h2>
        <p className="text-indigo-200 max-w-lg">Bóc tách PDF nguyên liệu hoặc dán toàn bộ Note giáo án của bạn vào đây. AI sẽ tự động sinh các câu hỏi thi hóc búa nhất chưa từng có!</p>
      </div>

      <div className="p-8">
        <div className="flex border-b border-gray-200 mb-6">
           <button
             onClick={() => setInputMethod('text')}
             className={`flex-1 py-3 font-semibold transition-colors border-b-2 ${inputMethod === 'text' ? 'text-indigo-600 border-indigo-600' : 'text-gray-500 border-transparent hover:text-gray-700'}`}
           >
             Tab 1: Dán Văn Bản (Nhanh)
           </button>
           <button
             onClick={() => setInputMethod('pdf')}
             className={`flex-1 py-3 font-semibold transition-colors border-b-2 ${inputMethod === 'pdf' ? 'text-purple-600 border-purple-600' : 'text-gray-500 border-transparent hover:text-gray-700'}`}
           >
             Tab 2: Quét PDF Nâng Cao
           </button>
        </div>

        <div className="min-h-[220px]">
          {inputMethod === 'text' && (
            <div className="flex flex-col gap-4 animate-fadeIn">
              <textarea
                 value={inputText}
                 onChange={(e) => { setInputText(e.target.value); setPdfFile(null); }}
                 placeholder="Dán toàn văn chương lịch sử, kiến thức, mã code vào đây. AI sẽ tự thiết lập các câu trắc nghiệm bao quát nội dung này..."
                 className="w-full h-48 p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none text-sm text-gray-700 leading-relaxed"
              />
            </div>
          )}

          {inputMethod === 'pdf' && (
            <div className="flex flex-col gap-4 animate-fadeIn h-full">
              <div 
                className={`w-full h-48 flex flex-col items-center justify-center border-2 border-dashed rounded-xl cursor-pointer transition-colors ${pdfFile ? 'border-purple-500 bg-purple-50' : 'border-gray-300 bg-gray-50 hover:bg-gray-100'}`}
                onClick={() => document.getElementById('pdf-upload')?.click()}
              >
                <input 
                  type="file" 
                  id="pdf-upload" 
                  hidden 
                  accept="application/pdf"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setPdfFile(e.target.files[0]);
                      setInputText(''); // Reset text
                    }
                  }}
                />
                
                {pdfFile ? (
                  <>
                    <FileText size={40} className="text-purple-600 mb-3" />
                    <span className="font-semibold text-purple-900">{pdfFile.name}</span>
                    <span className="text-xs text-purple-600 mt-1">{(pdfFile.size / 1024 / 1024).toFixed(2)} MB - Nhấp để đổi file</span>
                  </>
                ) : (
                  <>
                    <UploadCloud size={40} className="text-gray-400 mb-3" />
                    <span className="font-semibold text-gray-600">Click hoặc Kéo thả File PDF (Tối đa 15MB)</span>
                    <span className="text-sm text-red-500/80 mt-2 font-medium bg-red-50 px-3 py-1 rounded-full">⚠️ Chỉ hỗ trợ Text PDF, không đọc Image PDF.</span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mt-8 pt-8 border-t border-gray-100 flex justify-center">
          <style>{`
            @keyframes pulse-glow {
              0% { box-shadow: 0 0 0 0 rgba(79, 70, 229, 0.5); }
              70% { box-shadow: 0 0 0 20px rgba(79, 70, 229, 0); }
              100% { box-shadow: 0 0 0 0 rgba(79, 70, 229, 0); }
            }
            .btn-magic {
              animation: pulse-glow 2s infinite;
              background-size: 200% auto;
              transition: 0.5s;
            }
            .btn-magic:hover {
              background-position: right center;
            }
          `}</style>
          <button
            onClick={handleGenerateAI}
            disabled={!inputText.trim() && !pdfFile}
            className="btn-magic group flex items-center gap-3 px-10 py-4 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 text-white font-bold rounded-xl text-lg transition-all disabled:opacity-50 disabled:animation-none"
          >
            <Sparkles className="animate-pulse" />
            Nghiền Dữ Liệu - Gọi Hồn AI
            <ArrowRight size={24} className="group-hover:translate-x-2 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};
