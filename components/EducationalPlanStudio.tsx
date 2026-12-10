import React, { useState, useMemo, useEffect } from 'react';
import FileSaver from 'file-saver';
import {
  CalendarRange,
  FileDown,
  Printer,
  ShieldCheck,
  Sparkles,
  Cpu,
  BookOpen,
  Filter,
  Search,
  Edit3,
  Check,
  X,
  Plus,
  Trash2,
  RotateCcw,
  ExternalLink,
  Info,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { User } from '../types';
import {
  EducationalPlanLessonRow,
  OtherEducationalTaskRow,
  TeacherEducationalPlanPL3,
  getEducationalPlanLessons,
  DEFAULT_OTHER_EDUCATIONAL_TASKS,
} from '../utils/educationalPlanData';
import { generateEducationalPlanPL3Docx } from '../utils/educationalPlanDocxGenerator';
import { ATM_GROUP_DESCRIPTIONS } from '../utils/cyberSecurityAppendix6';

interface Props {
  currentUser?: User | null;
  onOpenLessonPlanFromRow?: (grade: 'Lớp 10' | 'Lớp 11' | 'Lớp 12', topic: string, lessonTitle: string) => void;
}

const STORAGE_KEY_PREFIX = 'khgd_pl3_5512_v1_';

export const EducationalPlanStudio: React.FC<Props> = ({ currentUser, onOpenLessonPlanFromRow }) => {
  const [grade, setGrade] = useState<'Lớp 10' | 'Lớp 11' | 'Lớp 12'>('Lớp 10');
  const [orientation, setOrientation] = useState<'Chung' | 'ICT' | 'CS'>('ICT');
  const [semesterFilter, setSemesterFilter] = useState<'ALL' | 'HK1' | 'HK2'>('ALL');
  const [modeFilter, setModeFilter] = useState<'ALL' | 'ATM_ALL' | 'ATM_B' | 'AI_FOCUS'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAtmGroup, setSelectedAtmGroup] = useState<string>('ALL');
  const [showAtmReference, setShowAtmReference] = useState<boolean>(false);

  // Header metadata (Phụ lục 3 CV 5512)
  const [schoolName, setSchoolName] = useState<string>('TRƯỜNG THPT ........................');
  const [departmentName, setDepartmentName] = useState<string>('TỔ: TIN HỌC - CÔNG NGHỆ');
  const [teacherName, setTeacherName] = useState<string>(
    () => (currentUser?.fullName || 'Mai Thanh Vũ').replace(/^(?:Thầy\s+giáo|Cô\s+giáo|Thầy|Cô)\s+/i, '').trim()
  );
  const [schoolYear, setSchoolYear] = useState<string>('2026 - 2027');
  const [textbook, setTextbook] = useState<string>('Kết nối tri thức với cuộc sống');

  // Editable lessons & other tasks state
  const [lessons, setLessons] = useState<EducationalPlanLessonRow[]>(() =>
    getEducationalPlanLessons('Lớp 10', 'Chung')
  );
  const [otherTasks, setOtherTasks] = useState<OtherEducationalTaskRow[]>(() =>
    DEFAULT_OTHER_EDUCATIONAL_TASKS['Lớp 10']
  );

  // Editing row state
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EducationalPlanLessonRow | null>(null);
  const [isExportingDocx, setIsExportingDocx] = useState<boolean>(false);

  // Load or reset curriculum when grade/orientation changes
  useEffect(() => {
    const effectiveOrientation = grade === 'Lớp 10' ? 'Chung' : orientation === 'Chung' ? 'ICT' : orientation;
    const storageKey = `${STORAGE_KEY_PREFIX}${grade}_${effectiveOrientation}`;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.lessons) && parsed.lessons.length > 0) {
          setLessons(parsed.lessons);
          setOtherTasks(
            Array.isArray(parsed.otherTasks)
              ? parsed.otherTasks
              : DEFAULT_OTHER_EDUCATIONAL_TASKS[grade]
          );
          return;
        }
      }
    } catch (_) {}

    setLessons(getEducationalPlanLessons(grade, effectiveOrientation));
    setOtherTasks(DEFAULT_OTHER_EDUCATIONAL_TASKS[grade].map((t) => ({ ...t })));
    setEditingRowId(null);
    setEditDraft(null);
  }, [grade, orientation]);

  const saveCustomPlanToLocal = (
    nextLessons: EducationalPlanLessonRow[],
    nextOtherTasks: OtherEducationalTaskRow[]
  ) => {
    const effectiveOrientation = grade === 'Lớp 10' ? 'Chung' : orientation === 'Chung' ? 'ICT' : orientation;
    const storageKey = `${STORAGE_KEY_PREFIX}${grade}_${effectiveOrientation}`;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          lessons: nextLessons,
          otherTasks: nextOtherTasks,
          updatedAt: new Date().toISOString(),
        })
      );
    } catch (_) {}
  };

  const handleResetDefault = () => {
    const effectiveOrientation = grade === 'Lớp 10' ? 'Chung' : orientation === 'Chung' ? 'ICT' : orientation;
    const storageKey = `${STORAGE_KEY_PREFIX}${grade}_${effectiveOrientation}`;
    try {
      localStorage.removeItem(storageKey);
    } catch (_) {}
    setLessons(getEducationalPlanLessons(grade, effectiveOrientation));
    setOtherTasks(DEFAULT_OTHER_EDUCATIONAL_TASKS[grade].map((t) => ({ ...t })));
    setEditingRowId(null);
    setEditDraft(null);
  };

  const filteredLessons = useMemo(() => {
    return lessons.filter((row) => {
      if (semesterFilter !== 'ALL' && row.semester !== semesterFilter) {
        return false;
      }
      if (modeFilter === 'ATM_ALL' && !row.atmLevel && row.atmGroups.length === 0) {
        return false;
      }
      if (modeFilter === 'ATM_B' && row.atmLevel !== 'B') {
        return false;
      }
      if (
        modeFilter === 'AI_FOCUS' &&
        !row.atmGroups.includes('ATM7') &&
        !row.nlsCodes.some((c) => c.startsWith('6.')) &&
        !row.lessonTitle.toLowerCase().includes('trí tuệ nhân tạo') &&
        !row.lessonTitle.toLowerCase().includes('học máy')
      ) {
        return false;
      }
      if (selectedAtmGroup !== 'ALL' && !row.atmGroups.includes(selectedAtmGroup)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = row.lessonTitle.toLowerCase().includes(q);
        const matchTopic = row.topic.toLowerCase().includes(q);
        const matchNls = row.nlsCodes.some((c) => c.toLowerCase().includes(q));
        const matchAtm = row.atmGroups.some((g) => g.toLowerCase().includes(q));
        const matchReq =
          row.subjectRequirement.toLowerCase().includes(q) ||
          (row.atmRequirement || '').toLowerCase().includes(q) ||
          row.aiIntegration2422.toLowerCase().includes(q);
        return matchTitle || matchTopic || matchNls || matchAtm || matchReq;
      }
      return true;
    });
  }, [lessons, semesterFilter, modeFilter, selectedAtmGroup, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const totalPeriods = lessons.reduce((sum, l) => sum + (l.periodCount || 0), 0);
    const mandatoryAtmCount = lessons.filter((l) => l.atmLevel === 'B').length;
    const recommendedAtmCount = lessons.filter((l) => l.atmLevel === 'KK').length;
    const uniqueNlsCodes = new Set<string>();
    lessons.forEach((l) => l.nlsCodes.forEach((c) => uniqueNlsCodes.add(c)));
    return {
      totalPeriods,
      mandatoryAtmCount,
      recommendedAtmCount,
      uniqueNlsCount: uniqueNlsCodes.size,
    };
  }, [lessons]);

  const handleStartEditRow = (row: EducationalPlanLessonRow) => {
    setEditingRowId(row.id);
    setEditDraft({
      ...row,
      atmGroups: [...row.atmGroups],
      nlsCodes: [...row.nlsCodes],
    });
  };

  const handleSaveEditRow = () => {
    if (!editDraft) return;
    const next = lessons.map((r) => (r.id === editDraft.id ? editDraft : r));
    setLessons(next);
    saveCustomPlanToLocal(next, otherTasks);
    setEditingRowId(null);
    setEditDraft(null);
  };

  const handleUpdateOtherTask = (id: string, field: keyof OtherEducationalTaskRow, value: string) => {
    const next = otherTasks.map((t) => (t.id === id ? { ...t, [field]: value } : t));
    setOtherTasks(next);
    saveCustomPlanToLocal(lessons, next);
  };

  const handleAddOtherTask = () => {
    const newTask: OtherEducationalTaskRow = {
      id: `task-custom-${Date.now()}`,
      stt: otherTasks.length + 1,
      content: 'Hoạt động chuyên môn / Câu lạc bộ Tin học & Công dân số',
      targetAudience: `Học sinh ${grade}`,
      timeline: 'Trong năm học',
      location: 'Phòng thực hành Tin học',
      expectedProductAndIntegration:
        'Sản phẩm học tập tích hợp Năng lực số (CV 3456), ứng dụng AI có trách nhiệm (CV 2422) và An toàn mạng toàn diện.',
    };
    const next = [...otherTasks, newTask];
    setOtherTasks(next);
    saveCustomPlanToLocal(lessons, next);
  };

  const handleDeleteOtherTask = (id: string) => {
    const next = otherTasks
      .filter((t) => t.id !== id)
      .map((t, idx) => ({ ...t, stt: idx + 1 }));
    setOtherTasks(next);
    saveCustomPlanToLocal(lessons, next);
  };

  const handleExportDocx = async () => {
    setIsExportingDocx(true);
    try {
      const effectiveOrientation = grade === 'Lớp 10' ? 'Chung' : orientation === 'Chung' ? 'ICT' : orientation;
      const planObj: TeacherEducationalPlanPL3 = {
        schoolName,
        departmentName,
        teacherName,
        schoolYear,
        subject: 'Tin học',
        grade,
        orientation: effectiveOrientation,
        textbook,
        lessons,
        otherTasks,
      };
      const blob = await generateEducationalPlanPL3Docx(planObj, semesterFilter);
      const orientSuffix = grade === 'Lớp 10' ? '' : `_${effectiveOrientation}`;
      const semSuffix = semesterFilter === 'ALL' ? 'Ca_Nam' : semesterFilter;
      const fileName = `Ke_Hoach_Giao_Duc_PL3_CV5512_Tin_${grade.replace(/\s+/g, '')}${orientSuffix}_${semSuffix}.docx`;
      FileSaver.saveAs(blob, fileName);
    } catch (error) {
      console.error('Export KHGD docx error:', error);
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const orientationTitle =
    grade === 'Lớp 10'
      ? 'Chương trình GDPT 2018 (70 tiết)'
      : orientation === 'CS'
      ? 'Định hướng Khoa học máy tính - CS (70 tiết)'
      : 'Định hướng Tin học ứng dụng - ICT (70 tiết)';

  return (
    <div className="space-y-6">
      {/* Control & Filter Panel (Hidden when printing) */}
      <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-5 print:hidden space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shrink-0">
              <CalendarRange className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  KẾ HOẠCH GIÁO DỤC CỦA GIÁO VIÊN (PHỤ LỤC 3 – CÔNG VĂN 5512)
                </h2>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  Chuẩn PL3 CV 5512 • CV 3456 • CV 2422 • Phụ lục 6 ATM
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 text-justify">
                Xây dựng Kế hoạch dạy học môn Tin học THPT (Lớp 10, 11, 12) theo mẫu Phụ lục 3 Công văn 5512/BGDĐT-GDTrH,
                tích hợp đầy đủ mã chỉ báo Năng lực số bậc NC1 (Công văn 3456 & Thông tư 02/2025/TT-BGDĐT), định hướng sử dụng AI
                có trách nhiệm (Công văn 2422) và các địa chỉ Giáo dục An toàn mạng toàn diện bắt buộc [B] / khuyến khích [KK] (Bảng 7.1 & Phụ lục 6).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportDocx}
              disabled={isExportingDocx}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center gap-2 disabled:opacity-50"
            >
              <FileDown className="w-4 h-4" />
              <span>{isExportingDocx ? 'Đang xuất Word...' : 'Tải xuống Word (.docx) PL3 CV 5512'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>In Kế hoạch GD (A4)</span>
            </button>
          </div>
        </div>

        {/* Administrative Info Inputs (Phụ lục 3 CV 5512) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Tên Trường THPT:</label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
              placeholder="Ví dụ: TRƯỜNG THPT CHUYÊN..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Tổ chuyên môn:</label>
            <input
              type="text"
              value={departmentName}
              onChange={(e) => setDepartmentName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
              placeholder="Ví dụ: TỔ TIN HỌC - CÔNG NGHỆ"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Họ và tên Giáo viên:</label>
            <input
              type="text"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
              placeholder="Nhập họ tên giáo viên"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Năm học:</label>
              <input
                type="text"
                value={schoolYear}
                onChange={(e) => setSchoolYear(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Bộ SGK:</label>
              <input
                type="text"
                value={textbook}
                onChange={(e) => setTextbook(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Grade, Orientation, Semester & Filter Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Chọn Khối lớp */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">1. Chọn Khối lớp:</label>
            <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
              {(['Lớp 10', 'Lớp 11', 'Lớp 12'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGrade(g)}
                  className={`py-2 px-2.5 rounded-lg font-bold text-xs transition ${
                    grade === g
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Chọn Định hướng (ICT / CS) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              2. Định hướng chương trình:
            </label>
            {grade === 'Lớp 10' ? (
              <div className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Chương trình chung GDPT 2018</span>
                <span className="text-[11px] text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  70 tiết
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setOrientation('ICT')}
                  className={`py-2 px-2 rounded-lg font-bold text-xs transition ${
                    orientation !== 'CS'
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Tin học ứng dụng (ICT)
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('CS')}
                  className={`py-2 px-2 rounded-lg font-bold text-xs transition ${
                    orientation === 'CS'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Khoa học máy tính (CS)
                </button>
              </div>
            )}
          </div>

          {/* 3. Chọn Học kì */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">3. Thời lượng / Học kì:</label>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setSemesterFilter('ALL')}
                className={`py-2 px-2 rounded-lg font-bold text-xs transition ${
                  semesterFilter === 'ALL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cả năm (70T)
              </button>
              <button
                type="button"
                onClick={() => setSemesterFilter('HK1')}
                className={`py-2 px-2 rounded-lg font-bold text-xs transition ${
                  semesterFilter === 'HK1'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Học kì I (36T)
              </button>
              <button
                type="button"
                onClick={() => setSemesterFilter('HK2')}
                className={`py-2 px-2 rounded-lg font-bold text-xs transition ${
                  semesterFilter === 'HK2'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Học kì II (34T)
              </button>
            </div>
          </div>

          {/* 4. Chế độ lọc địa chỉ tích hợp */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              4. Chế độ xem địa chỉ tích hợp:
            </label>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:border-teal-600 focus:outline-none"
            >
              <option value="ALL">Toàn bộ PPCT Phụ lục 3 CV 5512 (Đầy đủ 70 tiết)</option>
              <option value="ATM_ALL">Bảng 7.1: Các bài có địa chỉ An toàn mạng [B] & [KK]</option>
              <option value="ATM_B">Chỉ các bài bắt buộc [B] tích hợp An toàn mạng</option>
              <option value="AI_FOCUS">Các bài trọng tâm tích hợp AI (CV 2422 & ATM7)</option>
            </select>
          </div>
        </div>

        {/* Search & ATM Group Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5 text-teal-600" />
              <span>Nhóm ATM:</span>
            </span>
            {(['ALL', 'ATM1', 'ATM2', 'ATM3', 'ATM4', 'ATM5', 'ATM6', 'ATM7', 'ATM8'] as const).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setSelectedAtmGroup(grp)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition border ${
                  selectedAtmGroup === grp
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {grp === 'ALL' ? 'Tất cả' : grp}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên bài, mã NLS (4.1.NC1a), ATM..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs font-medium focus:border-teal-600 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAtmReference((prev) => !prev)}
              className="px-3 py-1.5 rounded-xl border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-900 font-bold text-xs flex items-center gap-1.5 transition shrink-0"
              title="Xem giải thích 8 nhóm năng lực An toàn mạng toàn diện (ATM1 - ATM8) & Tài liệu tập huấn gốc"
            >
              <Info className="w-3.5 h-3.5 text-teal-700" />
              <span>Tra cứu mã ATM & Tài liệu Bộ</span>
            </button>
            <button
              type="button"
              onClick={handleResetDefault}
              className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs flex items-center gap-1 transition shrink-0"
              title="Khôi phục dữ liệu gốc theo Phụ lục 6 & Bảng 7.1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Mặc định</span>
            </button>
          </div>
        </div>

        {/* Summary Metrics & Reference Drawer */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-600 text-white">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-emerald-800">Tổng thời lượng PPCT</div>
              <div className="text-sm font-black text-emerald-950">
                {stats.totalPeriods} tiết / 35 tuần
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-600 text-white">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-rose-800">Địa chỉ ATM Bắt buộc [B]</div>
              <div className="text-sm font-black text-rose-950">
                {stats.mandatoryAtmCount} bài trọng tâm [B]
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-600 text-white">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-sky-800">Địa chỉ ATM Khuyến khích [KK]</div>
              <div className="text-sm font-black text-sky-950">
                {stats.recommendedAtmCount} bài mở rộng [KK]
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-200 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-600 text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-indigo-800">Chỉ báo NLS (CV 3456) & AI</div>
              <div className="text-sm font-black text-indigo-950">
                {stats.uniqueNlsCount} mã chỉ báo NC1 + CV 2422
              </div>
            </div>
          </div>
        </div>

        {showAtmReference && (
          <div className="p-4 rounded-xl bg-slate-50 border border-teal-200 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <span className="font-bold text-teal-900">
                8 Nhóm năng lực Giáo dục An toàn mạng toàn diện (ATM1 – ATM8) & Khung Năng lực số Bậc 5 (NC1 – THPT):
              </span>
              <a
                href="/assets/aistudio/Tin_hoc_THPT_9117e487.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Mở PDF Tài liệu tập huấn Bộ GD&ĐT (Bảng 7.1 & Phụ lục 6)</span>
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {Object.entries(ATM_GROUP_DESCRIPTIONS).map(([code, desc]) => (
                <div
                  key={code}
                  className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-justify"
                >
                  <span className="font-black text-teal-800 mr-1.5">[{code}]</span>
                  <span>{desc}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Printable Document Area (Phụ lục 3 Công văn 5512) */}
      <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-5 sm:p-8 print:shadow-none print:border-none print:p-0 text-slate-900">
        {/* Document Header (Chuẩn Phụ lục 3 Công văn 5512) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b-2 border-slate-800 mb-6 text-center">
          <div className="space-y-1">
            <div className="font-bold text-xs sm:text-sm uppercase">{schoolName}</div>
            <div className="font-bold text-xs sm:text-sm uppercase underline underline-offset-4">
              {departmentName}
            </div>
            <div className="text-xs sm:text-sm font-semibold pt-1">
              Họ và tên giáo viên: <span className="font-bold">{teacherName}</span>
            </div>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-xs sm:text-sm uppercase">
              CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </div>
            <div className="font-bold text-xs sm:text-sm underline underline-offset-4">
              Độc lập - Tự do - Hạnh phúc
            </div>
            <div className="text-[11px] italic text-slate-600 pt-1">
              (Kèm theo Phụ lục 3 – Công văn số 5512/BGDĐT-GDTrH)
            </div>
          </div>
        </div>

        {/* Document Title */}
        <div className="text-center space-y-1.5 mb-6">
          <h1 className="text-lg sm:text-2xl font-black uppercase tracking-tight text-slate-900">
            KẾ HOẠCH GIÁO DỤC CỦA GIÁO VIÊN
          </h1>
          <div className="text-sm sm:text-base font-bold uppercase text-slate-800">
            MÔN HỌC: TIN HỌC – {grade.toUpperCase()} ({orientationTitle.toUpperCase()})
          </div>
          <div className="text-xs sm:text-sm font-semibold text-slate-700">
            Bộ sách: <span className="font-bold">{textbook}</span> • Năm học:{' '}
            <span className="font-bold">{schoolYear}</span>
          </div>
          <div className="text-xs italic text-slate-600 max-w-4xl mx-auto">
            (Tích hợp Khung Năng lực số theo Công văn 3456/BGDĐT-GDPT & Thông tư 02/2025/TT-BGDĐT;
            Ứng dụng Trí tuệ nhân tạo có trách nhiệm theo Công văn 2422/BGDĐT; Giáo dục An toàn mạng
            toàn diện theo Phụ lục 6 & Bảng 7.1 Tài liệu tập huấn Bộ GD&ĐT)
          </div>
        </div>

        {/* Section I: Kế hoạch dạy học (Phân phối chương trình) */}
        <div className="space-y-3 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-black uppercase text-slate-900">
              I. KẾ HOẠCH DẠY HỌC (PHÂN PHỐI CHƯƠNG TRÌNH)
            </h2>
            <div className="text-xs text-slate-600 italic">
              Kí hiệu: <strong className="text-rose-700">[B]</strong> Bắt buộc •{' '}
              <strong className="text-sky-700">[KK]</strong> Khuyến khích •{' '}
              <strong className="text-teal-700">NC1</strong> Năng lực số Bậc 5 (THPT)
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-400 rounded-xl print:overflow-visible print:rounded-none">
            <table className="w-full border-collapse text-xs sm:text-[13px] leading-relaxed">
              <thead>
                <tr className="bg-slate-100 text-slate-900 border-b border-slate-400">
                  <th className="border-r border-slate-400 px-2 py-2.5 text-center font-bold w-10">
                    STT
                  </th>
                  <th className="border-r border-slate-400 px-3 py-2.5 text-left font-bold min-w-[180px] w-[18%]">
                    Bài học / Chủ đề
                  </th>
                  <th className="border-r border-slate-400 px-2 py-2.5 text-center font-bold w-24">
                    Số tiết
                    <div className="text-[10px] font-normal text-slate-600">(Tiết PPCT)</div>
                  </th>
                  <th className="border-r border-slate-400 px-2 py-2.5 text-center font-bold w-24">
                    Thời điểm
                  </th>
                  <th className="border-r border-slate-400 px-2.5 py-2.5 text-left font-bold min-w-[150px] w-[14%]">
                    Thiết bị dạy học & Học liệu
                  </th>
                  <th className="border-r border-slate-400 px-2 py-2.5 text-center font-bold w-28">
                    Địa điểm dạy học
                  </th>
                  <th className="border-r border-slate-400 px-3 py-2.5 text-left font-bold min-w-[280px] w-[30%]">
                    Yêu cầu cần đạt (Tích hợp YCCĐ Môn học, [Yêu cầu An toàn mạng toàn diện - ATM] & AI CV 2422)
                  </th>
                  <th className="border-r border-slate-400 px-2.5 py-2.5 text-left font-bold min-w-[180px] w-[17%]">
                    Chỉ báo NLS (CV 3456), Mã ATM & Minh chứng đánh giá
                  </th>
                  <th className="px-2 py-2.5 text-center font-bold w-24 print:hidden">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {filteredLessons.map((row, idx) => {
                  const isEditing = editingRowId === row.id && editDraft !== null;

                  if (isEditing && editDraft) {
                    return (
                      <tr key={row.id} className="bg-amber-50/70">
                        <td className="border-r border-slate-300 px-2 py-2 text-center font-bold">
                          {idx + 1}
                        </td>
                        <td className="border-r border-slate-300 px-2 py-2 space-y-1.5">
                          <input
                            type="text"
                            value={editDraft.lessonTitle}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, lessonTitle: e.target.value })
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 text-xs font-bold bg-white"
                            placeholder="Tên bài học"
                          />
                          <input
                            type="text"
                            value={editDraft.topic}
                            onChange={(e) => setEditDraft({ ...editDraft, topic: e.target.value })}
                            className="w-full px-2 py-1 rounded border border-slate-300 text-[11px] bg-white"
                            placeholder="Chủ đề"
                          />
                        </td>
                        <td className="border-r border-slate-300 px-2 py-2 space-y-1">
                          <input
                            type="text"
                            value={editDraft.periods}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, periods: e.target.value })
                            }
                            className="w-full px-1.5 py-1 rounded border border-slate-300 text-xs text-center font-bold bg-white"
                            placeholder="2 LT"
                          />
                          <input
                            type="text"
                            value={editDraft.ppct}
                            onChange={(e) => setEditDraft({ ...editDraft, ppct: e.target.value })}
                            className="w-full px-1.5 py-1 rounded border border-slate-300 text-[11px] text-center bg-white"
                            placeholder="Tiết PPCT"
                          />
                        </td>
                        <td className="border-r border-slate-300 px-2 py-2">
                          <input
                            type="text"
                            value={editDraft.week}
                            onChange={(e) => setEditDraft({ ...editDraft, week: e.target.value })}
                            className="w-full px-1.5 py-1 rounded border border-slate-300 text-xs text-center bg-white"
                          />
                        </td>
                        <td className="border-r border-slate-300 px-2 py-2">
                          <textarea
                            rows={4}
                            value={editDraft.equipment}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, equipment: e.target.value })
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                          />
                        </td>
                        <td className="border-r border-slate-300 px-2 py-2">
                          <input
                            type="text"
                            value={editDraft.location}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, location: e.target.value })
                            }
                            className="w-full px-1.5 py-1 rounded border border-slate-300 text-xs text-center bg-white"
                          />
                        </td>
                        <td className="border-r border-slate-300 px-2 py-2 space-y-1.5">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600">
                              YCCĐ Môn học:
                            </label>
                            <textarea
                              rows={2}
                              value={editDraft.subjectRequirement}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, subjectRequirement: e.target.value })
                              }
                              className="w-full px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-rose-700">
                              [Yêu cầu An toàn mạng toàn diện]:
                            </label>
                            <textarea
                              rows={3}
                              value={editDraft.atmRequirement || ''}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, atmRequirement: e.target.value })
                              }
                              className="w-full px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-indigo-700">
                              Tích hợp AI (CV 2422):
                            </label>
                            <textarea
                              rows={2}
                              value={editDraft.aiIntegration2422}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, aiIntegration2422: e.target.value })
                              }
                              className="w-full px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                            />
                          </div>
                        </td>
                        <td className="border-r border-slate-300 px-2 py-2 space-y-1.5">
                          <div>
                            <label className="block text-[10px] font-bold text-teal-800">
                              Mã NLS (cách nhau dấu phẩy):
                            </label>
                            <input
                              type="text"
                              value={editDraft.nlsCodes.join(', ')}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  nlsCodes: e.target.value
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                })
                              }
                              className="w-full px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600">
                                Mức ATM:
                              </label>
                              <select
                                value={editDraft.atmLevel || ''}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    atmLevel: (e.target.value || undefined) as any,
                                  })
                                }
                                className="w-full px-1 py-1 rounded border border-slate-300 text-xs bg-white"
                              >
                                <option value="">Không</option>
                                <option value="B">[B] Bắt buộc</option>
                                <option value="KK">[KK] Khuyến khích</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600">
                                Nhóm ATM:
                              </label>
                              <input
                                type="text"
                                value={editDraft.atmGroups.join(', ')}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    atmGroups: e.target.value
                                      .split(',')
                                      .map((s) => s.trim().toUpperCase())
                                      .filter(Boolean),
                                  })
                                }
                                className="w-full px-1.5 py-1 rounded border border-slate-300 text-xs bg-white"
                                placeholder="ATM4"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600">
                              Hoạt động & Minh chứng:
                            </label>
                            <textarea
                              rows={2}
                              value={editDraft.suggestedActivityAndEvidence || ''}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  suggestedActivityAndEvidence: e.target.value,
                                })
                              }
                              className="w-full px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                            />
                          </div>
                        </td>
                        <td className="px-2 py-2 text-center space-y-1.5 print:hidden">
                          <button
                            type="button"
                            onClick={handleSaveEditRow}
                            className="w-full px-2 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Lưu</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRowId(null);
                              setEditDraft(null);
                            }}
                            className="w-full px-2 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs flex items-center justify-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Huỷ</span>
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={row.id}
                      className={`transition ${
                        row.atmLevel === 'B'
                          ? 'bg-rose-50/35 hover:bg-rose-50/70'
                          : row.atmLevel === 'KK'
                          ? 'bg-sky-50/35 hover:bg-sky-50/70'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="border-r border-slate-300 px-2 py-2.5 text-center font-bold align-top">
                        {idx + 1}
                      </td>
                      <td className="border-r border-slate-300 px-3 py-2.5 align-top">
                        <div className="font-bold text-slate-900">{row.lessonTitle}</div>
                        <div className="text-[11px] text-slate-600 italic mt-0.5">{row.topic}</div>
                        {row.atmLevel && (
                          <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border bg-white border-slate-300">
                            <span
                              className={
                                row.atmLevel === 'B' ? 'text-rose-700' : 'text-sky-700'
                              }
                            >
                              [{row.atmLevel}] {row.atmLevel === 'B' ? 'Địa chỉ ATM Bắt buộc' : 'Địa chỉ ATM Khuyến khích'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="border-r border-slate-300 px-2 py-2.5 text-center align-top">
                        <div className="font-bold text-slate-900">{row.periods}</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          (Tiết {row.ppct})
                        </div>
                      </td>
                      <td className="border-r border-slate-300 px-2 py-2.5 text-center align-top font-semibold text-slate-800">
                        <div>{row.week}</div>
                        <div className="text-[10px] text-slate-500 font-normal">{row.semester}</div>
                      </td>
                      <td className="border-r border-slate-300 px-2.5 py-2.5 align-top text-justify text-slate-800">
                        {row.equipment}
                      </td>
                      <td className="border-r border-slate-300 px-2 py-2.5 text-center align-top text-slate-800">
                        {row.location}
                      </td>
                      <td className="border-r border-slate-300 px-3 py-2.5 align-top space-y-1.5 text-justify">
                        <div>
                          <span className="font-bold text-slate-900">• YCCĐ Môn học: </span>
                          <span className="text-slate-800">{row.subjectRequirement}</span>
                        </div>
                        {row.atmRequirement && (
                          <div className="p-2 rounded-lg bg-white/90 border border-rose-200/80 print:p-0 print:border-none">
                            <span
                              className={`font-bold italic ${
                                row.atmLevel === 'B' ? 'text-rose-700' : 'text-sky-700'
                              }`}
                            >
                              • [Yêu cầu An toàn mạng toàn diện]{' '}
                              {row.atmGroups.length > 0
                                ? `(${row.atmGroups.join(', ')} – mức [${row.atmLevel || 'KK'}])`
                                : ''}
                              :{' '}
                            </span>
                            <span className="text-slate-900">{row.atmRequirement}</span>
                          </div>
                        )}
                        {row.aiIntegration2422 && (
                          <div>
                            <span className="font-bold text-indigo-800">
                              • Tích hợp AI (CV 2422):{' '}
                            </span>
                            <span className="text-slate-800">{row.aiIntegration2422}</span>
                          </div>
                        )}
                      </td>
                      <td className="border-r border-slate-300 px-2.5 py-2.5 align-top space-y-2">
                        {row.nlsCodes.length > 0 && (
                          <div>
                            <div className="text-[11px] font-bold text-slate-700 mb-1">
                              Chỉ báo NLS (CV 3456):
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {row.nlsCodes.map((code) => (
                                <span
                                  key={code}
                                  className="px-1.5 py-0.5 rounded bg-teal-50 border border-teal-300 text-teal-900 font-mono font-bold text-[11px]"
                                >
                                  {code}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {row.atmGroups.length > 0 && (
                          <div>
                            <div className="text-[11px] font-bold text-slate-700 mb-1">
                              Mã An toàn mạng:
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {row.atmGroups.map((g) => (
                                <span
                                  key={g}
                                  className={`px-1.5 py-0.5 rounded font-bold text-[11px] border ${
                                    row.atmLevel === 'B'
                                      ? 'bg-rose-100 border-rose-300 text-rose-900'
                                      : 'bg-sky-100 border-sky-300 text-sky-900'
                                  }`}
                                >
                                  {row.atmLevel ? `[${row.atmLevel}] ` : ''}
                                  {g}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {row.suggestedActivityAndEvidence && (
                          <div className="text-[11px] text-slate-700 text-justify pt-1 border-t border-slate-200">
                            <span className="font-bold italic text-slate-900">
                              Gợi ý HĐ & Minh chứng:{' '}
                            </span>
                            <span>{row.suggestedActivityAndEvidence}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-center align-top space-y-1.5 print:hidden">
                        <button
                          type="button"
                          onClick={() => handleStartEditRow(row)}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1 transition"
                          title="Chỉnh sửa nội dung dòng này"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Sửa</span>
                        </button>
                        {onOpenLessonPlanFromRow &&
                          !row.lessonTitle.toLowerCase().includes('kiểm tra') && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenLessonPlanFromRow(grade, row.topic, row.lessonTitle)
                              }
                              className="w-full px-2 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] flex items-center justify-center gap-1 transition shadow-2xs"
                              title="Chuyển sang soạn Kế hoạch bài dạy (Mẫu 5512) cho bài học này"
                            >
                              <BookOpen className="w-3 h-3" />
                              <span>Soạn KHBD</span>
                            </button>
                          )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section II: Nhiệm vụ giáo dục khác (Phụ lục 3 Công văn 5512) */}
        <div className="space-y-3 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-black uppercase text-slate-900">
              II. NHIỆM VỤ GIÁO DỤC KHÁC (CÂU LẠC BỘ CÔNG DÂN SỐ, BỒI DƯỠNG HSG, HỖ TRỢ ĐỒNG NGHIỆP...)
            </h2>
            <button
              type="button"
              onClick={handleAddOtherTask}
              className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 font-bold text-xs flex items-center gap-1.5 print:hidden transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm nhiệm vụ khác</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-400 rounded-xl print:overflow-visible print:rounded-none">
            <table className="w-full border-collapse text-xs sm:text-[13px] leading-relaxed">
              <thead>
                <tr className="bg-slate-100 text-slate-900 border-b border-slate-400">
                  <th className="border-r border-slate-400 px-2 py-2.5 text-center font-bold w-10">
                    STT
                  </th>
                  <th className="border-r border-slate-400 px-3 py-2.5 text-left font-bold w-[24%]">
                    Nội dung công việc
                  </th>
                  <th className="border-r border-slate-400 px-3 py-2.5 text-left font-bold w-[18%]">
                    Đối tượng
                  </th>
                  <th className="border-r border-slate-400 px-2.5 py-2.5 text-center font-bold w-[14%]">
                    Thời gian thực hiện
                  </th>
                  <th className="border-r border-slate-400 px-2.5 py-2.5 text-center font-bold w-[12%]">
                    Địa điểm
                  </th>
                  <th className="border-r border-slate-400 px-3 py-2.5 text-left font-bold w-[28%]">
                    Sản phẩm dự kiến & Tích hợp NLS - ATM - AI
                  </th>
                  <th className="px-2 py-2.5 text-center font-bold w-12 print:hidden">Xoá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {otherTasks.map((task, idx) => (
                  <tr key={task.id} className="hover:bg-slate-50">
                    <td className="border-r border-slate-300 px-2 py-2.5 text-center font-bold align-top">
                      {idx + 1}
                    </td>
                    <td className="border-r border-slate-300 px-3 py-2.5 align-top text-justify font-semibold text-slate-900">
                      <div
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          handleUpdateOtherTask(task.id, 'content', e.currentTarget.textContent || '')
                        }
                        className="focus:outline-teal-600 focus:bg-amber-50/40 rounded px-1"
                      >
                        {task.content}
                      </div>
                    </td>
                    <td className="border-r border-slate-300 px-3 py-2.5 align-top text-justify text-slate-800">
                      <div
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          handleUpdateOtherTask(
                            task.id,
                            'targetAudience',
                            e.currentTarget.textContent || ''
                          )
                        }
                        className="focus:outline-teal-600 focus:bg-amber-50/40 rounded px-1"
                      >
                        {task.targetAudience}
                      </div>
                    </td>
                    <td className="border-r border-slate-300 px-2.5 py-2.5 align-top text-center text-slate-800">
                      <div
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          handleUpdateOtherTask(
                            task.id,
                            'timeline',
                            e.currentTarget.textContent || ''
                          )
                        }
                        className="focus:outline-teal-600 focus:bg-amber-50/40 rounded px-1"
                      >
                        {task.timeline}
                      </div>
                    </td>
                    <td className="border-r border-slate-300 px-2.5 py-2.5 align-top text-center text-slate-800">
                      <div
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          handleUpdateOtherTask(
                            task.id,
                            'location',
                            e.currentTarget.textContent || ''
                          )
                        }
                        className="focus:outline-teal-600 focus:bg-amber-50/40 rounded px-1"
                      >
                        {task.location}
                      </div>
                    </td>
                    <td className="border-r border-slate-300 px-3 py-2.5 align-top text-justify text-slate-800">
                      <div
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          handleUpdateOtherTask(
                            task.id,
                            'expectedProductAndIntegration',
                            e.currentTarget.textContent || ''
                          )
                        }
                        className="focus:outline-teal-600 focus:bg-amber-50/40 rounded px-1"
                      >
                        {task.expectedProductAndIntegration}
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-center align-top print:hidden">
                      <button
                        type="button"
                        onClick={() => handleDeleteOtherTask(task.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition"
                        title="Xoá nhiệm vụ này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signature Footer (Chuẩn Phụ lục 3 Công văn 5512) */}
        <div className="grid grid-cols-2 gap-6 pt-4 text-center text-xs sm:text-sm">
          <div className="space-y-16">
            <div>
              <div className="font-bold uppercase">TỔ TRƯỞNG CHUYÊN MÔN</div>
              <div className="text-xs italic text-slate-600">(Ký và ghi rõ họ tên)</div>
            </div>
            <div className="font-bold text-slate-400">........................................</div>
          </div>
          <div className="space-y-16">
            <div>
              <div className="text-xs italic text-slate-600 mb-1">
                ............, ngày ...... tháng ...... năm 202...
              </div>
              <div className="font-bold uppercase">GIÁO VIÊN</div>
              <div className="text-xs italic text-slate-600">(Ký và ghi rõ họ tên)</div>
            </div>
            <div className="font-bold text-slate-900">
              {teacherName.replace(/^(?:Thầy\s+giáo|Cô\s+giáo|Thầy|Cô)\s+/i, '').trim()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
