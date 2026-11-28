import React, { useState, useMemo, useEffect } from 'react';
import {
  GraduationCap,
  Users,
  TrendingUp,
  TrendingDown,
  Minus,
  Award,
  AlertTriangle,
  CheckCircle2,
  Search,
  Filter,
  Download,
  Printer,
  Eye,
  BookOpen,
  Clock,
  Sparkles,
  ChevronRight,
  Calendar,
  BarChart2,
  ArrowUpDown,
  FileSpreadsheet,
  Layers,
  X,
  FileText,
  Check,
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  ChevronDown
} from 'lucide-react';
import { ExamSubmission, PublishedExam } from '../types';
import { exportClassProgressMatrixToXLSX, ClassMatrixExportStudent, ClassMatrixExportExam } from '../utils/excelExport';
import { exportCombinedStudentExamsToPDF, formatTeacherSubjectName } from '../utils/pdfEvidenceExport';

interface ClassroomManagerProps {
  allSubmissions: ExamSubmission[];
  exams: PublishedExam[];
  onInspectSubmission: (sub: ExamSubmission) => void;
  onSelectExam?: (exam: PublishedExam) => void;
  currentUser?: any;
}

export interface StudentProgressRecord {
  id: string; // key: name_class or code
  name: string;
  className: string;
  studentIdCode?: string;
  submissions: ExamSubmission[];
  examScores: Record<string, { score: number; sub: ExamSubmission } | null>;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  examsTakenCount: number;
  totalExamsCount: number;
  completionRate: number; // percentage
  trend: 'improving' | 'declining' | 'stable';
  trendDiff: number;
  rank: 'Xuất sắc' | 'Giỏi' | 'Khá' | 'Trung bình' | 'Cần phụ đạo';
  screenExitsTotal: number;
  mcCorrectRate: number; // percentage
  tfCorrectRate: number; // percentage
}

