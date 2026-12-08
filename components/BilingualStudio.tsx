import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import FileSaver from 'file-saver';
import {
  Languages,
  Volume2,
  Square,
  Sparkles,
  Loader2,
  Printer,
  FileText,
  FolderOpen,
  Trash2,
  Search,
  Check,
  AlertCircle,
  BookOpen,
  Play,
} from 'lucide-react';
import { CURRICULUM_DATA } from '../constants';
import {
  BilingualGlossarySheet,
  BilingualGlossaryTerm,
  BilingualTermCategory,
  User,
} from '../types';
import { authService } from '../services/authService';
import { generateBilingualGlossaryDocx } from '../utils/bilingualGlossaryDocxGenerator';

interface Props {
  currentUser?: User | null;
}

const GRADES = ['Lớp 10', 'Lớp 11', 'Lớp 12'] as const;

export const BilingualStudio: React.FC<Props> = ({ currentUser }) => {
  const [grade, setGrade] = useState<string>('Lớp 10');
  const topicsForGrade = useMemo(
    () => Object.keys(CURRICULUM_DATA[grade] || {}),
    [grade]
  );
  const [topic, setTopic] = useState<string>(() => topicsForGrade[0] || '');
  const lessonsForTopic = useMemo(
    () => (CURRICULUM_DATA[grade]?.[topic] || []),
    [grade, topic]
  );
  const [lessonTitle, setLessonTitle] = useState<string>(
    () => lessonsForTopic[1] || lessonsForTopic[0] || ''
  );

  // Category extraction filters
  const [includeAbbreviations, setIncludeAbbreviations] = useState<boolean>(true);
  const [includeTextbookEnglish, setIncludeTextbookEnglish] = useState<boolean>(true);
  const [includeKeyVocabulary, setIncludeKeyVocabulary] = useState<boolean>(true);
  const [additionalInstructions, setAdditionalInstructions] = useState<string>('');

  // Speech pronunciation preferences
  const [speechAccent, setSpeechAccent] = useState<'en-US' | 'en-GB'>('en-US');
  const [speechRate, setSpeechRate] = useState<number>(0.85);
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [isReadingAll, setIsReadingAll] = useState<boolean>(false);
  const readAllCancelledRef = useRef<boolean>(false);

  // Active sheet & repository state
  const [activeSheet, setActiveSheet] = useState<BilingualGlossarySheet | null>(null);
  const [savedSheets, setSavedSheets] = useState<BilingualGlossarySheet[]>([]);
  const [showSavedDrawer, setShowSavedDrawer] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Table view filters
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'all' | BilingualTermCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Cascade grade -> topic -> lesson cleanly
  useEffect(() => {
    const nextTopics = Object.keys(CURRICULUM_DATA[grade] || {});
    if (!nextTopics.includes(topic)) {
      setTopic(nextTopics[0] || '');
    }
  }, [grade, topic]);

  useEffect(() => {
    const nextLessons = CURRICULUM_DATA[grade]?.[topic] || [];
    if (!nextLessons.includes(lessonTitle)) {
      setLessonTitle(nextLessons[1] || nextLessons[0] || '');
    }
  }, [grade, topic, lessonTitle]);

  // Initialize Web Speech API voices & clean up on unmount
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechSupported(false);
      return;
    }
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const voices = synth.getVoices();
      if (voices && voices.length > 0) {
        setAvailableVoices(voices);
      }
    };
    loadVoices();
    synth.onvoiceschanged = loadVoices;

    return () => {
      readAllCancelledRef.current = true;
      try {
        synth.cancel();
      } catch (_) {}
      synth.onvoiceschanged = null;
    };
  }, []);

  // Load saved bilingual glossaries from server
  const fetchSavedSheets = useCallback(async () => {
    try {
      const res = await fetch('/api/bilingual-glossaries', {
        headers: {
          ...authService.getAuthHeaders(),
        },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) {
        setSavedSheets(data);
        setActiveSheet((prev) => prev || data[0] || null);
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchSavedSheets();
    }
  }, [currentUser, fetchSavedSheets]);

  const pickEnglishVoice = useCallback(
    (accent: 'en-US' | 'en-GB'): SpeechSynthesisVoice | null => {
      if (availableVoices.length === 0) return null;
      const exact = availableVoices.find(
        (v) => v.lang.toLowerCase() === accent.toLowerCase()
      );
      if (exact) return exact;
      const prefix = availableVoices.find((v) =>
        v.lang.toLowerCase().startsWith(accent.toLowerCase().slice(0, 2))
      );
      return prefix || null;
    },
    [availableVoices]
  );

  const stopSpeaking = useCallback(() => {
    readAllCancelledRef.current = true;
    setIsReadingAll(false);
    setSpeakingKey(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }, []);

  const formatSpokenTextForTerm = (item: BilingualGlossaryTerm): string => {
    // Clean angle brackets for HTML tags so speech reads them naturally
    const cleanTerm = item.term.replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim();
    if (item.fullForm && item.fullForm.trim()) {
      return `${cleanTerm}. ${item.fullForm.trim()}`;
    }
    return cleanTerm;
  };

  const speakText = useCallback(
    (text: string, key: string, onDone?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setSpeechSupported(false);
        return;
      }
      const synth = window.speechSynthesis;
      try {
        synth.cancel();
      } catch (_) {}

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = speechAccent;
      utterance.rate = speechRate;
      const voice = pickEnglishVoice(speechAccent);
      if (voice) {
        utterance.voice = voice;
      }

      setSpeakingKey(key);
      utterance.onend = () => {
        setSpeakingKey((curr) => (curr === key ? null : curr));
        if (onDone) onDone();
      };
      utterance.onerror = () => {
        setSpeakingKey((curr) => (curr === key ? null : curr));
        if (onDone) onDone();
      };

      synth.speak(utterance);
    },
    [pickEnglishVoice, speechAccent, speechRate]
  );

  const handleSpeakTerm = (item: BilingualGlossaryTerm) => {
    const key = `term:${item.id}`;
    if (speakingKey === key && !isReadingAll) {
      stopSpeaking();
      return;
    }
    readAllCancelledRef.current = true;
    setIsReadingAll(false);
    speakText(formatSpokenTextForTerm(item), key);
  };

  const handleSpeakExample = (item: BilingualGlossaryTerm) => {
    const key = `example:${item.id}`;
    if (speakingKey === key && !isReadingAll) {
      stopSpeaking();
      return;
    }
    readAllCancelledRef.current = true;
    setIsReadingAll(false);
    speakText(item.simpleExampleEn, key);
  };

  // Filtered terms for current sheet
  const filteredTerms = useMemo(() => {
    if (!activeSheet) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeSheet.terms.filter((t) => {
      if (activeCategoryFilter !== 'all' && t.category !== activeCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.term.toLowerCase().includes(q) ||
        (t.fullForm || '').toLowerCase().includes(q) ||
        t.vietnameseMeaning.toLowerCase().includes(q) ||
        t.ipaPronunciation.toLowerCase().includes(q) ||
        t.vietnamesePhonetic.toLowerCase().includes(q) ||
        t.simpleExampleEn.toLowerCase().includes(q) ||
        t.simpleExampleVi.toLowerCase().includes(q)
      );
    });
  }, [activeSheet, activeCategoryFilter, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts = {
      all: 0,
      abbreviation: 0,
      textbook_english: 0,
      key_vocabulary: 0,
    };
    if (!activeSheet) return counts;
    counts.all = activeSheet.terms.length;
    for (const t of activeSheet.terms) {
      if (t.category in counts) {
        counts[t.category] += 1;
      }
    }
    return counts;
  }, [activeSheet]);

  const handleReadAllVisible = () => {
    if (isReadingAll) {
      stopSpeaking();
      return;
    }
    if (filteredTerms.length === 0) return;

    readAllCancelledRef.current = false;
    setIsReadingAll(true);

    const queue = [...filteredTerms];
    const playNext = (index: number) => {
      if (readAllCancelledRef.current || index >= queue.length) {
        setIsReadingAll(false);
        setSpeakingKey(null);
        return;
      }
      const item = queue[index];
      speakText(formatSpokenTextForTerm(item), `term:${item.id}`, () => {
        if (!readAllCancelledRef.current) {
          setTimeout(() => playNext(index + 1), 350);
        }
      });
    };

    playNext(0);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!includeAbbreviations && !includeTextbookEnglish && !includeKeyVocabulary) {
      setError('Vui lòng chọn ít nhất 1 nhóm thuật ngữ cần lọc.');
      return;
    }
    stopSpeaking();
    setError(null);
    setIsGenerating(true);

    try {
      const response = await fetch('/api/generate-bilingual-glossary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders(),
        },
        body: JSON.stringify({
          grade,
          topic,
          lessonTitle,
          includeAbbreviations,
          includeTextbookEnglish,
          includeKeyVocabulary,
          additionalInstructions: additionalInstructions.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Không thể lọc bảng từ vựng Song ngữ.');
      }

      const sheet = data as BilingualGlossarySheet;
      setActiveSheet(sheet);
      setActiveCategoryFilter('all');
      setSearchQuery('');
      setSavedSheets((prev) => [sheet, ...prev.filter((s) => s.id !== sheet.id)]);
    } catch (err: any) {
      setError(err?.message || 'Đã có lỗi xảy ra khi lọc thuật ngữ Song ngữ.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteSaved = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/bilingual-glossaries/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          ...authService.getAuthHeaders(),
        },
      });
      if (!res.ok) return;
      setSavedSheets((prev) => prev.filter((s) => s.id !== id));
      if (activeSheet?.id === id) {
        stopSpeaking();
        setActiveSheet(null);
      }
    } catch (_) {}
  };

  const handleExportWord = async () => {
    if (!activeSheet) return;
    setIsExporting(true);
    try {
      const exportSheet: BilingualGlossarySheet =
        activeCategoryFilter === 'all' && !searchQuery.trim()
          ? activeSheet
          : { ...activeSheet, terms: filteredTerms };
      const blob = await generateBilingualGlossaryDocx(exportSheet);
      const safeName = `Song_ngu_${activeSheet.grade}_${activeSheet.lessonTitle}`
        .replace(/[^a-zA-Z0-9\u00C0-\u1EF9]+/g, '_')
        .slice(0, 80);
      FileSaver.saveAs(blob, `${safeName}.docx`);
    } catch (err) {
      console.error('Export bilingual docx failed:', err);
      setError('Không thể xuất file Word. Vui lòng thử lại.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Configuration Column */}
        <aside className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs print:hidden space-y-5">
          <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
            <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200/80 text-sky-700 shrink-0">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-snug">
                Lọc từ vựng Song ngữ
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Trích xuất từ viết tắt, từ tiếng Anh trong bài SGK và từ khóa chuyên ngành kèm loa đọc phát âm.
              </p>
            </div>
          </div>

          <form onSubmit={handleGenerate} className="space-y-4">
            {/* Grade Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Khối lớp SGK Tin học (KNTT)
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                {GRADES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrade(g)}
                    className={`py-2 rounded-lg text-xs font-bold transition ${
                      grade === g
                        ? 'bg-white text-sky-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Topic Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Chủ đề
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-none transition"
              >
                {topicsForGrade.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Lesson Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Bài học trong SGK
              </label>
              <select
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-none transition"
              >
                {lessonsForTopic.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            {/* 3 Term Category Checkboxes */}
            <div className="pt-1">
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Nhóm thuật ngữ cần lọc
              </label>
              <div className="space-y-2">
                <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:border-sky-300 bg-slate-50/70 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={includeAbbreviations}
                    onChange={(e) => setIncludeAbbreviations(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <div className="text-xs leading-snug">
                    <span className="font-bold text-slate-800 block">
                      Từ viết tắt tiếng Anh
                    </span>
                    <span className="text-slate-500">
                      Tự động ghi kèm từ tiếng Anh đầy đủ (VD: CPU → Central Processing Unit)
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:border-sky-300 bg-slate-50/70 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={includeTextbookEnglish}
                    onChange={(e) => setIncludeTextbookEnglish(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <div className="text-xs leading-snug">
                    <span className="font-bold text-slate-800 block">
                      Từ tiếng Anh có trong bài
                    </span>
                    <span className="text-slate-500">
                      Câu lệnh, từ khóa Python/SQL, thẻ HTML/CSS, tên thiết bị/phần mềm
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:border-sky-300 bg-slate-50/70 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={includeKeyVocabulary}
                    onChange={(e) => setIncludeKeyVocabulary(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <div className="text-xs leading-snug">
                    <span className="font-bold text-slate-800 block">
                      Từ khóa tiếng Anh cần thiết
                    </span>
                    <span className="text-slate-500">
                      Thuật ngữ cốt lõi giúp học sinh hiểu và trình bày bài song ngữ
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Speech Pronunciation Controls */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-sky-600" />
                  Cài đặt loa đọc phát âm
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Giọng đọc
                  </label>
                  <select
                    value={speechAccent}
                    onChange={(e) => setSpeechAccent(e.target.value as 'en-US' | 'en-GB')}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-none"
                  >
                    <option value="en-US">Anh – Mỹ (US)</option>
                    <option value="en-GB">Anh – Anh (UK)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Tốc độ đọc
                  </label>
                  <select
                    value={String(speechRate)}
                    onChange={(e) => setSpeechRate(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-none"
                  >
                    <option value="0.72">Chậm rõ (0.72x)</option>
                    <option value="0.85">Vừa phải (0.85x)</option>
                    <option value="1">Tự nhiên (1.0x)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Optional Note */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Ghi chú bổ sung (tùy chọn)
              </label>
              <input
                type="text"
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
                placeholder="VD: Ưu tiên từ khóa lập trình Python cơ bản..."
                maxLength={300}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-none transition"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang lọc từ vựng & phiên âm...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Lọc bảng thuật ngữ Song ngữ</span>
                </>
              )}
            </button>
          </form>
        </aside>

        {/* Right Workspace: 4-Column Bilingual Glossary Table */}
        <section className="xl:col-span-8 space-y-4">
          {/* Action Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-xs print:hidden">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowSavedDrawer((v) => !v)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                  showSavedDrawer
                    ? 'bg-sky-50 border-sky-300 text-sky-800'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5 text-sky-600" />
                <span>Kho đã lưu</span>
                <span className="tabular-nums text-slate-500 font-semibold">
                  ({savedSheets.length})
                </span>
              </button>

              {activeSheet && filteredTerms.length > 0 && speechSupported && (
                <button
                  type="button"
                  onClick={handleReadAllVisible}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                    isReadingAll
                      ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'
                      : 'bg-sky-50 border-sky-200 text-sky-800 hover:bg-sky-100'
                  }`}
                >
                  {isReadingAll ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Dừng đọc</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Đọc toàn bảng</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {activeSheet && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In A4</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportWord}
                  disabled={isExporting || filteredTerms.length === 0}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white transition flex items-center gap-1.5 shadow-xs"
                >
                  {isExporting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  <span>Xuất Word (.docx)</span>
                </button>
              </div>
            )}
          </div>

          {/* Saved Glossaries Drawer */}
          {showSavedDrawer && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs print:hidden space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  Bảng Song ngữ đã lưu
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSavedDrawer(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Đóng
                </button>
              </div>
              {savedSheets.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">
                  Chưa có bảng thuật ngữ nào được lưu.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                  {savedSheets.map((sheet) => {
                    const isSelected = activeSheet?.id === sheet.id;
                    return (
                      <div
                        key={sheet.id}
                        onClick={() => {
                          stopSpeaking();
                          setActiveSheet(sheet);
                          setActiveCategoryFilter('all');
                          setSearchQuery('');
                          setShowSavedDrawer(false);
                        }}
                        className={`p-3 rounded-xl border cursor-pointer transition flex items-start justify-between gap-2 ${
                          isSelected
                            ? 'bg-sky-50/80 border-sky-400'
                            : 'bg-slate-50/70 border-slate-200 hover:border-sky-300 hover:bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {sheet.lessonTitle}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {sheet.grade} • {sheet.topic}
                          </p>
                          <p className="text-[11px] text-sky-700 font-semibold mt-1 tabular-nums">
                            {sheet.terms.length} thuật ngữ
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteSaved(sheet.id, e)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
                          title="Xóa bảng này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {!speechSupported && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2 print:hidden">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Trình duyệt hiện tại không hỗ trợ phát âm tự động (Web Speech API). Bạn vẫn có thể xem phiên âm IPA và cách đọc tiếng Việt đầy đủ trong bảng.
              </span>
            </div>
          )}

          {/* Active Glossary Sheet */}
          {activeSheet ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {/* Sheet Header */}
              <div className="px-5 py-5 sm:px-6 border-b border-slate-200 bg-slate-50/60">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                      {activeSheet.grade} • {activeSheet.topic}
                    </p>
                    <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-1 leading-snug">
                      {activeSheet.lessonTitle}
                    </h1>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                        {activeSheet.textbookPages}
                      </span>
                      <span>•</span>
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {activeSheet.terms.length} thuật ngữ tiếng Anh
                      </span>
                    </p>
                  </div>
                </div>

                {/* Filter tabs + Live Search */}
                <div className="mt-4 pt-3.5 border-t border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3 print:hidden">
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {(
                      [
                        { id: 'all', label: 'Tất cả', count: categoryCounts.all },
                        {
                          id: 'abbreviation',
                          label: 'Từ viết tắt',
                          count: categoryCounts.abbreviation,
                        },
                        {
                          id: 'textbook_english',
                          label: 'Từ trong bài',
                          count: categoryCounts.textbook_english,
                        },
                        {
                          id: 'key_vocabulary',
                          label: 'Từ khóa cần thiết',
                          count: categoryCounts.key_vocabulary,
                        },
                      ] as const
                    ).map((tab) => {
                      const active = activeCategoryFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveCategoryFilter(tab.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                            active
                              ? 'bg-sky-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                          }`}
                        >
                          {tab.label}{' '}
                          <span
                            className={`tabular-nums ${
                              active ? 'text-sky-100' : 'text-slate-400'
                            }`}
                          >
                            ({tab.count})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative md:w-64 shrink-0">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm từ khóa, nghĩa tiếng Việt..."
                      className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Exact 4-Column Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-900 text-white text-xs">
                      <th className="py-3.5 px-4 font-bold w-[26%] border-r border-slate-700/70">
                        Từ tiếng Anh / Từ viết tắt (ghi đầy đủ)
                      </th>
                      <th className="py-3.5 px-4 font-bold w-[23%] border-r border-slate-700/70">
                        Ý nghĩa tiếng Việt
                      </th>
                      <th className="py-3.5 px-4 font-bold w-[21%] border-r border-slate-700/70">
                        Cách đọc phiên âm
                      </th>
                      <th className="py-3.5 px-4 font-bold w-[30%]">
                        Ví dụ đơn giản
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredTerms.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-10 px-4 text-center text-xs text-slate-500"
                        >
                          Không có thuật ngữ nào phù hợp với bộ lọc hiện tại.
                        </td>
                      </tr>
                    ) : (
                      filteredTerms.map((item, idx) => {
                        const isSpeakingTerm = speakingKey === `term:${item.id}`;
                        const isSpeakingExample = speakingKey === `example:${item.id}`;

                        return (
                          <tr
                            key={item.id}
                            className={`transition-colors ${
                              isSpeakingTerm || isSpeakingExample
                                ? 'bg-sky-50/90'
                                : idx % 2 === 1
                                ? 'bg-slate-50/40 hover:bg-slate-50'
                                : 'bg-white hover:bg-slate-50/70'
                            }`}
                          >
                            {/* Cột 1: Thuật ngữ / Từ viết tắt kèm từ đầy đủ + Biểu tượng loa hướng dẫn đọc */}
                            <td className="py-4 px-4 align-top border-r border-slate-200/80">
                              <div className="flex items-start gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleSpeakTerm(item)}
                                  disabled={!speechSupported}
                                  title={
                                    item.fullForm
                                      ? `Nghe phát âm: ${item.term} (${item.fullForm})`
                                      : `Nghe phát âm: ${item.term}`
                                  }
                                  aria-label={`Nghe phát âm ${item.term}`}
                                  className={`mt-0.5 p-1.5 rounded-lg border transition shrink-0 print:hidden ${
                                    isSpeakingTerm
                                      ? 'bg-sky-600 border-sky-600 text-white shadow-xs animate-pulse'
                                      : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100 hover:border-sky-300 disabled:opacity-40'
                                  }`}
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>

                                <div className="min-w-0">
                                  <div className="flex items-baseline gap-1.5 flex-wrap">
                                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                                      {idx + 1}.
                                    </span>
                                    <span className="font-bold text-slate-900 text-sm break-words">
                                      {item.term}
                                    </span>
                                  </div>

                                  {item.fullForm && (
                                    <p className="text-xs font-medium text-indigo-700 mt-1 leading-snug">
                                      <span className="text-slate-500 font-normal">Viết tắt của: </span>
                                      {item.fullForm}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* Cột 2: Ý nghĩa khi dịch sang tiếng Việt */}
                            <td className="py-4 px-4 align-top border-r border-slate-200/80">
                              <p className="text-sm text-slate-800 leading-relaxed font-medium">
                                {item.vietnameseMeaning}
                              </p>
                            </td>

                            {/* Cột 3: Cách đọc phiên âm (IPA + phiên âm gần âm tiếng Việt) */}
                            <td className="py-4 px-4 align-top border-r border-slate-200/80">
                              <p className="font-mono text-xs sm:text-[13px] font-semibold text-sky-800 break-words">
                                {item.ipaPronunciation}
                              </p>
                              <p className="text-xs text-slate-600 italic mt-1.5 leading-snug">
                                {item.vietnamesePhonetic}
                              </p>
                            </td>

                            {/* Cột 4: Ví dụ đơn giản (Anh - Việt + loa nghe câu ví dụ) */}
                            <td className="py-4 px-4 align-top">
                              <div className="flex items-start gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSpeakExample(item)}
                                  disabled={!speechSupported}
                                  title="Nghe đọc câu ví dụ tiếng Anh"
                                  aria-label={`Nghe ví dụ của ${item.term}`}
                                  className={`mt-0.5 p-1 rounded-md transition shrink-0 print:hidden ${
                                    isSpeakingExample
                                      ? 'bg-sky-600 text-white animate-pulse'
                                      : 'text-slate-400 hover:text-sky-700 hover:bg-sky-50 disabled:opacity-40'
                                  }`}
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                                <div className="min-w-0 space-y-1">
                                  <p className="text-xs sm:text-[13px] text-slate-900 leading-relaxed">
                                    {item.simpleExampleEn}
                                  </p>
                                  <p className="text-xs text-slate-500 italic leading-relaxed">
                                    → {item.simpleExampleVi}
                                  </p>
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Clean Empty State */
            <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center space-y-5 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center mx-auto">
                <Languages className="w-6 h-6" />
              </div>
              <div className="max-w-lg mx-auto space-y-2">
                <h3 className="text-base font-bold text-slate-900">
                  Bảng thuật ngữ Song ngữ Anh – Việt theo từng bài SGK
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Chọn khối lớp, chủ đề và bài học ở cột bên trái rồi nhấn{' '}
                  <strong className="text-slate-700">Lọc bảng thuật ngữ Song ngữ</strong> để trích xuất danh mục từ vựng tiếng Anh chuẩn xác kèm loa hướng dẫn phát âm.
                </p>
              </div>

              <div className="max-w-xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left pt-2">
                {[
                  'Cột 1: Từ viết tắt ghi kèm từ đầy đủ + biểu tượng loa đọc',
                  'Cột 2: Ý nghĩa chính xác khi dịch sang tiếng Việt',
                  'Cột 3: Phiên âm quốc tế IPA & cách đọc gần âm',
                  'Cột 4: Ví dụ câu tiếng Anh đơn giản kèm dịch nghĩa',
                ].map((line) => (
                  <div
                    key={line}
                    className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700"
                  >
                    <Check className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default BilingualStudio;
