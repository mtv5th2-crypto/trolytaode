import React, { useState, useEffect, useRef, useMemo } from 'react';
import { PublishedExam, ExamSubmission, User } from '../types';
import { examApi, getLocalSubmissions, saveLocalSubmissions } from '../services/examApi';
import ShareExamModal from './ShareExamModal';
import { 
  Users, 
  Clock, 
  Award, 
  BarChart3, 
  Search, 
  RefreshCw, 
  Share2, 
  Trash2, 
  ToggleLeft, 
  ToggleRight, 
  ChevronRight, 
  FileSpreadsheet, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  ArrowLeft,
  X,
  Edit3,
  Sparkles,
  BookOpen,
  Filter,
  Check,
  ListFilter,
  Shuffle,
  Printer,
  FileText,
  Bell,
  Radio,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lightbulb,
  Download,
  Archive,
  FileCheck,
  Layers,
  Lock,
  UserCheck,
  LogOut,
  LogIn,
  UserPlus,
  KeyRound,
  GraduationCap
} from 'lucide-react';
import { cleanOptionText } from '../utils/examShuffle';
import { findTextbookReferenceForQuestion } from '../data/textbookData';
import { printStudentTranscriptWindow } from '../utils/transcriptPrint';
import { printEvidenceDossierWindow } from '../utils/evidenceDossierPrint';
import { exportStudentSubmissionsToXLSX, classifyScore, formatDuration } from '../utils/excelExport';
import { exportCombinedStudentExamsToPDF } from '../utils/pdfEvidenceExport';
import { QuestionImageViewer } from './QuestionImageViewer';
import { ExamMatrixView } from './ExamMatrixView';
import { ClassroomManager } from './ClassroomManager';
import { MathText } from './MathText';

interface Props {
  onBackToGenerator: () => void;
  onOpenExamForStudent: (examId: string) => void;
  initialExamId?: string | null;
  initialTab?: 'all_submissions' | 'by_exam' | 'classrooms' | 'export_gradebook';
  currentUser?: User | null;
  onOpenUserManagement?: (tab?: 'create_teacher' | 'teachers_list' | 'profile' | 'login') => void;
  onOpenChangePassword?: () => void;
  onLogout?: () => void;
}

