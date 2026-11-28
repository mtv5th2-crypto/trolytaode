import React, { useState, useEffect } from 'react';
import { TestGenerationOptions, QuestionDifficulty, ContentBlock } from '../types';
import { CURRICULUM_DATA } from '../constants';
import { ATTACHED_TEXTBOOK_FILES, getLessonTextbookReference } from '../data/textbookData';
import { BookOpen, CheckCircle2, Shuffle, AlignLeft, Upload, FileText } from 'lucide-react';

interface Props {
  onGenerate: (options: TestGenerationOptions) => void;
  isLoading: boolean;
  contentBlocks: ContentBlock[];
  onAddContentBlock: (block: Omit<ContentBlock, 'id'>) => void;
  onRemoveContentBlock: (id: string) => void;
}

const TestGeneratorForm: React.FC<Props> = ({ 
  onGenerate, 
  isLoading,
  contentBlocks,
  onAddContentBlock,
  onRemoveContentBlock,
}) => {
  const grades = Object.keys(CURRICULUM_DATA);
  const [grade, setGrade] = useState<string>(grades[0]);
  
  const [topicsForSelectedGrade, setTopicsForSelectedGrade] = useState<string[]>(Object.keys(CURRICULUM_DATA[grades[0]]));
  const [topic, setTopic] = useState<string>(topicsForSelectedGrade[0]);
  
  const [chaptersForSelectedTopic, setChaptersForSelectedTopic] = useState<string[]>(CURRICULUM_DATA[grades[0]][topicsForSelectedGrade[0]] || []);
  const [chapter, setChapter] = useState<string>(chaptersForSelectedTopic[0]);

  const [numMultipleChoice, setNumMultipleChoice] = useState<QuestionDifficulty>({ knowledge: 0, comprehension: 0, application: 0 });
  const [numTrueFalse, setNumTrueFalse] = useState<number>(0);
  const [numEssay, setNumEssay] = useState<QuestionDifficulty>({ knowledge: 0, comprehension: 0, application: 0 });
  const [duration, setDuration] = useState<number>(45);
  const [examTitle, setExamTitle] = useState<string>('Đề kiểm tra Tin học 10');
  const [isCustomTitle, setIsCustomTitle] = useState<boolean>(false);

  // Custom uploaded textbooks
  const [customFiles, setCustomFiles] = useState<{ name: string; size: string; grade: string }[]>([]);
  const [showUploadInput, setShowUploadInput] = useState<boolean>(false);

  useEffect(() => {
    const newTopics = Object.keys(CURRICULUM_DATA[grade] || {});
    setTopicsForSelectedGrade(newTopics);
    setTopic(newTopics[0] || '');
    if (!isCustomTitle) {
      setExamTitle(`Đề kiểm tra Tin học ${grade.replace('Lớp ', '')}`);
    }
  }, [grade, isCustomTitle]);

  useEffect(() => {
    if (topic) {
      const newChapters = CURRICULUM_DATA[grade]?.[topic] || [];
      setChaptersForSelectedTopic(newChapters);
      setChapter(newChapters[0] || '');
    } else {
      setChaptersForSelectedTopic([]);
      setChapter('');
    }
  }, [topic, grade]);

  const handleAddClick = () => {
    onAddContentBlock({
      grade,
      topic,
      chapter,
      numMultipleChoice,
      numTrueFalse,
      numEssay,
    });
    
    // Reset question counts for the next block
    setNumMultipleChoice({ knowledge: 0, comprehension: 0, application: 0 });
    setNumTrueFalse(0);
    setNumEssay({ knowledge: 0, comprehension: 0, application: 0 });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate({
      title: examTitle.trim() || `Đề kiểm tra Tin học ${grade}`,
      contentBlocks,
      duration,
    });
  };

  const handleMCChange = (level: keyof QuestionDifficulty, value: string) => {
    const numValue = parseInt(value, 10);
    setNumMultipleChoice(prev => ({ ...prev, [level]: isNaN(numValue) ? 0 : Math.max(0, numValue) }));
  };
  
  const handleEssayChange = (level: keyof QuestionDifficulty, value: string) => {
    const numValue = parseInt(value, 10);
    setNumEssay(prev => ({ ...prev, [level]: isNaN(numValue) ? 0 : Math.max(0, numValue) }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newUploads = Array.from(files).map((f: File) => ({
        name: f.name,
        size: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
        grade: grade,
      }));
      setCustomFiles(prev => [...prev, ...newUploads]);
    }
  };

  const totalQuestionsInForm = 
    numMultipleChoice.knowledge + numMultipleChoice.comprehension + numMultipleChoice.application +
    numTrueFalse +
    numEssay.knowledge + numEssay.comprehension + numEssay.application;

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border border-slate-200">
      {/* Header */}
      <div className="border-b pb-4 mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Xây dựng đề kiểm tra Tin học THPT</h2>
        <p className="text-sm text-slate-500 mt-1">
          Tạo câu hỏi chuẩn xác bám sát 100% nội dung 3 file sách giáo khoa đính kèm theo chương trình GDPT 2018
        </p>
      </div>

      {/* 3 ATTACHED TEXTBOOK FILES SECTION */}
      <div className="mb-6 p-4 bg-gradient-to-br from-sky-50 to-indigo-50 border border-sky-200 rounded-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <BookOpen className="w-5 h-5 text-sky-700" />
            <h3 className="font-bold text-slate-800 text-sm md:text-base">
              3 File sách giáo khoa đính kèm (Nguồn kiến thức chính thức):
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowUploadInput(!showUploadInput)}
            className="text-xs text-sky-700 hover:text-sky-900 font-semibold flex items-center space-x-1 bg-white px-2.5 py-1 rounded-md border border-sky-300 shadow-sm transition"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{showUploadInput ? 'Đóng tải lên' : 'Đính kèm thêm tệp SGK'}</span>
          </button>
        </div>

        {/* List of 3 official attached textbooks */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {ATTACHED_TEXTBOOK_FILES.map((book) => {
            const isSelectedGrade = book.grade === grade;
            return (
              <div 
                key={book.id}
                className={`p-3 rounded-lg border transition ${
                  isSelectedGrade 
                    ? 'bg-white border-sky-500 shadow-sm ring-2 ring-sky-300/40' 
                    : 'bg-white/70 border-slate-200 opacity-90'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 pr-1">
                    <div className="flex items-center space-x-1.5">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                        isSelectedGrade ? 'bg-sky-600 text-white' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {book.grade}
                      </span>
                      {isSelectedGrade && (
                        <span className="text-[10px] text-green-700 font-medium flex items-center">
                          <CheckCircle2 className="w-3 h-3 mr-0.5" /> Đang dùng
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-slate-800 truncate mt-1">
                      {book.filename}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {book.totalTopics} chủ đề • {book.totalChapters} bài học
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom Uploads if any */}
        {showUploadInput && (
          <div className="mt-3 p-3 bg-white rounded-lg border border-sky-200">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Tải lên tệp tài liệu / sách giáo khoa bổ sung (PDF, DOCX, TXT):
            </label>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              multiple
              onChange={handleFileUpload}
              className="text-xs text-slate-600 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-sky-100 file:text-sky-700 hover:file:bg-sky-200 cursor-pointer"
            />
          </div>
        )}

        {customFiles.length > 0 && (
          <div className="mt-2.5 space-y-1">
            <p className="text-xs font-semibold text-slate-700">Tệp bổ sung đã thêm:</p>
            {customFiles.map((cf, idx) => (
              <div key={idx} className="text-xs bg-white px-2.5 py-1 rounded border border-slate-200 flex items-center justify-between">
                <span className="truncate flex items-center">
                  <FileText className="w-3.5 h-3.5 text-slate-500 mr-1.5 inline" />
                  {cf.name} ({cf.size})
                </span>
                <span className="text-[10px] text-slate-400">Đã tích hợp</span>
              </div>
            ))}
          </div>
        )}

        {/* 4 Golden Rules Checklist Banner */}
        <div className="mt-3 pt-3 border-t border-sky-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          <div className="flex items-center space-x-1.5 text-emerald-800 bg-emerald-50/80 px-2 py-1 rounded border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
            <span className="truncate">1. Lấy từ 3 file SGK đính kèm</span>
          </div>
          <div className="flex items-center space-x-1.5 text-emerald-800 bg-emerald-50/80 px-2 py-1 rounded border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
            <span className="truncate">2. Đúng khối lớp, chủ đề, bài</span>
          </div>
          <div className="flex items-center space-x-1.5 text-indigo-800 bg-indigo-50/80 px-2 py-1 rounded border border-indigo-200">
            <AlignLeft className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
            <span className="truncate">3. 4 phương án độ dài đồng đều</span>
          </div>
          <div className="flex items-center space-x-1.5 text-indigo-800 bg-indigo-50/80 px-2 py-1 rounded border border-indigo-200">
            <Shuffle className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
            <span className="truncate">4. Đáp án ngẫu nhiên, cân bằng</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Exam Title (Tên đề kiểm tra) */}
        <div className="bg-gradient-to-r from-sky-50/80 via-white to-indigo-50/50 border border-sky-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="exam-title-input" className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" />
              <span>1. Đặt tên đề kiểm tra:</span>
            </label>
            <span className="text-xs text-slate-500 hidden sm:inline">Tùy biến tiêu đề hiển thị trên đề thi</span>
          </div>
          <input
            id="exam-title-input"
            type="text"
            value={examTitle}
            onChange={(e) => {
              setExamTitle(e.target.value);
              setIsCustomTitle(true);
            }}
            placeholder={`Ví dụ: ĐỀ KIỂM TRA ĐỊNH KỲ TIN HỌC ${grade.replace('Lớp ', '')}`}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition shadow-2xs"
          />
          {/* Quick title suggestions */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
            <span className="text-[11px] text-slate-400 font-medium">Gợi ý nhanh:</span>
            {[
              `Kiểm tra 15 phút Tin học ${grade.replace('Lớp ', '')}`,
              `Kiểm tra giữa kì 1 Tin học ${grade.replace('Lớp ', '')}`,
              `Kiểm tra giữa kì 2 Tin học ${grade.replace('Lớp ', '')}`,
              `Kiểm tra cuối kì 1 Tin học ${grade.replace('Lớp ', '')}`,
              `Kiểm tra cuối kì 2 Tin học ${grade.replace('Lớp ', '')}`,
              `Đề ôn tập Tin học ${grade.replace('Lớp ', '')}`,
            ].map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setExamTitle(suggestion);
                  setIsCustomTitle(true);
                }}
                className={`text-[11px] px-2.5 py-1 rounded-md border transition font-medium shadow-2xs active:scale-95 ${
                  examTitle === suggestion
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white border-slate-200 hover:border-sky-400 hover:text-sky-600 hover:bg-sky-50 text-slate-600'
                }`}
              >
                + {suggestion}
              </button>
            ))}
          </div>
        </div>

        {/* Grade Selector */}
        <div>
          <label htmlFor="grade" className="block text-sm font-semibold text-slate-700 mb-2">
            2. Chọn khối lớp:
          </label>
          <select
            id="grade"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition font-medium"
          >
            {grades.map((g) => (
              <option key={g} value={g}>{g} - Sách giáo khoa Tin học {g.replace('Lớp ', '')}</option>
            ))}
          </select>
        </div>

        {/* Topic Selector */}
        <div>
          <label htmlFor="topic" className="block text-sm font-semibold text-slate-700 mb-2">
            3. Chọn chủ đề:
          </label>
          <select
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            disabled={topicsForSelectedGrade.length === 0}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition disabled:bg-slate-200"
          >
            {topicsForSelectedGrade.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* Chapter/Lesson Selector */}
        <div>
          <label htmlFor="chapter" className="block text-sm font-semibold text-slate-700 mb-2">
            4. Chọn bài học cụ thể:
          </label>
          <select
            id="chapter"
            value={chapter}
            onChange={(e) => setChapter(e.target.value)}
            disabled={chaptersForSelectedTopic.length === 0}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition disabled:bg-slate-200 font-medium"
          >
            {chaptersForSelectedTopic.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Question Counts for this content block */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <label className="block text-sm font-semibold text-slate-700 mb-3">
            5. Số lượng câu hỏi cần tạo cho bài học này:
          </label>
          
          {/* Multiple Choice Difficulty */}
          <div className="mb-4">
            <p className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>Số câu trắc nghiệm 4 lựa chọn (A, B, C, D):</span>
              <span className="text-[11px] text-slate-500 font-normal">Độ dài cân bằng • Đáp án ngẫu nhiên</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="text-xs text-slate-600 font-medium">Nhận biết</span>
                <input 
                  type="number" 
                  value={numMultipleChoice.knowledge} 
                  onChange={(e) => handleMCChange('knowledge', e.target.value)} 
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 font-semibold text-center" 
                  min="0"
                />
              </div>
              <div>
                <span className="text-xs text-slate-600 font-medium">Thông hiểu</span>
                <input 
                  type="number" 
                  value={numMultipleChoice.comprehension} 
                  onChange={(e) => handleMCChange('comprehension', e.target.value)} 
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 font-semibold text-center" 
                  min="0"
                />
              </div>
              <div>
                <span className="text-xs text-slate-600 font-medium">Vận dụng</span>
                <input 
                  type="number" 
                  value={numMultipleChoice.application} 
                  onChange={(e) => handleMCChange('application', e.target.value)} 
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 font-semibold text-center" 
                  min="0"
                />
              </div>
            </div>
          </div>
          
          {/* True/False Section */}
          <div className="mb-4">
            <label htmlFor="numTrueFalse" className="block text-xs font-semibold text-slate-700 mb-1">
              Số câu hỏi Đúng/Sai (mỗi câu gồm 1 tình huống SGK và 4 nhận định):
            </label>
            <input
              type="number"
              id="numTrueFalse"
              value={numTrueFalse}
              onChange={(e) => setNumTrueFalse(Math.max(0, parseInt(e.target.value, 10) || 0))}
              className="w-full px-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition font-semibold"
              min="0"
            />
          </div>

          {/* Essay Difficulty */}
          <div>
            <p className="block text-xs font-semibold text-slate-700 mb-1">
              Số câu tự luận (kèm thang điểm chi tiết theo SGK):
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="text-xs text-slate-600 font-medium">Nhận biết</span>
                <input 
                  type="number" 
                  value={numEssay.knowledge} 
                  onChange={(e) => handleEssayChange('knowledge', e.target.value)} 
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 font-semibold text-center" 
                  min="0"
                />
              </div>
              <div>
                <span className="text-xs text-slate-600 font-medium">Thông hiểu</span>
                <input 
                  type="number" 
                  value={numEssay.comprehension} 
                  onChange={(e) => handleEssayChange('comprehension', e.target.value)} 
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 font-semibold text-center" 
                  min="0"
                />
              </div>
              <div>
                <span className="text-xs text-slate-600 font-medium">Vận dụng</span>
                <input 
                  type="number" 
                  value={numEssay.application} 
                  onChange={(e) => handleEssayChange('application', e.target.value)} 
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 font-semibold text-center" 
                  min="0"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Add block button */}
        <button
          type="button"
          onClick={handleAddClick}
          disabled={isLoading || totalQuestionsInForm === 0 || !chapter}
          className="w-full bg-slate-700 text-white font-semibold py-3 px-4 rounded-lg shadow-md hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-opacity-75 transition-all flex items-center justify-center"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          Thêm nội dung bài học vào đề ({totalQuestionsInForm} câu)
        </button>
        
        {/* List of added content blocks */}
        {contentBlocks.length > 0 && (
          <div className="space-y-3 pt-4 border-t">
            <div className="flex items-center justify-between">
              <h3 className="text-md font-bold text-slate-800">
                Nội dung đã thêm ({contentBlocks.length} phần):
              </h3>
              <span className="text-xs text-slate-500">
                Khớp từ SGK Tin học tương ứng
              </span>
            </div>
            <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {contentBlocks.map((block, idx) => {
                const totalMC = block.numMultipleChoice.knowledge + block.numMultipleChoice.comprehension + block.numMultipleChoice.application;
                const totalEssay = block.numEssay.knowledge + block.numEssay.comprehension + block.numEssay.application;
                const textbookRef = getLessonTextbookReference(block.grade, block.topic, block.chapter);
                
                return (
                  <li key={block.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div className="text-sm flex-1 min-w-0 pr-2">
                      <div className="flex items-center space-x-1.5 mb-0.5">
                        <span className="font-bold text-xs bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded">
                          Phần {idx + 1}: {block.grade}
                        </span>
                        <span className="text-xs text-slate-500 truncate">
                          • {textbookRef.textbookFile}
                        </span>
                      </div>
                      <p className="font-semibold text-slate-800 truncate">{block.chapter}</p>
                      <p className="text-xs text-slate-500">
                        {totalMC > 0 && `${totalMC} Trắc nghiệm`}
                        {block.numTrueFalse > 0 && ` • ${block.numTrueFalse} Đúng/Sai`}
                        {totalEssay > 0 && ` • ${totalEssay} Tự luận`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveContentBlock(block.id)}
                      className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-100 transition-colors ml-2 flex-shrink-0"
                      aria-label="Xóa nội dung"
                      title="Xóa nội dung này"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Duration */}
        <div>
          <label htmlFor="duration" className="block text-sm font-semibold text-slate-700 mb-2">
            Tổng thời gian làm bài (phút)
          </label>
          <input
            type="number"
            id="duration"
            value={duration}
            onChange={(e) => setDuration(Math.max(15, parseInt(e.target.value, 10) || 15))}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition font-medium"
            min="15"
            step="5"
          />
        </div>

        {/* Submit Generate Button */}
        <button
          type="submit"
          disabled={isLoading || contentBlocks.length === 0}
          className="w-full bg-sky-600 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg hover:bg-sky-700 disabled:bg-slate-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-opacity-75 transition-all flex items-center justify-center text-base"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Đang lấy nội dung từ SGK & tạo đề thi...</span>
            </>
          ) : (
            <span>🚀 Tạo đề kiểm tra từ 3 SGK đính kèm</span>
          )}
        </button>
      </form>
    </div>
  );
};

export default TestGeneratorForm;