export const ClassroomManager: React.FC<ClassroomManagerProps> = ({
  allSubmissions,
  exams,
  onInspectSubmission,
  onSelectExam,
  currentUser,
}) => {
  // Extract all distinct class names from submissions
  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    for (const sub of allSubmissions) {
      const c = (sub.studentClass || '').trim();
      if (c) set.add(c);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  }, [allSubmissions]);

  // Selected class (defaults to first available class or 'ALL')
  const [selectedClass, setSelectedClass] = useState<string>('ALL');

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'ALL' | '10' | '11' | '12'>('ALL');
  const [rankFilter, setRankFilter] = useState<'ALL' | 'Xuất sắc' | 'Giỏi' | 'Khá' | 'Trung bình' | 'Cần phụ đạo'>('ALL');
  const [trendFilter, setTrendFilter] = useState<'ALL' | 'improving' | 'declining' | 'stable'>('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'average' | 'trend' | 'completion'>('average');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Student academic profile modal state
  const [inspectingStudent, setInspectingStudent] = useState<StudentProgressRecord | null>(null);
  const [isExportingClassPdf, setIsExportingClassPdf] = useState(false);

  // Persistent teacher pedagogical notes stored in localStorage
  const teacherNotesKey = `teacher_student_notes_${currentUser?.id || 'default'}`;
  const [teacherNotes, setTeacherNotes] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(teacherNotesKey);
      return saved ? JSON.parse(saved) : {};
    } catch (_) {
      return {};
    }
  });

  const [studentNoteInput, setStudentNoteInput] = useState('');

  // When opening student modal, pre-fill teacher note
  useEffect(() => {
    if (inspectingStudent) {
      setStudentNoteInput(teacherNotes[inspectingStudent.id] || '');
    }
  }, [inspectingStudent, teacherNotes]);

  const handleSaveStudentNote = () => {
    if (!inspectingStudent) return;
    const updated = {
      ...teacherNotes,
      [inspectingStudent.id]: studentNoteInput.trim(),
    };
    setTeacherNotes(updated);
    try {
      localStorage.setItem(teacherNotesKey, JSON.stringify(updated));
    } catch (_) {}
  };

  // List of relevant exams for current view (chronologically sorted)
  const classRelevantExams = useMemo(() => {
    // If selectedClass !== 'ALL', find exams that have submissions from this class
    const examMap = new Map<string, PublishedExam>();
    const submissionsForScope = selectedClass === 'ALL'
      ? allSubmissions
      : allSubmissions.filter(s => (s.studentClass || '').trim().toLowerCase() === selectedClass.trim().toLowerCase());

    for (const sub of submissionsForScope) {
      const eId = (sub.examId || '').trim().toUpperCase();
      const matched = exams.find(e => (e.id || '').trim().toUpperCase() === eId);
      if (matched && !examMap.has(matched.id)) {
        examMap.set(matched.id, matched);
      } else if (!examMap.has(eId)) {
        // Fallback placeholder exam if not found in exams array
        examMap.set(eId, {
          id: eId,
          title: sub.examTitle || `Bài kiểm tra ${eId}`,
          duration: 45,
          createdAt: sub.submittedAt || new Date().toISOString(),
          test: null,
          status: 'closed',
          allowReview: true,
        });
      }
    }

    return Array.from(examMap.values()).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [allSubmissions, exams, selectedClass]);

  // Compile all students and their multi-exam progression records
  const studentRecords = useMemo(() => {
    const submissionsForScope = selectedClass === 'ALL'
      ? allSubmissions
      : allSubmissions.filter(s => (s.studentClass || '').trim().toLowerCase() === selectedClass.trim().toLowerCase());

    // Group submissions by student unique key
    const studentGroups = new Map<string, ExamSubmission[]>();

    for (const sub of submissionsForScope) {
      const c = (sub.studentClass || '').trim();
      const n = (sub.studentName || '').trim();
      const code = (sub.studentIdCode || '').trim();
      if (!n) continue;

      const sKey = code ? `code_${code.toLowerCase()}` : `name_${n.toLowerCase()}_${c.toLowerCase()}`;
      const list = studentGroups.get(sKey) || [];
      list.push(sub);
      studentGroups.set(sKey, list);
    }

    const totalExamsCount = classRelevantExams.length;

    const records: StudentProgressRecord[] = [];

    for (const [sKey, subs] of studentGroups.entries()) {
      const latestSub = subs[subs.length - 1];
      const name = latestSub.studentName;
      const className = latestSub.studentClass;
      const studentIdCode = subs.find(s => s.studentIdCode)?.studentIdCode;

      // Map examId -> best score
      const examScores: Record<string, { score: number; sub: ExamSubmission } | null> = {};
      const examBestMap = new Map<string, { score: number; sub: ExamSubmission }>();

      for (const s of subs) {
        const eId = (s.examId || '').trim().toUpperCase();
        const currentBest = examBestMap.get(eId);
        if (!currentBest || s.result.totalScore > currentBest.score) {
          examBestMap.set(eId, { score: s.result.totalScore, sub: s });
        }
      }

      for (const e of classRelevantExams) {
        examScores[e.id] = examBestMap.get(e.id.trim().toUpperCase()) || null;
      }

      // Calculate score values in chronological order
      const chronologicalScores: number[] = [];
      for (const e of classRelevantExams) {
        const item = examScores[e.id];
        if (item) chronologicalScores.push(item.score);
      }

      const examsTakenCount = chronologicalScores.length;
      const averageScore = examsTakenCount > 0
        ? chronologicalScores.reduce((a, b) => a + b, 0) / examsTakenCount
        : 0;
      const highestScore = examsTakenCount > 0 ? Math.max(...chronologicalScores) : 0;
      const lowestScore = examsTakenCount > 0 ? Math.min(...chronologicalScores) : 0;
      const completionRate = totalExamsCount > 0 ? Math.round((examsTakenCount / totalExamsCount) * 100) : 100;

      // Trend calculation: compare second half vs first half or last vs first
      let trend: 'improving' | 'declining' | 'stable' = 'stable';
      let trendDiff = 0;
      if (chronologicalScores.length >= 2) {
        const lastScore = chronologicalScores[chronologicalScores.length - 1];
        const previousScore = chronologicalScores[chronologicalScores.length - 2];
        trendDiff = Number((lastScore - previousScore).toFixed(1));
        if (trendDiff >= 0.5) trend = 'improving';
        else if (trendDiff <= -0.5) trend = 'declining';
        else trend = 'stable';
      }

      // Academic Rank based on average score
      let rank: StudentProgressRecord['rank'] = 'Trung bình';
      if (averageScore >= 9.0) rank = 'Xuất sắc';
      else if (averageScore >= 8.0) rank = 'Giỏi';
      else if (averageScore >= 6.5) rank = 'Khá';
      else if (averageScore >= 5.0) rank = 'Trung bình';
      else rank = 'Cần phụ đạo';

      // Integrity & Question metrics
      let totalExits = 0;
      let totalMCCorrect = 0;
      let totalMCTotal = 0;
      let totalTFCorrect = 0;
      let totalTFTotal = 0;

      for (const s of subs) {
        totalExits += s.screenExitCount || 0;
        totalMCCorrect += s.result.mcCorrectCount || 0;
        totalMCTotal += s.result.mcTotalCount || 0;
        totalTFCorrect += s.result.tfCorrectCount || 0;
        totalTFTotal += s.result.tfTotalCount || 0;
      }

      const mcCorrectRate = totalMCTotal > 0 ? Math.round((totalMCCorrect / totalMCTotal) * 100) : 0;
      const tfCorrectRate = totalTFTotal > 0 ? Math.round((totalTFCorrect / totalTFTotal) * 100) : 0;

      records.push({
        id: sKey,
        name,
        className,
        studentIdCode,
        submissions: subs.sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()),
        examScores,
        averageScore,
        highestScore,
        lowestScore,
        examsTakenCount,
        totalExamsCount,
        completionRate,
        trend,
        trendDiff,
        rank,
        screenExitsTotal: totalExits,
        mcCorrectRate,
        tfCorrectRate,
      });
    }

    return records;
  }, [allSubmissions, selectedClass, classRelevantExams]);

  // Filter and sort students
  const filteredStudents = useMemo(() => {
    return studentRecords.filter(st => {
      // Search
      const search = searchTerm.trim().toLowerCase();
      const matchSearch =
        !search ||
        st.name.toLowerCase().includes(search) ||
        (st.studentIdCode && st.studentIdCode.toLowerCase().includes(search)) ||
        st.className.toLowerCase().includes(search);

      // Grade
      let matchGrade = true;
      if (gradeFilter !== 'ALL') {
        const cLower = st.className.toLowerCase();
        matchGrade = cLower.startsWith(gradeFilter) || cLower.includes(`khối ${gradeFilter}`) || cLower.includes(`k${gradeFilter}`);
      }

      // Rank
      const matchRank = rankFilter === 'ALL' || st.rank === rankFilter;

      // Trend
      const matchTrend = trendFilter === 'ALL' || st.trend === trendFilter;

      return matchSearch && matchGrade && matchRank && matchTrend;
    }).sort((a, b) => {
      let comp = 0;
      if (sortBy === 'name') {
        comp = a.name.localeCompare(b.name, 'vi');
      } else if (sortBy === 'average') {
        comp = b.averageScore - a.averageScore;
      } else if (sortBy === 'trend') {
        comp = b.trendDiff - a.trendDiff;
      } else if (sortBy === 'completion') {
        comp = b.completionRate - a.completionRate;
      }
      return sortOrder === 'desc' ? comp : -comp;
    });
  }, [studentRecords, searchTerm, gradeFilter, rankFilter, trendFilter, sortBy, sortOrder]);

  // Class Summary KPIs
  const classKpis = useMemo(() => {
    const totalStudents = studentRecords.length;
    if (totalStudents === 0) {
      return {
        totalStudents: 0,
        avgScore: 0,
        highestScore: 0,
        lowestScore: 0,
        countGioi: 0,
        countKha: 0,
        countTB: 0,
        countYeu: 0,
        improvingCount: 0,
        decliningCount: 0,
      };
    }

    const avgScore = Number((studentRecords.reduce((acc, s) => acc + s.averageScore, 0) / totalStudents).toFixed(2));
    const highestScore = Math.max(...studentRecords.map(s => s.highestScore));
    const lowestScore = Math.min(...studentRecords.map(s => s.lowestScore));

    const countGioi = studentRecords.filter(s => s.averageScore >= 8.0).length;
    const countKha = studentRecords.filter(s => s.averageScore >= 6.5 && s.averageScore < 8.0).length;
    const countTB = studentRecords.filter(s => s.averageScore >= 5.0 && s.averageScore < 6.5).length;
    const countYeu = studentRecords.filter(s => s.averageScore < 5.0).length;

    const improvingCount = studentRecords.filter(s => s.trend === 'improving').length;
    const decliningCount = studentRecords.filter(s => s.trend === 'declining').length;

    return {
      totalStudents,
      avgScore,
      highestScore,
      lowestScore,
      countGioi,
      countKha,
      countTB,
      countYeu,
      improvingCount,
      decliningCount,
    };
  }, [studentRecords]);

  // Top students (outstanding / improving)
  const topStudents = useMemo(() => {
    return [...studentRecords]
      .sort((a, b) => b.averageScore - a.averageScore)
      .slice(0, 5);
  }, [studentRecords]);

  // Students needing attention / support
  const strugglingStudents = useMemo(() => {
    return studentRecords
      .filter(s => s.averageScore < 5.0 || s.trend === 'declining')
      .sort((a, b) => a.averageScore - b.averageScore)
      .slice(0, 5);
  }, [studentRecords]);

  // Export class progress matrix to Excel (.xlsx)
  const handleExportExcel = () => {
    if (studentRecords.length === 0) {
      alert('Chưa có dữ liệu học sinh để xuất sổ theo dõi học tập.');
      return;
    }

    const exportExams: ClassMatrixExportExam[] = classRelevantExams.map(e => ({
      id: e.id,
      title: e.title,
      createdAt: e.createdAt,
    }));

    const exportStudents: ClassMatrixExportStudent[] = filteredStudents.map(st => {
      const scoresRecord: Record<string, number | null> = {};
      for (const e of classRelevantExams) {
        const item = st.examScores[e.id];
        scoresRecord[e.id] = item ? item.score : null;
      }
      return {
        name: st.name,
        className: st.className,
        studentIdCode: st.studentIdCode,
        scores: scoresRecord,
        averageScore: st.averageScore,
        trend: st.trend,
        rank: st.rank,
      };
    });

    exportClassProgressMatrixToXLSX(
      selectedClass === 'ALL' ? 'Toan_Truong' : selectedClass,
      exportExams,
      exportStudents,
      {
        fileName: `So_Theo_Doi_Hoc_Tap_${selectedClass === 'ALL' ? 'TongHop' : selectedClass}`,
        schoolName: 'SỞ GIÁO DỤC VÀ ĐÀO TẠO - TRƯỜNG THPT',
      }
    );
  };

  // Gộp toàn bộ bài thi của học sinh trong lớp hiện tại thành 1 file .PDF duy nhất để tải về làm minh chứng
  const handleExportClassCombinedPDF = async (customSubs?: ExamSubmission[], customFileName?: string) => {
    const subsToExport =
      customSubs ||
      filteredStudents.flatMap(st => st.submissions);

    if (subsToExport.length === 0) {
      alert('Chưa có bài thi nào của học sinh để gộp và tải file PDF minh chứng.');
      return;
    }

    setIsExportingClassPdf(true);
    try {
      await exportCombinedStudentExamsToPDF(subsToExport, {
        examsList: exams,
        className: selectedClass,
        teacherName: currentUser?.fullName || 'Thầy Mai Thanh Vũ',
        teacherSubject: currentUser?.subject,
        fileName:
          customFileName ||
          `Minh_Chung_Bai_Thi_Lop_${selectedClass === 'ALL' ? 'Toan_Truong' : selectedClass}`,
      });
    } catch (err: any) {
      alert('Lỗi khi tạo file PDF minh chứng: ' + (err?.message || 'Lỗi hệ thống'));
    } finally {
      setIsExportingClassPdf(false);
    }
  };

  // Print classroom report
  const handlePrintReport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Trình duyệt đã chặn cửa sổ in. Vui lòng cho phép popup để in sổ theo dõi lớp học.');
      return;
    }

    const title = selectedClass === 'ALL' ? 'TOÀN TRƯỜNG' : `LỚP ${selectedClass}`;
    const dateStr = new Date().toLocaleDateString('vi-VN');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Sổ Theo Dõi Tiến Trình Học Tập - ${title}</title>
        <style>
          @page { size: A4 landscape; margin: 15mm; }
          body { font-family: 'Times New Roman', serif; font-size: 11pt; color: #111; margin: 0; padding: 10px; }
          .header-table { width: 100%; border: none; margin-bottom: 20px; }
          .header-table td { vertical-align: top; }
          .main-title { text-align: center; font-size: 15pt; font-weight: bold; text-transform: uppercase; margin-bottom: 4px; }
          .sub-title { text-align: center; font-size: 12pt; font-style: italic; margin-bottom: 16px; }
          table.data-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          table.data-table th, table.data-table td { border: 1px solid #333; padding: 6px 8px; font-size: 10pt; text-align: left; }
          table.data-table th { background: #f0f0f0; text-align: center; font-weight: bold; }
          .text-center { text-align: center !important; }
          .score-cell { font-weight: bold; text-align: center; }
          .summary-box { margin-top: 15px; font-size: 10.5pt; line-height: 1.6; }
          .signature-table { width: 100%; margin-top: 35px; border: none; text-align: center; }
          .signature-table td { width: 50%; border: none; vertical-align: top; }
        </style>
      </head>
      <body>
        <table class="header-table">
          <tr>
            <td style="width: 50%;">
              <strong>TRƯỜNG TRUNG HỌC PHỔ THÔNG</strong><br />
              <strong>TỔ BỘ MÔN: ${formatTeacherSubjectName(currentUser?.subject)}</strong>
            </td>
            <td style="width: 50%; text-align: right;">
              <strong>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</strong><br />
              <em>Độc lập - Tự do - Hạnh phúc</em>
            </td>
          </tr>
        </table>

        <div class="main-title">SỔ THEO DÕI TIẾN TRÌNH HỌC TẬP QUA CÁC BÀI KIỂM TRA</div>
        <div class="sub-title">Đối tượng: <strong>${title}</strong> • Ngày lập: ${dateStr}</div>

        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 35px;">STT</th>
              <th>Họ và tên học sinh</th>
              <th style="width: 60px;">Lớp</th>
              <th style="width: 80px;">Mã HS</th>
              ${classRelevantExams.map((e, idx) => `<th>Bài ${idx + 1}<br/><span style="font-size: 8pt; font-weight: normal;">${e.id}</span></th>`).join('')}
              <th style="width: 70px;">ĐTB</th>
              <th style="width: 75px;">Xu hướng</th>
              <th style="width: 85px;">Xếp loại</th>
            </tr>
          </thead>
          <tbody>
            ${filteredStudents.map((st, idx) => `
              <tr>
                <td class="text-center">${idx + 1}</td>
                <td><strong>${st.name}</strong></td>
                <td class="text-center">${st.className}</td>
                <td class="text-center">${st.studentIdCode || '—'}</td>
                ${classRelevantExams.map(e => {
                  const item = st.examScores[e.id];
                  const sc = item ? item.score.toFixed(1) : '—';
                  return `<td class="score-cell">${sc}</td>`;
                }).join('')}
                <td class="score-cell" style="color: #003399;">${st.averageScore.toFixed(2)}</td>
                <td class="text-center">${st.trend === 'improving' ? 'Tiến bộ ↗' : st.trend === 'declining' ? 'Cần lưu ý ↘' : 'Ổn định →'}</td>
                <td class="text-center"><strong>${st.rank}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="summary-box">
          <strong>* THỐNG KÊ CHUNG LỚP HỌC:</strong> Sĩ số theo dõi: <strong>${classKpis.totalStudents}</strong> học sinh | Điểm trung bình toàn lớp: <strong>${classKpis.avgScore}/10</strong><br />
          - Học sinh Giỏi & Xuất sắc (>= 8.0): <strong>${classKpis.countGioi}</strong> (${classKpis.totalStudents > 0 ? ((classKpis.countGioi / classKpis.totalStudents) * 100).toFixed(1) : 0}%)<br />
          - Học sinh Khá (6.5 - 7.9): <strong>${classKpis.countKha}</strong> (${classKpis.totalStudents > 0 ? ((classKpis.countKha / classKpis.totalStudents) * 100).toFixed(1) : 0}%)<br />
          - Học sinh Trung bình (5.0 - 6.4): <strong>${classKpis.countTB}</strong> (${classKpis.totalStudents > 0 ? ((classKpis.countTB / classKpis.totalStudents) * 100).toFixed(1) : 0}%)<br />
          - Học sinh Cần phụ đạo (< 5.0): <strong>${classKpis.countYeu}</strong> (${classKpis.totalStudents > 0 ? ((classKpis.countYeu / classKpis.totalStudents) * 100).toFixed(1) : 0}%)
        </div>

        <table class="signature-table">
          <tr>
            <td>
              <em>Ngày ...... tháng ...... năm 20...</em><br />
              <strong>HIỆU TRƯỞNG / TỔ TRƯỞNG CHUYÊN MÔN</strong><br /><br /><br /><br />
              (Ký và ghi rõ họ tên)
            </td>
            <td>
              <em>Ngày ...... tháng ...... năm 20...</em><br />
              <strong>GIÁO VIÊN PHỤ TRÁCH BỘ MÔN</strong><br /><br /><br /><br />
              <strong>${currentUser?.fullName || 'Thầy Mai Thanh Vũ'}</strong>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 400);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Banner & Class Selector */}
      <div className="bg-gradient-to-r from-indigo-700 via-purple-700 to-sky-700 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-white/15 backdrop-blur-md rounded-2xl border border-white/25 flex items-center justify-center flex-shrink-0 shadow-inner">
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white border border-white/30 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Theo dõi tiến trình học tập học sinh</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                Quản Lý Lớp Học & Tiến Trình Bài Kiểm Tra
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100 max-w-2xl mt-1 leading-relaxed">
                Theo dõi sự tiến bộ, điểm số qua từng bài kiểm tra, phát hiện học sinh xuất sắc và học sinh cần phụ đạo để có giải pháp sư phạm kịp thời.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => handleExportClassCombinedPDF()}
              disabled={studentRecords.length === 0 || isExportingClassPdf}
              className="px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2 disabled:opacity-50"
              title="Gộp toàn bộ các bài thi của học sinh trong lớp thành 1 file .PDF duy nhất để tải xuống làm minh chứng"
            >
              <FileText className="w-4 h-4" />
              <span>{isExportingClassPdf ? 'Đang tạo PDF...' : 'Tải gộp bài thi lớp (.pdf)'}</span>
            </button>
            <button
              onClick={handleExportExcel}
              disabled={studentRecords.length === 0}
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2 disabled:opacity-50"
              title="Xuất sổ theo dõi học tập của lớp ra file Microsoft Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Xuất Sổ Theo Dõi (.xlsx)</span>
            </button>
            <button
              onClick={handlePrintReport}
              disabled={studentRecords.length === 0}
              className="px-4 py-2.5 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-xl border border-white/30 transition flex items-center gap-2 disabled:opacity-50"
              title="In báo cáo tiến trình học tập lớp học ra giấy A4"
            >
              <Printer className="w-4 h-4" />
              <span>In Báo Cáo Lớp</span>
            </button>
          </div>
        </div>

        {/* Quick Class Selector Bar */}
        <div className="mt-6 pt-5 border-t border-white/20 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-indigo-100 mr-1 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-indigo-200" />
            <span>Chọn lớp học:</span>
          </span>

          <button
            onClick={() => setSelectedClass('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              selectedClass === 'ALL'
                ? 'bg-white text-indigo-900 shadow-md ring-2 ring-white/50'
                : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
            }`}
          >
            <span>Tất cả các lớp</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-900/30 font-black">
              {availableClasses.length} lớp
            </span>
          </button>

          {availableClasses.map(c => {
            const countStudents = new Set(
              allSubmissions
                .filter(s => (s.studentClass || '').trim().toLowerCase() === c.toLowerCase())
                .map(s => `${(s.studentName || '').toLowerCase()}_${(s.studentClass || '').toLowerCase()}`)
            ).size;

            return (
              <button
                key={c}
                onClick={() => setSelectedClass(c)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  selectedClass === c
                    ? 'bg-white text-indigo-900 shadow-md ring-2 ring-white/50'
                    : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                }`}
              >
                <span>Lớp {c}</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-900/30 font-black">
                  {countStudents} HS
                </span>
              </button>
            );
          })}

          {availableClasses.length === 0 && (
            <span className="text-xs text-indigo-200 italic">
              Chưa có dữ liệu lớp học từ các bài nộp.
            </span>
          )}
        </div>
      </div>

      {/* 2. Class KPIs & Highlights */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Học sinh theo dõi</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-slate-900">{classKpis.totalStudents}</span>
            <span className="text-xs text-slate-500 font-medium">học sinh</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Đã tham gia kiểm tra trực tuyến
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Điểm trung bình</span>
            <div className="p-2 bg-sky-50 text-sky-600 rounded-xl">
              <BarChart2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-3xl font-black text-sky-600">{classKpis.avgScore}</span>
            <span className="text-xs text-slate-400 font-bold">/ 10</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Cao nhất: <strong className="text-emerald-600">{classKpis.highestScore}</strong> • Thấp: <strong className="text-amber-600">{classKpis.lowestScore}</strong>
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Tiến trình học tập</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-emerald-600">+{classKpis.improvingCount}</span>
            <span className="text-xs text-slate-500 font-medium">HS tiến bộ</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {classKpis.decliningCount > 0 ? (
              <span className="text-rose-600 font-semibold">{classKpis.decliningCount} HS cần lưu ý điểm sụt</span>
            ) : (
              '100% học sinh duy trì điểm tốt'
            )}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Phân loại học lực</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-emerald-700">{classKpis.countGioi} Giỏi</span>
            <span className="text-xs text-slate-500 font-medium">• {classKpis.countKha} Khá</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {classKpis.countTB} TB • <strong className="text-rose-600">{classKpis.countYeu} cần phụ đạo</strong>
          </p>
        </div>
      </div>

      {/* 3. Pedagogical Actionable Insights (Học sinh tiến bộ & Học sinh cần phụ đạo) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top 5 Outstanding / Improving Students */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-amber-100 text-amber-800 rounded-lg">
                <Award className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-slate-900 text-sm">
                🌟 Học sinh tiêu biểu & Tiến bộ vượt bậc
              </h3>
            </div>
            <span className="text-[11px] text-slate-500 font-semibold">Điểm TB cao & Tiến bộ</span>
          </div>

          {topStudents.length === 0 ? (
            <p className="text-xs text-slate-400 py-3 text-center">Chưa có dữ liệu bài kiểm tra.</p>
          ) : (
            <div className="space-y-2">
              {topStudents.map((st, idx) => (
                <div
                  key={st.id}
                  onClick={() => setInspectingStudent(st)}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 hover:border-indigo-300 hover:bg-indigo-50/40 cursor-pointer transition"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-xs ${
                      idx === 0 ? 'bg-amber-400 text-amber-950 font-black' :
                      idx === 1 ? 'bg-slate-300 text-slate-800' :
                      idx === 2 ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <span>{st.name}</span>
                        <span className="text-[10px] font-semibold text-slate-500">({st.className})</span>
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Đã làm {st.examsTakenCount}/{st.totalExamsCount} bài • {st.mcCorrectRate}% câu đúng
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {st.trend === 'improving' && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3 text-emerald-600" />
                        <span>+{st.trendDiff}đ</span>
                      </span>
                    )}
                    <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-extrabold">
                      {st.averageScore.toFixed(1)}đ
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Students needing pedagogical intervention / support */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-rose-100 text-rose-800 rounded-lg">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-slate-900 text-sm">
                ⚠️ Học sinh cần lưu ý & Phụ đạo kiến thức
              </h3>
            </div>
            <span className="text-[11px] text-slate-500 font-semibold">Điểm &lt; 5.0 hoặc sụt giảm</span>
          </div>

          {strugglingStudents.length === 0 ? (
            <div className="py-6 text-center text-xs text-emerald-700 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 font-medium">
              🎉 Tuyệt vời! Không có học sinh nào bị sa sút hoặc có điểm dưới trung bình trong lớp này.
            </div>
          ) : (
            <div className="space-y-2">
              {strugglingStudents.map((st) => (
                <div
                  key={st.id}
                  onClick={() => setInspectingStudent(st)}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-rose-100 bg-rose-50/30 hover:border-rose-300 hover:bg-rose-50/60 cursor-pointer transition"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{st.name}</span>
                      <span className="text-[10px] font-semibold text-slate-500">({st.className})</span>
                      {st.trend === 'declining' && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-100 text-rose-800 flex items-center gap-0.5">
                          <TrendingDown className="w-2.5 h-2.5" /> Điểm giảm
                        </span>
                      )}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Đã hoàn thành {st.examsTakenCount}/{st.totalExamsCount} bài • Xếp loại: <strong className="text-rose-700">{st.rank}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectingStudent(st);
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition flex items-center gap-1"
                    >
                      <span>Phụ đạo</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                    <span className="px-2.5 py-1 bg-rose-100 text-rose-900 rounded-lg text-xs font-extrabold">
                      {st.averageScore.toFixed(1)}đ
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4. Student Progression Matrix Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm theo tên học sinh, mã HS..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-9 pr-3.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 w-56 sm:w-64 shadow-2xs font-medium"
              />
            </div>

            {/* Filter by Rank */}
            <select
              value={rankFilter}
              onChange={e => setRankFilter(e.target.value as any)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 font-semibold shadow-2xs"
            >
              <option value="ALL">Tất cả học lực</option>
              <option value="Xuất sắc">Xuất sắc (≥ 9.0)</option>
              <option value="Giỏi">Giỏi (8.0 - 8.9)</option>
              <option value="Khá">Khá (6.5 - 7.9)</option>
              <option value="Trung bình">Trung bình (5.0 - 6.4)</option>
              <option value="Cần phụ đạo">Cần phụ đạo (&lt; 5.0)</option>
            </select>

            {/* Filter by Trend */}
            <select
              value={trendFilter}
              onChange={e => setTrendFilter(e.target.value as any)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 font-semibold shadow-2xs"
            >
              <option value="ALL">Tất cả tiến trình</option>
              <option value="improving">📈 Tiến bộ</option>
              <option value="stable">➖ Ổn định</option>
              <option value="declining">📉 Cần lưu ý (Giảm điểm)</option>
            </select>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-300 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-2xs">
              <span className="text-slate-400">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className="bg-transparent font-bold text-slate-800 outline-none cursor-pointer"
              >
                <option value="average">Điểm trung bình</option>
                <option value="name">Tên học sinh (A-Z)</option>
                <option value="trend">Mức độ tiến bộ</option>
                <option value="completion">Số bài đã làm</option>
              </select>
              <button
                type="button"
                onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                className="p-1 hover:bg-slate-100 rounded text-slate-600 transition"
                title={sortOrder === 'asc' ? 'Tăng dần' : 'Giảm dần'}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Hiển thị: <strong className="text-indigo-900">{filteredStudents.length}</strong> / {studentRecords.length} học sinh
          </div>
        </div>

        {/* Matrix Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100/80 text-slate-600 uppercase tracking-wider font-bold border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-3 text-center w-12 border-r border-slate-200">STT</th>
                <th className="px-4 py-3 min-w-[180px] border-r border-slate-200">Họ và tên học sinh</th>
                <th className="px-3 py-3 text-center w-20 border-r border-slate-200">Lớp</th>
                <th className="px-3 py-3 text-center w-24 border-r border-slate-200">Mã HS</th>

                {/* Dynamic Columns: Each exam is a column */}
                {classRelevantExams.map((e, idx) => (
                  <th
                    key={e.id}
                    className="px-3 py-3 text-center min-w-[130px] border-r border-slate-200 bg-indigo-50/30"
                    title={`${e.title} (Mã: ${e.id})`}
                  >
                    <div className="text-[11px] font-black text-indigo-950 truncate max-w-[140px] mx-auto">
                      Bài {idx + 1}
                    </div>
                    <div className="text-[9px] text-slate-400 font-mono font-medium truncate max-w-[120px] mx-auto">
                      {e.id}
                    </div>
                  </th>
                ))}

                <th className="px-4 py-3 text-center w-28 border-r border-slate-200 bg-sky-50 text-sky-950 font-black">
                  Điểm TB
                </th>
                <th className="px-3.5 py-3 text-center w-28 border-r border-slate-200">
                  Tiến trình
                </th>
                <th className="px-3.5 py-3 text-center w-28 border-r border-slate-200">
                  Xếp loại
                </th>
                <th className="px-4 py-3 text-right w-24">
                  Chi tiết
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={8 + classRelevantExams.length}
                    className="text-center py-12 text-slate-400"
                  >
                    <div className="max-w-md mx-auto space-y-2">
                      <GraduationCap className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="font-bold text-slate-700 text-sm">Không tìm thấy học sinh nào phù hợp.</p>
                      <p className="text-xs text-slate-500">
                        Thử điều chỉnh lại tên tìm kiếm hoặc bộ lọc học lực/tiến trình bên trên.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st, idx) => {
                  const score = st.averageScore;
                  const scoreBadge =
                    score >= 8.0 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
                    score >= 6.5 ? 'bg-sky-100 text-sky-800 border-sky-300' :
                    score >= 5.0 ? 'bg-amber-100 text-amber-800 border-amber-300' :
                    'bg-red-100 text-red-800 border-red-300';

                  return (
                    <tr
                      key={st.id}
                      className="hover:bg-indigo-50/30 transition-colors group cursor-pointer"
                      onClick={() => setInspectingStudent(st)}
                    >
                      <td className="px-3.5 py-3 text-center font-mono text-slate-400 border-r border-slate-100">
                        {idx + 1}
                      </td>

                      <td className="px-4 py-3 font-bold text-slate-900 border-r border-slate-100">
                        <div className="flex items-center gap-2">
                          <span className="truncate">{st.name}</span>
                          {teacherNotes[st.id] && (
                            <span className="w-2 h-2 rounded-full bg-amber-500" title="Có ghi chú của giáo viên" />
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3 text-center font-semibold text-slate-600 border-r border-slate-100">
                        {st.className}
                      </td>

                      <td className="px-3 py-3 text-center font-mono text-[11px] text-slate-500 border-r border-slate-100">
                        {st.studentIdCode || '—'}
                      </td>

                      {/* Exam Scores Columns */}
                      {classRelevantExams.map(e => {
                        const scoreItem = st.examScores[e.id];
                        if (!scoreItem) {
                          return (
                            <td key={e.id} className="px-3 py-3 text-center text-slate-300 font-mono border-r border-slate-100">
                              —
                            </td>
                          );
                        }

                        const sc = scoreItem.score;
                        const cellColor =
                          sc >= 8.0 ? 'bg-emerald-50 text-emerald-800 font-bold border-emerald-200' :
                          sc >= 6.5 ? 'bg-sky-50 text-sky-800 font-bold border-sky-200' :
                          sc >= 5.0 ? 'bg-amber-50 text-amber-800 font-bold border-amber-200' :
                          'bg-rose-50 text-rose-800 font-bold border-rose-200';

                        return (
                          <td
                            key={e.id}
                            className="px-3 py-3 text-center border-r border-slate-100"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onInspectSubmission(scoreItem.sub);
                            }}
                            title={`Nhấn để xem chi tiết bài làm: ${e.title} (${sc.toFixed(1)}đ)`}
                          >
                            <span className={`inline-block px-2.5 py-1 rounded-lg border text-xs shadow-2xs hover:scale-105 transition-transform ${cellColor}`}>
                              {sc.toFixed(1)}
                            </span>
                          </td>
                        );
                      })}

                      {/* Average Score */}
                      <td className="px-4 py-3 text-center border-r border-slate-100 bg-sky-50/50">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-black border ${scoreBadge}`}>
                          {st.averageScore.toFixed(2)}
                        </span>
                      </td>

                      {/* Trend */}
                      <td className="px-3.5 py-3 text-center border-r border-slate-100">
                        {st.trend === 'improving' && (
                          <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                            <TrendingUp className="w-3 h-3 text-emerald-600" />
                            <span>Tiến bộ</span>
                          </span>
                        )}
                        {st.trend === 'declining' && (
                          <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200 inline-flex items-center gap-1">
                            <TrendingDown className="w-3 h-3 text-rose-600" />
                            <span>Lưu ý</span>
                          </span>
                        )}
                        {st.trend === 'stable' && (
                          <span className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-600 inline-flex items-center gap-1">
                            <Minus className="w-3 h-3 text-slate-400" />
                            <span>Ổn định</span>
                          </span>
                        )}
                      </td>

                      {/* Academic Rank */}
                      <td className="px-3.5 py-3 text-center border-r border-slate-100">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          st.rank === 'Xuất sắc' ? 'bg-purple-100 text-purple-900' :
                          st.rank === 'Giỏi' ? 'bg-emerald-100 text-emerald-900' :
                          st.rank === 'Khá' ? 'bg-sky-100 text-sky-900' :
                          st.rank === 'Trung bình' ? 'bg-amber-100 text-amber-900' :
                          'bg-red-100 text-red-900 font-extrabold'
                        }`}>
                          {st.rank}
                        </span>
                      </td>

                      {/* Detail Button */}
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setInspectingStudent(st);
                          }}
                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-xs transition inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Hồ sơ</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. MODAL: HỒ SƠ HỌC TẬP TOÀN DIỆN CỦA HỌC SINH */}
      {inspectingStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-hidden flex flex-col border border-slate-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-indigo-700 to-sky-700 text-white p-6 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white font-black text-xl border border-white/20 shadow-inner">
                  {inspectingStudent.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white">
                      Lớp {inspectingStudent.className}
                    </span>
                    {inspectingStudent.studentIdCode && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-white/10 text-indigo-100">
                        Mã: {inspectingStudent.studentIdCode}
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-slate-900">
                      Học lực: {inspectingStudent.rank}
                    </span>
                  </div>
                  <h3 className="text-xl font-black mt-1">{inspectingStudent.name}</h3>
                  <p className="text-xs text-indigo-100 mt-0.5">
                    Hồ sơ năng lực học tập qua {inspectingStudent.submissions.length} lượt làm bài kiểm tra
                  </p>
                </div>
              </div>

              <button
                onClick={() => setInspectingStudent(null)}
                className="text-white/80 hover:text-white p-2 rounded-xl hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Quick Stat Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center">
                  <p className="text-xs text-slate-500 font-semibold">Điểm trung bình</p>
                  <p className="text-2xl font-black text-sky-600 mt-1">{inspectingStudent.averageScore.toFixed(2)}</p>
                </div>
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center">
                  <p className="text-xs text-slate-500 font-semibold">Điểm cao nhất</p>
                  <p className="text-2xl font-black text-emerald-600 mt-1">{inspectingStudent.highestScore.toFixed(1)}</p>
                </div>
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center">
                  <p className="text-xs text-slate-500 font-semibold">Tỷ lệ câu đúng TN</p>
                  <p className="text-2xl font-black text-indigo-600 mt-1">{inspectingStudent.mcCorrectRate}%</p>
                </div>
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center">
                  <p className="text-xs text-slate-500 font-semibold">Số lần rời màn hình</p>
                  <p className={`text-2xl font-black mt-1 ${inspectingStudent.screenExitsTotal > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {inspectingStudent.screenExitsTotal}
                  </p>
                </div>
              </div>

              {/* Learning Progress Timeline Visualization */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                    <span>Tiến trình điểm số qua các bài kiểm tra</span>
                  </h4>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {inspectingStudent.trend === 'improving' ? '📈 Tiến bộ rõ rệt' : inspectingStudent.trend === 'declining' ? '📉 Cần chú ý bồi dưỡng' : '➖ Phong độ ổn định'}
                  </span>
                </div>

                {/* Score Chart Bars */}
                <div className="space-y-3 pt-2">
                  {classRelevantExams.map((e, idx) => {
                    const item = inspectingStudent.examScores[e.id];
                    const sc = item ? item.score : null;
                    const pct = sc !== null ? (sc / 10) * 100 : 0;
                    const barColor =
                      sc === null ? 'bg-slate-200' :
                      sc >= 8.0 ? 'bg-emerald-500' :
                      sc >= 6.5 ? 'bg-sky-500' :
                      sc >= 5.0 ? 'bg-amber-500' : 'bg-rose-500';

                    return (
                      <div key={e.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800 truncate max-w-[320px]">
                            Bài {idx + 1}: {e.title}
                          </span>
                          <span className="font-extrabold text-slate-900">
                            {sc !== null ? `${sc.toFixed(1)} / 10đ` : 'Chưa tham gia'}
                          </span>
                        </div>
                        <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* History of submissions */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Lịch sử các lần nộp bài ({inspectingStudent.submissions.length})
                </h4>
                <div className="space-y-2">
                  {inspectingStudent.submissions.map((sub, sIdx) => {
                    const sc = sub.result.totalScore;
                    const badgeColor =
                      sc >= 8.0 ? 'bg-emerald-100 text-emerald-800' :
                      sc >= 6.5 ? 'bg-sky-100 text-sky-800' :
                      sc >= 5.0 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800';

                    return (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-indigo-300 bg-white transition shadow-2xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800 text-xs">
                              {sub.examTitle || `Bài thi ${sub.examId}`}
                            </span>
                            {sub.attempt && sub.attempt > 1 && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-50 text-amber-800 border border-amber-200">
                                Lần {sub.attempt}
                              </span>
                            )}
                            <span className="px-2 py-0.2 rounded font-mono text-[10px] bg-slate-100 text-slate-700">
                              Mã đề: {sub.variantCode || '101'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Nộp lúc {new Date(sub.submittedAt).toLocaleString('vi-VN')} • Làm trong {Math.floor(sub.timeSpentSeconds / 60)} phút • Rời màn hình: {sub.screenExitCount || 0} lần
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-black ${badgeColor}`}>
                            {sc.toFixed(1)}đ
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setInspectingStudent(null);
                              onInspectSubmission(sub);
                            }}
                            className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold rounded-lg text-xs transition flex items-center gap-1"
                          >
                            <span>Xem chi tiết</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Teacher's Pedagogical Note / Nhận xét của giáo viên */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>Sổ ghi chú & Nhận xét sư phạm của giáo viên</span>
                  </h4>
                  <span className="text-[10px] text-amber-800 font-medium">Lưu trữ lâu dài trong hệ thống</span>
                </div>

                <textarea
                  value={studentNoteInput}
                  onChange={e => setStudentNoteInput(e.target.value)}
                  placeholder="Nhập nhận xét về tình hình học tập, năng lực, điểm cần bồi dưỡng của học sinh..."
                  rows={3}
                  className="w-full p-3 bg-white border border-amber-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-amber-500 outline-none leading-relaxed"
                />

                {/* Quick Suggestion Pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-amber-800 font-semibold">Gợi ý nhanh:</span>
                  {[
                    'Tiến bộ rõ rệt qua từng bài thi',
                    'Cần phụ đạo thêm kiến thức cơ bản',
                    'Chăm chỉ, làm bài cẩn thận',
                    'Cần chú ý câu hỏi đọc hiểu',
                    'Nắm vững lý thuyết trắc nghiệm'
                  ].map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setStudentNoteInput(prev => prev ? `${prev}. ${tag}` : tag)}
                      className="px-2 py-0.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[10px] font-medium transition"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleSaveStudentNote}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Lưu nhận xét cho học sinh này</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">
                Học sinh: <strong>{inspectingStudent.name}</strong> • Lớp: <strong>{inspectingStudent.className}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleExportClassCombinedPDF(
                      inspectingStudent.submissions,
                      `Minh_Chung_Bai_Thi_HS_${inspectingStudent.name}_${inspectingStudent.className}`
                    )
                  }
                  disabled={inspectingStudent.submissions.length === 0 || isExportingClassPdf}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExportingClassPdf ? 'Đang gộp PDF...' : `Tải gộp ${inspectingStudent.submissions.length} bài thi (.pdf)`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInspectingStudent(null)}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