const AdminDashboard: React.FC<Props> = ({ 
  onBackToGenerator, 
  onOpenExamForStudent, 
  initialExamId,
  initialTab,
  currentUser,
  onOpenUserManagement,
  onOpenChangePassword,
  onLogout
}) => {
  const [exams, setExams] = useState<PublishedExam[]>([]);
  const [selectedExam, setSelectedExam] = useState<PublishedExam | null>(null);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);
  const [allSubmissions, setAllSubmissions] = useState<ExamSubmission[]>([]);
  const [activeTab, setActiveTab] = useState<'all_submissions' | 'by_exam' | 'classrooms' | 'export_gradebook'>(initialTab || 'by_exam');
  const [customExportFileName, setCustomExportFileName] = useState('');
  const [adminViewAll, setAdminViewAll] = useState<boolean>(() => currentUser?.role === 'admin');
  
  const [loading, setLoading] = useState(false);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [filterExamId, setFilterExamId] = useState('ALL');
  const [attemptFilterMode, setAttemptFilterMode] = useState<'all' | 'latest' | 'highest'>('all');

  // Share modal state
  const [sharingExam, setSharingExam] = useState<PublishedExam | null>(null);

  // Evidence Dossier & Exam Archiving state
  const [previewingOriginalExam, setPreviewingOriginalExam] = useState<PublishedExam | null>(null);
  const [examArchiveFilter, setExamArchiveFilter] = useState<'all' | 'active' | 'archived'>('all');
  const [examSearchTerm, setExamSearchTerm] = useState('');
  const [showExamAnalysis, setShowExamAnalysis] = useState<boolean>(true);

  // Student detail modal state
  const [inspectingSubmission, setInspectingSubmission] = useState<ExamSubmission | null>(null);
  const [essayScores, setEssayScores] = useState<Record<number, number>>({});
  const [essayFeedbacks, setEssayFeedbacks] = useState<Record<number, string>>({});
  const [isSavingEssayGrade, setIsSavingEssayGrade] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Explanation state for on-demand AI explanations & textbook pages
  const [explanationOverrides, setExplanationOverrides] = useState<Record<string, string>>({});
  const [textbookPageOverrides, setTextbookPageOverrides] = useState<Record<string, string>>({});
  const [loadingExplanationKey, setLoadingExplanationKey] = useState<string | null>(null);

  const handleFetchExplanation = async (
    key: string,
    payload: {
      questionText: string;
      options?: any;
      correctChoice?: string;
      correctText?: string;
      type?: 'mc' | 'tf';
      statementText?: string;
      isTrue?: boolean;
    }
  ) => {
    setLoadingExplanationKey(key);
    try {
      const res = await fetch('/api/explain-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.explanation) {
        setExplanationOverrides(prev => ({ ...prev, [key]: data.explanation }));
        if (data.textbookPage) {
          setTextbookPageOverrides(prev => ({ ...prev, [key]: data.textbookPage }));
        }
      }
    } catch (err) {
      console.warn('Error fetching explanation:', err);
    } finally {
      setLoadingExplanationKey(null);
    }
  };

  // Live real-time notification toast & highlights
  const [liveToast, setLiveToast] = useState<{ id: string; message: string; sub: ExamSubmission } | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [isSseConnected, setIsSseConnected] = useState<boolean>(false);

  // Refs to avoid stale closures in polling, live events, and one-time initialExamId handling
  const selectedExamRef = useRef<PublishedExam | null>(selectedExam);
  selectedExamRef.current = selectedExam;
  const currentUserRef = useRef<User | null | undefined>(currentUser);
  currentUserRef.current = currentUser;
  const adminViewAllRef = useRef<boolean>(adminViewAll);
  adminViewAllRef.current = adminViewAll;
  const initialExamProcessedRef = useRef(false);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Fetch all exams and all submissions (for current user, or all if admin enabled)
  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const isViewingAll = Boolean(adminViewAll && currentUser?.role === 'admin');
      // Fetch and sync exams first so server knows all teacher exam IDs before querying submissions
      const examList = await examApi.getPublishedExams(isViewingAll, currentUser);
      const allSubs = await examApi.getAllSubmissions(isViewingAll, currentUser);
      setExams(examList);
      setAllSubmissions(allSubs);

      // If initialExamId was given and not yet processed
      if (initialExamId && !initialExamProcessedRef.current) {
        initialExamProcessedRef.current = true;
        const found = examList.find(e => (e.id || '').trim().toUpperCase() === initialExamId.trim().toUpperCase());
        if (found) {
          setSelectedExam(found);
          selectedExamRef.current = found;
          const localSubs = allSubs.filter(s => (s.examId || '').trim().toUpperCase() === found.id.trim().toUpperCase());
          setSubmissions(localSubs);
          
          try {
            const freshSubs = await examApi.getExamSubmissions(found.id);
            const map = new Map<string, ExamSubmission>();
            for (const s of localSubs) if (s?.id) map.set(s.id, s);
            for (const s of freshSubs) if (s?.id) map.set(s.id, s);
            const merged = Array.from(map.values()).sort(
              (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
            );
            setSubmissions(merged);
            setAllSubmissions(prev => {
              const fullMap = new Map<string, ExamSubmission>();
              for (const s of prev) if (s?.id) fullMap.set(s.id, s);
              for (const s of merged) if (s?.id) fullMap.set(s.id, s);
              return Array.from(fullMap.values()).sort(
                (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
              );
            });
          } catch (_) {}
        }
      } else {
        // Refresh currently active selected exam
        const currentActive = selectedExamRef.current;
        if (currentActive) {
          try {
            const freshSubs = await examApi.getExamSubmissions(currentActive.id);
            setSubmissions(prev => {
              const map = new Map<string, ExamSubmission>();
              // Include existing items in prev to avoid losing newly prepended submissions
              for (const s of prev) if (s?.id) map.set(s.id, s);
              for (const s of allSubs.filter(s => (s.examId || '').trim().toUpperCase() === currentActive.id.trim().toUpperCase())) {
                if (s?.id) map.set(s.id, s);
              }
              for (const s of freshSubs) {
                if (s?.id) map.set(s.id, s);
              }
              return Array.from(map.values()).sort(
                (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
              );
            });

            // Also keep allSubmissions in sync
            setAllSubmissions(prev => {
              const fullMap = new Map<string, ExamSubmission>();
              for (const s of prev) if (s?.id) fullMap.set(s.id, s);
              for (const s of allSubs) if (s?.id) fullMap.set(s.id, s);
              for (const s of freshSubs) if (s?.id) fullMap.set(s.id, s);
              return Array.from(fullMap.values()).sort(
                (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
              );
            });
          } catch (_) {
            const subs = allSubs.filter(s => (s.examId || '').trim().toUpperCase() === currentActive.id.trim().toUpperCase());
            setSubmissions(prev => {
              const map = new Map<string, ExamSubmission>();
              for (const s of prev) if (s?.id) map.set(s.id, s);
              for (const s of subs) if (s?.id) map.set(s.id, s);
              return Array.from(map.values()).sort(
                (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
              );
            });
          }

          const updatedExam = examList.find(e => (e.id || '').trim().toUpperCase() === currentActive.id.trim().toUpperCase());
          if (updatedExam) {
            setSelectedExam(prev => (prev ? { ...prev, ...updatedExam } : null));
          }
        }
      }
    } catch (err: any) {
      console.error('Fetch dashboard data error:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleIncomingSubmission = (newSub: ExamSubmission) => {
    if (!newSub || !newSub.id) return;

    setRecentlyAddedId(newSub.id);
    setTimeout(() => {
      setRecentlyAddedId(prev => (prev === newSub.id ? null : prev));
    }, 10000);

    // Show instant live notification banner
    setLiveToast({
      id: newSub.id,
      message: `Học sinh ${newSub.studentName} (Lớp ${newSub.studentClass}) vừa nộp bài!`,
      sub: newSub,
    });
    setTimeout(() => {
      setLiveToast(prev => (prev?.id === newSub.id ? null : prev));
    }, 8000);

    // Persist immediately into browser local storage so it is never lost
    try {
      const currentLocal = getLocalSubmissions();
      saveLocalSubmissions([newSub, ...currentLocal.filter(s => s.id !== newSub.id)]);
    } catch (_) {}

    // 1. If currently viewing this specific exam, prepend immediately to submissions
    const currentActive = selectedExamRef.current;
    const subExamId = (newSub.examId || '').trim().toUpperCase();
    if (currentActive && subExamId === (currentActive.id || '').trim().toUpperCase()) {
      setSubmissions(prev => {
        const withoutNew = prev.filter(s => s.id !== newSub.id);
        return [newSub, ...withoutNew];
      });
    }

    // 2. Prepend to allSubmissions
    setAllSubmissions(prev => {
      const withoutNew = prev.filter(s => s.id !== newSub.id);
      return [newSub, ...withoutNew];
    });

    // 3. Update submissionsCount in exams array
    setExams(prev =>
      prev.map(e =>
        (e.id || '').trim().toUpperCase() === subExamId
          ? { ...e, submissionsCount: (e.submissionsCount || 0) + 1 }
          : e
      )
    );
  };

  const handleUpdatedSubmission = (updatedSub: ExamSubmission) => {
    if (!updatedSub || !updatedSub.id) return;
    setSubmissions(prev => prev.map(s => (s.id === updatedSub.id ? updatedSub : s)));
    setAllSubmissions(prev => prev.map(s => (s.id === updatedSub.id ? updatedSub : s)));
    if (inspectingSubmission?.id === updatedSub.id) {
      setInspectingSubmission(updatedSub);
    }
  };

  const handleDeletedSubmission = (subId: string) => {
    setSubmissions(prev => prev.filter(s => s.id !== subId));
    setAllSubmissions(prev => prev.filter(s => s.id !== subId));
  };

  const shouldShowExamInCurrentScope = (examObj: PublishedExam) => {
    const user = currentUserRef.current;
    if (!user) return true;
    if (user.role === 'admin' && adminViewAllRef.current) return true;
    const ownerId = (examObj.createdBy || '').trim();
    const ownerUsername = (examObj.createdByUsername || '').trim().toLowerCase();
    const userId = (user.id || '').trim();
    const username = (user.username || '').trim().toLowerCase();
    return Boolean((userId && ownerId === userId) || (username && ownerUsername === username));
  };

  const handleUpsertExamLive = (incomingExam: PublishedExam) => {
    if (!incomingExam || !incomingExam.id) return;
    if (!shouldShowExamInCurrentScope(incomingExam)) return;
    const cleanId = incomingExam.id.trim().toUpperCase();
    setExams(prev => {
      const existingIdx = prev.findIndex(e => (e.id || '').trim().toUpperCase() === cleanId);
      if (existingIdx !== -1) {
        const next = [...prev];
        next[existingIdx] = { ...next[existingIdx], ...incomingExam, id: cleanId };
        return next;
      }
      return [{ ...incomingExam, id: cleanId }, ...prev];
    });
    setSelectedExam(prev => ((prev?.id || '').trim().toUpperCase() === cleanId ? { ...prev, ...incomingExam, id: cleanId } : prev));
    setPreviewingOriginalExam(prev => ((prev?.id || '').trim().toUpperCase() === cleanId ? { ...prev, ...incomingExam, id: cleanId } : prev));
  };

  const handleDeletedExamLive = (examId: string) => {
    const cleanId = (examId || '').trim().toUpperCase();
    if (!cleanId) return;
    setExams(prev => prev.filter(e => (e.id || '').trim().toUpperCase() !== cleanId));
    setSelectedExam(prev => ((prev?.id || '').trim().toUpperCase() === cleanId ? null : prev));
    setPreviewingOriginalExam(prev => ((prev?.id || '').trim().toUpperCase() === cleanId ? null : prev));
  };

  useEffect(() => {
    fetchData();

    // 1. Server-Sent Events (SSE) for instant sub-second push updates
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/events');
      eventSource.onopen = () => {
        setIsSseConnected(true);
      };
      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type === 'submission:created' && parsed.data) {
            handleIncomingSubmission(parsed.data);
          } else if (parsed.type === 'submission:updated' && parsed.data) {
            handleUpdatedSubmission(parsed.data);
          } else if (parsed.type === 'submission:deleted' && parsed.data) {
            handleDeletedSubmission(parsed.data.id);
          } else if ((parsed.type === 'exam:created' || parsed.type === 'exam:updated') && parsed.data) {
            handleUpsertExamLive(parsed.data);
          } else if (parsed.type === 'exam:deleted' && parsed.data?.id) {
            handleDeletedExamLive(parsed.data.id);
          } else if (parsed.type === 'exam:status_changed' && parsed.data) {
            const updated = parsed.data;
            setExams(prev => prev.map(e => (e.id || '').toUpperCase() === (updated.id || '').toUpperCase() ? { ...e, ...updated } : e));
            setSelectedExam(prev => (prev?.id || '').toUpperCase() === (updated.id || '').toUpperCase() ? { ...prev, ...updated } : prev);
            setPreviewingOriginalExam(prev => (prev?.id || '').toUpperCase() === (updated.id || '').toUpperCase() ? { ...prev, ...updated } : prev);
          }
        } catch (_) {}
      };
      eventSource.onerror = () => {
        setIsSseConnected(false);
      };
    } catch (_) {}

    // 2. BroadcastChannel for instant same-browser cross-tab sync
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('exam_live_channel');
      bc.onmessage = (event) => {
        const evtType = event.data?.type;
        const incoming = (evtType === 'submission_created' || evtType === 'submission:created')
          ? (event.data.submission || event.data.data)
          : null;
        if (incoming) {
          handleIncomingSubmission(incoming);
        } else if ((evtType === 'exam:created' || evtType === 'exam:updated') && event.data?.data) {
          handleUpsertExamLive(event.data.data);
        } else if (evtType === 'exam:deleted' && event.data?.data?.id) {
          handleDeletedExamLive(event.data.data.id);
        } else if (evtType === 'exam:status_changed' && event.data?.data) {
          handleUpsertExamLive(event.data.data);
        }
      };
    } catch (_) {}

    // 3. Fallback auto-refresh interval (every 15s when active tab) to guarantee resilience without spamming server
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchData(true);
      }
    }, 15000);

    return () => {
      if (eventSource) eventSource.close();
      if (bc) bc.close();
      clearInterval(interval);
    };
  }, []);

  // Re-fetch exams and submissions whenever active user or view mode changes
  useEffect(() => {
    fetchData(false);
  }, [currentUser?.id, adminViewAll]);

  // When an exam is selected, load its submissions
  const handleSelectExam = async (exam: PublishedExam) => {
    setSelectedExam(exam);
    selectedExamRef.current = exam;
    // Reset filters so all students of this exam are shown
    setSelectedClass('ALL');
    setSearchTerm('');
    setAttemptFilterMode('all');

    // Instantly populate matching submissions from current allSubmissions
    const localMatches = allSubmissions.filter(s => (s.examId || '').trim().toUpperCase() === exam.id.trim().toUpperCase());
    setSubmissions(localMatches);
    setLoadingSubmissions(true);
    try {
      const subs = await examApi.getExamSubmissions(exam.id);
      const map = new Map<string, ExamSubmission>();
      for (const s of localMatches) if (s?.id) map.set(s.id, s);
      for (const s of subs) if (s?.id) map.set(s.id, s);
      const merged = Array.from(map.values()).sort(
        (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
      setSubmissions(merged);

      // Merge into allSubmissions as well
      setAllSubmissions(prev => {
        const fullMap = new Map<string, ExamSubmission>();
        for (const s of prev) if (s?.id) fullMap.set(s.id, s);
        for (const s of merged) if (s?.id) fullMap.set(s.id, s);
        return Array.from(fullMap.values()).sort(
          (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        );
      });
    } catch (err: any) {
      console.error('Fetch submissions error:', err);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  // Back to all submissions view
  const handleBackToAllSubmissions = () => {
    setSelectedExam(null);
    selectedExamRef.current = null;
    setSelectedClass('ALL');
    setSearchTerm('');
    setFilterExamId('ALL');
    setActiveTab('all_submissions');
  };

  // Delete an individual student submission
  const handleDeleteSubmission = async (sub: ExamSubmission, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm(`Bạn có chắc chắn muốn xóa bài thi của học sinh "${sub.studentName}" (Lớp ${sub.studentClass})? Học sinh có thể làm lại bài sau khi xóa.`)) {
      return;
    }
    try {
      await examApi.deleteSubmission(sub.id);
      setAllSubmissions(prev => prev.filter(s => s.id !== sub.id));
      setSubmissions(prev => prev.filter(s => s.id !== sub.id));
      if (inspectingSubmission?.id === sub.id) {
        setInspectingSubmission(null);
      }
    } catch (err: any) {
      alert('Không thể xóa bài làm: ' + (err.message || 'Lỗi hệ thống'));
    }
  };

  // Dọn dẹp toàn bộ dữ liệu học sinh thử nghiệm do hệ thống sinh ra
  const handleCleanMockData = async () => {
    if (!confirm('Hệ thống sẽ làm sạch các tài khoản học sinh thử nghiệm (test/mô phỏng) và chỉ lưu trữ danh sách học sinh thật đã tham gia kiểm tra. Bạn có muốn thực hiện không?')) {
      return;
    }
    try {
      const count = await examApi.clearMockData();
      await fetchData(true);
      alert(`Đã dọn dẹp thành công ${count} tài khoản thử nghiệm! Dữ liệu bài thi hiện chỉ lưu trữ các bài làm thật của học sinh.`);
    } catch (err: any) {
      alert('Lỗi khi làm sạch dữ liệu: ' + (err.message || 'Lỗi hệ thống'));
    }
  };

  // Toggle active/closed status (Tắt nộp bài / Mở nhận bài)
  const handleToggleStatus = async (exam: PublishedExam, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const willClose = exam.status === 'active';
    const confirmMsg = willClose
      ? `Bạn có chắc chắn muốn TẮT NỘP BÀI cho đề thi "${exam.title}" (Mã: ${exam.id})?\n\nSau khi tắt, học sinh sẽ không thể gửi thêm bài thi mới.`
      : `Bạn có muốn MỞ LẠI NHẬN BÀI cho đề thi "${exam.title}" (Mã: ${exam.id})?\n\nHọc sinh sẽ có thể tiếp tục vào phòng thi và nộp bài.`;

    if (!confirm(confirmMsg)) return;

    try {
      const updated = await examApi.toggleExamStatus(exam.id, willClose ? 'closed' : 'active');
      setExams(prev => prev.map(item => ((item.id || '').toUpperCase() === (exam.id || '').toUpperCase() ? { ...item, status: updated.status } : item)));
      if ((selectedExam?.id || '').toUpperCase() === (exam.id || '').toUpperCase()) {
        setSelectedExam(prev => (prev ? { ...prev, status: updated.status } : null));
      }
      if ((previewingOriginalExam?.id || '').toUpperCase() === (exam.id || '').toUpperCase()) {
        setPreviewingOriginalExam(prev => (prev ? { ...prev, status: updated.status } : null));
      }
      setLiveToast({
        id: 'status_' + Date.now(),
        message: willClose
          ? `🛑 Đã TẮT NỘP BÀI cho đề "${exam.id}". Hệ thống đã dừng tiếp nhận bài làm của học sinh.`
          : `✅ Đã MỞ LẠI NHẬN BÀI cho đề "${exam.id}". Học sinh có thể vào làm và nộp bài.`,
        sub: null as any,
      });
      setTimeout(() => {
        setLiveToast(prev => (prev?.id?.startsWith('status_') ? null : prev));
      }, 5000);
    } catch (err: any) {
      alert('Không thể thay đổi trạng thái nộp bài: ' + (err.message || err));
    }
  };

  // Toggle archive status for pedagogical evidence dossier
  const handleToggleArchiveExam = async (exam: PublishedExam, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const willArchive = !exam.isArchived;
      const updated = await examApi.toggleArchiveExam(exam.id, willArchive);
      setExams(prev => prev.map(item => (item.id === exam.id ? { ...item, ...updated } : item)));
      if (selectedExam?.id === exam.id) {
        setSelectedExam(prev => (prev ? { ...prev, ...updated } : null));
      }
    } catch (err: any) {
      alert('Không thể cập nhật trạng thái lưu trữ: ' + (err.message || err));
    }
  };

  // Print official exam evidence dossier with student roster and school signatures
  const handlePrintExamEvidence = (exam: PublishedExam, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const cleanId = (exam.id || '').trim().toUpperCase();
    const subsForThisExam = allSubmissions.filter(s => (s.examId || '').trim().toUpperCase() === cleanId);
    printEvidenceDossierWindow(exam, subsForThisExam);
  };

  // Delete an exam
  const handleDeleteExam = async (examId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Bạn có chắc chắn muốn xóa đề thi này cùng tất cả kết quả nộp bài?')) return;
    try {
      await examApi.deleteExam(examId);
      setExams(prev => prev.filter(e => e.id !== examId));
      setAllSubmissions(prev => prev.filter(s => s.examId !== examId));
      if (selectedExam?.id === examId) {
        setSelectedExam(null);
        setSubmissions([]);
      }
    } catch (err: any) {
      alert('Lỗi xóa đề: ' + err.message);
    }
  };

  // Open submission inspect modal
  const handleInspect = (sub: ExamSubmission) => {
    setInspectingSubmission(sub);
    const initScores: Record<number, number> = {};
    const initFeedbacks: Record<number, string> = {};
    sub.result.essayDetails.forEach((e, i) => {
      initScores[i] = e.score || 0;
      initFeedbacks[i] = e.teacherFeedback || '';
    });
    setEssayScores(initScores);
    setEssayFeedbacks(initFeedbacks);
  };

  // Save teacher essay grade
  const handleSaveEssayGrade = async (qIndex: number) => {
    if (!inspectingSubmission) return;
    setIsSavingEssayGrade(true);
    try {
      const updated = await examApi.gradeEssay(
        inspectingSubmission.id,
        qIndex,
        essayScores[qIndex] || 0,
        essayFeedbacks[qIndex] || ''
      );
      setInspectingSubmission(updated);
      setSubmissions(prev => prev.map(s => (s.id === updated.id ? updated : s)));
      setAllSubmissions(prev => prev.map(s => (s.id === updated.id ? updated : s)));
      alert('Đã cập nhật điểm phần tự luận thành công!');
    } catch (err: any) {
      alert('Lỗi khi lưu điểm: ' + err.message);
    } finally {
      setIsSavingEssayGrade(false);
    }
  };

  // Export Excel (.xlsx) chuẩn
  const handleExportXLSX = (listToExport: ExamSubmission[], titlePrefix = 'Bang_Diem') => {
    if (listToExport.length === 0) {
      alert('Không có dữ liệu bài nộp để xuất bảng điểm.');
      return;
    }
    const targetExam = selectedExam || (filterExamId !== 'ALL' ? exams.find(e => e.id === filterExamId) : undefined);
    const targetTitle = targetExam?.title || (listToExport[0]?.examTitle) || 'BẢNG ĐIỂM KIỂM TRA TIN HỌC';
    
    exportStudentSubmissionsToXLSX(listToExport, {
      fileName: customExportFileName.trim() || titlePrefix,
      examTitle: targetTitle,
      className: selectedClass,
      attemptMode: attemptFilterMode,
      examCode: targetExam?.id || (filterExamId !== 'ALL' ? filterExamId : undefined),
    });
  };

  // Gộp toàn bộ các bài thi của học sinh thành 1 file .PDF duy nhất để tải xuống làm minh chứng
  const handleExportCombinedPDF = async (
    listToExport: ExamSubmission[],
    targetExamOverride?: PublishedExam | null,
    titlePrefix = 'Minh_Chung_Bai_Thi_Hoc_Sinh'
  ) => {
    if (!listToExport || listToExport.length === 0) {
      alert('Chưa có bài thi nào của học sinh để gộp và tải file PDF minh chứng.');
      return;
    }
    setIsExportingPdf(true);
    try {
      const targetExam =
        targetExamOverride ||
        selectedExam ||
        (filterExamId !== 'ALL' ? exams.find(e => e.id === filterExamId) : undefined);

      await exportCombinedStudentExamsToPDF(listToExport, {
        exam: targetExam || null,
        examsList: exams,
        fileName: customExportFileName.trim() || titlePrefix,
        className: selectedClass,
        teacherName: currentUser?.fullName || targetExam?.createdByName || 'Thầy Mai Thanh Vũ',
        teacherSubject: targetExam?.createdBySubject || currentUser?.subject,
      });
    } catch (err: any) {
      console.error('PDF export error:', err);
      alert('Không thể tạo file PDF minh chứng: ' + (err?.message || 'Lỗi hệ thống'));
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Export CSV dự phòng
  const handleExportCSV = (listToExport: ExamSubmission[], titlePrefix = 'Bang_Diem') => {
    if (listToExport.length === 0) return;

    const headers = [
      'STT',
      'Họ và tên',
      'Lớp',
      'Mã số HS',
      'Lần thi',
      'Mã đề',
      'Tên bài kiểm tra',
      'Điểm TN',
      'Điểm Đ/S',
      'Điểm TL',
      'Tổng điểm (/10)',
      'Thời gian làm (s)',
      'Thời điểm nộp',
    ];
    const rows = listToExport.map((sub, idx) => [
      idx + 1,
      `"${sub.studentName}"`,
      `"${sub.studentClass}"`,
      `"${sub.studentIdCode || ''}"`,
      sub.attempt || 1,
      `"${sub.variantCode ? `${sub.variantCode} (Phòng: ${sub.examId})` : sub.examId}"`,
      `"${sub.examTitle || ''}"`,
      sub.result.mcScore,
      sub.result.tfScore,
      sub.result.essayScore,
      sub.result.totalScore,
      sub.timeSpentSeconds,
      `"${new Date(sub.submittedAt).toLocaleString('vi-VN')}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${titlePrefix}_${new Date().toISOString().substring(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // In bản điểm chi tiết từng học sinh (gồm đầy đủ nội dung đề thi, các phương án học sinh chọn, không có phần ký tên)
  const handlePrintStudentTranscript = (sub: ExamSubmission) => {
    const matchedExam = exams.find(e => e.id === sub.examId) || selectedExam || undefined;
    printStudentTranscriptWindow(sub, {
      examTitleFallback: matchedExam?.title || sub.examTitle,
      fallbackExam: matchedExam,
    });
  };

  // Determine current active list of submissions based on view
  const currentSubmissionsList = selectedExam ? submissions : allSubmissions;

  // Build a map of total attempts per student for the current view
  const studentTotalAttemptsMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const sub of currentSubmissionsList) {
      const eId = (sub.examId || '').trim().toUpperCase();
      const sKey = (sub.studentIdCode && sub.studentIdCode.trim())
        ? `${eId}_code_${sub.studentIdCode.trim().toLowerCase()}`
        : `${eId}_name_${(sub.studentName || '').trim().toLowerCase()}_${(sub.studentClass || '').trim().toLowerCase()}`;
      map.set(sKey, (map.get(sKey) || 0) + 1);
    }
    return map;
  }, [currentSubmissionsList]);

  // Classes list for filter (deduplicated case-insensitively and trimmed)
  const classesList = Array.from(
    new Set(currentSubmissionsList.map(s => (s.studentClass || '').trim()).filter(Boolean))
  ).sort();

  // Filtered submissions by search, class, exam, and attempt mode
  const filteredSubmissions = useMemo(() => {
    // 1. First filter by search, class, and exam
    const baseList = currentSubmissionsList.filter(s => {
      const search = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !search ||
        s.studentName.toLowerCase().includes(search) ||
        (s.studentIdCode && s.studentIdCode.toLowerCase().includes(search)) ||
        (s.studentClass && s.studentClass.toLowerCase().includes(search)) ||
        (s.examId && s.examId.toLowerCase().includes(search)) ||
        (s.examTitle && s.examTitle.toLowerCase().includes(search));
      
      const matchesClass =
        selectedClass === 'ALL' ||
        (s.studentClass || '').trim().toLowerCase() === selectedClass.trim().toLowerCase();

      const matchesExam =
        Boolean(selectedExam) ||
        filterExamId === 'ALL' ||
        (s.examId || '').trim().toUpperCase() === filterExamId.trim().toUpperCase();
      
      return matchesSearch && matchesClass && matchesExam;
    });

    // 2. If 'all', return all submissions
    if (attemptFilterMode === 'all') {
      return baseList;
    }

    // 3. Otherwise group by student per exam and pick either highest score or latest attempt
    const studentGroups = new Map<string, ExamSubmission[]>();
    for (const sub of baseList) {
      const eId = (sub.examId || '').trim().toUpperCase();
      const sKey = (sub.studentIdCode && sub.studentIdCode.trim())
        ? `${eId}_code_${sub.studentIdCode.trim().toLowerCase()}`
        : `${eId}_name_${(sub.studentName || '').trim().toLowerCase()}_${(sub.studentClass || '').trim().toLowerCase()}`;
      
      const list = studentGroups.get(sKey) || [];
      list.push(sub);
      studentGroups.set(sKey, list);
    }

    const result: ExamSubmission[] = [];
    for (const [_, list] of studentGroups.entries()) {
      if (attemptFilterMode === 'highest') {
        const best = [...list].sort((a, b) => {
          if (b.result.totalScore !== a.result.totalScore) {
            return b.result.totalScore - a.result.totalScore;
          }
          const attDiff = (b.attempt || 1) - (a.attempt || 1);
          if (attDiff !== 0) return attDiff;
          return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
        })[0];
        result.push(best);
      } else {
        // 'latest'
        const latest = [...list].sort((a, b) => {
          const attDiff = (b.attempt || 1) - (a.attempt || 1);
          if (attDiff !== 0) return attDiff;
          return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
        })[0];
        result.push(latest);
      }
    }

    return result.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }, [currentSubmissionsList, searchTerm, selectedClass, selectedExam, filterExamId, attemptFilterMode]);

  // Unique students count in current view
  const uniqueStudentsCount = useMemo(() => {
    const set = new Set<string>();
    for (const sub of currentSubmissionsList) {
      const eId = (sub.examId || '').trim().toUpperCase();
      const sKey = (sub.studentIdCode && sub.studentIdCode.trim())
        ? `${eId}_code_${sub.studentIdCode.trim().toLowerCase()}`
        : `${eId}_name_${(sub.studentName || '').trim().toLowerCase()}_${(sub.studentClass || '').trim().toLowerCase()}`;
      set.add(sKey);
    }
    return set.size;
  }, [currentSubmissionsList]);

  // Stats calculation for the filtered / current view
  const totalSubmissions = filteredSubmissions.length;
  const avgScore = totalSubmissions > 0 ? (filteredSubmissions.reduce((acc, s) => acc + s.result.totalScore, 0) / totalSubmissions).toFixed(2) : '0';
  const highestScore = totalSubmissions > 0 ? Math.max(...filteredSubmissions.map(s => s.result.totalScore)).toFixed(1) : '0';
  const lowestScore = totalSubmissions > 0 ? Math.min(...filteredSubmissions.map(s => s.result.totalScore)).toFixed(1) : '0';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-16">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <button
              onClick={onBackToGenerator}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition flex items-center gap-1.5 text-xs font-semibold"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Về tạo đề</span>
            </button>
            <div className="h-5 w-px bg-slate-200" />
            <div className="flex items-center gap-2">
              <div className="p-2 bg-sky-100 text-sky-700 rounded-xl">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-800">Quản lý kiểm tra & Xem kết quả học sinh</h1>
                <p className="text-xs text-slate-500 hidden sm:block">Xem trực tiếp điểm số và bài nộp từ điện thoại của học sinh</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live syncing indicator */}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-semibold">
              <span className={`w-2 h-2 rounded-full ${isSseConnected ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-400'}`}></span>
              <span>{isSseConnected ? 'Cập nhật trực tiếp (Thời gian thực)' : 'Tự động cập nhật'}</span>
            </span>

            <button
              onClick={() => fetchData(false)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl border border-slate-300 transition flex items-center gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>

            {currentUser?.role === 'admin' && (
              <button
                onClick={() => setAdminViewAll(prev => !prev)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 border ${
                  adminViewAll 
                    ? 'bg-purple-100 border-purple-400 text-purple-900 shadow-2xs' 
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
                title={adminViewAll ? 'Đang hiển thị đề thi của toàn trường. Bấm để lọc về đề của riêng bạn.' : 'Đang chỉ hiển thị đề của riêng bạn. Bấm để xem tất cả đề của toàn trường.'}
              >
                <Layers className="h-3.5 w-3.5 text-purple-600" />
                <span className="hidden sm:inline">{adminViewAll ? 'Chế độ: Toàn trường (Admin)' : 'Chế độ: Đề của tôi'}</span>
                <span className="sm:hidden">{adminViewAll ? 'Toàn trường' : 'Đề của tôi'}</span>
              </button>
            )}

            {/* Admin: Thẻ 'Danh sách tài khoản', 'Tạo tài khoản' & 'Đổi mật khẩu' */}
            {currentUser?.role === 'admin' && (
              <>
                {onOpenUserManagement && (
                  <button
                    onClick={() => onOpenUserManagement('teachers_list')}
                    className="px-3 py-1.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 border bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100 shadow-2xs"
                    title="Xem và quản trị danh sách tài khoản trong hệ thống"
                  >
                    <Users className="w-4 h-4 text-sky-600" />
                    <span className="font-bold">Danh sách tài khoản</span>
                  </button>
                )}
                {onOpenUserManagement && (
                  <button
                    onClick={() => onOpenUserManagement('create_teacher')}
                    className="px-3 py-1.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 border bg-amber-50/90 border-amber-300 text-amber-900 hover:bg-amber-100 shadow-2xs"
                    title="Tạo tài khoản giáo viên mới"
                  >
                    <UserPlus className="w-4 h-4 text-amber-600" />
                    <span className="font-bold">Tạo tài khoản</span>
                  </button>
                )}
                {onOpenChangePassword && (
                  <button
                    onClick={onOpenChangePassword}
                    className="px-3 py-1.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 border bg-white border-amber-300 text-amber-900 hover:bg-amber-50 shadow-2xs"
                    title="Đổi mật khẩu cho tài khoản Quản trị viên (admin)"
                  >
                    <KeyRound className="w-4 h-4 text-amber-600" />
                    <span className="font-bold">Đổi mật khẩu</span>
                  </button>
                )}
              </>
            )}

            {currentUser && onLogout && (
              <button
                onClick={onLogout}
                className="px-3 py-1.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 border bg-white border-rose-300 text-rose-700 hover:bg-rose-50 hover:border-rose-400 shadow-2xs"
                title={`Đăng xuất khỏi tài khoản (${currentUser.fullName})`}
              >
                <LogOut className="w-3.5 h-3.5 text-rose-600" />
                <span className="font-bold">Đăng xuất</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Real-time Student Submission Live Toast Notification */}
      {liveToast && (
        <div className="fixed top-20 right-4 z-50 max-w-sm sm:max-w-md w-full bg-white border-2 border-emerald-500 rounded-2xl p-4 shadow-2xl flex items-start gap-3 animate-fadeIn">
          <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl flex-shrink-0">
            <Bell className="h-5 w-5 animate-bounce" />
          </div>
          <div className="flex-1 text-xs">
            <div className="flex items-center justify-between gap-1">
              <span className="font-extrabold text-emerald-800 uppercase tracking-wide text-[11px] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                <span>Học sinh vừa nộp bài thi!</span>
              </span>
              <button
                onClick={() => setLiveToast(null)}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="font-bold text-slate-900 text-sm mt-0.5">
              {liveToast.sub.studentName} <span className="font-semibold text-slate-500">(Lớp {liveToast.sub.studentClass})</span>
            </p>
            <p className="text-slate-600 mt-1">
              Mã đề: <strong className="font-mono text-indigo-700">{liveToast.sub.variantCode || '101'}</strong> • Điểm: <strong className="text-emerald-600 font-extrabold text-sm">{liveToast.sub.result.totalScore.toFixed(1)} / 10</strong>
            </p>
            <div className="mt-2.5 flex items-center gap-2 flex-wrap">
              <button
                onClick={() => {
                  const subExamId = (liveToast.sub.examId || '').trim().toUpperCase();
                  const targetExam = exams.find(e => (e.id || '').trim().toUpperCase() === subExamId);
                  if (targetExam) {
                    handleSelectExam(targetExam);
                  } else {
                    setFilterExamId(subExamId);
                    setActiveTab('all_submissions');
                  }
                  setSelectedClass('ALL');
                  setSearchTerm('');
                  setRecentlyAddedId(liveToast.sub.id);
                  setLiveToast(null);
                }}
                className="px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold text-[11px] transition shadow-xs flex items-center gap-1"
              >
                <BookOpen className="h-3 w-3" />
                <span>Xem trong danh sách bài thi này</span>
              </button>
              <button
                onClick={() => {
                  handleInspect(liveToast.sub);
                  setLiveToast(null);
                }}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] transition shadow-xs"
              >
                Xem chi tiết & Chấm
              </button>
              <button
                onClick={() => handlePrintStudentTranscript(liveToast.sub)}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-[11px] transition flex items-center gap-1"
              >
                <Printer className="h-3 w-3" />
                <span>In bản điểm</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Navigation Tabs (When not inspecting a specific single exam) */}
        {!selectedExam && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex items-center bg-slate-200/80 p-1 rounded-2xl">
              <button
                onClick={() => setActiveTab('all_submissions')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  activeTab === 'all_submissions'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>Tất cả bài làm học sinh</span>
                <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-black bg-sky-100 text-sky-800">
                  {allSubmissions.length}
                </span>
              </button>

              <button
                onClick={() => { setSelectedExam(null); setActiveTab('by_exam'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  activeTab === 'by_exam'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileCheck className="h-4 w-4 text-emerald-600" />
                <span>Hồ sơ minh chứng & Từng đề thi</span>
                <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800">
                  {exams.length} đề thi
                </span>
              </button>

              {/* THẺ MỚI: QUẢN LÝ LỚP HỌC (THEO DÕI TIẾN TRÌNH HỌC TẬP HỌC SINH) */}
              <button
                onClick={() => { setSelectedExam(null); setActiveTab('classrooms'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  activeTab === 'classrooms'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
                }`}
                title="Theo dõi tình hình học tập của học sinh qua kết quả các bài kiểm tra"
              >
                <GraduationCap className="h-4 w-4 text-indigo-600" />
                <span>Quản lý lớp học</span>
                <span className={`ml-1 px-2 py-0.5 rounded-full text-[11px] font-black ${
                  activeTab === 'classrooms' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'
                }`}>
                  {classesList.length} lớp
                </span>
              </button>

              <button
                onClick={() => { setSelectedExam(null); setActiveTab('export_gradebook'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  activeTab === 'export_gradebook'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
                }`}
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Xuất bảng điểm (.xlsx)</span>
                <span className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                  activeTab === 'export_gradebook' ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  XLSX
                </span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-xs text-slate-500">
                Tổng cộng: <strong className="text-slate-800">{allSubmissions.length}</strong> bài nộp trên{' '}
                <strong className="text-slate-800">{exams.length}</strong> đề thi
              </div>
            </div>
          </div>
        )}

        {/* VIEW 1: SELECTED EXAM VIEW */}
        {selectedExam ? (
          <div className="space-y-6">
            {/* Header banner for selected exam */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleBackToAllSubmissions}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Quay lại tất cả kết quả</span>
                </button>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-sky-100 text-sky-800 text-[11px] font-bold px-2 py-0.5 rounded-md">
                      MÃ ĐỀ: {selectedExam.id}
                    </span>
                    {selectedExam.isArchived !== false && (
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 bg-purple-100 text-purple-800 border border-purple-200">
                        🏛️ Hồ sơ minh chứng lưu trữ
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                        selectedExam.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-rose-100 text-rose-800 border border-rose-200'
                      }`}
                    >
                      {selectedExam.status === 'active' ? (
                        '● Đang mở nhận bài'
                      ) : (
                        <>
                          <Lock className="h-3 w-3 text-rose-600" />
                          <span>🛑 Đã tắt nộp bài</span>
                        </>
                      )}
                    </span>
                    <span className="text-slate-400 text-xs">•</span>
                    <span className="text-xs text-slate-500 font-medium">
                      Thời gian: <strong>{selectedExam.duration} phút</strong>
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-1 line-clamp-1">
                    {selectedExam.title}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* NÚT TẮT NỘP BÀI / MỞ NHẬN BÀI */}
                <button
                  type="button"
                  onClick={(e) => handleToggleStatus(selectedExam, e)}
                  className={`px-3.5 py-2 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs ${
                    selectedExam.status === 'active'
                      ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20 ring-1 ring-rose-500'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 ring-1 ring-emerald-500'
                  }`}
                  title={
                    selectedExam.status === 'active'
                      ? 'Nhấn để TẮT NỘP BÀI: Dừng không nhận thêm bài làm của học sinh'
                      : 'Nhấn để MỞ LẠI NHẬN BÀI: Tiếp tục cho học sinh nộp bài'
                  }
                >
                  {selectedExam.status === 'active' ? (
                    <>
                      <Lock className="h-4 w-4" />
                      <span>Tắt nộp bài</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Mở nhận bài</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleExportCombinedPDF(filteredSubmissions, selectedExam, `Minh_Chung_Bai_Thi_HS_${selectedExam.id}`)}
                  disabled={filteredSubmissions.length === 0 || isExportingPdf}
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                  title="Gộp toàn bộ bài thi của học sinh trong đề này thành 1 file .PDF duy nhất để tải xuống làm minh chứng"
                >
                  <FileText className="h-4 w-4" />
                  <span>{isExportingPdf ? 'Đang tạo PDF...' : `Tải gộp bài thi (.pdf) (${filteredSubmissions.length})`}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePrintExamEvidence(selectedExam)}
                  className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs"
                  title="In biên bản lưu trữ hồ sơ minh chứng bài kiểm tra kèm danh sách học sinh"
                >
                  <Printer className="h-4 w-4" />
                  <span>In biên bản minh chứng</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportXLSX(filteredSubmissions, `Minh_Chung_${selectedExam.id}_DanhSachHS`)}
                  disabled={filteredSubmissions.length === 0}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                  title="Xuất bảng điểm Excel cho đề kiểm tra này"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>Xuất Excel (.xlsx)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewingOriginalExam(selectedExam)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition flex items-center gap-1.5"
                  title="Xem ma trận đề kiểm tra gốc và đáp án"
                >
                  <BookOpen className="h-4 w-4 text-sky-600" />
                  <span>Xem đề gốc</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleToggleArchiveExam(selectedExam, e)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 border ${
                    selectedExam.isArchived
                      ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                  title={selectedExam.isArchived ? 'Đang lưu trữ minh chứng (Bấm để mở lại)' : 'Khóa và lưu trữ vĩnh viễn làm minh chứng'}
                >
                  <Archive className="h-4 w-4 text-purple-600" />
                  <span>{selectedExam.isArchived ? 'Đã lưu trữ minh chứng' : 'Lưu trữ minh chứng'}</span>
                </button>

                <button
                  onClick={() => setSharingExam(selectedExam)}
                  className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                  title="Mã QR và Link cho học sinh quét vào thi"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Mã QR / Link</span>
                </button>

                <button
                  onClick={() => handleSelectExam(selectedExam)}
                  className="p-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-slate-700 transition"
                  title="Tải lại kết quả bài này"
                >
                  <RefreshCw className={`h-4 w-4 ${loadingSubmissions ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Metrics cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Số bài đã nộp</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-slate-800">{totalSubmissions}</span>
                  <span className="text-xs text-slate-400">
                    {attemptFilterMode === 'all' ? `lượt (${uniqueStudentsCount} HS)` : 'học sinh'}
                  </span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Điểm trung bình</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-sky-600">{avgScore}</span>
                  <span className="text-xs text-slate-400">/ 10</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Điểm cao nhất</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-emerald-600">{highestScore}</span>
                  <span className="text-xs text-slate-400">/ 10</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Điểm thấp nhất</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-amber-600">{lowestScore}</span>
                  <span className="text-xs text-slate-400">/ 10</span>
                </div>
              </div>
            </div>

            {/* BẢNG THỐNG KÊ & PHÂN TÍCH KẾT QUẢ THEO ĐỀ THI (HỒ SƠ MINH CHỨNG SƯ PHẠM) */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-emerald-500/20 border border-emerald-400/30 rounded-xl text-emerald-300">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">
                        Thống Kê Phổ Điểm & Phân Tích Kết Quả Theo Đề Thi (Minh Chứng Sư Phạm)
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        Đã lưu trữ {filteredSubmissions.length} bài làm
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Phân tích tự động phổ điểm học lực, tỉ lệ đạt và thống kê tỉ lệ đúng từng câu hỏi của đề {selectedExam.id}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleExportCombinedPDF(filteredSubmissions, selectedExam, `Minh_Chung_Bai_Thi_HS_${selectedExam.id}`)}
                    disabled={filteredSubmissions.length === 0 || isExportingPdf}
                    className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                    title="Gộp toàn bộ bài thi chi tiết của học sinh thành 1 file .pdf để tải xuống làm minh chứng"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isExportingPdf ? 'Đang xuất PDF...' : 'Tải gộp bài thi HS (.pdf)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintExamEvidence(selectedExam)}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>In báo cáo phân tích & minh chứng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowExamAnalysis(prev => !prev)}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition border border-white/15"
                  >
                    {showExamAnalysis ? 'Thu gọn phân tích ▲' : 'Mở rộng phân tích ▼'}
                  </button>
                </div>
              </div>

              {showExamAnalysis && (() => {
                const total = filteredSubmissions.length;
                const xuatSac = filteredSubmissions.filter(s => s.result.totalScore >= 9.0).length;
                const gioi = filteredSubmissions.filter(s => s.result.totalScore >= 8.0 && s.result.totalScore < 9.0).length;
                const kha = filteredSubmissions.filter(s => s.result.totalScore >= 6.5 && s.result.totalScore < 8.0).length;
                const dat = filteredSubmissions.filter(s => s.result.totalScore >= 5.0 && s.result.totalScore < 6.5).length;
                const chuaDat = filteredSubmissions.filter(s => s.result.totalScore < 5.0).length;
                const passCount = total - chuaDat;
                const passRate = total > 0 ? ((passCount / total) * 100).toFixed(1) : '0.0';
                const honestCount = filteredSubmissions.filter(s => (s.screenExitCount || 0) === 0).length;
                const honestRate = total > 0 ? ((honestCount / total) * 100).toFixed(1) : '0.0';

                const mcQuestions = selectedExam.test?.multipleChoiceQuestions || [];
                const itemStats = mcQuestions.map((q, qIdx) => {
                  const qNorm = (q.question || '').trim().toLowerCase();
                  let correct = 0;
                  const choiceCounts: Record<'A' | 'B' | 'C' | 'D' | 'NONE', number> = { A: 0, B: 0, C: 0, D: 0, NONE: 0 };
                  for (const sub of filteredSubmissions) {
                    const details = sub.result?.mcDetails || [];
                    const matched = details.find(d => (d.questionText || '').trim().toLowerCase() === qNorm) || details[qIdx];
                    if (matched) {
                      if (matched.isCorrect) correct++;
                      const ch = (matched.studentChoice || '').toUpperCase();
                      if (ch === 'A' || ch === 'B' || ch === 'C' || ch === 'D') {
                        choiceCounts[ch]++;
                      } else {
                        choiceCounts.NONE++;
                      }
                    } else {
                      choiceCounts.NONE++;
                    }
                  }
                  const rate = total > 0 ? (correct / total) * 100 : 0;
                  return {
                    index: qIdx + 1,
                    question: q.question,
                    answer: q.answer || 'A',
                    correct,
                    total,
                    rate,
                    choiceCounts,
                  };
                });

                const hardestQuestions = [...itemStats]
                  .filter(item => item.total > 0 && item.rate < 65)
                  .sort((a, b) => a.rate - b.rate)
                  .slice(0, 5);

                return (
                  <div className="p-5 space-y-5 bg-slate-50/60">
                    {total === 0 ? (
                      <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-6 text-center text-xs text-slate-500">
                        Chưa có bài nộp của học sinh cho đề thi này. Khi học sinh nộp bài, hệ thống sẽ tự động lưu trữ minh chứng và tổng hợp biểu đồ phổ điểm + phân tích độ khó từng câu hỏi tại đây.
                      </div>
                    ) : (
                      <>
                        {/* 1. Phổ điểm học lực & Tỉ lệ đạt */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                          <div className="lg:col-span-7 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                                <Award className="h-4 w-4 text-emerald-600" />
                                <span>1. Bảng phân bố phổ điểm & Xếp loại học lực</span>
                              </h4>
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                Tỉ lệ đạt (&ge;5.0đ): {passRate}% ({passCount}/{total} HS)
                              </span>
                            </div>

                            <div className="grid grid-cols-5 gap-2 text-center pt-1">
                              {[
                                { label: 'Xuất sắc (9-10)', count: xuatSac, color: 'bg-emerald-600', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
                                { label: 'Giỏi (8.0-8.9)', count: gioi, color: 'bg-teal-500', badge: 'bg-teal-50 text-teal-800 border-teal-200' },
                                { label: 'Khá (6.5-7.9)', count: kha, color: 'bg-sky-500', badge: 'bg-sky-50 text-sky-800 border-sky-200' },
                                { label: 'Đạt (5.0-6.4)', count: dat, color: 'bg-amber-500', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
                                { label: 'Chưa đạt (<5.0)', count: chuaDat, color: 'bg-rose-500', badge: 'bg-rose-50 text-rose-800 border-rose-200' },
                              ].map(tier => {
                                const pct = total > 0 ? ((tier.count / total) * 100).toFixed(1) : '0.0';
                                return (
                                  <div key={tier.label} className={`p-2.5 rounded-xl border ${tier.badge} flex flex-col justify-between`}>
                                    <span className="text-[10px] font-bold opacity-85">{tier.label}</span>
                                    <div className="my-1.5">
                                      <span className="text-lg font-black">{tier.count}</span>
                                      <span className="text-[10px] ml-0.5 opacity-75">bài</span>
                                    </div>
                                    <div className="w-full bg-white/80 h-1.5 rounded-full overflow-hidden">
                                      <div className={`${tier.color} h-full rounded-full`} style={{ width: `${Math.min(100, Number(pct))}%` }} />
                                    </div>
                                    <span className="text-[10px] font-extrabold mt-1">{pct}%</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Tóm tắt câu hỏi hay sai & Giám sát */}
                          <div className="lg:col-span-5 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between space-y-3">
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                                  <Lightbulb className="h-4 w-4 text-amber-500" />
                                  <span>2. Nhận xét chuyên môn & Câu hay sai</span>
                                </h4>
                                <span className="text-[11px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
                                  Trung thực: {honestRate}%
                                </span>
                              </div>
                              {hardestQuestions.length === 0 ? (
                                <p className="text-xs text-emerald-700 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                                  Hầu hết các câu hỏi trong đề đều có tỉ lệ học sinh làm đúng đạt từ 65% trở lên. Học sinh nắm vững kiến thức trọng tâm của đề thi.
                                </p>
                              ) : (
                                <div className="space-y-1.5">
                                  <p className="text-[11px] text-slate-500">
                                    Các câu hỏi có tỉ lệ làm đúng thấp cần ưu tiên chữa kỹ trên lớp:
                                  </p>
                                  {hardestQuestions.map(hq => (
                                    <div key={hq.index} className="flex items-center justify-between gap-2 text-xs bg-rose-50/60 border border-rose-200/80 px-2.5 py-1.5 rounded-xl">
                                      <span className="font-bold text-rose-900 truncate">
                                        Câu {hq.index}: <span className="font-normal text-slate-700">{hq.question.replace(/^\s*Câu\s*\d+\s*[:.]?\s*/i, '')}</span>
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 font-bold text-[10px] shrink-0">
                                        Đúng {hq.rate.toFixed(0)}% ({hq.correct}/{hq.total})
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* 2. Bảng phân tích từng câu hỏi (Item Analysis) */}
                        {itemStats.length > 0 && (
                          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                            <div className="px-4 py-3 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between">
                              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                                <FileCheck className="h-4 w-4 text-sky-600" />
                                <span>3. Bảng Thống Kê Tỉ Lệ Làm Đúng Từng Câu Hỏi ({itemStats.length} câu trắc nghiệm)</span>
                              </h4>
                              <span className="text-[11px] text-slate-500">
                                Minh chứng phân tích ma trận câu hỏi theo kết quả thực tế của {total} học sinh
                              </span>
                            </div>
                            <div className="overflow-x-auto max-h-72">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200 sticky top-0">
                                  <tr>
                                    <th className="px-3 py-2 text-center w-16">Câu</th>
                                    <th className="px-3 py-2">Nội dung câu hỏi trong đề gốc</th>
                                    <th className="px-3 py-2 text-center w-20">Đáp án</th>
                                    <th className="px-3 py-2 text-center w-36">Phân bố A / B / C / D</th>
                                    <th className="px-3 py-2 text-center w-28">Số HS đúng</th>
                                    <th className="px-3 py-2 text-center w-32">Tỉ lệ đúng</th>
                                    <th className="px-3 py-2 text-center w-36">Mức độ thực tế</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {itemStats.map(item => {
                                    const badge =
                                      item.rate >= 80
                                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                        : item.rate >= 60
                                        ? 'bg-sky-100 text-sky-800 border-sky-200'
                                        : item.rate >= 40
                                        ? 'bg-amber-100 text-amber-800 border-amber-200'
                                        : 'bg-rose-100 text-rose-800 border-rose-200';
                                    const levelLabel =
                                      item.rate >= 80
                                        ? 'Cơ bản / Nhận biết'
                                        : item.rate >= 60
                                        ? 'Trung bình / Thông hiểu'
                                        : item.rate >= 40
                                        ? 'Phân hóa / Vận dụng'
                                        : 'Khó / Vận dụng cao';

                                    return (
                                      <tr key={item.index} className="hover:bg-slate-50">
                                        <td className="px-3 py-2 text-center font-bold text-slate-700">Câu {item.index}</td>
                                        <td className="px-3 py-2 text-slate-700 line-clamp-1 max-w-md" title={item.question}>
                                          {item.question.replace(/^\s*Câu\s*\d+\s*[:.]?\s*/i, '')}
                                        </td>
                                        <td className="px-3 py-2 text-center">
                                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono font-bold text-[11px]">
                                            {item.answer}
                                          </span>
                                        </td>
                                        <td className="px-3 py-2 text-center font-mono text-[10px] text-slate-600">
                                          A:{item.choiceCounts.A} • B:{item.choiceCounts.B} • C:{item.choiceCounts.C} • D:{item.choiceCounts.D}
                                        </td>
                                        <td className="px-3 py-2 text-center font-semibold text-slate-700">
                                          {item.correct} / {item.total}
                                        </td>
                                        <td className="px-3 py-2 text-center">
                                          <div className="flex items-center gap-1.5 justify-center">
                                            <div className="w-14 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                              <div
                                                className={`h-full rounded-full ${item.rate >= 50 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                                                style={{ width: `${Math.min(100, item.rate)}%` }}
                                              />
                                            </div>
                                            <span className="font-bold text-slate-800">{item.rate.toFixed(0)}%</span>
                                          </div>
                                        </td>
                                        <td className="px-3 py-2 text-center">
                                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge}`}>
                                            {levelLabel}
                                          </span>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Table of Submissions for this Exam */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Tìm theo tên học sinh, mã HS..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="pl-9 pr-3.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 w-56 sm:w-64"
                    />
                  </div>

                  {/* Filter Class */}
                  {classesList.length > 0 && (
                    <select
                      value={selectedClass}
                      onChange={e => setSelectedClass(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-700"
                    >
                      <option value="ALL">Tất cả các lớp ({classesList.length})</option>
                      {classesList.map(c => (
                        <option key={c} value={c}>
                          Lớp {c}
                        </option>
                      ))}
                    </select>
                  )}

                  {/* Chế độ xem lần làm bài (Bản điểm) */}
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-xl text-[11px] font-semibold border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setAttemptFilterMode('all')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        attemptFilterMode === 'all'
                          ? 'bg-white text-sky-700 shadow-2xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Hiển thị chi tiết tất cả các lượt nộp"
                    >
                      Tất cả lượt thi
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttemptFilterMode('latest')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        attemptFilterMode === 'latest'
                          ? 'bg-white text-sky-700 shadow-2xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Cập nhật điểm lượt thi mới nhất của mỗi học sinh"
                    >
                      Điểm mới nhất
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttemptFilterMode('highest')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        attemptFilterMode === 'highest'
                          ? 'bg-white text-sky-700 shadow-2xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Lấy điểm cao nhất của mỗi học sinh"
                    >
                      Điểm cao nhất
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => handleExportCombinedPDF(filteredSubmissions, selectedExam, `Minh_Chung_Bai_Thi_HS_${selectedExam.id}_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0 || isExportingPdf}
                    className="px-3.5 py-2 text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 rounded-xl shadow-xs transition flex items-center gap-1.5 disabled:opacity-50 active:scale-95"
                    title="Gộp tất cả các bài thi của học sinh thành 1 file .pdf duy nhất để tải về làm minh chứng"
                  >
                    <FileText className="h-4 w-4" />
                    <span>{isExportingPdf ? 'Đang gộp PDF...' : 'Tải gộp bài thi (.pdf)'}</span>
                  </button>
                  <button
                    onClick={() => handleExportXLSX(filteredSubmissions, `Bang_Diem_${selectedExam.id}_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0}
                    className="px-3.5 py-2 text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-xs transition flex items-center gap-1.5 disabled:opacity-50 active:scale-95"
                    title="Xuất bảng điểm ra file Microsoft Excel (.xlsx)"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>Xuất bảng điểm (.xlsx)</span>
                  </button>
                  <button
                    onClick={() => handleExportCSV(filteredSubmissions, `Bang_Diem_${selectedExam.id}_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0}
                    className="px-2.5 py-2 text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl border border-slate-200 transition flex items-center gap-1 disabled:opacity-50"
                    title="Xuất file văn bản .CSV dự phòng"
                  >
                    <span>.CSV</span>
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-center w-12">STT</th>
                      <th className="px-4 py-3">Học sinh</th>
                      <th className="px-4 py-3">Lớp</th>
                      <th className="px-4 py-3 text-center">Mã đề thi</th>
                      <th className="px-4 py-3">Mã HS</th>
                      <th className="px-4 py-3 text-center">Trắc nghiệm</th>
                      <th className="px-4 py-3 text-center">Đúng - Sai</th>
                      <th className="px-4 py-3 text-center">Tự luận</th>
                      <th className="px-4 py-3 text-center font-bold text-slate-700">Tổng điểm</th>
                      <th className="px-4 py-3 text-center">Giám sát</th>
                      <th className="px-4 py-3 text-center">Thời gian</th>
                      <th className="px-4 py-3 text-center">Nộp lúc</th>
                      <th className="px-4 py-3 text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubmissions.length === 0 ? (
                      <tr>
                        <td colSpan={13} className="text-center py-12 text-slate-400">
                          {submissions.length === 0 ? (
                            <div className="space-y-3 max-w-sm mx-auto">
                              <p className="font-semibold text-slate-600 text-sm">Chưa có học sinh nào nộp bài cho đề thi này.</p>
                              <p className="text-xs text-slate-400 leading-relaxed">
                                Hãy gửi mã QR hoặc link cho học sinh làm bài, kết quả sẽ tự động hiện lên đây ngay khi học sinh nộp bài.
                              </p>
                              <button
                                onClick={() => setSharingExam(selectedExam)}
                                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
                              >
                                Xem mã QR & Link làm bài
                              </button>
                            </div>
                          ) : (
                            'Không tìm thấy kết quả phù hợp với bộ lọc tìm kiếm.'
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredSubmissions.map((sub, idx) => {
                        const score = sub.result.totalScore;
                        const scoreBadge =
                          score >= 8.0
                            ? 'bg-emerald-100 text-emerald-800'
                            : score >= 6.5
                            ? 'bg-sky-100 text-sky-800'
                            : score >= 5.0
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800';

                        const mins = Math.floor(sub.timeSpentSeconds / 60);
                        const secs = sub.timeSpentSeconds % 60;
                        const timeStr = `${mins}p ${secs}s`;
                        const isRecentlyAdded = sub.id === recentlyAddedId;

                        return (
                          <tr
                            key={sub.id}
                            className={`transition ${
                              isRecentlyAdded
                                ? 'bg-emerald-50/90 border-y-2 border-emerald-400 ring-2 ring-emerald-300 animate-pulse'
                                : 'hover:bg-slate-50/80'
                            }`}
                          >
                            <td className="px-4 py-3 text-center font-mono text-slate-400">{idx + 1}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-900">{sub.studentName}</span>
                                {isRecentlyAdded && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white animate-bounce shadow-2xs">
                                    ✨ Mới nộp bài
                                  </span>
                                )}
                                {sub.attempt && sub.attempt > 1 ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs">
                                    Lần {sub.attempt}
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                    Lần 1
                                  </span>
                                )}
                                {sub.isTimeoutSubmission && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs inline-flex items-center gap-1" title="Hết thời gian làm bài - Hệ thống đã tự động thu và chấm bài">
                                    <Clock className="h-3 w-3 text-amber-700" />
                                    <span>Tự nộp khi hết giờ</span>
                                  </span>
                                )}
                                {(() => {
                                  const eId = (sub.examId || '').trim().toUpperCase();
                                  const sKey = (sub.studentIdCode && sub.studentIdCode.trim())
                                    ? `${eId}_code_${sub.studentIdCode.trim().toLowerCase()}`
                                    : `${eId}_name_${(sub.studentName || '').trim().toLowerCase()}_${(sub.studentClass || '').trim().toLowerCase()}`;
                                  const totalAtts = studentTotalAttemptsMap.get(sKey) || 1;
                                  if (totalAtts > 1 && attemptFilterMode !== 'all') {
                                    return (
                                      <span className="text-[10px] text-sky-700 bg-sky-50 px-1.5 py-0.2 rounded border border-sky-200 font-medium">
                                        ({totalAtts} lượt)
                                      </span>
                                    );
                                  }
                                  return null;
                                })()}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-600 font-medium">{sub.studentClass}</td>
                            <td className="px-4 py-3 text-center">
                              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-2xs">
                                <Shuffle className="h-3 w-3" />
                                {sub.variantCode || '101'}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-500">{sub.studentIdCode || '-'}</td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-slate-700">{sub.result.mcScore.toFixed(1)}</span>
                              <span className="text-[10px] text-slate-400 ml-1">
                                ({sub.result.mcCorrectCount}/{sub.result.mcTotalCount})
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-slate-700">{sub.result.tfScore.toFixed(1)}</span>
                              <span className="text-[10px] text-slate-400 ml-1">
                                ({sub.result.tfCorrectCount}/{sub.result.tfTotalCount})
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-purple-700">{sub.result.essayScore.toFixed(1)}</span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`px-2.5 py-1 rounded-full font-bold text-xs ${scoreBadge}`}>
                                {score.toFixed(1)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {(sub.screenExitCount || 0) === 0 ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200" title="Không rời màn hình (Trung thực 100%)">
                                  <ShieldCheck className="h-3 w-3 text-emerald-600" />
                                  <span>0 lần</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-300 animate-pulse" title={`Đã thoát/chuyển tab ${sub.screenExitCount} lần`}>
                                  <ShieldAlert className="h-3 w-3 text-red-600" />
                                  <span>{sub.screenExitCount} lần</span>
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center text-slate-500 font-mono text-[11px]">{timeStr}</td>
                            <td className="px-4 py-3 text-center text-slate-400 text-[11px]">
                              {new Date(sub.submittedAt).toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleInspect(sub)}
                                  className="px-2.5 py-1 bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>Xem & Chấm</span>
                                </button>
                                <button
                                  onClick={() => handlePrintStudentTranscript(sub)}
                                  className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition"
                                  title="In bản điểm kết quả học sinh này"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={(e) => handleDeleteSubmission(sub, e)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                  title="Xóa bài làm này để HS có thể làm lại"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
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
          </div>
        ) : activeTab === 'all_submissions' ? (
          /* VIEW 2: ALL SUBMISSIONS TAB (DEFAULT) */
          <div className="space-y-6">
            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Tổng số bài đã nộp</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-slate-800">{totalSubmissions}</span>
                  <span className="text-xs text-slate-400">
                    {attemptFilterMode === 'all' ? `lượt (${uniqueStudentsCount} HS)` : 'học sinh'}
                  </span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Điểm trung bình</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-sky-600">{avgScore}</span>
                  <span className="text-xs text-slate-400">/ 10</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Điểm cao nhất</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-emerald-600">{highestScore}</span>
                  <span className="text-xs text-slate-400">/ 10</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Điểm thấp nhất</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-amber-600">{lowestScore}</span>
                  <span className="text-xs text-slate-400">/ 10</span>
                </div>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Tìm theo tên học sinh, mã HS, tên đề..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="pl-9 pr-3.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 w-56 sm:w-64"
                    />
                  </div>

                  {/* Filter by Exam */}
                  {exams.length > 0 && (
                    <select
                      value={filterExamId}
                      onChange={e => setFilterExamId(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-700 max-w-[220px] truncate"
                    >
                      <option value="ALL">Tất cả đề thi ({exams.length})</option>
                      {exams.map(e => (
                        <option key={e.id} value={e.id}>
                          {e.id} - {e.title.substring(0, 30)}...
                        </option>
                      ))}
                    </select>
                  )}

                  {/* Filter Class */}
                  {classesList.length > 0 && (
                    <select
                      value={selectedClass}
                      onChange={e => setSelectedClass(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-700"
                    >
                      <option value="ALL">Tất cả các lớp ({classesList.length})</option>
                      {classesList.map(c => (
                        <option key={c} value={c}>
                          Lớp {c}
                        </option>
                      ))}
                    </select>
                  )}

                  {/* Chế độ xem lần làm bài (Bản điểm) */}
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-xl text-[11px] font-semibold border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setAttemptFilterMode('all')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        attemptFilterMode === 'all'
                          ? 'bg-white text-sky-700 shadow-2xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Hiển thị chi tiết tất cả các lượt nộp"
                    >
                      Tất cả lượt thi
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttemptFilterMode('latest')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        attemptFilterMode === 'latest'
                          ? 'bg-white text-sky-700 shadow-2xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Cập nhật điểm lượt thi mới nhất của mỗi học sinh"
                    >
                      Điểm mới nhất
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttemptFilterMode('highest')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        attemptFilterMode === 'highest'
                          ? 'bg-white text-sky-700 shadow-2xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Lấy điểm cao nhất của mỗi học sinh"
                    >
                      Điểm cao nhất
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => handleExportCombinedPDF(filteredSubmissions, undefined, `Minh_Chung_Bai_Thi_HS_Tong_Hop_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0 || isExportingPdf}
                    className="px-3.5 py-2 text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 rounded-xl shadow-xs transition flex items-center gap-1.5 disabled:opacity-50 active:scale-95"
                    title="Gộp toàn bộ các bài thi của học sinh thành 1 file .pdf duy nhất để tải về làm minh chứng"
                  >
                    <FileText className="h-4 w-4" />
                    <span>{isExportingPdf ? 'Đang gộp PDF...' : `Tải gộp bài thi (.pdf) (${filteredSubmissions.length})`}</span>
                  </button>
                  <button
                    onClick={() => handleExportXLSX(filteredSubmissions, `Bang_Diem_Tong_Hop_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0}
                    className="px-3.5 py-2 text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-xs transition flex items-center gap-1.5 disabled:opacity-50 active:scale-95"
                    title="Xuất bảng điểm ra file Microsoft Excel (.xlsx)"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>Xuất bảng điểm (.xlsx)</span>
                  </button>
                  <button
                    onClick={() => handleExportCSV(filteredSubmissions, `Bang_Diem_Tong_Hop_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0}
                    className="px-2.5 py-2 text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl border border-slate-200 transition flex items-center gap-1 disabled:opacity-50"
                    title="Xuất file văn bản .CSV dự phòng"
                  >
                    <span>.CSV</span>
                  </button>
                </div>
              </div>

              {/* Table of all submissions */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-center w-12">STT</th>
                      <th className="px-4 py-3">Học sinh</th>
                      <th className="px-4 py-3">Lớp</th>
                      <th className="px-4 py-3">Mã đề / Tên đề</th>
                      <th className="px-4 py-3 text-center">Trắc nghiệm</th>
                      <th className="px-4 py-3 text-center">Đúng - Sai</th>
                      <th className="px-4 py-3 text-center">Tự luận</th>
                      <th className="px-4 py-3 text-center font-bold text-slate-700">Tổng điểm</th>
                      <th className="px-4 py-3 text-center">Giám sát</th>
                      <th className="px-4 py-3 text-center">Thời gian</th>
                      <th className="px-4 py-3 text-center">Nộp lúc</th>
                      <th className="px-4 py-3 text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubmissions.length === 0 ? (
                      <tr>
                        <td colSpan={12} className="text-center py-12 text-slate-400">
                          {allSubmissions.length === 0 ? (
                            <div className="space-y-3 max-w-sm mx-auto">
                              <div className="w-12 h-12 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto">
                                <Users className="h-6 w-6" />
                              </div>
                              <p className="font-bold text-slate-700 text-sm">Chưa có học sinh nào nộp bài kiểm tra.</p>
                              <p className="text-xs text-slate-500 leading-relaxed">
                                Hãy chọn thẻ <strong>"Xem theo từng đề thi"</strong> bên trên để lấy link hoặc mã QR cho học sinh làm bài. Điểm số sẽ tự động cập nhật ngay tại đây!
                              </p>
                              <button
                                onClick={() => setActiveTab('by_exam')}
                                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
                              >
                                Xem danh sách đề thi & lấy mã QR
                              </button>
                            </div>
                          ) : (
                            'Không tìm thấy bài nộp nào phù hợp với bộ lọc.'
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredSubmissions.map((sub, idx) => {
                        const score = sub.result.totalScore;
                        const scoreBadge =
                          score >= 8.0
                            ? 'bg-emerald-100 text-emerald-800'
                            : score >= 6.5
                            ? 'bg-sky-100 text-sky-800'
                            : score >= 5.0
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800';

                        const mins = Math.floor(sub.timeSpentSeconds / 60);
                        const secs = sub.timeSpentSeconds % 60;
                        const timeStr = `${mins}p ${secs}s`;
                        const isRecentlyAdded = sub.id === recentlyAddedId;

                        return (
                          <tr
                            key={sub.id}
                            className={`transition ${
                              isRecentlyAdded
                                ? 'bg-emerald-50/90 border-y-2 border-emerald-400 ring-2 ring-emerald-300 animate-pulse'
                                : 'hover:bg-slate-50/80'
                            }`}
                          >
                            <td className="px-4 py-3 text-center font-mono text-slate-400">{idx + 1}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-900">{sub.studentName}</span>
                                {isRecentlyAdded && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white animate-bounce shadow-2xs">
                                    ✨ Mới nộp bài
                                  </span>
                                )}
                                {sub.attempt && sub.attempt > 1 ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs">
                                    Lần {sub.attempt}
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                    Lần 1
                                  </span>
                                )}
                                {(() => {
                                  const eId = (sub.examId || '').trim().toUpperCase();
                                  const sKey = (sub.studentIdCode && sub.studentIdCode.trim())
                                    ? `${eId}_code_${sub.studentIdCode.trim().toLowerCase()}`
                                    : `${eId}_name_${(sub.studentName || '').trim().toLowerCase()}_${(sub.studentClass || '').trim().toLowerCase()}`;
                                  const totalAtts = studentTotalAttemptsMap.get(sKey) || 1;
                                  if (totalAtts > 1 && attemptFilterMode !== 'all') {
                                    return (
                                      <span className="text-[10px] text-sky-700 bg-sky-50 px-1.5 py-0.2 rounded border border-sky-200 font-medium">
                                        ({totalAtts} lượt)
                                      </span>
                                    );
                                  }
                                  return null;
                                })()}
                              </div>
                              {sub.studentIdCode && (
                                <p className="text-[10px] text-slate-400 font-mono">MSHS: {sub.studentIdCode}</p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-600 font-medium">{sub.studentClass}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="bg-sky-100 text-sky-800 text-[10px] font-bold px-1.5 py-0.5 rounded tracking-wider">
                                  {sub.examId}
                                </span>
                                <span className="inline-flex items-center gap-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-indigo-200">
                                  <Shuffle className="h-2.5 w-2.5" />
                                  Mã {sub.variantCode || '101'}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 font-medium truncate max-w-[180px] mt-0.5">
                                {sub.examTitle || 'Bài kiểm tra'}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-slate-700">{sub.result.mcScore.toFixed(1)}</span>
                              <span className="text-[10px] text-slate-400 ml-1">
                                ({sub.result.mcCorrectCount}/{sub.result.mcTotalCount})
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-slate-700">{sub.result.tfScore.toFixed(1)}</span>
                              <span className="text-[10px] text-slate-400 ml-1">
                                ({sub.result.tfCorrectCount}/{sub.result.tfTotalCount})
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-purple-700">{sub.result.essayScore.toFixed(1)}</span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`px-2.5 py-1 rounded-full font-bold text-xs ${scoreBadge}`}>
                                {score.toFixed(1)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {(sub.screenExitCount || 0) === 0 ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200" title="Không rời màn hình (Trung thực 100%)">
                                  <ShieldCheck className="h-3 w-3 text-emerald-600" />
                                  <span>0 lần</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-300 animate-pulse" title={`Đã thoát/chuyển tab ${sub.screenExitCount} lần`}>
                                  <ShieldAlert className="h-3 w-3 text-red-600" />
                                  <span>{sub.screenExitCount} lần</span>
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center text-slate-500 font-mono text-[11px]">{timeStr}</td>
                            <td className="px-4 py-3 text-center text-slate-400 text-[11px]">
                              {new Date(sub.submittedAt).toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleInspect(sub)}
                                  className="px-2.5 py-1 bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>Xem & Chấm</span>
                                </button>
                                <button
                                  onClick={() => handlePrintStudentTranscript(sub)}
                                  className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition"
                                  title="In bản điểm kết quả học sinh này"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={(e) => handleDeleteSubmission(sub, e)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                  title="Xóa bài làm này để HS có thể làm lại"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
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
          </div>
        ) : activeTab === 'by_exam' ? (
          /* VIEW 3: BY EXAM EVIDENCE DOSSIER & STUDENT ROSTER */
          <div className="space-y-6">
            {/* Header info banner */}
            <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 text-white p-6 rounded-3xl shadow-lg border border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="p-3 bg-white/10 rounded-2xl border border-white/15 text-emerald-400 shadow-inner flex-shrink-0">
                    <Archive className="h-7 w-7" />
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 mb-1">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Hồ sơ minh chứng sư phạm & Kiểm định chất lượng GDPT 2018</span>
                    </div>
                    <h2 className="text-xl font-bold tracking-tight text-white">
                      Kho Lưu Trữ Hồ Sơ Minh Chứng Bài Kiểm Tra ({exams.length} đề thi)
                    </h2>
                    <p className="text-xs text-slate-300 max-w-3xl mt-1 leading-relaxed">
                      Mỗi bài kiểm tra được lưu giữ toàn vẹn vĩnh viễn trên hệ thống kèm danh sách đầy đủ toàn bộ học sinh dự thi, bảng điểm chi tiết từng phần, ma trận đề gốc và biên bản nghiệm thu có chữ ký.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={onBackToGenerator}
                    className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-sky-600/30"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Tạo bài kiểm tra mới</span>
                  </button>
                </div>
              </div>

              {/* Filters toolbar for exams */}
              <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 flex-1 max-w-md">
                  <div className="relative flex-1">
                    <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={examSearchTerm}
                      onChange={e => setExamSearchTerm(e.target.value)}
                      placeholder="Tìm bài kiểm tra theo tên hoặc mã đề..."
                      className="w-full pl-9 pr-8 py-2 bg-white/10 border border-white/20 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                    {examSearchTerm && (
                      <button
                        onClick={() => setExamSearchTerm('')}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-xl border border-white/15">
                  <button
                    type="button"
                    onClick={() => setExamArchiveFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      examArchiveFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Tất cả ({exams.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setExamArchiveFilter('active')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      examArchiveFilter === 'active' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Đang mở ({exams.filter(e => e.status === 'active').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setExamArchiveFilter('archived')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      examArchiveFilter === 'archived' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Đã lưu minh chứng ({exams.filter(e => e.isArchived !== false).length})
                  </button>
                </div>
              </div>
            </div>

            {/* Exam Cards Grid */}
            {exams.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-sm max-w-xl mx-auto space-y-4">
                <div className="w-16 h-16 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto">
                  <BookOpen className="h-8 w-8" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  {currentUser ? `Chưa có đề thi của: ${currentUser.fullName}` : 'Chưa có bài kiểm tra nào'}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Hệ thống bảo mật phân quyền: <strong>Bài kiểm tra do tài khoản nào tạo ra thì chỉ tài khoản đó thấy và toàn quyền xử lí</strong>.
                  Hãy quay lại trang "Soạn đề", tạo đề kiểm tra của riêng bạn và nhấn <strong>"Gửi đề để học sinh làm bài online"</strong>.
                </p>
                <button
                  onClick={onBackToGenerator}
                  className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                >
                  Tạo đề kiểm tra ngay
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {exams
                  .filter(e => {
                    const search = examSearchTerm.trim().toLowerCase();
                    const matchSearch = !search || e.title.toLowerCase().includes(search) || e.id.toLowerCase().includes(search);
                    const matchStatus = 
                      examArchiveFilter === 'all' ||
                      (examArchiveFilter === 'archived' && e.isArchived !== false) ||
                      (examArchiveFilter === 'active' && e.status === 'active');
                    return matchSearch && matchStatus;
                  })
                  .map(exam => {
                    const examSubs = allSubmissions.filter(
                      s => (s.examId || '').trim().toUpperCase() === exam.id.trim().toUpperCase()
                    );
                    const uniqueStudents = new Set(
                      examSubs.map(s => `${(s.studentName || '').trim().toLowerCase()}_${(s.studentClass || '').trim().toLowerCase()}`)
                    ).size;
                    const avgScore = examSubs.length > 0 
                      ? (examSubs.reduce((acc, s) => acc + s.result.totalScore, 0) / examSubs.length).toFixed(1)
                      : null;
                    const mcCount = exam.test?.multipleChoiceQuestions?.length || 0;
                    const tfCount = exam.test?.trueFalseQuestions?.length || 0;
                    const essayCount = exam.test?.essayQuestions?.length || 0;

                    return (
                      <div
                        key={exam.id}
                        className={`bg-white rounded-3xl border transition p-5 flex flex-col justify-between shadow-xs hover:shadow-md ${
                          exam.isArchived !== false
                            ? 'border-purple-200 bg-gradient-to-b from-white to-purple-50/20'
                            : 'border-slate-200 hover:border-sky-400'
                        }`}
                      >
                        <div>
                          {/* Top Badges */}
                          <div className="flex items-center justify-between gap-1.5 mb-2 flex-wrap">
                            <span className="bg-sky-100 text-sky-800 text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full tracking-wider">
                              MÃ ĐỀ: {exam.id}
                            </span>
                            <div className="flex items-center gap-1 flex-wrap">
                              {exam.isArchived !== false && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 bg-purple-100 text-purple-800 border border-purple-200">
                                  🏛️ Đã lưu trữ minh chứng
                                </span>
                              )}
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                                  exam.status === 'active'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                                }`}
                              >
                                {exam.status === 'active' ? (
                                  '● Đang mở nhận bài'
                                ) : (
                                  <>
                                    <Lock className="h-3 w-3 text-rose-600" />
                                    <span>🛑 Đã tắt nộp bài</span>
                                  </>
                                )}
                              </span>
                            </div>
                          </div>

                          {/* Exam Title */}
                          <h3 className="text-sm font-bold text-slate-800 line-clamp-2 mt-1">
                            {exam.title}
                          </h3>

                          {/* Metadata row */}
                          <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-2 flex-wrap">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3 text-slate-400" /> {exam.duration} phút
                            </span>
                            <span>•</span>
                            <span>{mcCount} TN • {tfCount} Đ/S • {essayCount} TL</span>
                            <span>•</span>
                            <span>Ngày tạo: {new Date(exam.createdAt).toLocaleDateString('vi-VN')}</span>
                            {exam.createdByName && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-1 font-semibold text-sky-900 bg-sky-50 border border-sky-200/80 px-2 py-0.5 rounded-md">
                                  <UserCheck className="h-3 w-3 text-sky-600" />
                                  <span>Tạo bởi: {exam.createdByName}</span>
                                </span>
                              </>
                            )}
                          </div>

                          {/* STUDENT ROSTER PREVIEW BOX (Danh sách học sinh làm bài) */}
                          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 my-3 text-xs">
                            <div className="flex items-center justify-between font-bold text-slate-800 mb-2 text-[11px]">
                              <span className="flex items-center gap-1.5 text-sky-800">
                                <Users className="h-3.5 w-3.5 text-sky-600" />
                                <span>Danh sách học sinh làm bài ({examSubs.length}):</span>
                              </span>
                              {avgScore !== null && (
                                <span className="text-[11px] text-slate-500 font-normal">
                                  Điểm TB: <strong className="text-sky-700">{avgScore}</strong>/10
                                </span>
                              )}
                            </div>

                            {examSubs.length === 0 ? (
                              <div className="py-3 text-center text-slate-400 text-[11px] leading-relaxed">
                                Chưa có học sinh làm bài. Nhấn <strong>"Mã QR / Link"</strong> để gửi đề cho học sinh làm bài trực tuyến.
                              </div>
                            ) : (
                              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                                {examSubs.slice(0, 5).map((s, sIdx) => {
                                  const sc = s.result.totalScore;
                                  const badgeColor =
                                    sc >= 8.0 ? 'bg-emerald-100 text-emerald-800' :
                                    sc >= 6.5 ? 'bg-sky-100 text-sky-800' :
                                    sc >= 5.0 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800';

                                  return (
                                    <div
                                      key={s.id}
                                      onClick={() => handleInspect(s)}
                                      className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-xl border border-slate-100 hover:border-sky-300 hover:bg-sky-50/50 cursor-pointer transition shadow-2xs"
                                      title="Bấm để xem chi tiết bài làm học sinh này"
                                    >
                                      <div className="flex items-center gap-2 truncate">
                                        <span className="font-mono text-slate-400 text-[10px] w-4 text-center">{sIdx + 1}</span>
                                        <span className="font-semibold text-slate-800 truncate max-w-[130px]">{s.studentName}</span>
                                        <span className="text-slate-400 text-[10px]">({s.studentClass})</span>
                                        {s.isTimeoutSubmission && (
                                          <span className="text-[9px] bg-amber-100 text-amber-900 px-1 rounded font-bold" title="Hết giờ tự nộp">⏰ Hết giờ</span>
                                        )}
                                      </div>
                                      <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${badgeColor}`}>
                                        {sc.toFixed(1)}đ
                                      </span>
                                    </div>
                                  );
                                })}
                                {examSubs.length > 5 && (
                                  <div className="text-center pt-1 text-[10px] text-sky-700 font-bold hover:underline cursor-pointer" onClick={() => handleSelectExam(exam)}>
                                    + Xem đầy đủ tất cả {examSubs.length} học sinh & điểm số →
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Evidence Dossier Action Buttons */}
                        <div className="border-t border-slate-100 pt-3 space-y-2">
                          {/* Primary full roster button */}
                          <button
                            type="button"
                            onClick={() => handleSelectExam(exam)}
                            className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 active:scale-98"
                          >
                            <Users className="h-4 w-4" />
                            <span>Xem danh sách học sinh & chấm bài ({examSubs.length})</span>
                            <ChevronRight className="h-4 w-4 ml-0.5" />
                          </button>

                          {/* Secondary action tools */}
                          <div className="flex items-center justify-between gap-1 flex-wrap pt-1 text-xs">
                            <div className="flex items-center gap-1 flex-wrap">
                              <button
                                type="button"
                                onClick={() => handleExportCombinedPDF(examSubs, exam, `Minh_Chung_Bai_Thi_HS_${exam.id}`)}
                                disabled={examSubs.length === 0 || isExportingPdf}
                                className="px-2.5 py-1.5 text-white bg-rose-600 hover:bg-rose-700 rounded-lg text-xs font-bold flex items-center gap-1 transition shadow-2xs disabled:opacity-40"
                                title="Gộp tất cả bài thi học sinh của đề này thành 1 file .pdf duy nhất để tải xuống làm minh chứng"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                <span>Tải PDF bài thi</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => handlePrintExamEvidence(exam, e)}
                                className="px-2.5 py-1.5 text-amber-800 bg-amber-100 hover:bg-amber-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition shadow-2xs"
                                title="In biên bản lưu trữ hồ sơ minh chứng bài kiểm tra kèm danh sách học sinh"
                              >
                                <Printer className="h-3.5 w-3.5 text-amber-700" />
                                <span>In biên bản</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleExportXLSX(examSubs, `Minh_Chung_${exam.id}_DanhSachHS`)}
                                disabled={examSubs.length === 0}
                                className="px-2.5 py-1.5 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-xs font-semibold flex items-center gap-1 transition disabled:opacity-40"
                                title="Tải file Excel danh sách học sinh bài thi này"
                              >
                                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Excel</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setPreviewingOriginalExam(exam)}
                                className="px-2 py-1.5 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                                title="Xem đề kiểm tra gốc và đáp án"
                              >
                                <BookOpen className="h-3.5 w-3.5 text-sky-600" />
                                <span>Đề gốc</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => handleToggleArchiveExam(exam, e)}
                                className={`p-1.5 rounded-lg text-xs transition ${
                                  exam.isArchived
                                    ? 'text-purple-700 bg-purple-100 hover:bg-purple-200'
                                    : 'text-slate-500 hover:bg-slate-100'
                                }`}
                                title={exam.isArchived ? 'Đã lưu trữ minh chứng (Bấm để mở lại)' : 'Khóa và lưu trữ vĩnh viễn làm minh chứng'}
                              >
                                <Archive className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setSharingExam(exam)}
                                className="p-1.5 text-sky-700 hover:bg-sky-50 rounded-lg text-xs transition"
                                title="Lấy link & mã QR cho học sinh"
                              >
                                <Share2 className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                onClick={e => handleToggleStatus(exam, e)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition shadow-2xs ${
                                  exam.status === 'active'
                                    ? 'text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200'
                                    : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200'
                                }`}
                                title={
                                  exam.status === 'active'
                                    ? 'Nhấn để Tắt nộp bài: Dừng nhận bài thi của học sinh'
                                    : 'Nhấn để Mở nhận bài: Cho phép học sinh tiếp tục nộp bài'
                                }
                              >
                                {exam.status === 'active' ? (
                                  <>
                                    <Lock className="h-3.5 w-3.5 text-rose-600" />
                                    <span>Tắt nộp bài</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                    <span>Mở nhận bài</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={e => handleDeleteExam(exam.id, e)}
                                className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg text-xs transition"
                                title="Xóa đề thi"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        ) : activeTab === 'classrooms' ? (
          /* VIEW 4: QUẢN LÝ LỚP HỌC & THEO DÕI TIẾN TRÌNH HỌC TẬP */
          <ClassroomManager
            allSubmissions={allSubmissions}
            exams={exams}
            onInspectSubmission={handleInspect}
            onSelectExam={handleSelectExam}
            currentUser={currentUser}
          />
        ) : (
          /* VIEW 5: DEDICATED GRADEBOOK EXPORT STUDIO (.XLSX) */
          <div className="space-y-6">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-700 text-white p-6 rounded-3xl shadow-lg relative overflow-hidden">
              <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-white/15 backdrop-blur-md rounded-2xl border border-white/20 text-white shadow-inner flex-shrink-0">
                    <FileSpreadsheet className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white border border-white/30 mb-1">
                      <span>Định dạng chuẩn Microsoft Excel (.xlsx)</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                      Thẻ Chức Năng Xuất Bảng Điểm Học Sinh
                    </h2>
                    <p className="text-xs sm:text-sm text-emerald-100 max-w-2xl mt-1 leading-relaxed">
                      Xuất toàn bộ kết quả điểm thi của học sinh ra file Excel (.xlsx) chuẩn cấu trúc, kèm phân loại học lực, điểm từng phần (Trắc nghiệm, Đúng/Sai, Tự luận) và tỷ lệ thống kê.
                    </p>
                  </div>
                </div>

                {/* Big download actions */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-wrap">
                  <button
                    onClick={() => handleExportCombinedPDF(filteredSubmissions, undefined, customExportFileName.trim() || `Minh_Chung_Bai_Thi_HS_${selectedClass !== 'ALL' ? selectedClass : 'TongHop'}_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0 || isExportingPdf}
                    className="px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm rounded-2xl shadow-xl hover:shadow-2xl transition active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 border border-rose-400/40"
                    title="Gộp toàn bộ các bài thi của học sinh thành 1 file .PDF duy nhất để tải về làm hồ sơ minh chứng"
                  >
                    <FileText className="h-5 w-5 text-white" />
                    <span>{isExportingPdf ? 'Đang tạo file PDF...' : `Gộp & Tải bài thi HS (.pdf) (${filteredSubmissions.length} bài)`}</span>
                  </button>
                  <button
                    onClick={() => handleExportXLSX(filteredSubmissions, customExportFileName.trim() || `Bang_Diem_${selectedClass !== 'ALL' ? selectedClass : 'TongHop'}_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0}
                    className="px-5 py-3 bg-white hover:bg-emerald-50 text-emerald-800 font-extrabold text-sm rounded-2xl shadow-xl hover:shadow-2xl transition active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Download className="h-5 w-5 text-emerald-700" />
                    <span>Tải file Excel (.xlsx) ({filteredSubmissions.length} bài)</span>
                  </button>
                  <button
                    onClick={() => handleExportCSV(filteredSubmissions, `Bang_Diem_CSV_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0}
                    className="px-3.5 py-3 bg-emerald-800/60 hover:bg-emerald-800 text-white text-xs font-bold rounded-2xl border border-white/25 transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                    title="Xuất file .CSV định dạng nhẹ"
                  >
                    <span>Xuất .CSV</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Configuration Filter Card */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Filter className="h-4 w-4 text-emerald-600" />
                  <span>Bộ lọc dữ liệu & Tùy chọn xuất bảng điểm</span>
                </h3>
                <span className="text-xs text-slate-500 font-medium">
                  Đang chọn: <strong className="text-emerald-700">{filteredSubmissions.length}</strong> bài nộp
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Chọn đề thi */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    1. Đề kiểm tra:
                  </label>
                  <select
                    value={filterExamId}
                    onChange={e => setFilterExamId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none transition"
                  >
                    <option value="ALL">Tất cả đề kiểm tra ({allSubmissions.length} bài nộp)</option>
                    {exams.map(e => (
                      <option key={e.id} value={e.id}>
                        [{e.id}] {e.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Chọn lớp */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    2. Lớp học:
                  </label>
                  <select
                    value={selectedClass}
                    onChange={e => setSelectedClass(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none transition"
                  >
                    <option value="ALL">Tất cả các lớp ({classesList.length} lớp)</option>
                    {classesList.map(c => (
                      <option key={c} value={c}>
                        Lớp {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Chế độ lần thi */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    3. Lọc lượt thi học sinh:
                  </label>
                  <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setAttemptFilterMode('all')}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition text-center ${
                        attemptFilterMode === 'all'
                          ? 'bg-white text-emerald-800 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Giữ nguyên tất cả các lượt nộp bài"
                    >
                      Tất cả lượt
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttemptFilterMode('latest')}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition text-center ${
                        attemptFilterMode === 'latest'
                          ? 'bg-white text-emerald-800 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Lấy điểm của lượt nộp mới nhất"
                    >
                      Mới nhất
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttemptFilterMode('highest')}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition text-center ${
                        attemptFilterMode === 'highest'
                          ? 'bg-white text-emerald-800 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Lấy điểm cao nhất của mỗi học sinh"
                    >
                      Điểm cao nhất
                    </button>
                  </div>
                </div>
              </div>

              {/* Tên file tùy chỉnh & tìm kiếm */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[240px]">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Đặt tên file tải về (Tùy chọn):
                  </label>
                  <input
                    type="text"
                    value={customExportFileName}
                    onChange={e => setCustomExportFileName(e.target.value)}
                    placeholder={`Ví dụ: Bang_Diem_TinHoc_${selectedClass !== 'ALL' ? selectedClass : 'K10'}`}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="relative min-w-[220px]">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Lọc nhanh theo tên học sinh:
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Gõ tên để lọc..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Số bài trong bảng điểm</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-slate-800">{totalSubmissions}</span>
                  <span className="text-xs text-slate-400">học sinh</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Điểm trung bình</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-emerald-600">{avgScore}</span>
                  <span className="text-xs text-slate-400">/ 10</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Điểm cao nhất</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-sky-600">{highestScore}</span>
                  <span className="text-xs text-slate-400">/ 10</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs text-slate-500 font-medium">Điểm thấp nhất</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-amber-600">{lowestScore}</span>
                  <span className="text-xs text-slate-400">/ 10</span>
                </div>
              </div>
            </div>

            {/* Live Data Preview Table */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
                    <FileSpreadsheet className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Xem trước dữ liệu bảng điểm xuất file Excel (.xlsx)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Hiển thị danh sách {filteredSubmissions.length} học sinh sẽ được đóng gói vào file .xlsx
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => handleExportCombinedPDF(filteredSubmissions, undefined, customExportFileName.trim() || `Minh_Chung_Bai_Thi_HS_${selectedClass !== 'ALL' ? selectedClass : 'TongHop'}_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0 || isExportingPdf}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 disabled:opacity-50 active:scale-95"
                  >
                    <FileText className="h-4 w-4" />
                    <span>{isExportingPdf ? 'Đang gộp PDF...' : 'Tải gộp bài thi (.pdf)'}</span>
                  </button>
                  <button
                    onClick={() => handleExportXLSX(filteredSubmissions, customExportFileName.trim() || `Bang_Diem_${selectedClass !== 'ALL' ? selectedClass : 'TongHop'}_${attemptFilterMode}`)}
                    disabled={filteredSubmissions.length === 0}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 disabled:opacity-50 active:scale-95"
                  >
                    <Download className="h-4 w-4" />
                    <span>Tải file Excel (.xlsx)</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/90 text-slate-700 uppercase tracking-wider font-bold border-b border-slate-200 sticky top-0 z-10">
                    <tr>
                      <th className="px-3.5 py-3 text-center w-12">STT</th>
                      <th className="px-4 py-3">Học sinh</th>
                      <th className="px-3.5 py-3">Lớp</th>
                      <th className="px-3.5 py-3">Mã HS</th>
                      <th className="px-3.5 py-3 text-center">Lần thi</th>
                      <th className="px-3.5 py-3 text-center">Mã đề</th>
                      <th className="px-4 py-3">Tên bài kiểm tra</th>
                      <th className="px-3.5 py-3 text-center">Điểm TN</th>
                      <th className="px-3.5 py-3 text-center">Điểm Đ/S</th>
                      <th className="px-3.5 py-3 text-center">Điểm TL</th>
                      <th className="px-4 py-3 text-center font-black text-slate-900 bg-emerald-50">TỔNG ĐIỂM</th>
                      <th className="px-3.5 py-3 text-center">Xếp loại</th>
                      <th className="px-3.5 py-3 text-center">Thời gian</th>
                      <th className="px-3.5 py-3 text-center">Nộp lúc</th>
                      <th className="px-3.5 py-3 text-center">Trung thực</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubmissions.length === 0 ? (
                      <tr>
                        <td colSpan={15} className="text-center py-12 text-slate-400 font-medium">
                          Chưa có dữ liệu bài nộp nào phù hợp với bộ lọc hiện tại.
                        </td>
                      </tr>
                    ) : (
                      filteredSubmissions.map((sub, idx) => {
                        const score = sub.result.totalScore;
                        const scoreBadge =
                          score >= 8.0
                            ? 'bg-emerald-100 text-emerald-800'
                            : score >= 6.5
                            ? 'bg-sky-100 text-sky-800'
                            : score >= 5.0
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800';

                        const mins = Math.floor(sub.timeSpentSeconds / 60);
                        const secs = sub.timeSpentSeconds % 60;
                        const timeStr = `${mins}p ${secs}s`;

                        return (
                          <tr key={sub.id} className="hover:bg-slate-50/80 transition">
                            <td className="px-3.5 py-2.5 text-center font-mono text-slate-400">{idx + 1}</td>
                            <td className="px-4 py-2.5 font-bold text-slate-900">{sub.studentName}</td>
                            <td className="px-3.5 py-2.5 font-semibold text-slate-700">{sub.studentClass}</td>
                            <td className="px-3.5 py-2.5 font-mono text-slate-500">{sub.studentIdCode || '-'}</td>
                            <td className="px-3.5 py-2.5 text-center">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                                Lần {sub.attempt || 1}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 text-center font-mono text-[11px] font-bold text-indigo-700">
                              {sub.variantCode ? `Mã ${sub.variantCode}` : (sub.examId || '-')}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600 truncate max-w-[200px]" title={sub.examTitle}>
                              {sub.examTitle || 'Bài kiểm tra'}
                            </td>
                            <td className="px-3.5 py-2.5 text-center font-semibold text-slate-700">
                              {sub.result.mcScore.toFixed(1)}
                            </td>
                            <td className="px-3.5 py-2.5 text-center font-semibold text-slate-700">
                              {sub.result.tfScore.toFixed(1)}
                            </td>
                            <td className="px-3.5 py-2.5 text-center font-semibold text-purple-700">
                              {sub.result.essayScore.toFixed(1)}
                            </td>
                            <td className="px-4 py-2.5 text-center bg-emerald-50/50">
                              <span className={`px-2.5 py-1 rounded-full font-black text-xs ${scoreBadge}`}>
                                {score.toFixed(1)}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 text-center font-bold text-[11px] text-slate-700">
                              {classifyScore(score)}
                            </td>
                            <td className="px-3.5 py-2.5 text-center text-slate-500 font-mono text-[11px]">{timeStr}</td>
                            <td className="px-3.5 py-2.5 text-center text-slate-400 text-[11px]">
                              {new Date(sub.submittedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="px-3.5 py-2.5 text-center">
                              {(sub.screenExitCount || 0) === 0 ? (
                                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                                  Trung thực 100%
                                </span>
                              ) : (
                                <span className="text-[10px] text-red-700 font-bold bg-red-50 px-1.5 py-0.5 rounded">
                                  Rời {sub.screenExitCount} lần
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Share Exam Modal */}
      {sharingExam && (
        <ShareExamModal
          exam={sharingExam}
          onClose={() => setSharingExam(null)}
          onOpenAsStudent={onOpenExamForStudent}
          onOpenResults={() => {
            setSharingExam(null);
            handleSelectExam(sharingExam);
          }}
        />
      )}

      {/* Student Detailed Submission Modal */}
      {inspectingSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            {/* Header */}
            <div className="bg-slate-800 text-white p-5 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <span>Bài làm của: <strong>{inspectingSubmission.studentName}</strong></span>
                  <span className="bg-sky-600 text-[11px] px-2 py-0.5 rounded-full font-normal">
                    Lớp {inspectingSubmission.studentClass}
                  </span>
                </h3>
                <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5 flex-wrap">
                  <span className="bg-amber-400 text-slate-900 font-bold px-2 py-0.5 rounded-full text-[11px]">
                    Lần thi: {inspectingSubmission.attempt || 1}
                  </span>
                  {inspectingSubmission.isTimeoutSubmission && (
                    <>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 bg-amber-400 text-slate-900 px-2 py-0.5 rounded-full font-bold text-[11px] shadow-2xs">
                        <Clock className="h-3 w-3" />
                        Tự động nộp khi hết giờ
                      </span>
                    </>
                  )}
                  <span>•</span>
                  <span>Phòng: <strong>{inspectingSubmission.examId}</strong></span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 bg-indigo-500/30 text-indigo-200 border border-indigo-400/40 px-2 py-0.5 rounded-full font-bold text-[11px]">
                    <Shuffle className="h-3 w-3" />
                    Mã đề: {inspectingSubmission.variantCode || '101'} (Trộn ngẫu nhiên)
                  </span>
                  <span>•</span>
                  <span>
                    Tổng điểm: <strong className="text-emerald-400 text-sm">{inspectingSubmission.result.totalScore.toFixed(1)} / 10</strong>
                  </span>
                  <span>•</span>
                  <span>Thời gian làm: {Math.floor(inspectingSubmission.timeSpentSeconds / 60)}p {inspectingSubmission.timeSpentSeconds % 60}s</span>
                </p>
              </div>
              <button
                onClick={() => setInspectingSubmission(null)}
                className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Content Scrollable */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {/* Proctoring / Giám sát màn hình Card */}
              <div className={`p-4 rounded-2xl border ${
                (inspectingSubmission.screenExitCount || 0) === 0
                  ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                  : 'bg-red-50/80 border-red-300 text-red-950'
              }`}>
                <div className="flex items-start gap-3">
                  {(inspectingSubmission.screenExitCount || 0) === 0 ? (
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 font-bold mt-0.5">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center flex-shrink-0 font-bold mt-0.5">
                      <ShieldAlert className="h-4 w-4" />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h4 className="font-bold text-sm">
                        {(inspectingSubmission.screenExitCount || 0) === 0
                          ? '🛡️ Giám sát màn hình: 100% Trung thực (0 lần rời màn hình)'
                          : `⚠️ Cảnh báo: Học sinh đã rời khỏi màn hình ${inspectingSubmission.screenExitCount} lần`}
                      </h4>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        (inspectingSubmission.screenExitCount || 0) === 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {(inspectingSubmission.screenExitCount || 0) === 0 ? 'Trung thực tuyệt đối' : 'Có vi phạm'}
                      </span>
                    </div>
                    <p className="text-slate-600 text-xs mt-1">
                      {(inspectingSubmission.screenExitCount || 0) === 0
                        ? 'Thí sinh làm bài thi nghiêm túc trên màn hình kiểm tra, không chuyển tab hoặc thoát ứng dụng.'
                        : 'Hệ thống đã phát hiện và ghi nhận hành vi chuyển tab / thoát toàn màn hình trong khi làm bài.'}
                    </p>
                    {inspectingSubmission.violationLogs && inspectingSubmission.violationLogs.length > 0 && (
                      <div className="mt-2.5 pt-2.5 border-t border-red-200/60 space-y-1">
                        <p className="font-bold text-[11px] text-slate-700">Lịch sử các lần vi phạm:</p>
                        <div className="space-y-1 max-h-24 overflow-y-auto">
                          {inspectingSubmission.violationLogs.map((log, lIdx) => (
                            <div key={lIdx} className="text-[11px] text-slate-600 bg-white/70 px-2 py-1 rounded-lg border border-red-100 flex items-center justify-between">
                              <span>{log.message || log.type}</span>
                              <span className="font-mono text-slate-400 text-[10px]">{log.timestamp}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Part I: MC */}
              {inspectingSubmission.result.mcDetails.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-sky-600" />
                      <span>I. Phần Trắc nghiệm ({inspectingSubmission.result.mcScore}đ / {inspectingSubmission.result.mcMaxScore}đ)</span>
                    </h4>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Đúng {inspectingSubmission.result.mcCorrectCount}/{inspectingSubmission.result.mcTotalCount} câu
                    </span>
                  </div>
                  <div className="space-y-4">
                    {inspectingSubmission.result.mcDetails.map((mc, idx) => {
                      const isManualExam = Boolean(
                        inspectingSubmission.result?.isManualUpload ||
                        exams.find(e => e.id === inspectingSubmission.examId)?.test?.isManualUpload
                      );
                      const correctLetter = (mc.correctChoice || 'A') as 'A' | 'B' | 'C' | 'D';
                      const correctOptText = cleanOptionText((mc.options as any)?.[correctLetter] || '');
                      const studentOptText = mc.studentChoice ? cleanOptionText((mc.options as any)?.[mc.studentChoice] || '') : '';
                      const explKey = `mc_${idx}`;
                      
                      const mcCitation = isManualExam
                        ? ''
                        : (textbookPageOverrides[explKey] ||
                          (mc as any).textbookPage ||
                          findTextbookReferenceForQuestion(mc.questionText, correctOptText).fullCitation);

                      const currentExplanation = isManualExam
                        ? ''
                        : (explanationOverrides[explKey] ||
                          mc.explanation ||
                          `Căn cứ theo nội dung tại ${mcCitation}: Phương án ${correctLetter} ("${correctOptText}") là đáp án chính xác theo chuẩn kiến thức bài học.`);
                      const isLoadingThisExpl = loadingExplanationKey === explKey;

                      return (
                        <div
                          key={idx}
                          className={`p-4 rounded-2xl border transition-all ${
                            mc.isCorrect ? 'bg-emerald-50/40 border-emerald-300' : 'bg-red-50/40 border-red-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5">
                              <span
                                className={`w-6 h-6 rounded-lg text-white font-bold flex items-center justify-center text-xs flex-shrink-0 mt-0.5 shadow-xs ${
                                  mc.isCorrect ? 'bg-emerald-600' : 'bg-red-500'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <div>
                                <p className="font-bold text-slate-900 text-sm leading-relaxed">
                                  <MathText text={mc.questionText} />
                                </p>
                              </div>
                            </div>
                            {mc.isCorrect ? (
                              <span className="text-emerald-800 font-bold bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 flex-shrink-0">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                +{mc.score}đ
                              </span>
                            ) : (
                              <span className="text-red-800 font-bold bg-red-100 border border-red-300 px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 flex-shrink-0">
                                <XCircle className="h-3.5 w-3.5 text-red-600" />
                                0đ
                              </span>
                            )}
                          </div>

                          {/* Stem Image in Inspect Modal */}
                          {mc.imageUrl && (
                            <div className="my-2.5 pl-8">
                              <QuestionImageViewer src={mc.imageUrl} type="question" />
                            </div>
                          )}

                          {/* 4 phương án lựa chọn */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-200/60">
                            {(['A', 'B', 'C', 'D'] as const).map(letter => {
                              const rawOpt = (mc.options as any)?.[letter] || '';
                              const optImg = mc.optionImages?.[letter];
                              const text = cleanOptionText(rawOpt);
                              const isCorrectAnswer = mc.correctChoice === letter;
                              const isStudentPick = mc.studentChoice === letter;

                              let cardClass = 'bg-white border-slate-200 text-slate-700';
                              if (isCorrectAnswer) {
                                cardClass = 'bg-emerald-100/90 border-emerald-400 text-emerald-950 font-semibold ring-1 ring-emerald-400';
                              } else if (isStudentPick && !isCorrectAnswer) {
                                cardClass = 'bg-red-100/80 border-red-400 text-red-950 line-through';
                              }

                              return (
                                <div key={letter} className={`p-2.5 rounded-xl border text-xs flex flex-col justify-between gap-1.5 ${cardClass}`}>
                                  <div className="flex items-start gap-2">
                                    <span
                                      className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[11px] flex-shrink-0 ${
                                        isCorrectAnswer ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                                      }`}
                                    >
                                      {letter}
                                    </span>
                                    <span className="flex-1 leading-relaxed"><MathText text={text || (optImg ? '' : '(Trống)')} isOption /></span>
                                    {isStudentPick && (
                                      <span
                                        className={`text-[10px] px-1.5 py-0.5 rounded font-bold ml-1 flex-shrink-0 ${
                                          isCorrectAnswer ? 'bg-emerald-700 text-white' : 'bg-red-600 text-white'
                                        }`}
                                      >
                                        HS chọn
                                      </span>
                                    )}
                                    {isCorrectAnswer && (
                                      <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded font-bold ml-1 flex-shrink-0">
                                        Đáp án đúng
                                      </span>
                                    )}
                                  </div>
                                  {optImg && (
                                    <div className="mt-1 pl-7">
                                      <QuestionImageViewer src={optImg} type="option" optionLetter={letter} />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* 1. HIỂN THỊ NỘI DUNG ĐÁP ÁN ĐÚNG CỦA TỪNG CÂU */}
                          <div className="mt-3 p-3 bg-emerald-50/90 rounded-xl border border-emerald-300 text-xs shadow-xs">
                            <div className="flex items-center gap-1.5 font-bold text-emerald-900 mb-1">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                              <span className="uppercase tracking-wide text-[11px]">Nội dung đáp án đúng:</span>
                              <span className="ml-auto text-[11px] text-white bg-emerald-700 px-2.5 py-0.5 rounded-full font-bold">
                                Phương án {mc.correctChoice}
                              </span>
                            </div>
                            <div className="text-emerald-950 font-bold pl-5 leading-relaxed text-sm">
                              {mc.correctChoice}. <MathText text={correctOptText} isOption />
                            </div>
                          </div>

                          {/* 2. HIỂN THỊ GIẢI THÍCH TẠI SAO ĐÁP ÁN NÀY ĐÚNG (ẨN ĐỐI VỚI ĐỀ TẠO THỦ CÔNG) */}
                          {!isManualExam && (
                            <div className="mt-2.5 p-3.5 bg-gradient-to-br from-amber-50 to-orange-50/60 rounded-xl border border-amber-200 text-xs text-slate-800 shadow-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                <div className="flex items-center gap-1.5 font-bold text-amber-900">
                                  <Lightbulb className="h-4 w-4 text-amber-600 flex-shrink-0" />
                                  <span className="uppercase tracking-wide text-[11px]">Giải thích tại sao đáp án này đúng:</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full font-semibold border border-amber-300/80 flex items-center gap-1">
                                    <BookOpen className="w-3 h-3 text-amber-700" />
                                    <span>SGK Tin học THPT</span>
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isLoadingThisExpl}
                                    onClick={() =>
                                      handleFetchExplanation(explKey, {
                                        questionText: mc.questionText,
                                        options: mc.options,
                                        correctChoice: mc.correctChoice,
                                        correctText: correctOptText,
                                        type: 'mc',
                                      })
                                    }
                                    className="px-2.5 py-1 bg-amber-200/80 hover:bg-amber-300 text-amber-950 rounded-lg text-[11px] font-bold transition flex items-center gap-1 disabled:opacity-50 shadow-2xs"
                                    title="Bấm để yêu cầu AI phân tích và đưa ra lời giải thích chi tiết hơn theo SGK Tin học"
                                  >
                                    <Sparkles className={`h-3 w-3 text-amber-700 ${isLoadingThisExpl ? 'animate-spin' : ''}`} />
                                    <span>{isLoadingThisExpl ? 'Đang tạo...' : 'AI giải thích sâu'}</span>
                                  </button>
                                </div>
                              </div>

                              {/* VỊ TRÍ TRANG TRONG SÁCH GIÁO KHOA */}
                              <div className="mb-2 px-3 py-1.5 bg-amber-100/90 rounded-lg border border-amber-300 flex items-center gap-2 text-amber-950 text-xs">
                                <BookOpen className="h-4 w-4 text-amber-800 flex-shrink-0" />
                                <span>Vị trí trong SGK: <strong className="font-bold text-amber-950 underline decoration-amber-400">{mcCitation}</strong></span>
                              </div>

                              <div className="text-slate-800 leading-relaxed pl-4 bg-white/95 p-3 rounded-xl border border-amber-200/80 shadow-2xs">
                                <MathText text={currentExplanation} />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Part II: TF */}
              {inspectingSubmission.result.tfDetails.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>II. Phần Đúng - Sai ({inspectingSubmission.result.tfScore}đ / {inspectingSubmission.result.tfMaxScore}đ)</span>
                    </h4>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {inspectingSubmission.result.tfDetails.length} câu tình huống
                    </span>
                  </div>
                  <div className="space-y-4">
                    {inspectingSubmission.result.tfDetails.map((tf, qIdx) => (
                      <div key={qIdx} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-slate-800 text-xs">
                            Câu tình huống {qIdx + 1}:
                          </p>
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                            +{tf.score}đ (đúng {tf.correctStatementsCount}/{tf.totalStatements} ý)
                          </span>
                        </div>
                        <div className="p-3 bg-white rounded-lg border border-slate-200 text-slate-800 leading-relaxed text-xs">
                          <div><MathText text={tf.scenario} /></div>
                          {(tf as any).imageUrl && (
                            <div className="mt-2.5">
                              <QuestionImageViewer src={(tf as any).imageUrl} type="question" />
                            </div>
                          )}
                        </div>
                        <div className="space-y-2">
                          {tf.statements.map((s, sIdx) => {
                            const isManualExam = Boolean(
                              inspectingSubmission.result?.isManualUpload ||
                              exams.find(e => e.id === inspectingSubmission.examId)?.test?.isManualUpload
                            );
                            const letter = String.fromCharCode(97 + sIdx);
                            const tfKey = `tf_${qIdx}_${sIdx}`;
                            const isCorrectChoice = s.correctChoice;
                            const sCitation = isManualExam
                              ? ''
                              : (textbookPageOverrides[tfKey] ||
                                (s as any).textbookPage ||
                                findTextbookReferenceForQuestion(s.statementText, tf.scenario).fullCitation);

                            const currentExpl = isManualExam
                              ? ''
                              : (explanationOverrides[tfKey] ||
                                s.explanation ||
                                `Căn cứ theo nội dung tại ${sCitation}: Nhận định "${s.statementText}" là ${isCorrectChoice ? 'ĐÚNG' : 'SAI'}.`);
                            const isLoadingThisExpl = loadingExplanationKey === tfKey;

                            return (
                              <div
                                key={sIdx}
                                className={`p-3 rounded-xl border space-y-2 ${
                                  s.isCorrect ? 'bg-emerald-50/60 border-emerald-200' : 'bg-red-50/60 border-red-200'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex-1">
                                    <span className="font-bold mr-1.5 text-slate-800">{letter})</span>
                                    <span className="text-slate-800 leading-relaxed"><MathText text={s.statementText} /></span>
                                  </div>
                                  <div className="flex items-center gap-2 flex-shrink-0 text-xs">
                                    <span className="text-slate-600 bg-white/80 px-2 py-0.5 rounded border border-slate-200">
                                      HS: <strong className={s.isCorrect ? 'text-emerald-700' : 'text-red-600'}>
                                        {s.studentChoice === true ? 'Đúng' : s.studentChoice === false ? 'Sai' : 'Chưa làm'}
                                      </strong>
                                    </span>
                                    <span className="font-bold text-white bg-emerald-600 px-2 py-0.5 rounded shadow-2xs">
                                      Đ/A: {isCorrectChoice ? 'Đúng' : 'Sai'}
                                    </span>
                                  </div>
                                </div>

                                {/* Nội dung đáp án đúng (ẩn giải thích & vị trí SGK nếu là đề tạo thủ công) */}
                                {!isManualExam && (
                                  <div className="pt-2 border-t border-slate-200/60 text-[11px] text-slate-700 bg-amber-50/80 p-2.5 rounded-lg border border-amber-200 space-y-1.5">
                                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                                      <div className="flex items-center gap-1.5 font-bold text-amber-900">
                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
                                        <span>Nội dung đáp án đúng: Nhận định là {isCorrectChoice ? 'ĐÚNG' : 'SAI'}</span>
                                      </div>
                                      <span className="text-[10px] font-semibold text-amber-900 bg-amber-100 px-2 py-0.5 rounded border border-amber-300 flex items-center gap-1">
                                        <BookOpen className="h-3 w-3 text-amber-700 flex-shrink-0" />
                                        <span>{sCitation}</span>
                                      </span>
                                    </div>

                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-start gap-1 flex-1">
                                        <Lightbulb className="h-3.5 w-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                                        <span className="text-slate-800 leading-relaxed"><MathText text={currentExpl} /></span>
                                      </div>
                                      <button
                                        type="button"
                                        disabled={isLoadingThisExpl}
                                        onClick={() =>
                                          handleFetchExplanation(tfKey, {
                                            questionText: tf.scenario,
                                            statementText: s.statementText,
                                            isTrue: isCorrectChoice,
                                            type: 'tf',
                                          })
                                        }
                                        className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded text-[10px] font-semibold border border-slate-200 transition flex items-center gap-1 flex-shrink-0 disabled:opacity-50 shadow-2xs"
                                        title="Tạo lời giải thích chi tiết hơn bằng AI dựa theo SGK"
                                      >
                                        <Sparkles className={`h-2.5 w-2.5 text-amber-500 ${isLoadingThisExpl ? 'animate-spin' : ''}`} />
                                        <span>{isLoadingThisExpl ? '...' : 'AI giải thích'}</span>
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Part III: Essay Grading */}
              {inspectingSubmission.result.essayDetails.length > 0 && (
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                    <Edit3 className="h-4 w-4 text-purple-600" />
                    <span>III. Phần Tự luận & Chấm điểm của giáo viên</span>
                  </h4>
                  <div className="space-y-4">
                    {inspectingSubmission.result.essayDetails.map((eq, eIdx) => (
                      <div key={eIdx} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                        <div className="font-bold text-slate-800">
                          Câu hỏi {eIdx + 1}: <MathText text={eq.questionText} />
                        </div>
                        <div className="bg-white p-3 rounded-lg border border-slate-200">
                          <p className="text-slate-400 font-semibold mb-1">Bài làm của học sinh:</p>
                          <div className="text-slate-900 whitespace-pre-wrap leading-relaxed font-sans">
                            {eq.studentAnswer ? <MathText text={eq.studentAnswer} /> : <span className="italic text-slate-400">(Học sinh để trống)</span>}
                          </div>
                        </div>
                        <div className="bg-sky-50 p-3 rounded-lg border border-sky-200">
                          <p className="text-sky-800 font-semibold mb-1">Hướng dẫn chấm / Đáp án gợi ý:</p>
                          <div className="text-slate-700 whitespace-pre-wrap"><MathText text={eq.suggestedAnswer} /></div>
                        </div>

                        {/* Teacher scoring controls */}
                        <div className="bg-white p-3.5 rounded-xl border border-purple-200 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <label className="font-bold text-slate-700">Điểm chấm cho câu này:</label>
                              <input
                                type="number"
                                step="0.25"
                                min="0"
                                max="10"
                                value={essayScores[eIdx] !== undefined ? essayScores[eIdx] : eq.score}
                                onChange={e =>
                                  setEssayScores(prev => ({
                                    ...prev,
                                    [eIdx]: parseFloat(e.target.value) || 0,
                                  }))
                                }
                                className="w-20 px-2.5 py-1 text-sm font-bold border border-slate-300 rounded-lg text-purple-700 focus:ring-2 focus:ring-purple-500"
                              />
                              <span className="text-slate-400 font-normal">điểm</span>
                            </div>

                            <button
                              type="button"
                              disabled={isSavingEssayGrade}
                              onClick={() => handleSaveEssayGrade(eIdx)}
                              className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-bold text-xs shadow-sm transition disabled:opacity-50 flex items-center gap-1"
                            >
                              <span>Lưu điểm & nhận xét</span>
                            </button>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Nhận xét của giáo viên gửi cho học sinh:
                            </label>
                            <input
                              type="text"
                              placeholder="Ví dụ: Trình bày rõ ràng, đủ ý..."
                              value={essayFeedbacks[eIdx] !== undefined ? essayFeedbacks[eIdx] : eq.teacherFeedback || ''}
                              onChange={e =>
                                setEssayFeedbacks(prev => ({
                                  ...prev,
                                  [eIdx]: e.target.value,
                                }))
                              }
                              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-500"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleExportCombinedPDF([inspectingSubmission], undefined, `Bai_Thi_HS_${inspectingSubmission.studentName}_${inspectingSubmission.examId}`)}
                  disabled={isExportingPdf}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>{isExportingPdf ? 'Đang tạo PDF...' : 'Tải bài thi PDF (.pdf)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintStudentTranscript(inspectingSubmission)}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs"
                >
                  <Printer className="h-4 w-4" />
                  <span>In bản điểm học sinh</span>
                </button>
              </div>
              <button
                onClick={() => setInspectingSubmission(null)}
                className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl text-xs transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW ORIGINAL EXAM & EVIDENCE DOSSIER MODAL */}
      {previewingOriginalExam && (() => {
        const previewSubs = allSubmissions.filter(
          s => (s.examId || '').trim().toUpperCase() === previewingOriginalExam.id.trim().toUpperCase()
        );
        const avgScore = previewSubs.length > 0
          ? (previewSubs.reduce((acc, cur) => acc + cur.result.totalScore, 0) / previewSubs.length).toFixed(1)
          : null;
        const highestScore = previewSubs.length > 0
          ? Math.max(...previewSubs.map(s => s.result.totalScore)).toFixed(1)
          : null;

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-indigo-950 text-white p-5 sm:p-6 flex items-start justify-between gap-4 border-b border-slate-800">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black bg-sky-500 text-white uppercase tracking-wider">
                      MÃ ĐỀ: {previewingOriginalExam.id}
                    </span>
                    {previewingOriginalExam.isArchived !== false && (
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 bg-purple-500/25 text-purple-200 border border-purple-400/40">
                        🏛️ Đã lưu trữ hồ sơ minh chứng
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                        previewingOriginalExam.status === 'active'
                          ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                          : 'bg-rose-500/30 text-rose-200 border border-rose-400/50'
                      }`}
                    >
                      {previewingOriginalExam.status === 'active' ? (
                        '● Đang mở nhận bài'
                      ) : (
                        <>
                          <Lock className="h-3 w-3 text-rose-300" />
                          <span>🛑 Đã tắt nộp bài</span>
                        </>
                      )}
                    </span>
                    <span className="text-slate-400 text-xs">•</span>
                    <span className="text-xs text-sky-200 font-medium">
                      Thời lượng: {previewingOriginalExam.duration} phút
                    </span>
                    <span className="text-slate-400 text-xs">•</span>
                    <span className="text-xs text-slate-300">
                      Khởi tạo: {new Date(previewingOriginalExam.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-white leading-snug">
                    {previewingOriginalExam.title}
                  </h2>
                  <p className="text-xs text-slate-300 flex items-center gap-2">
                    <span>Hồ sơ minh chứng đề thi gốc kèm ma trận đáp án, trích dẫn SGK và danh sách học sinh</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(previewingOriginalExam)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md ${
                      previewingOriginalExam.status === 'active'
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                    title={previewingOriginalExam.status === 'active' ? 'Tắt nộp bài: Dừng nhận bài thi' : 'Mở lại nhận bài thi'}
                  >
                    {previewingOriginalExam.status === 'active' ? (
                      <>
                        <Lock className="h-4 w-4" />
                        <span>Tắt nộp bài</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Mở nhận bài</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePrintExamEvidence(previewingOriginalExam)}
                    className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-md"
                    title="In biên bản lưu trữ hồ sơ minh chứng bài kiểm tra kèm danh sách học sinh"
                  >
                    <Printer className="h-4 w-4 text-slate-950" />
                    <span className="hidden sm:inline">In biên bản minh chứng</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewingOriginalExam(null)}
                    className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition"
                    title="Đóng modal"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
                {/* Stats Summary Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                    <p className="text-[11px] text-slate-500 font-medium">Số câu trắc nghiệm</p>
                    <p className="text-xl font-bold text-sky-700 mt-0.5">
                      {previewingOriginalExam.test?.multipleChoiceQuestions?.length || 0}{' '}
                      <span className="text-xs font-normal text-slate-400">câu</span>
                    </p>
                  </div>
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                    <p className="text-[11px] text-slate-500 font-medium">Số tình huống Đúng/Sai</p>
                    <p className="text-xl font-bold text-indigo-700 mt-0.5">
                      {previewingOriginalExam.test?.trueFalseQuestions?.length || 0}{' '}
                      <span className="text-xs font-normal text-slate-400">câu</span>
                    </p>
                  </div>
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                    <p className="text-[11px] text-slate-500 font-medium">Số học sinh đã làm bài</p>
                    <p className="text-xl font-bold text-emerald-700 mt-0.5">
                      {previewSubs.length}{' '}
                      <span className="text-xs font-normal text-slate-400">học sinh</span>
                    </p>
                  </div>
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                    <p className="text-[11px] text-slate-500 font-medium">Điểm TB / Điểm cao nhất</p>
                    <p className="text-xl font-bold text-amber-700 mt-0.5">
                      {avgScore !== null ? `${avgScore}đ` : '—'}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        {highestScore !== null ? `(Max: ${highestScore}đ)` : ''}
                      </span>
                    </p>
                  </div>
                </div>

                {/* DANH SÁCH HỌC SINH ĐÃ LÀM BÀI NÀY (MINH CHỨNG SỐ 1) */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-4 bg-sky-50/70 border-b border-sky-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-sky-700" />
                      <h3 className="font-bold text-slate-900 text-sm">
                        Danh sách học sinh làm bài ({previewSubs.length} học sinh)
                      </h3>
                    </div>
                    {previewSubs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleExportXLSX(previewSubs, `Minh_Chung_${previewingOriginalExam.id}_DanhSachHS`)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-2xs"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        <span>Xuất danh sách Excel (.xlsx)</span>
                      </button>
                    )}
                  </div>

                  {previewSubs.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs">
                      Chưa có học sinh nào nộp bài cho đề kiểm tra này. Hãy chia sẻ mã đề hoặc liên kết QR để học sinh tham gia.
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-72">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700 text-[11px] uppercase font-bold sticky top-0 z-10">
                          <tr>
                            <th className="py-2.5 px-3 w-12 text-center">STT</th>
                            <th className="py-2.5 px-3">Họ và tên học sinh</th>
                            <th className="py-2.5 px-2.5">Lớp</th>
                            <th className="py-2.5 px-2.5">Mã HS</th>
                            <th className="py-2.5 px-2 text-center">Mã đề HV</th>
                            <th className="py-2.5 px-2.5 text-center">TN Nhiều LC</th>
                            <th className="py-2.5 px-2.5 text-center">Đúng/Sai</th>
                            <th className="py-2.5 px-2.5 text-center">Tự luận</th>
                            <th className="py-2.5 px-3 text-center">Tổng điểm</th>
                            <th className="py-2.5 px-3">Thời gian nộp</th>
                            <th className="py-2.5 px-2.5 text-center">Chi tiết</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {previewSubs.map((s, idx) => {
                            const sc = s.result.totalScore;
                            const badgeColor =
                              sc >= 8.0 ? 'bg-emerald-100 text-emerald-800' :
                              sc >= 6.5 ? 'bg-sky-100 text-sky-800' :
                              sc >= 5.0 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800';

                            return (
                              <tr key={s.id} className="hover:bg-slate-50/80 transition">
                                <td className="py-2 px-3 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                                <td className="py-2 px-3 font-semibold text-slate-900 flex items-center gap-1.5">
                                  <span>{s.studentName}</span>
                                  {s.isTimeoutSubmission && (
                                    <span className="text-[9px] bg-amber-100 text-amber-900 px-1 py-0.2 rounded font-bold" title="Hệ thống tự nộp khi hết giờ">
                                      ⏰ Tự nộp
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-2.5 text-slate-600 font-medium">{s.studentClass}</td>
                                <td className="py-2 px-2.5 text-slate-500 font-mono text-[11px]">{s.studentId || '—'}</td>
                                <td className="py-2 px-2 text-center text-slate-600 font-mono text-[11px] font-bold">
                                  {s.variantCode || 'Gốc'}
                                </td>
                                <td className="py-2 px-2.5 text-center text-slate-700 font-medium">
                                  {s.result.mcScore !== undefined ? s.result.mcScore.toFixed(1) : '—'}
                                </td>
                                <td className="py-2 px-2.5 text-center text-slate-700 font-medium">
                                  {s.result.tfScore !== undefined ? s.result.tfScore.toFixed(1) : '—'}
                                </td>
                                <td className="py-2 px-2.5 text-center text-slate-700 font-medium">
                                  {s.result.essayScore !== undefined ? s.result.essayScore.toFixed(1) : '—'}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <span className={`px-2 py-0.5 rounded-md font-bold text-xs ${badgeColor}`}>
                                    {sc.toFixed(1)}đ
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-slate-500 text-[11px]">
                                  {new Date(s.submittedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                                </td>
                                <td className="py-2 px-2.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPreviewingOriginalExam(null);
                                      handleInspect(s);
                                    }}
                                    className="p-1 hover:bg-sky-100 text-sky-700 rounded-md transition"
                                    title="Xem chi tiết bài làm học sinh"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN */}
                {previewingOriginalExam.test?.multipleChoiceQuestions && previewingOriginalExam.test.multipleChoiceQuestions.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <h3 className="font-black text-slate-800 text-sm flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block"></span>
                        PHẦN I. CÂU HỎI TRẮC NGHIỆM NHIỀU LỰA CHỌN ({previewingOriginalExam.test.multipleChoiceQuestions.length} CÂU)
                      </h3>
                      <span className="text-xs text-slate-500 font-medium">Mỗi câu chọn đúng được 0.25 điểm</span>
                    </div>

                    <div className="space-y-4">
                      {previewingOriginalExam.test.multipleChoiceQuestions.map((mc, idx) => {
                        const citation = mc.textbookPage || findTextbookReferenceForQuestion(mc.question);
                        return (
                          <div key={idx} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                            <div className="flex items-start gap-2.5">
                              <span className="w-7 h-7 rounded-xl bg-sky-100 text-sky-800 font-black text-xs flex items-center justify-center flex-shrink-0">
                                {idx + 1}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-slate-900 font-bold text-xs sm:text-sm leading-relaxed">
                                  <MathText text={mc.question} />
                                </p>
                                {mc.imageUrl && (
                                  <div className="mt-2">
                                    <QuestionImageViewer src={mc.imageUrl} caption={mc.imageCaption} />
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Options Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-9">
                              {(['A', 'B', 'C', 'D'] as const).map(letter => {
                                const optText = cleanOptionText(mc.options[letter] || '');
                                const optImg = mc.optionImages?.[letter];
                                const isCorrect = mc.answer === letter;

                                return (
                                  <div
                                    key={letter}
                                    className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 transition ${
                                      isCorrect
                                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold ring-1 ring-emerald-400'
                                        : 'bg-slate-50/70 border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    <span
                                      className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[11px] flex-shrink-0 ${
                                        isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                                      }`}
                                    >
                                      {letter}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                      <span className="leading-relaxed"><MathText text={optText} isOption /></span>
                                      {optImg && (
                                        <div className="mt-1">
                                          <QuestionImageViewer src={optImg} type="option" optionLetter={letter} />
                                        </div>
                                      )}
                                    </div>
                                    {isCorrect && (
                                      <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded font-bold ml-1 flex-shrink-0">
                                        Đáp án đúng
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {/* Answer key & Explanation */}
                            <div className="pl-9 space-y-1.5 pt-1">
                              <div className="p-2.5 bg-emerald-50/80 rounded-xl border border-emerald-200 text-xs flex items-center justify-between gap-2">
                                <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                                  <span>Phương án đúng: <strong>{mc.answer}. <MathText text={cleanOptionText(mc.options[mc.answer as keyof typeof mc.options] || '')} isOption /></strong></span>
                                </span>
                                {citation && (
                                  <span className="text-[11px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-semibold flex items-center gap-1">
                                    <BookOpen className="h-3 w-3" />
                                    <span>{citation}</span>
                                  </span>
                                )}
                              </div>

                              {mc.explanation && (
                                <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 text-xs text-slate-700 leading-relaxed">
                                  <div className="font-bold text-amber-900 mb-1 flex items-center gap-1.5">
                                    <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                                    <span>Giải thích chi tiết theo SGK:</span>
                                  </div>
                                  <div><MathText text={mc.explanation} /></div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* PHẦN II: TRẮC NGHIỆM ĐÚNG / SAI */}
                {previewingOriginalExam.test?.trueFalseQuestions && previewingOriginalExam.test.trueFalseQuestions.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <h3 className="font-black text-slate-800 text-sm flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block"></span>
                        PHẦN II. CÂU HỎI TRẮC NGHIỆM ĐÚNG / SAI ({previewingOriginalExam.test.trueFalseQuestions.length} CÂU)
                      </h3>
                      <span className="text-xs text-slate-500 font-medium">Quy chuẩn GDPT 2018 (Chọn đúng 1 ý = 0.1đ, 2 ý = 0.25đ, 3 ý = 0.5đ, 4 ý = 1.0đ)</span>
                    </div>

                    <div className="space-y-4">
                      {previewingOriginalExam.test.trueFalseQuestions.map((tf, qIdx) => {
                        const citation = tf.textbookPage || findTextbookReferenceForQuestion(tf.scenario);
                        return (
                          <div key={qIdx} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                            <div className="flex items-start gap-2.5">
                              <span className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-800 font-black text-xs flex items-center justify-center flex-shrink-0">
                                {qIdx + 1}
                              </span>
                              <div className="flex-1 min-w-0">
                                <div className="text-slate-900 font-bold text-xs sm:text-sm leading-relaxed">
                                  <MathText text={tf.scenario} />
                                </div>
                                {tf.imageUrl && (
                                  <div className="mt-2">
                                    <QuestionImageViewer src={tf.imageUrl} caption={tf.imageCaption} />
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Statements table */}
                            <div className="pl-9 space-y-2">
                              {tf.statements?.map((st, sIdx) => {
                                const label = String.fromCharCode(97 + sIdx); // a, b, c, d
                                return (
                                  <div
                                    key={sIdx}
                                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start justify-between gap-3 text-xs"
                                  >
                                    <div className="flex items-start gap-2 flex-1">
                                      <span className="w-5 h-5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold flex items-center justify-center text-[11px] flex-shrink-0">
                                        {label}
                                      </span>
                                      <div className="flex-1">
                                        <div className="text-slate-800 leading-relaxed"><MathText text={st.statement} /></div>
                                        {st.explanation && (
                                          <div className="text-slate-500 text-[11px] mt-1 italic">
                                            💡 <MathText text={st.explanation} />
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    <span
                                      className={`px-2.5 py-1 rounded-lg text-xs font-black flex-shrink-0 ${
                                        st.answer
                                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                          : 'bg-red-100 text-red-800 border border-red-300'
                                      }`}
                                    >
                                      {st.answer ? 'ĐÚNG' : 'SAI'}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Citation */}
                            {citation && (
                              <div className="pl-9 pt-1">
                                <span className="text-[11px] bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded font-semibold inline-flex items-center gap-1 border border-indigo-200">
                                  <BookOpen className="h-3 w-3" />
                                  <span>{citation}</span>
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* PHẦN III: TỰ LUẬN (NẾU CÓ) */}
                {previewingOriginalExam.test?.essayQuestions && previewingOriginalExam.test.essayQuestions.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <h3 className="font-black text-slate-800 text-sm flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-purple-600 inline-block"></span>
                        PHẦN III. CÂU HỎI TỰ LUẬN ({previewingOriginalExam.test.essayQuestions.length} CÂU)
                      </h3>
                      <span className="text-xs text-slate-500 font-medium">Giáo viên chấm điểm trực tiếp trên hệ thống</span>
                    </div>

                    <div className="space-y-4">
                      {previewingOriginalExam.test.essayQuestions.map((eq, eIdx) => (
                        <div key={eIdx} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                          <div className="flex items-start gap-2.5">
                            <span className="w-7 h-7 rounded-xl bg-purple-100 text-purple-800 font-black text-xs flex items-center justify-center flex-shrink-0">
                              {eIdx + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="text-slate-900 font-bold text-xs sm:text-sm leading-relaxed">
                                <MathText text={eq.question} />
                              </div>
                              {eq.imageUrl && (
                                <div className="mt-2">
                                  <QuestionImageViewer src={eq.imageUrl} caption={eq.imageCaption} />
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="pl-9">
                            <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-200 text-xs space-y-1">
                              <span className="font-bold text-purple-900 flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-purple-600" />
                                <span>Đáp án & Hướng dẫn chấm gợi ý:</span>
                              </span>
                              <div className="text-slate-700 leading-relaxed whitespace-pre-wrap pl-5">
                                <MathText text={eq.suggestedAnswer} />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* MA TRẬN VÀ BẢNG ĐẶC TẢ ĐỀ KIỂM TRA (GDPT 2018) */}
                {previewingOriginalExam.test && (
                  <div className="pt-2">
                    <ExamMatrixView test={previewingOriginalExam.test} />
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="bg-slate-100 px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePrintExamEvidence(previewingOriginalExam)}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs"
                  >
                    <Printer className="h-4 w-4" />
                    <span>In biên bản minh chứng lưu trữ</span>
                  </button>

                  {previewSubs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleExportXLSX(previewSubs, `Minh_Chung_${previewingOriginalExam.id}_DanhSachHS`)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs"
                    >
                      <FileSpreadsheet className="h-4 w-4" />
                      <span>Xuất Excel danh sách HS</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewingOriginalExam(null)}
                  className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl text-xs transition"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default AdminDashboard;
