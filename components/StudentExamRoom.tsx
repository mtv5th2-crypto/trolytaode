import React, { useState, useEffect, useRef } from 'react';
import { PublishedExam, ExamSubmission, StudentAnswers } from '../types';
import { examApi } from '../services/examApi';
import { subscribeLiveEvents, getLiveEventsConnected } from '../services/liveEvents';
import { createStudentShuffledTest, generateVariantCode, cleanOptionText } from '../utils/examShuffle';
import { printStudentTranscriptWindow } from '../utils/transcriptPrint';
import { QuestionImageViewer } from './QuestionImageViewer';
import { MathText } from './MathText';
import { 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  Send, 
  User, 
  BookOpen, 
  ArrowLeft, 
  Check, 
  AlertTriangle,
  Award,
  ChevronDown,
  ChevronUp,
  FileText,
  Smartphone,
  Shuffle,
  Printer,
  Trophy,
  Search,
  RefreshCw,
  Users,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Maximize2,
  Lock,
  LogOut
} from 'lucide-react';

interface Props {
  examId?: string;
  onSelectExamId?: (id: string) => void;
  onExit?: () => void;
}

const StudentExamRoom: React.FC<Props> = ({ examId, onSelectExamId, onExit }) => {
  const [activeExamId, setActiveExamId] = useState<string>((examId || '').trim().toUpperCase());
  const [exam, setExam] = useState<PublishedExam | null>(null);
  const [variantCode, setVariantCode] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alreadyCompletedMessage, setAlreadyCompletedMessage] = useState<string | null>(null);
  const [isCheckingAttempt, setIsCheckingAttempt] = useState(false);
  const [isCompletedClosed, setIsCompletedClosed] = useState(false);
  const [isExamClosed, setIsExamClosed] = useState(false);
  const [closedExamTitle, setClosedExamTitle] = useState('');

  const [submissionResult, setSubmissionResult] = useState<ExamSubmission | null>(null);
  const [previousAttempt, setPreviousAttempt] = useState<ExamSubmission | null>(null);
  const [attemptHistory, setAttemptHistory] = useState<ExamSubmission[]>([]);
  const [currentAttemptNumber, setCurrentAttemptNumber] = useState<number>(1);
  const [showDetailedReview, setShowDetailedReview] = useState(true);

  // Exam Submissions List (Danh sách kết quả của bài thi này)
  const [examSubmissions, setExamSubmissions] = useState<ExamSubmission[]>([]);
  const [loadingExamSubmissions, setLoadingExamSubmissions] = useState(false);
  const [examResultsSearch, setExamResultsSearch] = useState('');
  const [examResultsFilterMode, setExamResultsFilterMode] = useState<'all' | 'highest'>('all');
  const [showExamResultsList, setShowExamResultsList] = useState(true);
  const [manualInputCode, setManualInputCode] = useState('');

  // Registration step
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [studentIdCode, setStudentIdCode] = useState('');
  const [hasStarted, setHasStarted] = useState(false);

  // Taking exam state
  const [answers, setAnswers] = useState<StudentAnswers>({
    mc: {},
    tf: {},
    essay: {},
  });
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [timeSpentSeconds, setTimeSpentSeconds] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Anti-Cheat & Screen Exit Lockdown Proctoring
  const [screenExitCount, setScreenExitCount] = useState<number>(0);
  const [violationLogs, setViolationLogs] = useState<Array<{ timestamp: string; type: string; message: string }>>([]);
  const [showLockdownWarning, setShowLockdownWarning] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [lastViolationReason, setLastViolationReason] = useState<string>('');

  const lastViolationTimeRef = useRef<number>(0);
  const screenExitCountRef = useRef<number>(0);
  screenExitCountRef.current = screenExitCount;
  const violationLogsRef = useRef(violationLogs);
  violationLogsRef.current = violationLogs;

  // Answers ref to prevent stale closures when auto-submitting on timer expiration
  const answersRef = useRef<StudentAnswers>(answers);
  answersRef.current = answers;
  const autoSubmittedRef = useRef<boolean>(false);

  // Timer interval ref
  const timerRef = useRef<any>(null);

  // Sync prop changes
  useEffect(() => {
    if (examId && examId.trim().toUpperCase() !== activeExamId) {
      setActiveExamId(examId.trim().toUpperCase());
      setExam(null);
      setVariantCode('');
      setSubmissionResult(null);
      setPreviousAttempt(null);
      setAttemptHistory([]);
      setCurrentAttemptNumber(1);
      setAlreadyCompletedMessage(null);
      setIsCompletedClosed(false);
      setHasStarted(false);
      setAnswers({ mc: {}, tf: {}, essay: {} });
      setTimeSpentSeconds(0);
      setScreenExitCount(0);
      setViolationLogs([]);
      setShowLockdownWarning(false);
    }
  }, [examId, activeExamId]);

  // Fetch student exam - Automatically loads current or latest active exam
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    const sessionKey = 'active_student_exam_session_' + (activeExamId || 'LATEST');
    let savedVariant: string | undefined;
    let savedSessionData: any = null;
    try {
      const activeSess = sessionStorage.getItem(sessionKey);
      if (activeSess) {
        savedSessionData = JSON.parse(activeSess);
        if (savedSessionData?.variantCode) {
          savedVariant = savedSessionData.variantCode;
        }
      }
    } catch (_) {}

    examApi
      .getStudentExam(activeExamId || 'LATEST', savedVariant)
      .then(data => {
        if (isMounted) {
          let testData: any = data.test;
          let vCode = data.variantCode || (data as any).test?.variantCode;

          const hasShuffledOrder = Boolean(
            testData?.multipleChoiceQuestions?.[0]?.optionMap ||
            testData?.trueFalseQuestions?.[0]?.statements?.[0]?.originalIndex !== undefined ||
            testData?.essayQuestions?.[0]?.originalIndex !== undefined
          );
          if (savedSessionData?.shuffledTest) {
            testData = savedSessionData.shuffledTest;
            vCode = savedSessionData.variantCode || vCode;
            data.test = testData;
          } else if (!vCode || !hasShuffledOrder) {
            // Local fallback guard: if test wasn't shuffled by server, shuffle it locally!
            const localShuffled = createStudentShuffledTest(data.test, vCode, {
              shuffleQuestions: data.shuffleQuestions !== false,
              shuffleOptions: data.shuffleOptions !== false,
              shuffleTFQuestions: data.shuffleQuestions !== false,
              shuffleTFStatements: data.shuffleOptions !== false,
            });
            testData = localShuffled;
            vCode = localShuffled.variantCode;
            data.test = localShuffled as any;
          }

          setExam(data);
          setActiveExamId(data.id);
          setVariantCode(vCode || '101');

          if (onSelectExamId) {
            onSelectExamId(data.id);
          }
          setSecondsRemaining((data.duration || 45) * 60);

          // Restore saved active session if page refreshed while taking exam
          if (savedSessionData && savedSessionData.hasStarted && !savedSessionData.completed) {
            if (savedSessionData.studentName) setStudentName(savedSessionData.studentName);
            if (savedSessionData.studentClass) setStudentClass(savedSessionData.studentClass);
            if (savedSessionData.studentIdCode) setStudentIdCode(savedSessionData.studentIdCode);
            if (savedSessionData.answers) {
              setAnswers(savedSessionData.answers);
              answersRef.current = savedSessionData.answers;
            }
            if (typeof savedSessionData.timeSpentSeconds === 'number') {
              setTimeSpentSeconds(savedSessionData.timeSpentSeconds);
              const remaining = Math.max(0, (data.duration || 45) * 60 - savedSessionData.timeSpentSeconds);
              setSecondsRemaining(remaining);
            }
            if (typeof savedSessionData.screenExitCount === 'number') {
              setScreenExitCount(savedSessionData.screenExitCount);
            }
            if (Array.isArray(savedSessionData.violationLogs)) {
              setViolationLogs(savedSessionData.violationLogs);
            }
            setHasStarted(true);
          }

          // Check if this browser already completed previous attempts for this exam
          try {
            const historyKey = 'completed_exam_attempts_' + data.id;
            let list: ExamSubmission[] = [];
            try {
              const hStr = localStorage.getItem(historyKey);
              if (hStr) list = JSON.parse(hStr);
            } catch (_) {}

            const savedAttempt = localStorage.getItem('completed_exam_' + data.id);
            let latest: ExamSubmission | null = null;
            if (savedAttempt) {
              const parsed = JSON.parse(savedAttempt);
              if (parsed && parsed.result) {
                latest = parsed;
              }
            }

            if (latest) {
              setPreviousAttempt(latest);
              if (!list.some(s => s.id === latest!.id)) {
                list.unshift(latest);
              }
              setAttemptHistory(list);
              setCurrentAttemptNumber(list.length + 1);

              // Pre-fill student info if not already set by session
              setStudentName(prev => prev || latest!.studentName || '');
              setStudentClass(prev => prev || latest!.studentClass || '');
              setStudentIdCode(prev => prev || latest!.studentIdCode || '');

              // Check if URL explicitly requests reviewing old results (?review=1 or ?view_result=1)
              const searchParams = new URLSearchParams(window.location.search);
              const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
              const wantsReview =
                searchParams.get('review') === '1' ||
                searchParams.get('view_result') === '1' ||
                hashParams.get('review') === '1';

              if (wantsReview) {
                setSubmissionResult(latest);
              }
            }
          } catch (_) {}

          setLoading(false);
        }
      })
      .catch((err: any) => {
        if (isMounted) {
          // If student reloaded mid-exam during a 429 rate-limit spike, restore seamlessly from savedSessionData
          if (savedSessionData?.hasStarted && !savedSessionData?.completed && savedSessionData?.shuffledTest) {
            const meta = savedSessionData.examMeta || {};
            const restoredId = (meta.id || activeExamId || 'LATEST').trim().toUpperCase();
            const restoredExam: PublishedExam = {
              id: restoredId,
              title: meta.title || savedSessionData.shuffledTest?.title || 'ĐỀ KIỂM TRA',
              duration: Number(meta.duration) || Number(savedSessionData.shuffledTest?.duration) || 45,
              createdAt: meta.createdAt || new Date().toISOString(),
              status: 'active',
              allowReview: meta.allowReview !== false,
              variantCode: savedSessionData.variantCode || savedSessionData.shuffledTest?.variantCode || '101',
              shuffleQuestions: meta.shuffleQuestions !== false,
              shuffleOptions: meta.shuffleOptions !== false,
              preventScreenExit: meta.preventScreenExit !== false,
              maxScreenExitsAllowed: typeof meta.maxScreenExitsAllowed === 'number' ? meta.maxScreenExitsAllowed : 3,
              test: savedSessionData.shuffledTest,
            };
            setExam(restoredExam);
            setActiveExamId(restoredExam.id);
            setVariantCode(restoredExam.variantCode || '101');
            if (savedSessionData.studentName) setStudentName(savedSessionData.studentName);
            if (savedSessionData.studentClass) setStudentClass(savedSessionData.studentClass);
            if (savedSessionData.studentIdCode) setStudentIdCode(savedSessionData.studentIdCode);
            if (savedSessionData.answers) {
              setAnswers(savedSessionData.answers);
              answersRef.current = savedSessionData.answers;
            }
            if (typeof savedSessionData.timeSpentSeconds === 'number') {
              setTimeSpentSeconds(savedSessionData.timeSpentSeconds);
              setSecondsRemaining(Math.max(0, restoredExam.duration * 60 - savedSessionData.timeSpentSeconds));
            } else {
              setSecondsRemaining(restoredExam.duration * 60);
            }
            if (typeof savedSessionData.screenExitCount === 'number') {
              setScreenExitCount(savedSessionData.screenExitCount);
            }
            if (Array.isArray(savedSessionData.violationLogs)) {
              setViolationLogs(savedSessionData.violationLogs);
            }
            setHasStarted(true);
            setError(null);
            setLoading(false);
            return;
          }

          setError(err.message || 'Không thể tải đề kiểm tra.');
          if (err.isClosed || err.status === 403 || err.message?.includes('TẮT NỘP BÀI') || err.message?.includes('đóng nộp bài')) {
            setIsExamClosed(true);
            if (err.examTitle) {
              setClosedExamTitle(err.examTitle);
            }
          }
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeExamId]);

  // Real-time listener for teacher status changes (Tắt nộp bài / Mở nhận bài) via pooled SSE
  useEffect(() => {
    const unsubLive = subscribeLiveEvents((parsed) => {
      try {
        if (parsed.type === 'exam:status_changed' && parsed.data) {
          const updated = parsed.data;
          const targetId = (exam?.id || activeExamId || '').trim().toUpperCase();
          if ((updated.id || '').trim().toUpperCase() === targetId) {
            if (updated.status === 'closed') {
              if (hasStarted && !submissionResult && !autoSubmittedRef.current) {
                autoSubmittedRef.current = true;
                alert('🛑 THÔNG BÁO TỪ GIÁO VIÊN:\n\nGiáo viên đã TẮT NỘP BÀI cho đề thi này. Hệ thống sẽ tự động nộp bài làm hiện tại của em cùng số câu đã chọn để tính điểm!');
                triggerTimeoutAutoSubmit();
              } else {
                setIsExamClosed(true);
                if (updated.title) setClosedExamTitle(updated.title);
              }
            } else if (updated.status === 'active') {
              setIsExamClosed(false);
              setError(null);
            }
          }
        }
      } catch (_) {}
    });

    return () => {
      unsubLive();
    };
  }, [hasStarted, submissionResult, activeExamId, exam?.id]);

  // Handle countdown timer once started - Safely auto-submits when time reaches 0
  useEffect(() => {
    if (!hasStarted || submissionResult) return;

    timerRef.current = setInterval(() => {
      setSecondsRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            // Schedule auto-submit asynchronously outside of React render/updater phase
            setTimeout(() => {
              triggerTimeoutAutoSubmit();
            }, 50);
          }
          return 0;
        }
        return prev - 1;
      });
      setTimeSpentSeconds(prev => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [hasStarted, submissionResult]);

  // Fetch submissions for this exam to display in the results list
  const fetchExamSubmissions = async (targetId?: string) => {
    const cleanId = (targetId || exam?.id || activeExamId || submissionResult?.examId || '').trim().toUpperCase();
    if (!cleanId || cleanId === 'LATEST') return;
    setLoadingExamSubmissions(true);
    try {
      const subs = await examApi.getExamSubmissions(cleanId);
      setExamSubmissions(prev => {
        const map = new Map<string, ExamSubmission>();
        for (const s of prev) if (s?.id) map.set(s.id, s);
        for (const s of subs) if (s?.id) map.set(s.id, s);
        return Array.from(map.values()).sort(
          (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        );
      });
    } catch (_) {
    } finally {
      setLoadingExamSubmissions(false);
    }
  };

  // Sync exam submissions list in real time when viewing result
  useEffect(() => {
    if (!submissionResult) return;

    const currentExamId = (exam?.id || activeExamId || submissionResult.examId || '').trim().toUpperCase();
    if (currentExamId) {
      fetchExamSubmissions(currentExamId);
    }

    // 1. Pooled Server-Sent Events (SSE) for instant cross-device updates without polling storms
    const unsubLive = subscribeLiveEvents((parsed) => {
      try {
        const incoming = (parsed.type === 'submission:created' || parsed.type === 'submission_created')
          ? (parsed.data || parsed.submission)
          : null;
        if (incoming && (incoming.examId || '').trim().toUpperCase() === currentExamId) {
          setExamSubmissions(prev => {
            const withoutNew = prev.filter(s => s.id !== incoming.id);
            return [incoming, ...withoutNew];
          });
        }
      } catch (_) {}
    });

    // 2. BroadcastChannel for cross-tab sync on same browser
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('exam_live_channel');
      bc.onmessage = (event) => {
        const incoming = (event.data?.type === 'submission_created' || event.data?.type === 'submission:created')
          ? (event.data.submission || event.data.data)
          : null;
        if (incoming && (incoming.examId || '').trim().toUpperCase() === currentExamId) {
          setExamSubmissions(prev => {
            const withoutNew = prev.filter(s => s.id !== incoming.id);
            return [incoming, ...withoutNew];
          });
        }
      };
    } catch (_) {}

    // 3. Gentle background fallback poll (every 45s only when page is visible and SSE is disconnected)
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible' && currentExamId && !getLiveEventsConnected()) {
        fetchExamSubmissions(currentExamId);
      }
    }, 45000);

    return () => {
      unsubLive();
      if (bc) bc.close();
      clearInterval(interval);
    };
  }, [submissionResult?.id, exam?.id, activeExamId]);

  const maxScreenExitsAllowed = exam?.maxScreenExitsAllowed || 3;

  const enterFullscreen = async () => {
    try {
      const docEl = document.documentElement as any;
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      } else if (docEl.mozRequestFullScreen) {
        await docEl.mozRequestFullScreen();
      } else if (docEl.msRequestFullscreen) {
        await docEl.msRequestFullscreen();
      }
      setIsFullscreen(true);
      setShowLockdownWarning(false);
    } catch (_) {
      setShowLockdownWarning(false);
    }
  };

  const exitFullscreenSafely = () => {
    try {
      const doc = document as any;
      if (doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement) {
        if (doc.exitFullscreen) doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
        else if (doc.mozCancelFullScreen) doc.mozCancelFullScreen();
        else if (doc.msExitFullscreen) doc.msExitFullscreen();
      }
    } catch (_) {}
  };

  const recordViolation = (reason: string) => {
    if (!hasStarted || submissionResult) return;
    const now = Date.now();
    if (now - lastViolationTimeRef.current < 2500) {
      return;
    }
    lastViolationTimeRef.current = now;

    const newCount = screenExitCountRef.current + 1;
    const timeStr = new Date().toLocaleTimeString('vi-VN');
    const newLog = {
      timestamp: timeStr,
      type: reason,
      message: `Lần ${newCount}: ${reason} (lúc ${timeStr})`,
    };

    setScreenExitCount(newCount);
    setViolationLogs(prev => [...prev, newLog]);
    setLastViolationReason(reason);
    setShowLockdownWarning(true);

    try {
      const targetExamId = (exam?.id || activeExamId || 'LATEST').trim().toUpperCase();
      const sessionKey = 'active_student_exam_session_' + targetExamId;
      const cur = sessionStorage.getItem(sessionKey);
      if (cur) {
        const parsed = JSON.parse(cur);
        parsed.screenExitCount = newCount;
        parsed.violationLogs = [...(parsed.violationLogs || []), newLog];
        sessionStorage.setItem(sessionKey, JSON.stringify(parsed));
      }
    } catch (_) {}

    if (newCount >= maxScreenExitsAllowed) {
      setTimeout(() => {
        alert(`CẢNH BÁO: Bạn đã vi phạm rời màn hình ${newCount}/${maxScreenExitsAllowed} lần cho phép. Hệ thống tự động nộp bài kiểm tra ngay lập tức!`);
        performSubmit({ forcedExitCount: newCount });
      }, 350);
    }
  };

  // Anti-Cheat Proctoring: Detect screen exit, tab switch, window blur, fullscreen exit
  useEffect(() => {
    if (!hasStarted || submissionResult) return;

    // 1. Page Visibility API (detects tab switch, minimize window, app switch on mobile)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        recordViolation('Chuyển tab hoặc rời ứng dụng');
      }
    };

    // 2. Window Blur (detects losing focus, alt-tab, clicking outside or opening another window)
    const handleWindowBlur = () => {
      recordViolation('Mất tiêu điểm màn hình thi (rời ứng dụng/chuyển cửa sổ)');
    };

    // 3. Fullscreen Change
    const handleFullscreenChange = () => {
      const isFs = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isFs);
      if (!isFs && hasStarted && !submissionResult) {
        recordViolation('Thoát khỏi chế độ toàn màn hình');
      }
    };

    // 4. Beforeunload (prevent accidental refresh / close)
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'Bài thi đang diễn ra! Nếu rời đi, bài làm của bạn sẽ bị tính là vi phạm quy chế thi.';
      return e.returnValue;
    };

    // 5. Disable Context Menu (Right Click inspect/copy)
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    // 6. Prevent Copy / Cut (except in essay answer textarea)
    const handleCopyPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (target?.tagName === 'TEXTAREA') {
        return;
      }
      e.preventDefault();
    };

    // 7. Prevent shortcut keys
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'C' || e.key === 'c' || e.key === 'J' || e.key === 'j')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U'))
      ) {
        e.preventDefault();
        recordViolation('Cố gắng mở công cụ kiểm tra (Inspect/DevTools)');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyPaste);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyPaste);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [hasStarted, submissionResult]);

  // Bắt đầu lượt thi mới (Làm lại lần 2, lần 3... hoặc đổi thí sinh khác)
  const handleStartNewAttempt = async (isDifferentStudent = false) => {
    if (!exam) return;

    setScreenExitCount(0);
    setViolationLogs([]);
    setShowLockdownWarning(false);

    if (isDifferentStudent) {
      setStudentName('');
      setStudentClass('');
      setStudentIdCode('');
      setPreviousAttempt(null);
      setAttemptHistory([]);
      setCurrentAttemptNumber(1);
      setSubmissionResult(null);
      setIsCompletedClosed(false);
      setAlreadyCompletedMessage(null);
      setHasStarted(false);
    } else {
      // Cùng học sinh bắt đầu làm bài lượt tiếp theo (Lần 2, Lần 3...)
      const nextAttempt = (submissionResult?.attempt || attemptHistory.length || (previousAttempt ? 1 : 0)) + 1;
      setCurrentAttemptNumber(nextAttempt);
      setSubmissionResult(null);
      setIsCompletedClosed(false);
      setAlreadyCompletedMessage(null);
      setHasStarted(true);
      enterFullscreen();
    }

    // Sinh mã đề ngẫu nhiên mới và lấy đề thi chuẩn xác từ server
    const newVCode = generateVariantCode();
    setVariantCode(newVCode);
    const targetExamId = (exam.id || activeExamId || 'LATEST').trim().toUpperCase();
    try {
      const freshData = await examApi.getStudentExam(targetExamId, newVCode);
      if (freshData?.test) {
        setExam(freshData);
      }
    } catch (_) {
      if (exam?.test) {
        const newShuffled = createStudentShuffledTest(exam.test, newVCode, {
          shuffleQuestions: exam.shuffleQuestions !== false,
          shuffleOptions: exam.shuffleOptions !== false,
          shuffleTFQuestions: exam.shuffleQuestions !== false,
          shuffleTFStatements: exam.shuffleOptions !== false,
        });
        setExam(prev => (prev ? { ...prev, test: newShuffled, variantCode: newVCode } : null));
      }
    }

    // Đặt lại các câu trả lời và thời gian
    const emptyAnswers = { mc: {}, tf: {}, essay: {} };
    setAnswers(emptyAnswers);
    answersRef.current = emptyAnswers;
    autoSubmittedRef.current = false;
    setTimeSpentSeconds(0);
    setSecondsRemaining((exam.duration || 45) * 60);

    // Xóa session lưu tạm của lượt làm bài trước
    try {
      sessionStorage.removeItem('active_student_exam_session_' + targetExamId);
      sessionStorage.removeItem('active_student_exam_session_LATEST');
    } catch (_) {}

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) {
      alert('Vui lòng nhập họ và tên của bạn.');
      return;
    }
    if (!studentClass.trim()) {
      alert('Vui lòng nhập lớp học của bạn.');
      return;
    }

    setIsCheckingAttempt(true);
    const targetExamId = (exam?.id || activeExamId || 'LATEST').trim().toUpperCase();

    // Luôn dọn dẹp các trạng thái kết quả cũ và session tạm trước khi bắt đầu
    setSubmissionResult(null);
    setIsCompletedClosed(false);
    setAlreadyCompletedMessage(null);
    try {
      sessionStorage.removeItem('active_student_exam_session_' + targetExamId);
      sessionStorage.removeItem('active_student_exam_session_LATEST');
    } catch (_) {}

    try {
      const check = await examApi.checkStudentSubmitted(
        targetExamId,
        studentName.trim(),
        studentClass.trim(),
        studentIdCode.trim() || undefined
      );

      if (check.submitted && (check.submission || check.latestSubmission)) {
        const latest = check.latestSubmission || check.submission;
        setPreviousAttempt(latest);
        const count = check.attemptCount || attemptHistory.length || 1;
        const nextAttempt = count + 1;
        setCurrentAttemptNumber(nextAttempt);

        // Sinh mã đề mới và lấy đề thi chuẩn xác từ server
        const newVCode = generateVariantCode();
        setVariantCode(newVCode);
        try {
          const freshData = await examApi.getStudentExam(targetExamId, newVCode);
          if (freshData?.test) {
            setExam(freshData);
          }
        } catch (_) {
          if (exam?.test) {
            const newShuffled = createStudentShuffledTest(exam.test, newVCode, {
              shuffleQuestions: exam.shuffleQuestions !== false,
              shuffleOptions: exam.shuffleOptions !== false,
              shuffleTFQuestions: exam.shuffleQuestions !== false,
              shuffleTFStatements: exam.shuffleOptions !== false,
            });
            setExam(prev => (prev ? { ...prev, test: newShuffled, variantCode: newVCode } : null));
          }
        }

        // Đặt lại câu trả lời và bộ đếm thời gian
        const freshAnswers = { mc: {}, tf: {}, essay: {} };
        setAnswers(freshAnswers);
        answersRef.current = freshAnswers;
        autoSubmittedRef.current = false;
        setTimeSpentSeconds(0);
        setSecondsRemaining((exam?.duration || 45) * 60);
        setScreenExitCount(0);
        setViolationLogs([]);
        setShowLockdownWarning(false);

        setHasStarted(true);
        setIsCheckingAttempt(false);
        enterFullscreen();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    } catch (err) {
      console.warn('Check attempt error:', err);
    } finally {
      setIsCheckingAttempt(false);
    }

    // Nếu chưa từng nộp hoặc lần đầu tiên vào thi:
    // Đề thi đã được server chuẩn bị sẵn và hoán vị chuẩn xác, chỉ tạo mới nếu thiếu optionMap
    const hasExamShuffledData = Boolean(
      exam?.test?.multipleChoiceQuestions?.[0]?.optionMap ||
      exam?.test?.trueFalseQuestions?.[0]?.statements?.[0]?.originalIndex !== undefined ||
      exam?.test?.essayQuestions?.[0]?.originalIndex !== undefined
    );
    if (exam?.test && (!exam.variantCode || !hasExamShuffledData)) {
      const freshVCode = variantCode || generateVariantCode();
      setVariantCode(freshVCode);
      const newShuffled = createStudentShuffledTest(exam.test, freshVCode, {
        shuffleQuestions: exam.shuffleQuestions !== false,
        shuffleOptions: exam.shuffleOptions !== false,
        shuffleTFQuestions: exam.shuffleQuestions !== false,
        shuffleTFStatements: exam.shuffleOptions !== false,
      });
      setExam(prev => (prev ? { ...prev, test: newShuffled, variantCode: freshVCode } : null));
    }
    const initAnswers = { mc: {}, tf: {}, essay: {} };
    setAnswers(initAnswers);
    answersRef.current = initAnswers;
    autoSubmittedRef.current = false;
    setTimeSpentSeconds(0);
    setSecondsRemaining((exam?.duration || 45) * 60);
    setScreenExitCount(0);
    setViolationLogs([]);
    setShowLockdownWarning(false);
    setHasStarted(true);
    enterFullscreen();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMC = (questionIdx: number, option: string) => {
    setAnswers(prev => {
      const updated = {
        ...prev,
        mc: {
          ...prev.mc,
          [questionIdx]: option,
        },
      };
      answersRef.current = updated;
      return updated;
    });
  };

  const handleSelectTF = (questionIdx: number, statementIdx: number, val: boolean) => {
    setAnswers(prev => {
      const updated = {
        ...prev,
        tf: {
          ...prev.tf,
          [questionIdx]: {
            ...(prev.tf[questionIdx] || {}),
            [statementIdx]: val,
          },
        },
      };
      answersRef.current = updated;
      return updated;
    });
  };

  // Auto-save active exam progress to sessionStorage so student doesn't lose progress on accidental refresh
  useEffect(() => {
    if (!hasStarted || submissionResult || !exam?.id) return;
    try {
      const sessionKey = 'active_student_exam_session_' + exam.id.toUpperCase();
      sessionStorage.setItem(
        sessionKey,
        JSON.stringify({
          variantCode: variantCode || exam.variantCode || '101',
          shuffledTest: exam.test,
          examMeta: {
            id: exam.id,
            title: exam.title,
            duration: exam.duration,
            createdAt: exam.createdAt,
            allowReview: exam.allowReview,
            shuffleQuestions: exam.shuffleQuestions,
            shuffleOptions: exam.shuffleOptions,
            preventScreenExit: exam.preventScreenExit,
            maxScreenExitsAllowed: exam.maxScreenExitsAllowed,
          },
          studentName,
          studentClass,
          studentIdCode,
          answers,
          timeSpentSeconds,
          screenExitCount: screenExitCountRef.current,
          violationLogs: violationLogsRef.current,
          hasStarted: true,
        })
      );
    } catch (_) {}
  }, [hasStarted, submissionResult, answers, timeSpentSeconds, exam?.id, variantCode, studentName, studentClass, studentIdCode, screenExitCount]);

  const handleEssayChange = (questionIdx: number, text: string) => {
    setAnswers(prev => {
      const updated = {
        ...prev,
        essay: {
          ...prev.essay,
          [questionIdx]: text,
        },
      };
      answersRef.current = updated;
      return updated;
    });
  };

  // Automatically submit exam when time expires, ensuring all answered questions are preserved and scored
  const triggerTimeoutAutoSubmit = () => {
    let finalAnswers = answersRef.current || answers;
    const targetExamId = (exam?.id || activeExamId || 'LATEST').trim().toUpperCase();

    // Safety fallback: if in-memory ref is empty, check sessionStorage
    const hasAnyInRef =
      (finalAnswers.mc && Object.keys(finalAnswers.mc).length > 0) ||
      (finalAnswers.tf && Object.keys(finalAnswers.tf).length > 0) ||
      (finalAnswers.essay && Object.keys(finalAnswers.essay).length > 0);

    if (!hasAnyInRef) {
      try {
        const sessionKey = 'active_student_exam_session_' + targetExamId;
        const cur = sessionStorage.getItem(sessionKey);
        if (cur) {
          const parsed = JSON.parse(cur);
          if (parsed?.answers) {
            finalAnswers = parsed.answers;
            answersRef.current = parsed.answers;
          }
        }
      } catch (_) {}
    }

    performSubmit({
      isTimeoutSubmission: true,
      answersOverride: finalAnswers,
    });
  };

  const handleAutoSubmit = () => {
    triggerTimeoutAutoSubmit();
  };

  const performSubmit = async (options?: { 
    forcedExitCount?: number; 
    isTimeoutSubmission?: boolean;
    answersOverride?: StudentAnswers;
  }) => {
    if (isSubmitting || submissionResult) return;
    setIsSubmitting(true);
    setShowConfirmModal(false);
    setShowLockdownWarning(false);
    exitFullscreenSafely();

    const targetExamId = (exam?.id || activeExamId || 'LATEST').trim().toUpperCase();
    const finalExitCount = options?.forcedExitCount ?? screenExitCountRef.current;

    // Use freshest answers from override, ref or state
    let submitAnswers = options?.answersOverride || answersRef.current || answers;
    const hasAnyAnswers =
      (submitAnswers.mc && Object.keys(submitAnswers.mc).length > 0) ||
      (submitAnswers.tf && Object.keys(submitAnswers.tf).length > 0) ||
      (submitAnswers.essay && Object.keys(submitAnswers.essay).length > 0);

    if (!hasAnyAnswers) {
      try {
        const sessionKey = 'active_student_exam_session_' + targetExamId;
        const cur = sessionStorage.getItem(sessionKey);
        if (cur) {
          const parsed = JSON.parse(cur);
          if (parsed?.answers) {
            submitAnswers = parsed.answers;
            answersRef.current = parsed.answers;
          }
        }
      } catch (_) {}
    }

    try {
      const assignedVariant = variantCode || exam?.variantCode || '101';
      const result = await examApi.submitExam(targetExamId, {
        studentName: studentName.trim(),
        studentClass: studentClass.trim(),
        studentIdCode: studentIdCode.trim() || undefined,
        answers: submitAnswers,
        timeSpentSeconds,
        variantCode: assignedVariant,
        shuffledTest: exam?.test,
        examTitle: exam?.title,
        examDuration: exam?.duration,
        screenExitCount: finalExitCount,
        violationLogs: violationLogsRef.current,
        isTimeoutSubmission: Boolean(options?.isTimeoutSubmission),
      });

      // Clear active in-progress session
      try {
        sessionStorage.removeItem('active_student_exam_session_' + targetExamId);
      } catch (_) {}

      // Save locally to mark attempt complete on this device and update history
      try {
        localStorage.setItem('completed_exam_' + targetExamId, JSON.stringify(result));
        const historyKey = 'completed_exam_attempts_' + targetExamId;
        let existingList: ExamSubmission[] = [];
        try {
          const hStr = localStorage.getItem(historyKey);
          if (hStr) existingList = JSON.parse(hStr);
        } catch (_) {}
        const filtered = existingList.filter(item => item.id !== result.id);
        filtered.unshift(result);
        localStorage.setItem(historyKey, JSON.stringify(filtered.slice(0, 20)));
        setAttemptHistory(filtered);
      } catch (_) {}

      // Cross-tab real-time sync for instances on same browser
      try {
        const bc = new BroadcastChannel('exam_live_channel');
        bc.postMessage({ type: 'submission_created', submission: result });
        bc.close();
      } catch (_) {}

      setPreviousAttempt(result);
      setSubmissionResult(result);
      setExamSubmissions(prev => {
        const withoutThis = prev.filter(s => s.id !== result.id);
        return [result, ...withoutThis];
      });
      fetchExamSubmissions(targetExamId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      if (err.alreadySubmitted && err.submission) {
        setSubmissionResult(err.submission);
        setAlreadyCompletedMessage(err.message);
      } else {
        alert('Có lỗi khi nộp bài: ' + (err.message || 'Vui lòng kiểm tra lại kết nối mạng.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetry = (overrideCode?: string) => {
    const targetCode = (overrideCode || activeExamId || 'LATEST').trim().toUpperCase();
    setLoading(true);
    setError(null);
    setActiveExamId(targetCode);
    if (onSelectExamId) {
      onSelectExamId(targetCode);
    }
    examApi
      .getStudentExam(targetCode)
      .then(data => {
        setExam(data);
        setActiveExamId(data.id);
        if (onSelectExamId) {
          onSelectExamId(data.id);
        }
        setSecondsRemaining((data.duration || 45) * 60);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message || 'Không thể tải đề kiểm tra.');
        setLoading(false);
      });
  };

  // Format time MM:SS
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  // Count answered questions
  const totalMC = exam?.test?.multipleChoiceQuestions?.length || 0;
  const answeredMC = Object.keys(answers.mc).length;

  const totalTFStatements = (exam?.test?.trueFalseQuestions || []).reduce(
    (acc, q) => acc + (q.statements?.length || 0),
    0
  );
  let answeredTFStatements = 0;
  Object.values(answers.tf).forEach(statementsMap => {
    answeredTFStatements += Object.keys(statementsMap).length;
  });

  const totalEssay = exam?.test?.essayQuestions?.length || 0;
  const answeredEssay = Object.values(answers.essay).filter(t => (typeof t === 'string' ? t.trim().length > 0 : false)).length;

  const totalItems = totalMC + totalTFStatements + totalEssay;
  const totalAnsweredItems = answeredMC + answeredTFStatements + answeredEssay;
  const progressPercent = totalItems > 0 ? Math.round((totalAnsweredItems / totalItems) * 100) : 0;

  // In / Tải bản điểm kết quả chi tiết của học sinh (gồm đề thi, các lựa chọn của học sinh, không có phần ký tên)
  const handlePrintScoreReport = () => {
    if (!submissionResult) return;
    printStudentTranscriptWindow(submissionResult, {
      examTitleFallback: submissionResult.examTitle || exam?.title,
      fallbackExam: exam || undefined,
    });
  };

  // Thoát hoàn toàn khỏi giao diện phòng thi khi học sinh hoàn thành bài thi và bấm nút "Đóng"
  const handleCloseExamSystem = () => {
    exitFullscreenSafely();
    try {
      const targetExamId = (exam?.id || activeExamId || 'LATEST').trim().toUpperCase();
      sessionStorage.removeItem('active_student_exam_session_' + targetExamId);
    } catch (_) {}

    try {
      if (window.history.pushState) {
        const cleanUrl = window.location.protocol + '//' + window.location.host + window.location.pathname;
        window.history.pushState({ path: cleanUrl }, '', cleanUrl);
      }
    } catch (_) {}

    setHasStarted(false);
    setSubmissionResult(null);
    setIsCompletedClosed(false);
    setShowConfirmModal(false);
    setShowLockdownWarning(false);

    if (onExit) {
      onExit();
    }

    try {
      window.close();
    } catch (_) {}
  };

  // 1. Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-sm w-full text-center border border-slate-200">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-sky-500 border-t-transparent mx-auto mb-4"></div>
          <h3 className="text-lg font-bold text-slate-800">Đang chuẩn bị đề kiểm tra...</h3>
          <p className="text-xs text-slate-500 mt-1">Đang vào phòng thi tự động, vui lòng chờ trong giây lát</p>
        </div>
      </div>
    );
  }

  // 2. Closed State (Giáo viên đã TẮT NỘP BÀI)
  if (isExamClosed || (error && (error.includes('TẮT NỘP BÀI') || error.includes('đóng nộp bài')))) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-rose-50 via-slate-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-xl max-w-md w-full text-center border border-rose-200 animate-fadeIn space-y-4">
          <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-3xl flex items-center justify-center mx-auto shadow-xs ring-4 ring-rose-50">
            <Lock className="h-8 w-8 text-rose-600" />
          </div>

          <div>
            <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-200 uppercase tracking-wider">
              🛑 ĐÃ TẮT NỘP BÀI
            </span>
            <h3 className="text-xl font-bold text-slate-900 mt-2">
              Giáo viên đã dừng nhận bài thi
            </h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {closedExamTitle ? `Đề kiểm tra: "${closedExamTitle}"` : `Bài kiểm tra (${activeExamId || ''})`} đã được giáo viên đóng nhận bài. Hệ thống hiện không tiếp nhận thêm bài làm mới của học sinh.
            </p>
          </div>

          {/* If the student already completed this exam before, let them review! */}
          {previousAttempt ? (
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-left space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-emerald-900">Bài làm em đã nộp trước đó:</span>
                <span className="px-2 py-0.5 rounded-md font-black text-xs bg-emerald-600 text-white">
                  {previousAttempt.result.totalScore.toFixed(1)} / 10đ
                </span>
              </div>
              <p className="text-[11px] text-slate-600">
                Thí sinh: <strong>{previousAttempt.studentName}</strong> (Lớp {previousAttempt.studentClass}) • Nộp lúc: {new Date(previousAttempt.submittedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </p>
              <div className="pt-1 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSubmissionResult(previousAttempt);
                    setIsCompletedClosed(false);
                  }}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Xem lại bài làm</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintScoreReport()}
                  className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold transition flex items-center gap-1"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>In điểm</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 leading-relaxed">
              Nếu em chưa kịp nộp bài hoặc có thắc mắc, vui lòng liên hệ trực tiếp với giáo viên bộ môn Tin học tại lớp.
            </div>
          )}

          <div className="pt-2 space-y-2">
            <button
              type="button"
              onClick={() => handleRetry()}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
              <span>Kiểm tra lại trạng thái bài thi</span>
            </button>

            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-slate-700 transition"
              >
                Quay lại trang chính
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. Retry State (When exam is not yet loaded or connection failed - NO PIN INPUT NEEDED)
  if (!exam) {
    const isRateLimitError = error && (
      error.toLowerCase().includes('rate') || 
      error.toLowerCase().includes('429') || 
      error.toLowerCase().includes('exceeded') ||
      error.toLowerCase().includes('quá tải')
    );

    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-xl max-w-md w-full text-center border border-slate-200 animate-fadeIn">
          <div className="w-16 h-16 bg-sky-100 text-sky-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-xs">
            <BookOpen className="h-8 w-8" />
          </div>

          <h3 className="text-xl font-bold text-slate-900 mb-2">Phòng thi Tin học Online</h3>

          {isRateLimitError ? (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 mb-5 text-left text-xs text-amber-900 space-y-1.5 shadow-2xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                <span>Nhiều học sinh đang cùng vào thi</span>
              </div>
              <p className="text-[11px] leading-relaxed text-amber-950">
                Hệ thống đang tự động điều tiết lượt truy cập. Vui lòng bấm <strong>"Thử tải lại bài thi"</strong> sau 3 - 5 giây hoặc nhập lại mã bài thi dưới đây.
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500 mb-5">
              {error || 'Đang kết nối đến đề thi. Vui lòng bấm thử lại để vào làm bài ngay.'}
            </p>
          )}

          <div className="space-y-4">
            <button
              onClick={() => handleRetry()}
              className="w-full py-3.5 bg-sky-600 hover:bg-sky-700 text-white rounded-2xl font-bold text-sm shadow-md shadow-sky-600/30 transition flex items-center justify-center gap-2"
            >
              <span>Thử tải lại bài thi</span>
              <Send className="h-4 w-4" />
            </button>

            {/* Direct Exam Code Input if QR scan failed or student wants to type code */}
            <div className="pt-3 border-t border-slate-200 text-left">
              <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                Hoặc nhập mã bài thi (6 ký tự do giáo viên cấp):
              </label>
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (manualInputCode.trim()) {
                    handleRetry(manualInputCode.trim());
                  }
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={manualInputCode}
                  onChange={(e) => setManualInputCode(e.target.value.toUpperCase())}
                  placeholder="VD: CNSN4U"
                  maxLength={10}
                  className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold uppercase tracking-wider text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="submit"
                  disabled={!manualInputCode.trim()}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition disabled:opacity-50"
                >
                  Vào thi
                </button>
              </form>
            </div>

            {onExit && (
              <button
                onClick={onExit}
                className="w-full py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
              >
                Quay lại trang chính
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. STEP 3: Result Screen (After Submission)
  if (isCompletedClosed) {
    const nextAtt = (submissionResult?.attempt || (attemptHistory.length || 1)) + 1;
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-xl max-w-md w-full p-8 text-center border border-slate-200 animate-fadeIn space-y-4">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-xs">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Đã hoàn thành bài kiểm tra!</h2>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <span>Đã nộp: Lần {submissionResult?.attempt || 1}</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Học sinh: <strong>{submissionResult?.studentName || studentName}</strong> - Lớp: <strong>{submissionResult?.studentClass || studentClass}</strong>
            <br />
            Điểm số: <strong className="text-emerald-600 text-base">{submissionResult?.result.totalScore.toFixed(1)} / 10 điểm</strong>
          </p>
          <div className="p-3.5 bg-emerald-50 text-emerald-800 rounded-2xl text-xs font-semibold">
            ✅ Kết quả bài thi đã được lưu và gửi trực tiếp đến hệ thống quản lý của giáo viên.
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              type="button"
              onClick={handleCloseExamSystem}
              className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold text-xs shadow-md transition flex items-center justify-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              <span>Đóng (Thoát khỏi hệ thống)</span>
            </button>
            <button
              type="button"
              onClick={() => handleStartNewAttempt(false)}
              className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-2xl font-bold text-xs shadow-md transition flex items-center justify-center gap-2"
            >
              <Shuffle className="h-4 w-4" />
              <span>Làm bài kiểm tra lần {nextAtt} (Làm lại)</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCompletedClosed(false)}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-semibold text-xs transition flex items-center justify-center gap-1.5"
            >
              <FileText className="h-3.5 w-3.5 text-slate-500" />
              <span>Xem lại chi tiết bài làm</span>
            </button>
            <button
              type="button"
              onClick={() => handleStartNewAttempt(true)}
              className="w-full py-2 text-xs text-slate-500 hover:text-slate-800 font-medium transition"
            >
              Đổi thí sinh / Bạn khác làm bài trên máy này
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (submissionResult) {
    const res = submissionResult.result;
    const currentAtt = submissionResult.attempt || 1;
    const nextAtt = currentAtt + 1;

    const mcCount = Object.keys(submissionResult.answers?.mc || {}).length;
    const tfCount = Object.values(submissionResult.answers?.tf || {}).reduce<number>(
      (acc, stMap: any) => acc + Object.keys(stMap || {}).length,
      0
    );
    const essayCount = Object.values(submissionResult.answers?.essay || {}).filter(
      (t: any) => typeof t === 'string' && t.trim().length > 0
    ).length;
    const totalSelectedAnswersCount = mcCount + tfCount + essayCount;
    const scoreColor =
      res.totalScore >= 8.0
        ? 'text-emerald-600'
        : res.totalScore >= 6.5
        ? 'text-sky-600'
        : res.totalScore >= 5.0
        ? 'text-amber-600'
        : 'text-red-600';

    const scoreBg =
      res.totalScore >= 8.0
        ? 'bg-emerald-50 border-emerald-200'
        : res.totalScore >= 6.5
        ? 'bg-sky-50 border-sky-200'
        : res.totalScore >= 5.0
        ? 'bg-amber-50 border-amber-200'
        : 'bg-red-50 border-red-200';

    const rankText =
      res.totalScore >= 9.0
        ? 'Xuất Sắc 🎉'
        : res.totalScore >= 8.0
        ? 'Giỏi 🌟'
        : res.totalScore >= 6.5
        ? 'Khá 👍'
        : res.totalScore >= 5.0
        ? 'Đạt yêu cầu'
        : 'Cần cố gắng thêm';

    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 pb-16">
        {/* Top bar */}
        <div className="bg-sky-700 text-white p-4 shadow-md sticky top-0 z-30">
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-wide">KẾT QUẢ BÀI KIỂM TRA</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-400 text-slate-900 shadow-2xs">
                LẦN {currentAtt}
              </span>
              {submissionResult.isTimeoutSubmission && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-200 text-amber-950 border border-amber-300 shadow-2xs flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>Tự nộp khi hết giờ</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrintScoreReport}
                className="text-xs bg-white text-sky-800 hover:bg-sky-50 px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 shadow-xs"
                title="In bản điểm kết quả"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>In bản điểm</span>
              </button>
              <button
                type="button"
                onClick={() => handleStartNewAttempt(false)}
                className="text-xs bg-amber-400 hover:bg-amber-300 text-slate-900 px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 shadow-xs"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Làm Lần {nextAtt}</span>
              </button>
              <button
                type="button"
                onClick={handleCloseExamSystem}
                className="text-xs bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 shadow-xs border border-rose-400/40"
                title="Đóng và thoát khỏi giao diện hệ thống bài thi"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Đóng</span>
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-6">
          {/* Main Score Banner */}
          <div className={`p-6 rounded-3xl border-2 text-center shadow-lg ${scoreBg}`}>
            <div className="inline-flex p-3 bg-white rounded-2xl shadow-sm mb-3">
              <Award className={`h-10 w-10 ${scoreColor}`} />
            </div>

            <div className="flex items-center justify-center gap-2 mb-1">
              <p className="text-xs uppercase font-bold tracking-widest text-slate-600">
                ĐIỂM SỐ CỦA BẠN
              </p>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                Lần làm bài: {currentAtt}
              </span>
            </div>
            <div className="flex items-baseline justify-center gap-1 my-2">
              <span className={`text-6xl md:text-7xl font-black ${scoreColor}`}>
                {res.totalScore.toFixed(1)}
              </span>
              <span className="text-2xl font-bold text-slate-400">/ 10</span>
            </div>

            <div className="inline-block px-4 py-1.5 bg-white/80 backdrop-blur-sm rounded-full text-sm font-bold text-slate-700 shadow-sm mb-3">
              Xếp loại: <span className={scoreColor}>{rankText}</span>
            </div>

            <div className="bg-white/90 rounded-2xl p-4 mt-4 border border-slate-200 text-xs text-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div>
                <p className="text-slate-500">Học sinh</p>
                <p className="font-bold text-slate-800 truncate">{submissionResult.studentName}</p>
              </div>
              <div>
                <p className="text-slate-500">Lớp & Mã đề</p>
                <p className="font-bold text-slate-800">
                  {submissionResult.studentClass} • <span className="text-indigo-600 font-extrabold">{submissionResult.variantCode ? `Mã đề ${submissionResult.variantCode}` : (variantCode ? `Mã đề ${variantCode}` : 'Mã đề 101')}</span>
                </p>
              </div>
              <div>
                <p className="text-slate-500">Thời gian làm</p>
                <p className="font-bold text-slate-800">{formatTime(submissionResult.timeSpentSeconds)}</p>
              </div>
              <div>
                <p className="text-slate-500">Nộp lúc</p>
                <p className="font-bold text-slate-800">
                  {new Date(submissionResult.submittedAt).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>

            {/* Notification */}
            <div className="mt-4 p-3 bg-emerald-100/90 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>Kết quả bài làm đã được tự động lưu và gửi về trang quản trị của giáo viên!</span>
            </div>

            {/* Timeout Auto-Submit Banner */}
            {submissionResult.isTimeoutSubmission && (
              <div className="mt-3 p-3.5 bg-amber-50 border-2 border-amber-300 rounded-2xl text-xs text-amber-950 flex items-start gap-2.5 text-left shadow-xs">
                <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center flex-shrink-0 font-bold mt-0.5 shadow-xs">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <h5 className="font-bold text-amber-900 text-xs sm:text-sm">
                    ⏰ Hết thời gian làm bài - Hệ thống đã tự động nộp bài
                  </h5>
                  <p className="mt-0.5 text-slate-700 leading-relaxed text-[11px]">
                    Toàn bộ <strong>{totalSelectedAnswersCount}</strong> câu em đã chọn trước khi hết thời gian đã được tự động lưu lại đầy đủ và tính điểm chính xác ({res.totalScore.toFixed(1)} / 10 điểm).
                  </p>
                </div>
              </div>
            )}

            {/* Proctoring & Screen-Exit Result Banner */}
            <div className={`mt-3 p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 text-left ${
              (submissionResult.screenExitCount || 0) === 0
                ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                : 'bg-amber-50/90 border-amber-300 text-amber-950'
            }`}>
              {(submissionResult.screenExitCount || 0) === 0 ? (
                <>
                  <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 font-bold mt-0.5">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-emerald-900 text-xs sm:text-sm">
                      Giám sát thi trực tuyến: 100% Trung thực (0 lần rời màn hình)
                    </h5>
                    <p className="mt-0.5 text-slate-600 leading-relaxed text-[11px]">
                      Em đã làm bài thi nghiêm túc ở chế độ toàn màn hình, không chuyển tab hay rời ứng dụng trong suốt thời gian làm bài.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center flex-shrink-0 font-bold mt-0.5">
                    <ShieldAlert className="h-4 w-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-amber-900 text-xs sm:text-sm">
                      Giám sát thi trực tuyến: Đã ghi nhận {submissionResult.screenExitCount} lần rời màn hình / chuyển tab
                    </h5>
                    <p className="mt-0.5 text-slate-600 leading-relaxed text-[11px]">
                      Hành vi rời màn hình đã được lưu kèm thời điểm cụ thể để giáo viên kiểm tra đánh giá tính trung thực.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Action Box: Làm bài kiểm tra Lần 2 / Lần tiếp theo */}
          <div className="bg-gradient-to-r from-sky-50 via-indigo-50 to-purple-50 p-5 rounded-3xl border-2 border-sky-300 shadow-sm text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-full text-xs font-bold text-sky-800 shadow-2xs border border-sky-200">
              <Shuffle className="h-3.5 w-3.5 text-sky-600" />
              <span>Hỗ trợ làm bài nhiều lần (Lần 1, Lần 2, Lần 3...)</span>
            </div>
            <h4 className="font-extrabold text-base text-slate-900">
              Làm lại bài kiểm tra lần tiếp theo (Lần {nextAtt})?
            </h4>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Hệ thống sẽ <strong>tự động cấp mã đề ngẫu nhiên mới</strong>, xáo trộn lại toàn bộ câu hỏi và đáp án A, B, C, D để em luyện tập và nâng cao điểm số!
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handlePrintScoreReport}
                className="w-full sm:w-auto px-5 py-3 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold rounded-2xl shadow-xs transition flex items-center justify-center gap-2 text-xs sm:text-sm"
              >
                <Printer className="h-4 w-4 text-sky-600" />
                <span>In bản điểm của em</span>
              </button>
              <button
                type="button"
                onClick={() => handleStartNewAttempt(false)}
                className="w-full sm:w-auto px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-2xl shadow-md transition flex items-center justify-center gap-2 text-xs sm:text-sm"
              >
                <Shuffle className="h-4 w-4" />
                <span>Bắt đầu làm bài Lần {nextAtt} ngay</span>
              </button>
              <button
                type="button"
                onClick={() => handleStartNewAttempt(true)}
                className="w-full sm:w-auto px-4 py-3 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold rounded-2xl transition flex items-center justify-center gap-1.5 text-xs"
              >
                <User className="h-4 w-4 text-slate-500" />
                <span>Bạn khác mượn máy</span>
              </button>
              <button
                type="button"
                onClick={handleCloseExamSystem}
                className="w-full sm:w-auto px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-2xl shadow-sm transition flex items-center justify-center gap-2 text-xs sm:text-sm"
                title="Đóng kết quả và thoát khỏi hệ thống thi"
              >
                <LogOut className="h-4 w-4" />
                <span>Đóng</span>
              </button>
            </div>
          </div>

          {/* History comparison card if multiple attempts exist */}
          {attemptHistory.length > 1 && (
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-3">
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500" />
                Lịch sử các lần làm bài ({attemptHistory.length} lần)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {attemptHistory.map((att, attIdx) => {
                  const isCurrent = submissionResult.id === att.id;
                  const attemptNum = att.attempt || (attemptHistory.length - attIdx);
                  return (
                    <div
                      key={att.id || attIdx}
                      onClick={() => setSubmissionResult(att)}
                      className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between gap-2 ${
                        isCurrent
                          ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-300 shadow-2xs'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-slate-800">
                            Lần {attemptNum}
                          </span>
                          <span className="text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.2 rounded font-mono font-bold">
                            Mã đề {att.variantCode || '101'}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.2 rounded font-semibold">
                              Đang xem
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Nộp: {new Date(att.submittedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-black text-slate-800">
                          {att.result.totalScore.toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-400">/10</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Score breakdown stats */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h4 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-sky-600" />
              Chi tiết các phần thi
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {res.mcTotalCount > 0 && (
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <p className="text-xs text-slate-500">Phần Trắc nghiệm</p>
                  <p className="text-lg font-bold text-sky-700 mt-1">
                    {res.mcScore.toFixed(2)} <span className="text-xs font-normal text-slate-500">/ {res.mcMaxScore}đ</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Đúng: <strong>{res.mcCorrectCount}</strong> / {res.mcTotalCount} câu
                  </p>
                </div>
              )}

              {res.tfTotalCount > 0 && (
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <p className="text-xs text-slate-500">Phần Đúng - Sai</p>
                  <p className="text-lg font-bold text-emerald-700 mt-1">
                    {res.tfScore.toFixed(2)} <span className="text-xs font-normal text-slate-500">/ {res.tfMaxScore}đ</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Đúng: <strong>{res.tfCorrectCount}</strong> / {res.tfTotalCount} ý
                  </p>
                </div>
              )}

              {res.essayCount > 0 && (
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <p className="text-xs text-slate-500">Phần Tự luận</p>
                  <p className="text-lg font-bold text-purple-700 mt-1">
                    {res.essayScore.toFixed(2)} <span className="text-xs font-normal text-slate-500">/ {res.essayMaxScore}đ</span>
                  </p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    {res.essayScore > 0 ? 'Đã được giáo viên chấm' : 'Đã nộp bài (chờ GV chấm)'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* DANH SÁCH KẾT QUẢ BÀI THI NÀY (BẢNG ĐIỂM HỌC SINH ĐÃ NỘP BÀI) */}
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-xl">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2 flex-wrap">
                    <span>Danh sách kết quả bài thi này</span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200">
                      {examSubmissions.length} bài nộp
                    </span>
                  </h4>
                  <p className="text-xs text-slate-500">
                    Bảng kết quả & xếp hạng học sinh phòng thi {exam?.id || submissionResult.examId}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchExamSubmissions()}
                  className="px-3 py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-slate-200 transition"
                  title="Cập nhật danh sách mới nhất"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingExamSubmissions ? 'animate-spin' : ''}`} />
                  <span>Cập nhật</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowExamResultsList(!showExamResultsList)}
                  className="px-3 py-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-xl transition"
                >
                  {showExamResultsList ? 'Thu gọn' : 'Xem danh sách'}
                </button>
              </div>
            </div>

            {showExamResultsList && (
              <div className="space-y-3">
                {/* Search & Mode toggles */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Tìm theo tên học sinh, lớp..."
                      value={examResultsSearch}
                      onChange={e => setExamResultsSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center bg-slate-100 p-0.5 rounded-xl text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setExamResultsFilterMode('all')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        examResultsFilterMode === 'all'
                          ? 'bg-white text-sky-700 shadow-2xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Tất cả lượt thi
                    </button>
                    <button
                      type="button"
                      onClick={() => setExamResultsFilterMode('highest')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        examResultsFilterMode === 'highest'
                          ? 'bg-white text-sky-700 shadow-2xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Điểm cao nhất
                    </button>
                  </div>
                </div>

                {/* Table of results */}
                {(() => {
                  let filtered = examSubmissions.filter(s => {
                    const q = examResultsSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      s.studentName.toLowerCase().includes(q) ||
                      (s.studentClass && s.studentClass.toLowerCase().includes(q)) ||
                      (s.studentIdCode && s.studentIdCode.toLowerCase().includes(q))
                    );
                  });

                  if (examResultsFilterMode === 'highest') {
                    const map = new Map<string, ExamSubmission>();
                    for (const s of filtered) {
                      const key = (s.studentIdCode && s.studentIdCode.trim())
                        ? `code_${s.studentIdCode.trim().toLowerCase()}`
                        : `name_${s.studentName.trim().toLowerCase()}_${s.studentClass.trim().toLowerCase()}`;
                      const existing = map.get(key);
                      if (!existing || s.result.totalScore > existing.result.totalScore) {
                        map.set(key, s);
                      }
                    }
                    filtered = Array.from(map.values());
                  }

                  // Sort by score descending then by submission time
                  const sorted = [...filtered].sort((a, b) => {
                    if (b.result.totalScore !== a.result.totalScore) {
                      return b.result.totalScore - a.result.totalScore;
                    }
                    return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
                  });

                  if (sorted.length === 0) {
                    return (
                      <div className="text-center py-8 text-slate-400 text-xs">
                        {loadingExamSubmissions ? 'Đang tải danh sách kết quả...' : 'Chưa có kết quả nào phù hợp.'}
                      </div>
                    );
                  }

                  return (
                    <div className="overflow-x-auto rounded-2xl border border-slate-100">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="px-3.5 py-2.5 text-center w-12">Hạng</th>
                            <th className="px-3.5 py-2.5">Học sinh</th>
                            <th className="px-3.5 py-2.5">Lớp</th>
                            <th className="px-3.5 py-2.5 text-center">Mã đề</th>
                            <th className="px-3.5 py-2.5 text-center font-bold text-slate-700">Điểm số</th>
                            <th className="px-3.5 py-2.5 text-center">Chi tiết</th>
                            <th className="px-3.5 py-2.5 text-right">Nộp lúc</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {sorted.map((s, rankIdx) => {
                            const isMe = s.id === submissionResult?.id || (
                              s.studentName.trim().toLowerCase() === (studentName || submissionResult?.studentName || '').trim().toLowerCase() &&
                              s.studentClass.trim().toLowerCase() === (studentClass || submissionResult?.studentClass || '').trim().toLowerCase()
                            );
                            const score = s.result.totalScore;
                            const scoreBadge =
                              score >= 8.0
                                ? 'bg-emerald-100 text-emerald-800'
                                : score >= 6.5
                                ? 'bg-sky-100 text-sky-800'
                                : score >= 5.0
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800';

                            const rankDisplay = rankIdx === 0 ? '🥇 1' : rankIdx === 1 ? '🥈 2' : rankIdx === 2 ? '🥉 3' : `${rankIdx + 1}`;

                            return (
                              <tr
                                key={s.id}
                                className={`transition ${
                                  isMe
                                    ? 'bg-sky-50/90 font-medium border-l-4 border-l-sky-500'
                                    : 'hover:bg-slate-50/80'
                                }`}
                              >
                                <td className="px-3.5 py-2.5 text-center font-mono font-bold text-slate-600">
                                  {rankDisplay}
                                </td>
                                <td className="px-3.5 py-2.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-slate-900">{s.studentName}</span>
                                    {isMe && (
                                      <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-sky-600 text-white shadow-2xs">
                                        ⭐ Bạn
                                      </span>
                                    )}
                                    {s.attempt && s.attempt > 1 && (
                                      <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-50 text-amber-800 border border-amber-200">
                                        Lần {s.attempt}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-3.5 py-2.5 text-slate-600">{s.studentClass}</td>
                                <td className="px-3.5 py-2.5 text-center font-mono text-[11px] font-semibold text-indigo-700">
                                  {s.variantCode || '101'}
                                </td>
                                <td className="px-3.5 py-2.5 text-center">
                                  <span className={`px-2 py-0.5 rounded-full font-extrabold text-xs ${scoreBadge}`}>
                                    {score.toFixed(1)}
                                  </span>
                                </td>
                                <td className="px-3.5 py-2.5 text-center text-slate-500 text-[11px]">
                                  {s.result.mcCorrectCount}/{s.result.mcTotalCount} TN • {s.result.tfCorrectCount}/{s.result.tfTotalCount} ĐS
                                </td>
                                <td className="px-3.5 py-2.5 text-right text-slate-400 text-[11px]">
                                  {new Date(s.submittedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Toggle Detailed Review */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <button
              onClick={() => setShowDetailedReview(!showDetailedReview)}
              className="w-full p-4 flex items-center justify-between text-left font-bold text-sm text-slate-800 hover:bg-slate-50 transition"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-sky-600" />
                Xem lại bài làm và đáp án chi tiết
              </span>
              {showDetailedReview ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
            </button>

            {showDetailedReview && (
              <div className="p-4 pt-0 space-y-6 border-t border-slate-100">
                {/* MC Review */}
                {res.mcDetails.length > 0 && (
                  <div>
                    <h5 className="font-bold text-xs uppercase tracking-wider text-slate-500 my-3">
                      I. Phần Trắc nghiệm ({res.mcDetails.length} câu)
                    </h5>
                    <div className="space-y-4">
                      {res.mcDetails.map((item, idx) => (
                        <div
                          key={idx}
                          className={`p-4 rounded-xl border ${
                            item.isCorrect ? 'bg-emerald-50/50 border-emerald-200' : 'bg-red-50/50 border-red-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <p className="text-xs font-bold text-slate-800">
                              Câu {idx + 1}: <span className="font-normal text-slate-700"><MathText text={item.questionText} /></span>
                            </p>
                            {item.isCorrect ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex-shrink-0">
                                <Check className="h-3 w-3" /> Đúng (+{item.score}đ)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full flex-shrink-0">
                                <XCircle className="h-3 w-3" /> Sai (0đ)
                              </span>
                            )}
                          </div>

                          {/* Question stem image in review if present */}
                          {item.imageUrl && (
                            <div className="my-2 pl-2">
                              <QuestionImageViewer src={item.imageUrl} type="question" />
                            </div>
                          )}

                          {/* Options grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-2 text-xs mt-2">
                            {['A', 'B', 'C', 'D'].map(optKey => {
                              const optVal = (item.options as any)[optKey];
                              const optImg = item.optionImages?.[optKey as 'A'|'B'|'C'|'D'];
                              const isStudentChoice = item.studentChoice === optKey;
                              const isAnswer = item.correctChoice === optKey;

                              let optClass = 'bg-white border-slate-200 text-slate-700';
                              if (isAnswer) {
                                optClass = 'bg-emerald-100 border-emerald-400 text-emerald-900 font-semibold';
                              } else if (isStudentChoice && !isAnswer) {
                                optClass = 'bg-red-100 border-red-400 text-red-900 line-through';
                              }

                              return (
                                <div key={optKey} className={`p-2.5 rounded-lg border text-xs flex flex-col justify-between gap-1.5 ${optClass}`}>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold">{optKey}.</span>
                                    <span><MathText text={cleanOptionText(optVal) || (optImg ? '' : '(Trống)')} isOption /></span>
                                    {isStudentChoice && (
                                      <span className="text-[10px] ml-auto px-1.5 py-0.2 bg-slate-700 text-white rounded">Bạn chọn</span>
                                    )}
                                    {isAnswer && (
                                      <span className="text-[10px] ml-auto px-1.5 py-0.2 bg-emerald-600 text-white rounded">Đáp án đúng</span>
                                    )}
                                  </div>
                                  {optImg && (
                                    <div className="mt-1 pl-4">
                                      <QuestionImageViewer src={optImg} type="option" optionLetter={optKey} />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Explanation and textbook page if available (hidden for manual upload exams) */}
                          {!(res.isManualUpload || exam?.test?.isManualUpload) && (item.textbookPage || item.explanation) && (
                            <div className="mt-2.5 p-2.5 bg-amber-50/90 rounded-lg border border-amber-200 text-xs text-slate-800 space-y-1">
                              {item.textbookPage && (
                                <p className="font-semibold text-amber-950 flex items-center gap-1.5">
                                  <BookOpen className="h-3.5 w-3.5 text-amber-700 flex-shrink-0" />
                                  <span>Vị trí SGK: <strong className="underline decoration-amber-400">{item.textbookPage}</strong></span>
                                </p>
                              )}
                              {item.explanation && (
                                <div className="flex items-start gap-1.5">
                                  <span className="font-bold text-amber-900 flex-shrink-0">💡 Giải thích:</span>
                                  <span className="leading-relaxed">{item.explanation}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TF Review */}
                {res.tfDetails.length > 0 && (
                  <div>
                    <h5 className="font-bold text-xs uppercase tracking-wider text-slate-500 my-3">
                      II. Phần Đúng - Sai ({res.tfDetails.length} câu)
                    </h5>
                    <div className="space-y-4">
                      {res.tfDetails.map((tf, qIdx) => (
                        <div key={qIdx} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                          <p className="text-xs font-bold text-slate-800">
                            Câu {qIdx + 1 + res.mcTotalCount}: Tình huống
                          </p>
                          <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-700">
                            <div><MathText text={tf.scenario} /></div>
                            {(tf as any).imageUrl && (
                              <div className="mt-2">
                                <QuestionImageViewer src={(tf as any).imageUrl} type="question" />
                              </div>
                            )}
                          </div>
                          <div className="space-y-2">
                            {tf.statements.map((st, sIdx) => {
                              const letter = String.fromCharCode(97 + sIdx);
                              return (
                                <div
                                  key={sIdx}
                                  className={`p-2.5 rounded-lg border space-y-1.5 text-xs ${
                                    st.isCorrect ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="flex-1">
                                      <span className="font-bold mr-1.5">{letter})</span>
                                      <span><MathText text={st.statementText} /></span>
                                    </div>
                                    <div className="flex items-center gap-2 flex-shrink-0 text-xs">
                                      <span className="text-slate-500">
                                        Bạn: <strong>{st.studentChoice === true ? 'Đúng' : st.studentChoice === false ? 'Sai' : 'Chưa chọn'}</strong>
                                      </span>
                                      <span className="text-emerald-700 font-bold bg-white px-2 py-0.5 rounded border border-emerald-300">
                                        Đ/A: {st.correctChoice ? 'Đúng' : 'Sai'}
                                      </span>
                                    </div>
                                  </div>

                                  {!(res.isManualUpload || exam?.test?.isManualUpload) && (st.textbookPage || st.explanation) && (
                                    <div className="pt-1.5 border-t border-slate-200/60 text-[11px] text-slate-700 space-y-0.5">
                                      {st.textbookPage && (
                                        <p className="font-semibold text-amber-900 flex items-center gap-1">
                                          <BookOpen className="h-3 w-3 text-amber-700 flex-shrink-0" />
                                          <span>Vị trí SGK: <strong>{st.textbookPage}</strong></span>
                                        </p>
                                      )}
                                      {st.explanation && (
                                        <p className="leading-relaxed">
                                          <span className="font-bold text-amber-900">💡 Căn cứ:</span> {st.explanation}
                                        </p>
                                      )}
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

                {/* Essay Review */}
                {res.essayDetails.length > 0 && (
                  <div>
                    <h5 className="font-bold text-xs uppercase tracking-wider text-slate-500 my-3">
                      III. Phần Tự luận ({res.essayDetails.length} câu)
                    </h5>
                    <div className="space-y-4">
                      {res.essayDetails.map((item, idx) => (
                        <div key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                          <p className="text-xs font-bold text-slate-800">
                            Câu {idx + 1 + res.mcTotalCount + res.tfTotalCount}: <MathText text={item.questionText} />
                          </p>
                          {(item as any).imageUrl && (
                            <div className="my-2">
                              <QuestionImageViewer src={(item as any).imageUrl} type="question" />
                            </div>
                          )}
                          <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs">
                            <p className="text-slate-400 font-semibold mb-1">Bài làm của bạn:</p>
                            <p className="text-slate-800 whitespace-pre-wrap">
                              {item.studentAnswer || <span className="italic text-slate-400">(Không trả lời)</span>}
                            </p>
                          </div>
                          <div className="bg-sky-50 p-3 rounded-lg border border-sky-200 text-xs">
                            <p className="text-sky-800 font-semibold mb-1">Gợi ý đáp án:</p>
                            <div className="text-slate-700 whitespace-pre-wrap"><MathText text={item.suggestedAnswer} /></div>
                          </div>
                          {item.teacherFeedback && (
                            <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-xs">
                              <p className="text-amber-900 font-semibold mb-1">Nhận xét của giáo viên:</p>
                              <p className="text-slate-800">{item.teacherFeedback}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom action bar (always visible after completing exam) */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleStartNewAttempt(false)}
                className="w-full sm:w-auto px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-2xl text-xs font-bold shadow-md transition flex items-center justify-center gap-2"
              >
                <Shuffle className="h-4 w-4" />
                <span>Làm bài kiểm tra Lần {nextAtt} (Làm lại)</span>
              </button>
              <button
                type="button"
                onClick={handleCloseExamSystem}
                className="w-full sm:w-auto px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-bold shadow-md transition flex items-center justify-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                <span>Đóng (Thoát khỏi hệ thống)</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 text-center mt-2.5">
              Bài làm của bạn đã được ghi nhận vào hệ thống của giáo viên. Nhấn <strong>"Đóng"</strong> để thoát khỏi giao diện phòng thi.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 4. STEP 1: Registration Form (Before starting exam)
  if (!hasStarted) {
    const nextAttNum = (previousAttempt?.attempt || attemptHistory.length || 0) + 1;
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-xl max-w-md w-full overflow-hidden border border-slate-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-sky-600 to-blue-700 p-6 text-white text-center">
            <div className="inline-flex p-3 bg-white/15 rounded-2xl backdrop-blur-sm mb-3">
              <Smartphone className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-xl font-bold">{exam.title}</h2>
            <div className="flex items-center justify-center gap-2 mt-3 text-xs text-sky-100 flex-wrap">
              <span className="flex items-center gap-1 bg-white/20 px-2.5 py-1 rounded-full">
                <Clock className="h-3.5 w-3.5" /> {exam.duration} phút
              </span>
              <span className="flex items-center gap-1 bg-white/20 px-2.5 py-1 rounded-full">
                <BookOpen className="h-3.5 w-3.5" /> Phòng: {exam.id}
              </span>
              <span className="flex items-center gap-1 bg-amber-400 text-slate-900 font-bold px-2.5 py-1 rounded-full shadow-xs">
                <Shuffle className="h-3.5 w-3.5 text-slate-900" /> Mã đề: {variantCode || exam.variantCode || '101'}
              </span>
              {previousAttempt && (
                <span className="flex items-center gap-1 bg-emerald-500 text-white font-bold px-2.5 py-1 rounded-full shadow-xs">
                  Chuẩn bị: Lần {nextAttNum}
                </span>
              )}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleStartExam} className="p-6 space-y-4">
            {/* Anti-cheat banner */}
            <div className="bg-gradient-to-r from-sky-50 to-indigo-50 border border-indigo-200/80 rounded-2xl p-3.5 text-xs text-indigo-950 flex items-start gap-2.5 shadow-2xs">
              <Shuffle className="h-4 w-4 text-indigo-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-indigo-900">🛡️ Đề thi trộn ngẫu nhiên (Chống nhìn bài):</p>
                <p className="mt-0.5 text-slate-600 leading-relaxed">
                  Em được phát <strong>Mã đề {variantCode || exam.variantCode || '101'}</strong>. Thứ tự các câu hỏi và các phương án A, B, C, D đã được xáo trộn tự động riêng biệt, không trùng với học sinh khác.
                </p>
              </div>
            </div>

            {/* Chế độ khóa màn hình chống thoát */}
            <div className="bg-gradient-to-r from-rose-50 to-red-50 border border-red-200 rounded-2xl p-3.5 text-xs text-red-950 flex items-start gap-2.5 shadow-2xs">
              <ShieldAlert className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-900 flex items-center gap-1">
                  <span>🔒 Chế độ khóa màn hình (Chống thoát / chuyển tab):</span>
                </p>
                <p className="mt-0.5 text-slate-700 leading-relaxed">
                  Khi bắt đầu làm bài, bài thi sẽ bật <strong>chế độ toàn màn hình</strong>. Em <strong>tuyệt đối không chuyển tab, không thoát ứng dụng hay thu nhỏ cửa sổ</strong>. Mọi hành vi thoát màn hình sẽ bị ghi nhận (tối đa {maxScreenExitsAllowed} lần). Nếu vượt quá số lần cho phép, hệ thống sẽ <strong>tự động khóa và nộp bài</strong>!
                </p>
              </div>
            </div>

            {/* Thông báo nếu đã có lượt làm bài trước đó */}
            {previousAttempt ? (
              <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border-2 border-emerald-300 rounded-2xl p-4 text-xs text-slate-800 shadow-xs space-y-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 font-bold text-xs shadow-2xs">
                    Lần {previousAttempt.attempt || 1}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-sm text-slate-900">
                      Chào em, {studentName || previousAttempt.studentName}!
                    </h4>
                    <p className="text-slate-600 mt-0.5 leading-relaxed">
                      Em đã hoàn thành bài kiểm tra lần trước đạt{' '}
                      <strong className="text-emerald-700 font-extrabold text-sm">
                        {previousAttempt.result.totalScore.toFixed(1)} / 10 điểm
                      </strong>{' '}
                      (Mã đề {previousAttempt.variantCode || '101'}, lúc{' '}
                      {new Date(previousAttempt.submittedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})
                    </p>
                  </div>
                </div>

                <div className="p-2.5 bg-white/90 rounded-xl border border-emerald-200 text-[11px] text-emerald-900">
                  👉 Em có thể tiếp tục làm <strong>Bài kiểm tra Lần {nextAttNum}</strong> (hệ thống sẽ cấp mã đề ngẫu nhiên mới) hoặc xem lại kết quả lần trước.
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmissionResult(previousAttempt);
                      setIsCompletedClosed(false);
                    }}
                    className="flex-1 py-2 px-3 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-2xs"
                  >
                    <FileText className="h-3.5 w-3.5 text-sky-600" />
                    <span>Xem lại kết quả Lần {previousAttempt.attempt || 1}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartNewAttempt(true)}
                    className="py-2 px-3 bg-white hover:bg-slate-50 border border-slate-300 text-slate-600 rounded-xl font-medium text-xs flex items-center justify-center gap-1 transition"
                  >
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <span>Đổi bạn khác làm bài</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 text-xs text-sky-900 flex items-start gap-2.5">
                <BookOpen className="h-4 w-4 text-sky-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Hướng dẫn phòng thi:</p>
                  <p className="mt-0.5 leading-relaxed">
                    Vui lòng điền đúng Họ tên và Lớp học để bắt đầu. Hệ thống sẽ tự động hoán vị ngẫu nhiên câu hỏi và đáp án cho em.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="name" className="block text-xs font-semibold text-slate-700 mb-1">
                Họ và tên học sinh <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="name"
                  type="text"
                  required
                  value={studentName}
                  onChange={e => setStudentName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn An"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label htmlFor="class" className="block text-xs font-semibold text-slate-700 mb-1">
                Lớp học <span className="text-red-500">*</span>
              </label>
              <input
                id="class"
                type="text"
                required
                value={studentClass}
                onChange={e => setStudentClass(e.target.value)}
                placeholder="Ví dụ: 10A1"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none focus:bg-white transition"
              />
            </div>

            <div>
              <label htmlFor="studentId" className="block text-xs font-semibold text-slate-700 mb-1">
                Mã số học sinh / SBD (tùy chọn)
              </label>
              <input
                id="studentId"
                type="text"
                value={studentIdCode}
                onChange={e => setStudentIdCode(e.target.value)}
                placeholder="Ví dụ: HS1004"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none focus:bg-white transition"
              />
            </div>

            <button
              type="submit"
              disabled={isCheckingAttempt}
              className="w-full mt-4 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-sky-600/30 hover:shadow-sky-600/50 transition-all flex items-center justify-center gap-2 text-sm"
            >
              {isCheckingAttempt ? (
                <span>Đang chuẩn bị đề thi...</span>
              ) : previousAttempt ? (
                <>
                  <Shuffle className="h-4 w-4" />
                  <span>Bắt đầu làm bài kiểm tra (Lần {nextAttNum})</span>
                </>
              ) : (
                <>
                  <span>Bắt đầu làm bài thi</span>
                  <Send className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 5. STEP 2: Active Exam Room (Student taking test on phone/desktop)
  const isUrgent = secondsRemaining <= 300; // less than 5 minutes

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 pb-28">
      {/* Sticky Countdown Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 font-bold flex items-center justify-center text-xs">
              {studentClass}
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-slate-800 truncate max-w-[140px] sm:max-w-xs">
                {studentName}
              </p>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <span>Đã làm: {totalAnsweredItems}/{totalItems} ({progressPercent}%)</span>
                <span>•</span>
                <span className="font-extrabold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                  Mã đề {variantCode || '101'}
                </span>
                {currentAttemptNumber > 1 && (
                  <span className="font-bold text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded border border-amber-300">
                    Lần {currentAttemptNumber}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Proctoring Status & Fullscreen toggle */}
          <div className="hidden sm:flex items-center gap-1.5">
            {screenExitCount === 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-2xs">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Khóa màn hình</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-red-50 text-red-700 border border-red-300 animate-pulse shadow-2xs">
                <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                <span>Rời màn hình: {screenExitCount}/{maxScreenExitsAllowed}</span>
              </span>
            )}
            {!isFullscreen && (
              <button
                type="button"
                onClick={enterFullscreen}
                className="text-[11px] font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2 py-1 rounded-xl flex items-center gap-1 transition shadow-2xs"
                title="Bật lại toàn màn hình"
              >
                <Maximize2 className="h-3 w-3" />
                <span>Toàn màn hình</span>
              </button>
            )}
          </div>

          {/* Countdown Clock */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-sm font-bold border ${
              isUrgent
                ? 'bg-red-50 text-red-600 border-red-300 animate-pulse'
                : 'bg-slate-50 text-slate-700 border-slate-300'
            }`}
          >
            <Clock className={`h-4 w-4 ${isUrgent ? 'text-red-500' : 'text-slate-500'}`} />
            <span>{formatTime(secondsRemaining)}</span>
          </div>

          <button
            onClick={() => setShowConfirmModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-sm transition flex items-center gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Nộp bài</span>
          </button>
        </div>

        {/* Linear Progress Bar */}
        <div className="w-full bg-slate-100 h-1">
          <div
            className="bg-sky-500 h-1 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Mobile alert banner if student exited screen */}
        {screenExitCount > 0 && (
          <div className="bg-red-600 text-white text-[11px] font-bold px-4 py-1.5 flex items-center justify-between shadow-xs">
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4" />
              <span>Đã vi phạm rời màn hình: {screenExitCount}/{maxScreenExitsAllowed} lần!</span>
            </span>
            {!isFullscreen && (
              <button
                type="button"
                onClick={enterFullscreen}
                className="underline text-[10px] bg-red-800 px-2.5 py-0.5 rounded font-bold"
              >
                Bật lại toàn màn hình
              </button>
            )}
          </div>
        )}
      </header>

      {/* Main Exam Content */}
      <main className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
        {/* Exam Title Card */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 text-center">
          <h2 className="text-lg md:text-xl font-bold uppercase text-slate-800">{exam.title}</h2>
          <div className="flex items-center justify-center gap-2 mt-2 flex-wrap">
            <span className="text-xs text-slate-500">Thời gian làm bài: {exam.duration} phút</span>
            <span className="text-slate-300">•</span>
            {currentAttemptNumber > 1 && (
              <>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                  Lần làm bài: {currentAttemptNumber}
                </span>
                <span className="text-slate-300">•</span>
              </>
            )}
            <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
              <Shuffle className="h-3 w-3" />
              Mã đề của bạn: {variantCode || '101'}
            </span>
          </div>
        </div>

        {/* Anti-cheat banner */}
        <div className="bg-gradient-to-r from-indigo-50 to-sky-50 border border-indigo-200 rounded-2xl p-3.5 text-xs text-indigo-950 flex items-start gap-2.5 shadow-2xs">
          <Shuffle className="h-4 w-4 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold text-indigo-900">🛡️ Đề thi xáo trộn ngẫu nhiên: </span>
            <span>
              Thứ tự các câu hỏi và các phương án A, B, C, D đã được xáo trộn ngẫu nhiên riêng cho bạn (Mã đề {variantCode || '101'}), không trùng lặp với các bạn khác trong lớp.
            </span>
          </div>
        </div>

        {/* Part I: Multiple Choice Questions */}
        {totalMC > 0 && (
          <section className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-5">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-sky-800 uppercase tracking-wide">
                I. PHẦN TRẮC NGHIỆM ({totalMC} câu)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Chọn một đáp án đúng nhất cho mỗi câu hỏi</p>
            </div>

            <div className="space-y-6">
              {exam.test.multipleChoiceQuestions.map((q, idx) => {
                const selectedChoice = answers.mc[idx];
                const stemImg = (q as any).imageUrl;
                const optImages = (q as any).optionImages;

                const prevQ = idx > 0 ? exam.test.multipleChoiceQuestions[idx - 1] : null;
                const isNewGroup = idx === 0 ||
                  Boolean(q.passageText && q.passageText !== prevQ?.passageText) ||
                  Boolean(q.groupId && q.groupId !== prevQ?.groupId);

                let groupLen = 1;
                const allMC = exam.test.multipleChoiceQuestions;
                while (
                  idx + groupLen < allMC.length &&
                  ((allMC[idx + groupLen].passageText && allMC[idx + groupLen].passageText === q.passageText) ||
                   (allMC[idx + groupLen].groupId && allMC[idx + groupLen].groupId === q.groupId))
                ) {
                  groupLen++;
                }
                const startQ = idx + 1;
                const endQ = idx + groupLen;

                let displayInstruction = q.passageInstruction || '';
                if (displayInstruction) {
                  displayInstruction = displayInstruction
                    .replace(/from\s+\d+\s+to\s+\d+/i, `from ${startQ} to ${endQ}`)
                    .replace(/questions?\s+\d+\s*(?:to|-)\s*\d+/i, `questions ${startQ} to ${endQ}`)
                    .replace(/từ\s+câu\s+\d+\s+đến\s+(?:câu\s+)?\d+/i, `từ câu ${startQ} đến câu ${endQ}`);
                }

                return (
                  <React.Fragment key={idx}>
                    {isNewGroup && (q.passageText || q.passageInstruction) && (
                      <div className="bg-gradient-to-br from-indigo-50/70 via-sky-50/40 to-white border-2 border-indigo-200 rounded-2xl p-5 shadow-xs my-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap pb-2.5 border-b border-indigo-100">
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 bg-indigo-600 text-white font-bold text-xs rounded-lg uppercase tracking-wider flex items-center gap-1.5 shadow-2xs">
                              <span>📌 CHÚ THÍCH: ĐOẠN VĂN ĐỀ BÀI</span>
                            </span>
                            <span className="px-3 py-1 bg-indigo-100 text-indigo-900 border border-indigo-200 font-extrabold text-xs rounded-lg">
                              Dùng cho Câu {startQ} đến Câu {endQ}
                            </span>
                          </div>

                          {q.groupType === 'cloze' && (
                            <span className="px-2.5 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold uppercase tracking-wider">
                              Bài điền từ (Cloze Test)
                            </span>
                          )}
                          {q.groupType === 'reading' && (
                            <span className="px-2.5 py-1 bg-blue-100 text-blue-900 border border-blue-300 rounded-lg text-xs font-bold uppercase tracking-wider">
                              Bài đọc hiểu (Reading Comprehension)
                            </span>
                          )}
                          {q.groupType === 'flyer' && (
                            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg text-xs font-bold uppercase tracking-wider">
                              Tờ rơi / Thông báo (Flyer / Leaflet)
                            </span>
                          )}
                        </div>

                        {displayInstruction && (
                          <p className="text-xs sm:text-sm font-bold text-slate-800 italic">
                            {displayInstruction}
                          </p>
                        )}

                        {q.passageTitle && (
                          <h4 className="text-center font-black text-sm uppercase tracking-wide text-slate-900 border-b border-slate-200 pb-1.5">
                            {q.passageTitle}
                          </h4>
                        )}

                        {q.passageText && (
                          <div className="text-xs sm:text-sm text-slate-800 leading-relaxed font-serif whitespace-pre-line bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                            {q.passageText}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                      <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                        <span className="text-sky-700 font-bold">Câu {idx + 1}:</span> <MathText text={q.question} />
                      </p>

                    {/* Stem Image if present */}
                    {stemImg && (
                      <div className="my-2">
                        <QuestionImageViewer src={stemImg} caption={(q as any).imageCaption} type="question" />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {['A', 'B', 'C', 'D'].map(optKey => {
                        const optVal = (q.options as any)[optKey];
                        const optImg = optImages?.[optKey];
                        const isSelected = selectedChoice === optKey;

                        return (
                          <div
                            key={optKey}
                            onClick={() => handleSelectMC(idx, optKey)}
                            className={`p-3 rounded-xl border text-left text-xs sm:text-sm font-medium flex flex-col justify-between transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-sky-500 text-white border-sky-600 shadow-sm'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50/50'
                            }`}
                          >
                            <div className="flex items-center gap-3 w-full">
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                                  isSelected ? 'bg-white text-sky-700' : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {optKey}
                              </span>
                              <span className="flex-1"><MathText text={cleanOptionText(optVal) || (optImg ? '' : '(Trống)')} isOption /></span>
                            </div>

                            {/* Option image if present */}
                            {optImg && (
                              <div className="mt-2 pl-9" onClick={e => e.stopPropagation()}>
                                <QuestionImageViewer
                                  src={optImg}
                                  type="option"
                                  optionLetter={optKey}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </section>
        )}

        {/* Part II: True/False Questions */}
        {(exam.test.trueFalseQuestions || []).length > 0 && (
          <section className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-5">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-emerald-800 uppercase tracking-wide">
                II. PHẦN ĐÚNG - SAI ({exam.test.trueFalseQuestions.length} câu)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Dựa vào tình huống, chọn Đúng hoặc Sai cho mỗi nhận định</p>
            </div>

            <div className="space-y-6">
              {exam.test.trueFalseQuestions.map((tf, qIdx) => {
                const questionNumber = qIdx + 1 + totalMC;
                const tfImg = (tf as any).imageUrl;

                return (
                  <div key={qIdx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="p-3.5 bg-white rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed">
                      <div>
                        <span className="text-emerald-700 font-bold mr-1.5">Câu {questionNumber}.</span>
                        <MathText text={tf.scenario} />
                      </div>
                      {tfImg && (
                        <div className="mt-2.5">
                          <QuestionImageViewer src={tfImg} caption={(tf as any).imageCaption} type="question" />
                        </div>
                      )}
                    </div>

                    <div className="space-y-2.5 pt-1">
                      {tf.statements.map((st, sIdx) => {
                        const letter = String.fromCharCode(97 + sIdx);
                        const currentChoice = answers.tf[qIdx]?.[sIdx];

                        return (
                          <div
                            key={sIdx}
                            className="p-3 bg-white rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                          >
                            <div className="text-xs sm:text-sm text-slate-800">
                              <span className="font-bold text-emerald-700 mr-2">{letter})</span>
                              <span><MathText text={st.statement} /></span>
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
                              <button
                                type="button"
                                onClick={() => handleSelectTF(qIdx, sIdx, true)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                                  currentChoice === true
                                    ? 'bg-emerald-600 text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                Đúng
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSelectTF(qIdx, sIdx, false)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                                  currentChoice === false
                                    ? 'bg-red-600 text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                Sai
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Part III: Essay Questions */}
        {(exam.test.essayQuestions || []).length > 0 && (
          <section className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-5">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-purple-800 uppercase tracking-wide">
                III. PHẦN TỰ LUẬN ({exam.test.essayQuestions.length} câu)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Nhập câu trả lời chi tiết vào ô bên dưới mỗi câu hỏi</p>
            </div>

            <div className="space-y-6">
              {exam.test.essayQuestions.map((eq, eIdx) => {
                const questionNumber = eIdx + 1 + totalMC + (exam.test.trueFalseQuestions || []).length;
                const studentText = answers.essay[eIdx] || '';
                const eqImg = (eq as any).imageUrl;

                return (
                  <div key={eIdx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                      <span className="text-purple-700 font-bold">Câu {questionNumber}:</span> <MathText text={eq.question} />
                    </p>

                    {eqImg && (
                      <div className="my-2">
                        <QuestionImageViewer src={eqImg} caption={(eq as any).imageCaption} type="question" />
                      </div>
                    )}

                    <div>
                      <textarea
                        rows={5}
                        value={studentText}
                        onChange={e => handleEssayChange(eIdx, e.target.value)}
                        placeholder="Nhập câu trả lời của bạn vào đây..."
                        className="w-full p-3.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-purple-500 focus:outline-none transition leading-relaxed"
                      />
                      <div className="text-right text-[10px] text-slate-400 mt-1">
                        {studentText.length} ký tự
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Submit Card at the bottom */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 text-center space-y-3">
          <p className="text-xs text-slate-600">
            Bạn đã hoàn thành <strong>{totalAnsweredItems}</strong> / {totalItems} phần ({progressPercent}%)
          </p>
          <button
            onClick={() => setShowConfirmModal(true)}
            className="w-full sm:w-auto px-10 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/25 transition-all text-sm flex items-center justify-center gap-2 mx-auto"
          >
            <Send className="h-4 w-4" />
            <span>Nộp bài kiểm tra ngay</span>
          </button>
        </div>
      </main>

      {/* Confirmation Modal before Submit */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <Send className="h-6 w-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-800">Xác nhận nộp bài?</h4>
            
            {totalAnsweredItems < totalItems ? (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800 text-left">
                <p className="font-bold flex items-center gap-1">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  Bạn vẫn còn câu hỏi chưa làm!
                </p>
                <p className="mt-1">
                  Đã làm: <strong>{totalAnsweredItems}</strong> / {totalItems} mục. Bạn vẫn muốn nộp bài chứ?
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                Bạn đã trả lời đầy đủ các câu hỏi. Sau khi nộp, hệ thống sẽ chấm điểm và hiển thị kết quả ngay!
              </p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                onClick={performSubmit}
                disabled={isSubmitting}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition disabled:bg-slate-400 flex items-center justify-center gap-1.5"
              >
                {isSubmitting ? 'Đang nộp...' : 'Đồng ý nộp'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submitting Loading Overlay */}
      {isSubmitting && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center shadow-2xl border border-slate-200 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto shadow-xs">
              <Clock className="h-8 w-8 animate-spin" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Đang lưu và nộp bài thi...</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Hệ thống đang ghi nhận đầy đủ các câu bạn đã chọn và tính điểm. Vui lòng đợi trong giây lát!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Lockdown Warning Modal / Fullscreen blocker */}
      {showLockdownWarning && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border-4 border-red-500 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto animate-bounce">
              <ShieldAlert className="h-9 w-9" />
            </div>

            <div className="space-y-1">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-red-100 text-red-700 border border-red-300">
                Cảnh báo vi phạm quy chế thi
              </span>
              <h3 className="text-xl font-black text-slate-900">
                BẠN VỪA RỜI KHỎI MÀN HÌNH BÀI THI!
              </h3>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-900 text-left space-y-2">
              <p className="font-bold flex items-center gap-1.5 text-red-800">
                <AlertTriangle className="h-4 w-4 flex-shrink-0 text-red-600" />
                Lý do phát hiện: {lastViolationReason || 'Thoát toàn màn hình hoặc chuyển tab'}
              </p>
              <p className="text-slate-700 leading-relaxed">
                Hệ thống đã ghi lại thời điểm và hành vi này để gửi cho giáo viên. Trong khi thi trực tuyến, em không được phép chuyển tab, mở ứng dụng khác hay thoát chế độ toàn màn hình.
              </p>
              <div className="pt-2 border-t border-red-200 flex items-center justify-between font-bold">
                <span>Số lần vi phạm đã ghi nhận:</span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs ${
                  screenExitCount >= maxScreenExitsAllowed
                    ? 'bg-red-600 text-white'
                    : 'bg-amber-200 text-amber-900'
                }`}>
                  {screenExitCount} / {maxScreenExitsAllowed} lần
                </span>
              </div>
            </div>

            {screenExitCount >= maxScreenExitsAllowed ? (
              <div className="p-3 bg-red-600 text-white rounded-xl text-xs font-bold">
                ⛔ Bạn đã vi phạm quá {maxScreenExitsAllowed} lần cho phép. Bài thi đang được tự động nộp ngay bây giờ!
              </div>
            ) : (
              <div className="space-y-2 pt-2">
                <p className="text-xs text-slate-500">
                  Vui lòng nhấn nút bên dưới để quay lại chế độ toàn màn hình và tiếp tục làm bài ngay.
                </p>
                <button
                  type="button"
                  onClick={enterFullscreen}
                  className="w-full py-4 px-6 bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-extrabold rounded-2xl shadow-xl shadow-red-600/30 transition-all flex items-center justify-center gap-2 text-sm"
                >
                  <Maximize2 className="h-5 w-5" />
                  <span>Quay lại làm bài toàn màn hình ngay</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentExamRoom;
