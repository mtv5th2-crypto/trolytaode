
import React, { useState, useCallback, useEffect, useRef } from 'react';
import FileSaver from 'file-saver';
import { Test, TestGenerationOptions, ContentBlock, PublishedExam, User } from './types';
import { generateTest, generateTnThptExam, TnThptGenerationOptions } from './services/geminiService';
import { generateDocx } from './utils/docxGenerator';
import { examApi } from './services/examApi';
import { authService } from './services/authService';
import { subscribeLiveEvents, getLiveEventsConnected } from './services/liveEvents';
import { idbSaveActiveDraft, idbLoadActiveDraft } from './services/examStorageDb';
import Header, { CreationMode } from './components/Header';
import TestGeneratorForm from './components/TestGeneratorForm';
import { ManualExamUpload } from './components/ManualExamUpload';
import TnThptStudio from './components/TnThptStudio';
import GeneratedTest from './components/GeneratedTest';
import Loader from './components/Loader';
import ShareExamModal from './components/ShareExamModal';
import StudentExamRoom from './components/StudentExamRoom';
import AdminDashboard from './components/AdminDashboard';
import ExamShuffleManager from './components/ExamShuffleManager';
import { UserManagementModal } from './components/UserManagementModal';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { LoginScreen } from './components/LoginScreen';
import { LessonPlanStudio } from './components/LessonPlanStudio';
import { EducationalPlanStudio } from './components/EducationalPlanStudio';
import { TestPlanStudio } from './components/TestPlanStudio';
import { StemLessonStudio } from './components/StemLessonStudio';
import { BilingualStudio } from './components/BilingualStudio';
import { StudentPracticeStudio } from './components/StudentPracticeStudio';
import { Smartphone, Share2, FileText, Printer, PlusCircle, ArrowRight, Sparkles, UploadCloud, Shuffle, Save, CheckCircle2, BarChart3, GraduationCap, BookOpen, CalendarRange, ClipboardCheck, FolderKanban, FlaskConical, Languages, X } from 'lucide-react';

function getInitialStudentUrlState(): { isStudentUrl: boolean; examId: string | null } {
  if (typeof window === 'undefined') {
    return { isStudentUrl: false, examId: null };
  }
  try {
    const searchParams = new URLSearchParams(window.location.search);
    let idFromUrl =
      searchParams.get('id') ||
      searchParams.get('exam') ||
      searchParams.get('testId') ||
      searchParams.get('code') ||
      searchParams.get('pin') ||
      searchParams.get('examId');
    let modeFromUrl = searchParams.get('mode');

    if ((!idFromUrl || !modeFromUrl) && window.location.hash) {
      const hash = window.location.hash;
      const qIdx = hash.indexOf('?');
      if (qIdx !== -1) {
        const hashParams = new URLSearchParams(hash.substring(qIdx + 1));
        if (!idFromUrl) {
          idFromUrl =
            hashParams.get('id') ||
            hashParams.get('exam') ||
            hashParams.get('testId') ||
            hashParams.get('code') ||
            hashParams.get('pin') ||
            hashParams.get('examId');
        }
        if (!modeFromUrl) {
          modeFromUrl = hashParams.get('mode');
        }
      }
      if (!idFromUrl) {
        const match = hash.match(/(?:id|exam|code)[=\/:]([A-Za-z0-9_-]+)/i);
        if (match && match[1]) {
          idFromUrl = match[1];
        }
      }
    }

    const isStudentUrl = Boolean(
      idFromUrl || modeFromUrl === 'exam' || window.location.hash.includes('mode=exam')
    );
    return {
      isStudentUrl,
      examId: idFromUrl ? idFromUrl.trim().toUpperCase() : null,
    };
  } catch (_) {
    return { isStudentUrl: false, examId: null };
  }
}

const App: React.FC = () => {
  const initialStudentUrl = getInitialStudentUrlState();
  const [test, setTest] = useState<Test | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>([]);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [creationMode, setCreationMode] = useState<CreationMode>('ai');
  const [lastPlanningMode, setLastPlanningMode] = useState<'lesson_plan' | 'educational_plan' | 'test_plan'>('lesson_plan');

  const isPlanningMode =
    creationMode === 'lesson_plan' ||
    creationMode === 'educational_plan' ||
    creationMode === 'test_plan';

  const handleSelectCreationMode = useCallback((mode: CreationMode) => {
    setCreationMode(mode);
    if (mode === 'lesson_plan' || mode === 'educational_plan' || mode === 'test_plan') {
      setLastPlanningMode(mode);
    }
  }, []);

  // Online Exam & Dashboard states
  const [currentView, setCurrentView] = useState<'generator' | 'admin' | 'student'>(
    initialStudentUrl.isStudentUrl ? 'student' : 'generator'
  );
  const [studentExamId, setStudentExamId] = useState<string | null>(initialStudentUrl.examId);
  const [adminExamId, setAdminExamId] = useState<string | null>(null);
  const [adminInitialTab, setAdminInitialTab] = useState<'all_submissions' | 'by_exam' | 'classrooms' | 'export_gradebook'>('by_exam');
  const [publishedExamForShare, setPublishedExamForShare] = useState<PublishedExam | null>(null);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [totalSubmissionsCount, setTotalSubmissionsCount] = useState<number>(0);

  // Auto-save & active draft states
  const [savedExamId, setSavedExamId] = useState<string | null>(null);
  const savedExamIdRef = useRef<string | null>(null);
  savedExamIdRef.current = savedExamId;
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const autoUpdateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Authentication & User Management states
  const [currentUser, setCurrentUser] = useState<User | null>(() => authService.getCurrentUser());
  const [showUserModal, setShowUserModal] = useState<boolean>(false);
  const [userModalTab, setUserModalTab] = useState<'create_teacher' | 'teachers_list' | 'profile' | 'login'>('create_teacher');
  const [showChangePasswordModal, setShowChangePasswordModal] = useState<boolean>(false);

  const handleOpenUserManagement = (tab?: 'create_teacher' | 'teachers_list' | 'profile' | 'login') => {
    setUserModalTab(tab || 'create_teacher');
    setShowUserModal(true);
  };

  const currentViewRef = useRef(currentView);
  currentViewRef.current = currentView;
  const lastWakeSyncRef = useRef<number>(0);

  useEffect(() => {
    const unsub = authService.subscribe((u) => {
      setCurrentUser(u);
      if (authService.isStudent(u) && currentViewRef.current !== 'student') {
        setCurrentView('generator');
      }
    });
    return () => unsub();
  }, []);

  // Hydrate persistent state on startup, verify active session, and restore active working draft across PC & Mobile
  useEffect(() => {
    if (currentView === 'student' || !currentUser || authService.isStudent(currentUser)) {
      return;
    }
    let cancelled = false;
    authService.verifySession().catch(() => {});

    const hydrateWorkingExam = async () => {
      if (!currentUser) return;
      try {
        const draft = await idbLoadActiveDraft();
        if (!cancelled && draft && draft.test && (!draft.userId || draft.userId === currentUser.id)) {
          setTest((curr) => curr || draft.test);
          if (draft.savedExamId && !savedExamIdRef.current) {
            setSavedExamId(draft.savedExamId);
            savedExamIdRef.current = draft.savedExamId;
            setAutoSaveStatus('saved');
          }
          // Also sync exams list in background
          examApi.getPublishedExams(false, currentUser).catch(() => {});
          return;
        }
      } catch (_) {}

      // If opening on mobile phone where local IndexedDB has no draft yet, pull latest active exam from server
      try {
        const serverExams = await examApi.getPublishedExams(false, currentUser);
        if (!cancelled && Array.isArray(serverExams) && serverExams.length > 0) {
          const latestExam = serverExams[0];
          if (latestExam && latestExam.test) {
            setTest((curr) => {
              if (!curr) {
                setSavedExamId(latestExam.id);
                savedExamIdRef.current = latestExam.id;
                setAutoSaveStatus('saved');
                idbSaveActiveDraft({
                  test: latestExam.test,
                  savedExamId: latestExam.id,
                  userId: currentUser.id,
                  updatedAt: new Date().toISOString(),
                }).catch(() => {});
                return latestExam.test;
              }
              return curr;
            });
          }
        }
      } catch (_) {}
    };

    hydrateWorkingExam();
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, currentView]);

  // Cleanup auto-update debounce timer on unmount
  useEffect(() => {
    return () => {
      if (autoUpdateTimerRef.current) {
        clearTimeout(autoUpdateTimerRef.current);
      }
    };
  }, []);

  // Listen to live events, throttled wake/online events, and gentle fallback poll for cross-device sync (PC <-> Mobile)
  useEffect(() => {
    if (currentView === 'student' || !currentUser || authService.isStudent(currentUser)) {
      return;
    }

    const syncCrossDeviceData = () => {
      examApi.getAllSubmissions(false, currentUser).then(subs => {
        setTotalSubmissionsCount(subs.length);
      }).catch(() => {});
      examApi.getPublishedExams(false, currentUser).then((serverExams) => {
        if (!Array.isArray(serverExams) || serverExams.length === 0) return;
        const currentActiveId = savedExamIdRef.current;
        if (currentActiveId) {
          const matched = serverExams.find(
            (e) => (e.id || '').trim().toUpperCase() === currentActiveId.trim().toUpperCase()
          );
          if (matched && matched.test) {
            setTest((curr) => curr || matched.test);
          }
        }
      }).catch(() => {});
    };

    // Only fetch submission count once on mount (hydrateWorkingExam already fetches published exams)
    examApi.getAllSubmissions(false, currentUser).then(subs => {
      setTotalSubmissionsCount(subs.length);
    }).catch(() => {});

    // 1. Pooled Server-Sent Events (SSE) for instant cross-device updates (PC <-> Mobile)
    const unsubLive = subscribeLiveEvents((parsed) => {
      try {
        if (parsed.type === 'user:password_changed') {
          authService.handleRemotePasswordChanged(
            parsed.data?.userId,
            parsed.data?.passwordLastChanged
          );
        } else if (parsed.type === 'submission:created' || parsed.type === 'submission_created') {
          setTotalSubmissionsCount(prev => prev + 1);
        } else if (
          parsed.type === 'exam:created' ||
          parsed.type === 'exam:updated' ||
          parsed.type === 'exam:deleted' ||
          parsed.type === 'exam:status_changed'
        ) {
          examApi.getPublishedExams(false, currentUser).then((list) => {
            if (parsed.type === 'exam:created' && parsed.data?.test) {
              setTest((curr) => {
                if (!curr) {
                  setSavedExamId(parsed.data.id);
                  savedExamIdRef.current = parsed.data.id;
                  setAutoSaveStatus('saved');
                  return parsed.data.test;
                }
                return curr;
              });
            } else if (
              parsed.type === 'exam:updated' &&
              parsed.data?.id &&
              parsed.data?.test &&
              savedExamIdRef.current &&
              parsed.data.id.toUpperCase() === savedExamIdRef.current.toUpperCase()
            ) {
              setTest(parsed.data.test);
            } else if (Array.isArray(list) && list.length > 0 && !savedExamIdRef.current) {
              setTest((curr) => {
                if (!curr && list[0]?.test) {
                  setSavedExamId(list[0].id);
                  savedExamIdRef.current = list[0].id;
                  setAutoSaveStatus('saved');
                  return list[0].test;
                }
                return curr;
              });
            }
          }).catch(() => {});
        }
      } catch (_) {}
    });

    // 2. BroadcastChannel for instant same-browser cross-tab sync
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('exam_live_channel');
      bc.onmessage = (event) => {
        if (event.data?.type === 'submission_created' || event.data?.type === 'submission:created') {
          setTotalSubmissionsCount(prev => prev + 1);
        }
      };
    } catch (_) {}

    // 3. Throttled mobile wake / online listeners (min 25s cooldown to avoid tab-switch bursts)
    const handleVisibilityOrWake = () => {
      if (document.visibilityState !== 'visible') return;
      if (currentViewRef.current === 'admin') return;
      const now = Date.now();
      if (now - lastWakeSyncRef.current < 25000) return;
      lastWakeSyncRef.current = now;
      if (authService.getCurrentUser()) {
        authService.verifySession().catch(() => {});
      }
      syncCrossDeviceData();
    };
    document.addEventListener('visibilitychange', handleVisibilityOrWake);
    window.addEventListener('online', handleVisibilityOrWake);

    // 4. Gentle fallback poll (60s, skipped when AdminDashboard is active or SSE is connected)
    const interval = setInterval(() => {
      if (
        document.visibilityState === 'visible' &&
        currentViewRef.current !== 'admin' &&
        !getLiveEventsConnected()
      ) {
        syncCrossDeviceData();
      }
    }, 60000);

    return () => {
      clearInterval(interval);
      unsubLive();
      if (bc) bc.close();
      document.removeEventListener('visibilitychange', handleVisibilityOrWake);
      window.removeEventListener('online', handleVisibilityOrWake);
    };
  }, [currentUser?.id, currentView]);

  // Check URL parameters for direct student exam link (?mode=exam&id=... or ?id=... or ?exam=...)
  useEffect(() => {
    const parseUrlAndSetStudentExam = () => {
      // 1. Check window.location.search
      const searchParams = new URLSearchParams(window.location.search);
      let idFromUrl = 
        searchParams.get('id') || 
        searchParams.get('exam') || 
        searchParams.get('testId') || 
        searchParams.get('code') || 
        searchParams.get('pin') ||
        searchParams.get('examId');
      let modeFromUrl = searchParams.get('mode');

      // 2. Also check window.location.hash in case mobile QR scanner wrapped params in hash
      if ((!idFromUrl || !modeFromUrl) && window.location.hash) {
        try {
          const hash = window.location.hash;
          const qIdx = hash.indexOf('?');
          if (qIdx !== -1) {
            const hashParams = new URLSearchParams(hash.substring(qIdx + 1));
            if (!idFromUrl) {
              idFromUrl = 
                hashParams.get('id') || 
                hashParams.get('exam') || 
                hashParams.get('testId') || 
                hashParams.get('code') || 
                hashParams.get('pin') ||
                hashParams.get('examId');
            }
            if (!modeFromUrl) {
              modeFromUrl = hashParams.get('mode');
            }
          }
          // Direct regex pattern matching on hash (e.g. #id=ACCTM5 or #exam=ACCTM5)
          if (!idFromUrl) {
            const match = hash.match(/(?:id|exam|code)[=\/:]([A-Za-z0-9_-]+)/i);
            if (match && match[1]) {
              idFromUrl = match[1];
            }
          }
        } catch (e) {
          console.warn('Error reading hash params:', e);
        }
      }

      // 3. Enter student mode only when an exam is directly linked (?id=... or ?mode=exam)
      if (idFromUrl || modeFromUrl === 'exam' || window.location.hash.includes('mode=exam')) {
        if (idFromUrl) {
          setStudentExamId(idFromUrl.trim().toUpperCase());
        }
        setCurrentView('student');
      }
    };

    parseUrlAndSetStudentExam();

    window.addEventListener('popstate', parseUrlAndSetStudentExam);
    window.addEventListener('hashchange', parseUrlAndSetStudentExam);
    return () => {
      window.removeEventListener('popstate', parseUrlAndSetStudentExam);
      window.removeEventListener('hashchange', parseUrlAndSetStudentExam);
    };
  }, []);

  // Auto-save newly created exam immediately so teacher never loses created exams
  const autoSaveNewTest = useCallback(async (newTest: Test) => {
    const activeUser = currentUser || authService.getCurrentUser();
    setSavedExamId(null);
    savedExamIdRef.current = null;
    setAutoSaveStatus('saving');

    idbSaveActiveDraft({
      test: newTest,
      savedExamId: null,
      userId: activeUser?.id,
      updatedAt: new Date().toISOString(),
    }).catch(() => {});

    try {
      const saved = await examApi.publishExam(newTest, true, true, true, true, 3, activeUser);
      setSavedExamId(saved.id);
      savedExamIdRef.current = saved.id;
      setAutoSaveStatus('saved');
      idbSaveActiveDraft({
        test: newTest,
        savedExamId: saved.id,
        userId: activeUser?.id,
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    } catch (err) {
      console.warn('Auto-save new exam failed:', err);
      setAutoSaveStatus('error');
    }
  }, [currentUser]);

  // Persist edits made to the currently opened test (debounced server update + immediate IndexedDB draft)
  const handleUpdateTest = useCallback((updatedTest: Test) => {
    setTest(updatedTest);
    const activeUser = currentUser || authService.getCurrentUser();
    const currentId = savedExamIdRef.current;

    idbSaveActiveDraft({
      test: updatedTest,
      savedExamId: currentId,
      userId: activeUser?.id,
      updatedAt: new Date().toISOString(),
    }).catch(() => {});

    if (currentId) {
      if (autoUpdateTimerRef.current) {
        clearTimeout(autoUpdateTimerRef.current);
      }
      setAutoSaveStatus('saving');
      autoUpdateTimerRef.current = setTimeout(async () => {
        try {
          await examApi.updateExam(currentId, updatedTest, activeUser);
          setAutoSaveStatus('saved');
        } catch (err) {
          console.warn('Auto-update exam failed:', err);
          setAutoSaveStatus('error');
        }
      }, 800);
    }
  }, [currentUser]);

  const handleGenerateTest = useCallback(async (options: TestGenerationOptions) => {
    if (options.contentBlocks.length === 0) {
      setError('Vui lòng thêm ít nhất một nội dung vào đề trước khi tạo.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setTest(null);
    setSavedExamId(null);
    savedExamIdRef.current = null;
    setAutoSaveStatus('idle');
    try {
      const generatedTest = await generateTest(options);
      if (options.title && options.title.trim()) {
        generatedTest.title = options.title.trim();
      }
      setTest(generatedTest);
      autoSaveNewTest(generatedTest);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Đã có lỗi xảy ra khi tạo đề. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  }, [autoSaveNewTest]);

  const handleGenerateTnThpt = useCallback(async (options: TnThptGenerationOptions) => {
    setIsLoading(true);
    setError(null);
    setTest(null);
    setSavedExamId(null);
    savedExamIdRef.current = null;
    setAutoSaveStatus('idle');
    try {
      const generatedTest = await generateTnThptExam(options);
      if (options.title && options.title.trim()) {
        generatedTest.title = options.title.trim();
      }
      setTest(generatedTest);
      autoSaveNewTest(generatedTest);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Đã có lỗi xảy ra khi tạo đề TN THPT. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  }, [autoSaveNewTest]);
  
  const handleAddContentBlock = useCallback((block: Omit<ContentBlock, 'id'>) => {
    const newBlock: ContentBlock = { ...block, id: Date.now().toString() };
    setContentBlocks(prev => [...prev, newBlock]);
  }, []);

  const handleRemoveContentBlock = useCallback((id: string) => {
    setContentBlocks(prev => prev.filter(b => b.id !== id));
  }, []);

  const handleCreateNew = () => {
    if (autoUpdateTimerRef.current) {
      clearTimeout(autoUpdateTimerRef.current);
    }
    setTest(null);
    setError(null);
    setContentBlocks([]);
    setSavedExamId(null);
    savedExamIdRef.current = null;
    setAutoSaveStatus('idle');
    idbSaveActiveDraft(null).catch(() => {});
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportWord = async () => {
    if (!test) return;
    setIsExporting(true);
    try {
      const blob = await generateDocx(test);
      FileSaver.saveAs(blob, `${test.title.replace(/\s+/g, '_')}.docx`);
    } catch (e) {
      console.error('Error exporting docx', e);
      alert('Có lỗi xảy ra khi xuất file Word.');
    } finally {
      setIsExporting(false);
    }
  };

  // Save exam states
  const [isSavingExam, setIsSavingExam] = useState<boolean>(false);
  const [saveSuccessNotification, setSaveSuccessNotification] = useState<{ id: string; title: string } | null>(null);

  // Save exam to teacher's repository in database (updates existing auto-saved exam or creates new)
  const handleSaveExam = async (
    testToSave?: Test,
    options?: { silent?: boolean; forceNew?: boolean }
  ): Promise<PublishedExam | null> => {
    const targetTest = testToSave || test;
    if (!targetTest) return null;
    const activeUser = currentUser || authService.getCurrentUser();
    const isCurrentActiveTest = !testToSave || testToSave === test;

    setIsSavingExam(true);
    try {
      let saved: PublishedExam;
      if (!options?.forceNew && isCurrentActiveTest && savedExamIdRef.current) {
        saved = await examApi.updateExam(savedExamIdRef.current, targetTest, activeUser);
      } else {
        saved = await examApi.publishExam(targetTest, true, true, true, true, 3, activeUser);
        if (isCurrentActiveTest && !options?.forceNew) {
          setSavedExamId(saved.id);
          savedExamIdRef.current = saved.id;
        }
      }

      if (isCurrentActiveTest) {
        setAutoSaveStatus('saved');
        idbSaveActiveDraft({
          test: targetTest,
          savedExamId: saved.id,
          userId: activeUser?.id,
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }

      if (!options?.silent) {
        setSaveSuccessNotification({ id: saved.id, title: saved.title });
      }
      examApi.getAllSubmissions(false, activeUser).then(subs => {
        setTotalSubmissionsCount(subs.length);
      }).catch(() => {});
      return saved;
    } catch (err: any) {
      if (!options?.silent) {
        alert('Lỗi khi lưu đề thi: ' + (err.message || 'Vui lòng thử lại.'));
      }
      throw err;
    } finally {
      setIsSavingExam(false);
    }
  };

  // Publish exam for online testing (reuses already saved exam ID if active test to prevent duplicates)
  const handlePublishForOnlineTest = async (testToPublish?: Test) => {
    const targetTest = testToPublish || test;
    if (!targetTest) return;
    const activeUser = currentUser || authService.getCurrentUser();
    const isCurrentActiveTest = !testToPublish || testToPublish === test;

    setIsPublishing(true);
    try {
      let published: PublishedExam;
      if (isCurrentActiveTest && savedExamIdRef.current) {
        published = await examApi.updateExam(savedExamIdRef.current, targetTest, activeUser);
      } else {
        published = await examApi.publishExam(targetTest, true, true, true, true, 3, activeUser);
        if (isCurrentActiveTest) {
          setSavedExamId(published.id);
          savedExamIdRef.current = published.id;
        }
      }
      if (isCurrentActiveTest) {
        setAutoSaveStatus('saved');
      }
      setPublishedExamForShare(published);
    } catch (err: any) {
      alert('Lỗi khi tạo phòng thi: ' + (err.message || 'Vui lòng thử lại.'));
    } finally {
      setIsPublishing(false);
    }
  };

  // Handle entering exam code as a student
  const handleEnterExamCode = (code: string) => {
    setStudentExamId(code);
    setCurrentView('student');
  };

  // Switch to student view directly
  const handleOpenExamForStudent = (examId: string) => {
    setStudentExamId(examId);
    setCurrentView('student');
  };

  // Return to generator/admin from student view
  const handleExitStudentView = () => {
    // Clean URL query params if present without reloading
    if (window.history.pushState) {
      const cleanUrl = window.location.protocol + '//' + window.location.host + window.location.pathname;
      window.history.pushState({ path: cleanUrl }, '', cleanUrl);
    }
    setStudentExamId(null);
    if (currentUser?.role === 'admin') {
      setCurrentView('admin');
    } else {
      setCurrentView('generator');
    }
  };

  // Quick logout handler
  const handleLogout = () => {
    if (autoUpdateTimerRef.current) {
      clearTimeout(autoUpdateTimerRef.current);
    }
    authService.logout();
    setCurrentUser(null);
    setAdminExamId(null);
    setTest(null);
    setSavedExamId(null);
    savedExamIdRef.current = null;
    setAutoSaveStatus('idle');
    idbSaveActiveDraft(null).catch(() => {});
    setCurrentView('generator');
  };

  // Login success handler: routes to appropriate screen based on user role
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    if (user.role === 'admin') {
      // Quản trị viên: chuyển thẳng vào Bảng Quản Trị
      setCurrentView('admin');
    } else if (authService.isStudent(user)) {
      // Học sinh: chỉ hiển thị thẻ "Soạn đề" với khung tạo câu hỏi ôn luyện
      setCreationMode('student_practice');
      setCurrentView('generator');
    } else {
      // Giáo viên: chuyển thẳng vào Giao diện Soạn đề
      setCreationMode('ai');
      setCurrentView('generator');
    }
  };

  // Student enters exam room directly from login screen
  const handleEnterStudentExamFromLogin = (examId: string) => {
    setStudentExamId(examId);
    setCurrentView('student');
  };

  // 1. If in Student mode, render StudentExamRoom
  if (currentView === 'student') {
    return (
      <StudentExamRoom
        key={studentExamId || 'latest_exam'}
        examId={studentExamId || ''}
        onSelectExamId={id => setStudentExamId(id)}
        onExit={handleExitStudentView}
      />
    );
  }

  // 2. If not logged in, show LoginScreen first!
  if (!currentUser) {
    return (
      <LoginScreen
        onLoginSuccess={handleLoginSuccess}
        onEnterStudentExam={handleEnterStudentExamFromLogin}
      />
    );
  }

  const isStudentAccount = authService.isStudent(currentUser);

  // 3. If in Admin/Dashboard mode (and not a student account), render AdminDashboard
  if (currentView === 'admin' && !isStudentAccount) {
    return (
      <>
        <AdminDashboard
          initialExamId={adminExamId}
          initialTab={adminInitialTab}
          onBackToGenerator={() => {
            setAdminExamId(null);
            setCurrentView('generator');
          }}
          onOpenExamForStudent={handleOpenExamForStudent}
          currentUser={currentUser}
          onOpenUserManagement={handleOpenUserManagement}
          onOpenChangePassword={() => setShowChangePasswordModal(true)}
          onLogout={handleLogout}
        />
        <UserManagementModal
          isOpen={showUserModal}
          onClose={() => setShowUserModal(false)}
          currentUser={currentUser}
          onUserChanged={setCurrentUser}
          initialTab={userModalTab}
        />
        <ChangePasswordModal
          isOpen={showChangePasswordModal}
          onClose={() => setShowChangePasswordModal(false)}
          currentUser={currentUser}
          onPasswordChanged={(u) => {
            setCurrentUser(u);
          }}
        />
      </>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen text-slate-800">
      <Header
        currentView={currentView}
        onSelectView={view => {
          setAdminExamId(null);
          setCurrentView(view);
        }}
        onEnterExamCode={handleEnterExamCode}
        totalSubmissions={totalSubmissionsCount}
        creationMode={creationMode}
        onSelectCreationMode={handleSelectCreationMode}
        lastPlanningMode={lastPlanningMode}
        currentUser={currentUser}
        onOpenUserManagement={handleOpenUserManagement}
        onOpenChangePassword={() => setShowChangePasswordModal(true)}
        onLogout={handleLogout}
      />

      <main className="container mx-auto p-4 md:p-8">
        {/* If logged in as a Student account, strictly show only StudentPracticeStudio under "Soạn đề" without any other tabs */}
        {isStudentAccount ? (
          <StudentPracticeStudio currentUser={currentUser} />
        ) : creationMode === 'shuffle' || isPlanningMode || creationMode === 'stem' || creationMode === 'bilingual' || (creationMode === 'ai' && !test && !isLoading) ? (
          <div className="space-y-6">
            {/* Unified Top Switcher Tabs for Quick Navigation */}
            <div className="bg-slate-200/80 p-1.5 rounded-2xl flex flex-wrap items-center gap-1 shadow-inner border border-slate-300/60 max-w-5xl mx-auto print:hidden">
              <button
                type="button"
                onClick={() => handleSelectCreationMode('tn_thpt')}
                className="flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all text-slate-600 hover:text-slate-900 hover:bg-white/50 whitespace-nowrap"
              >
                <GraduationCap className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>TN THPT</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectCreationMode('ai')}
                className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                  creationMode === 'ai'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Tự động (AI)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectCreationMode('manual')}
                className="flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all text-slate-600 hover:text-slate-900 hover:bg-white/50 whitespace-nowrap"
              >
                <UploadCloud className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>Thủ công (Tải file)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectCreationMode('shuffle')}
                className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                  creationMode === 'shuffle'
                    ? 'bg-white text-purple-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                <span>Trộn đề</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectCreationMode(isPlanningMode ? creationMode : lastPlanningMode)}
                className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                  isPlanningMode
                    ? 'bg-white text-teal-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <FolderKanban className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <span>Kế hoạch</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectCreationMode('stem')}
                className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                  creationMode === 'stem'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>STEM</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectCreationMode('bilingual')}
                className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                  creationMode === 'bilingual'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Languages className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>Song ngữ</span>
              </button>
            </div>

            {/* Sub-tabs inside consolidated "Kế hoạch" workspace */}
            {isPlanningMode && (
              <div className="bg-white border border-slate-200 p-1.5 rounded-2xl flex flex-wrap items-center gap-1.5 max-w-3xl mx-auto shadow-xs print:hidden">
                <button
                  type="button"
                  onClick={() => handleSelectCreationMode('lesson_plan')}
                  className={`flex-1 py-2.5 px-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                    creationMode === 'lesson_plan'
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <BookOpen className={`w-4 h-4 shrink-0 ${creationMode === 'lesson_plan' ? 'text-white' : 'text-teal-600'}`} />
                  <span>Kế hoạch bài dạy</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCreationMode('educational_plan')}
                  className={`flex-1 py-2.5 px-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                    creationMode === 'educational_plan'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <CalendarRange className={`w-4 h-4 shrink-0 ${creationMode === 'educational_plan' ? 'text-white' : 'text-emerald-600'}`} />
                  <span>Kế hoạch GD</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCreationMode('test_plan')}
                  className={`flex-1 py-2.5 px-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                    creationMode === 'test_plan'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <ClipboardCheck className={`w-4 h-4 shrink-0 ${creationMode === 'test_plan' ? 'text-white' : 'text-blue-600'}`} />
                  <span>Nội dung ôn tập</span>
                </button>
              </div>
            )}

            {creationMode === 'shuffle' && (
              <ExamShuffleManager
                test={test}
                onSelectTest={(nextTest) => {
                  if (!test || nextTest.title !== test.title) {
                    setTest(nextTest);
                    autoSaveNewTest(nextTest);
                  } else {
                    handleUpdateTest(nextTest);
                  }
                }}
                onBackToGenerator={() => handleSelectCreationMode('ai')}
                onGoToManualUpload={() => handleSelectCreationMode('manual')}
                onPublishExam={handlePublishForOnlineTest}
                onSaveExam={handleSaveExam}
                isSavingExam={isSavingExam}
              />
            )}

            {creationMode === 'lesson_plan' && (
              <LessonPlanStudio
                currentUser={currentUser}
                onCreateTestFromLesson={(grade, topic, lessonTitle) => {
                  setContentBlocks([
                    {
                      id: Date.now().toString(),
                      grade,
                      topic,
                      chapter: lessonTitle,
                      numMultipleChoice: { knowledge: 6, comprehension: 4, application: 2 },
                      numTrueFalse: 2,
                      numEssay: { knowledge: 0, comprehension: 1, application: 1 },
                    },
                  ]);
                  handleSelectCreationMode('ai');
                }}
              />
            )}

            {creationMode === 'educational_plan' && (
              <EducationalPlanStudio
                currentUser={currentUser}
                onOpenLessonPlanFromRow={() => {
                  handleSelectCreationMode('lesson_plan');
                }}
              />
            )}

            {creationMode === 'test_plan' && (
              <TestPlanStudio
                currentUser={currentUser}
                onUseGeneratedTestAsExam={(generatedTest) => {
                  setTest(generatedTest);
                  setError(null);
                  autoSaveNewTest(generatedTest);
                  handleSelectCreationMode('ai');
                }}
              />
            )}

            {creationMode === 'stem' && (
              <StemLessonStudio currentUser={currentUser} />
            )}

            {creationMode === 'bilingual' && (
              <BilingualStudio currentUser={currentUser} />
            )}

            {creationMode === 'ai' && !test && !isLoading && (
              <div className="max-w-[1380px] mx-auto space-y-4">
                {error && (
                  <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl" role="alert">
                    <strong className="font-bold">Lỗi!</strong>
                    <span className="block sm:inline ml-2">{error}</span>
                  </div>
                )}
                <TestGeneratorForm
                  onGenerate={handleGenerateTest}
                  isLoading={isLoading}
                  contentBlocks={contentBlocks}
                  onAddContentBlock={handleAddContentBlock}
                  onRemoveContentBlock={handleRemoveContentBlock}
                  onSetContentBlocks={setContentBlocks}
                  isFullWidth={true}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 print:hidden space-y-4">
              {/* Mode Switcher Tabs */}
              <div className="bg-slate-200/80 p-1.5 rounded-2xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1 shadow-inner border border-slate-300/60">
                <button
                  type="button"
                  onClick={() => handleSelectCreationMode('tn_thpt')}
                  className={`py-2.5 px-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                    creationMode === 'tn_thpt'
                      ? 'bg-white text-amber-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 text-amber-600" />
                  <span>TN THPT</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCreationMode('ai')}
                  className={`py-2.5 px-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                    creationMode === 'ai'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>Tự động (AI)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCreationMode('manual')}
                  className={`py-2.5 px-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                    creationMode === 'manual'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <UploadCloud className="w-4 h-4 text-sky-600" />
                  <span>Thủ công (Tải file)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCreationMode('shuffle')}
                  className={`py-2.5 px-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                    creationMode === 'shuffle'
                      ? 'bg-white text-purple-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <Shuffle className="w-4 h-4 text-purple-600" />
                  <span>Trộn đề</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCreationMode(lastPlanningMode)}
                  className="py-2.5 px-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all text-teal-800 bg-teal-50/80 hover:bg-white border border-teal-200/80"
                >
                  <FolderKanban className="w-4 h-4 text-teal-600" />
                  <span>Kế hoạch</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCreationMode('stem')}
                  className="py-2.5 px-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all text-indigo-800 bg-indigo-50/80 hover:bg-white border border-indigo-200/80"
                >
                  <FlaskConical className="w-4 h-4 text-indigo-600" />
                  <span>STEM</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCreationMode('bilingual')}
                  className="col-span-2 sm:col-span-1 lg:col-span-2 py-2.5 px-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all text-sky-800 bg-sky-50/80 hover:bg-white border border-sky-200/80"
                >
                  <Languages className="w-4 h-4 text-sky-600" />
                  <span>Song ngữ</span>
                </button>
              </div>

              {creationMode === 'tn_thpt' ? (
                <TnThptStudio
                  currentUser={currentUser}
                  isLoading={isLoading}
                  onGenerateTnThpt={handleGenerateTnThpt}
                  onLoadSampleExam={(sampleTest) => {
                    setTest(sampleTest);
                    setError(null);
                    autoSaveNewTest(sampleTest);
                  }}
                  onGoToManualUpload={() => setCreationMode('manual')}
                />
              ) : creationMode === 'ai' ? (
                <TestGeneratorForm
                  onGenerate={handleGenerateTest}
                  isLoading={isLoading}
                  contentBlocks={contentBlocks}
                  onAddContentBlock={handleAddContentBlock}
                  onRemoveContentBlock={handleRemoveContentBlock}
                  onSetContentBlocks={setContentBlocks}
                  isFullWidth={false}
                />
              ) : (
                <ManualExamUpload
                  onTestCreated={(newTest) => {
                    setTest(newTest);
                    setError(null);
                    autoSaveNewTest(newTest);
                  }}
                  isLoading={isLoading}
                  setIsLoading={setIsLoading}
                  onPublishExam={handlePublishForOnlineTest}
                  isPublishing={isPublishing}
                  currentTest={test}
                  onSaveExam={(t) => {
                    handleSaveExam(t);
                  }}
                  isSavingExam={isSavingExam}
                  onGoToShuffle={() => setCreationMode('shuffle')}
                />
              )}
            </div>
            <div className="lg:col-span-2">
              {isLoading && <Loader />}
              {error && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl mb-4" role="alert">
                  <strong className="font-bold">Lỗi!</strong>
                  <span className="block sm:inline ml-2">{error}</span>
                </div>
              )}
              {test && (
                <>
                  {/* Clean auto-save status banner */}
                  <div className="mb-3 print:hidden flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl border bg-white shadow-xs border-slate-200">
                    <div className="flex items-center gap-2 text-xs font-medium">
                      {autoSaveStatus === 'saving' ? (
                        <span className="text-sky-700">Đang tự động lưu hồ sơ minh chứng đề thi vào kho đề...</span>
                      ) : savedExamId ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="text-emerald-800">
                            🏛️ Đã tự động lưu hồ sơ minh chứng vào kho đề{' '}
                            <span className="font-mono font-bold bg-emerald-50 border border-emerald-200 text-emerald-700 px-1.5 py-0.5 rounded">
                              {savedExamId}
                            </span>
                          </span>
                        </>
                      ) : autoSaveStatus === 'error' ? (
                        <span className="text-amber-700">Chưa đồng bộ được lên máy chủ — nhấn "Lưu bài thi vào kho đề" để thử lại.</span>
                      ) : (
                        <span className="text-slate-600">Đề kiểm tra sẵn sàng tự động lưu hồ sơ minh chứng.</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAdminInitialTab('by_exam');
                          setCurrentView('admin');
                        }}
                        className="text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition flex items-center gap-1.5"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>Xem hồ sơ minh chứng</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCreateNew}
                        className="text-xs font-bold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg transition flex items-center gap-1"
                        title="Đóng đề hiện tại sau khi đã kiểm tra và lưu đề xong"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Đóng đề</span>
                      </button>
                    </div>
                  </div>
                  <div id="print-area">
                    <GeneratedTest 
                      test={test} 
                      onUpdateTest={handleUpdateTest} 
                      onOpenShuffleStudio={() => setCreationMode('shuffle')}
                      onSaveExam={() => handleSaveExam()}
                      isSavingExam={isSavingExam}
                      onPublishExam={() => handlePublishForOnlineTest()}
                      isPublishing={isPublishing}
                      onCloseTest={handleCreateNew}
                    />
                  </div>
                  <div className="text-center mt-8 print:hidden flex justify-center items-center gap-3 flex-wrap pb-10">
                    {/* Primary Feature 1: Save exam to teacher's account / repository */}
                    <button
                      onClick={() => handleSaveExam()}
                      disabled={isSavingExam}
                      className="bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white font-bold py-3 px-5 rounded-xl shadow-lg shadow-sky-600/30 transition-all transform hover:scale-105 flex items-center gap-2 text-sm disabled:opacity-50"
                      title="Lưu bài thi này vào kho đề của tài khoản để xem lại và quản lý"
                    >
                      <Save className="h-4 w-4" />
                      <span>{isSavingExam ? 'Đang lưu vào kho đề...' : 'Lưu bài thi vào kho đề'}</span>
                    </button>

                    {/* Shuffle into multiple variants button */}
                    <button
                      onClick={() => setCreationMode('shuffle')}
                      className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold py-3 px-5 rounded-xl shadow-lg shadow-purple-600/30 transition-all transform hover:scale-105 flex items-center gap-2 text-sm"
                    >
                      <Shuffle className="h-4 w-4" />
                      <span>Trộn thành nhiều mã đề</span>
                    </button>

                    {/* Primary Feature 2: Send link to students */}
                    <button
                      onClick={() => handlePublishForOnlineTest()}
                      disabled={isPublishing}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-5 rounded-xl shadow-lg shadow-emerald-600/30 transition-all transform hover:scale-105 flex items-center gap-2 text-sm disabled:opacity-50"
                      title="Gửi đề để học sinh làm bài online qua mã QR hoặc đường link"
                    >
                      <Smartphone className="h-4 w-4" />
                      <span>{isPublishing ? 'Đang tạo phòng thi...' : 'Gửi đề để học sinh làm bài online'}</span>
                    </button>

                    <button
                      onClick={handleExportWord}
                      disabled={isExporting}
                      className="bg-blue-700 hover:bg-blue-800 text-white font-semibold py-3 px-4 rounded-xl shadow-md transition-all transform hover:scale-105 flex items-center gap-2 text-sm"
                    >
                      <FileText className="h-4 w-4" />
                      <span>{isExporting ? 'Đang xuất...' : 'Xuất Word'}</span>
                    </button>

                    <button
                      onClick={handlePrint}
                      className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-xl shadow-md transition-all transform hover:scale-105 flex items-center gap-2 text-sm"
                    >
                      <Printer className="h-4 w-4" />
                      <span>In / PDF</span>
                    </button>

                    <button
                      onClick={handleCreateNew}
                      className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 px-5 rounded-xl shadow-md transition-all transform hover:scale-105 flex items-center gap-1.5 text-sm"
                      title="Đóng đề hiện tại để thoát khỏi đề sau khi đã kiểm tra và lưu xong"
                    >
                      <X className="h-4 w-4" />
                      <span>Đóng đề</span>
                    </button>
                  </div>
                </>
              )}
            {!isLoading && !test && !error && (
              <>
                {creationMode === 'tn_thpt' ? (
                  <div className="bg-white p-8 rounded-2xl shadow-lg border border-amber-200/80 text-center flex flex-col items-center justify-center h-full min-h-[420px]">
                    <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mb-4 border border-amber-200">
                      <GraduationCap className="h-8 w-8" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mb-2">
                      Ôn thi &amp; Tạo đề TN THPT — Môn Tin học
                    </h2>
                    <p className="text-slate-500 max-w-lg text-xs sm:text-sm leading-relaxed">
                      Chọn các chuyên đề trọng tâm từ bộ SGK Tin học Kết nối tri thức với cuộc sống (Lớp 10, 11, 12) ở bảng bên trái để khởi tạo đề thi thử chuẩn Yêu cầu cần đạt của Bộ GD&amp;ĐT. Mọi đề thi tạo ra đều tự động lưu vào kho đề, hỗ trợ trộn nhiều mã đề, xuất Word/PDF và thi online chấm điểm tự động.
                    </p>
                    <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-xl text-left">
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-xs font-extrabold text-amber-700">Phần I — Trắc nghiệm</div>
                        <p className="text-[11px] text-slate-600 mt-1">
                          24 câu 4 lựa chọn A, B, C, D có độ dài tương đồng, phân bổ đáp án ngẫu nhiên (6.0 điểm).
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-xs font-extrabold text-indigo-700">Phần II — Đúng / Sai</div>
                        <p className="text-[11px] text-slate-600 mt-1">
                          4 câu (mỗi câu 4 ý), chấm lũy tiến 0.1 – 0.25 – 0.5 – 1.0 điểm/câu (4.0 điểm).
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-xs font-extrabold text-emerald-700">9 Chuyên đề trọng tâm</div>
                        <p className="text-[11px] text-slate-600 mt-1">
                          Bao phủ đầy đủ Tin học 12 (Chủ đề 1–7), Tin học 11 (Chủ đề 4) và Tin học 10 (Chủ đề 4).
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setAdminInitialTab('by_exam');
                        setCurrentView('admin');
                      }}
                      className="mt-6 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition"
                    >
                      <span>Xem kho đề TN THPT &amp; kết quả đã lưu</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : contentBlocks.length === 0 ? (
                  <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200 text-center flex flex-col items-center justify-center h-full min-h-[400px]">
                    <div className="w-16 h-16 bg-sky-50 text-sky-500 rounded-2xl flex items-center justify-center mb-4">
                      <Smartphone className="h-8 w-8" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800 mb-2">Bắt đầu tạo đề & kiểm tra trực tuyến</h2>
                    <p className="text-slate-500 max-w-md text-xs sm:text-sm leading-relaxed">
                      {creationMode === 'manual'
                        ? 'Tải file Word (.docx) hoặc PDF ở biểu mẫu bên trái. Sau khi tải lên, bạn có thể nhấn "Gửi đề để học sinh làm bài online" để nhận ngay mã QR và đường link cho học sinh làm bài trên điện thoại.'
                        : 'Sử dụng biểu mẫu bên trái để cấu hình số lượng câu hỏi theo ma trận GDPT 2018. Sau khi AI tạo đề, bạn có thể xuất file Word hoặc nhấn "Gửi đề để học sinh làm bài online" để học sinh làm bài ngay trên điện thoại và nhận kết quả tự động.'}
                    </p>
                    <button
                      onClick={() => {
                        setAdminInitialTab('by_exam');
                        setCurrentView('admin');
                      }}
                      className="mt-5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition"
                    >
                      <span>Xem kho đề &amp; các phòng thi đã tạo</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200 text-center flex flex-col items-center justify-center h-full min-h-[400px]">
                    <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center mb-4">
                      <PlusCircle className="h-8 w-8" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800 mb-2">Đề của bạn đã sẵn sàng</h2>
                    <p className="text-slate-500 max-w-md text-xs sm:text-sm leading-relaxed">
                      Bạn đã thêm <span className="font-bold text-slate-700">{contentBlocks.length}</span> phần nội dung. Nhấn <strong>"Tạo đề với AI"</strong> ở cuối biểu mẫu để bắt đầu.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
        )}
      </main>

      {/* Save Exam Success Modal */}
      {saveSuccessNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-emerald-200 text-center">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-slate-900 text-lg">Đã lưu hồ sơ minh chứng đề thi thành công!</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Đề thi <strong className="text-slate-800">"{saveSuccessNotification.title}"</strong> đã được tự động lưu trữ làm hồ sơ minh chứng trong kho đề của Thầy/Cô.
            </p>
            <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs flex items-center justify-between">
              <span className="text-slate-500">Mã đề thi:</span>
              <span className="font-mono font-black text-sky-700 bg-sky-100 px-2.5 py-1 rounded-lg text-sm">
                {saveSuccessNotification.id}
              </span>
            </div>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSaveSuccessNotification(null);
                  setAdminInitialTab('by_exam');
                  setCurrentView('admin');
                }}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5"
              >
                <BarChart3 className="w-4 h-4" />
                <span>Vào kho đề &amp; kết quả</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const examId = saveSuccessNotification.id;
                  setSaveSuccessNotification(null);
                  try {
                    const examDetails = await examApi.getExamDetails(examId);
                    setPublishedExamForShare(examDetails);
                  } catch (_) {}
                }}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Smartphone className="w-4 h-4" />
                <span>Gửi học sinh thi online</span>
              </button>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setSaveSuccessNotification(null);
                  handleCreateNew();
                }}
                className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-xl text-xs transition flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                <span>Đóng đề</span>
              </button>
              <button
                type="button"
                onClick={() => setSaveSuccessNotification(null)}
                className="text-xs text-slate-500 hover:text-slate-700 font-semibold"
              >
                Tiếp tục xem đề này
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Exam Modal if published */}
      {publishedExamForShare && (
        <ShareExamModal
          exam={publishedExamForShare}
          onClose={() => setPublishedExamForShare(null)}
          onOpenAsStudent={handleOpenExamForStudent}
          onOpenResults={(examId) => {
            setPublishedExamForShare(null);
            setAdminExamId(examId);
            setCurrentView('admin');
          }}
        />
      )}

      {/* User Management & Login Modal */}
      <UserManagementModal
        isOpen={showUserModal}
        onClose={() => setShowUserModal(false)}
        currentUser={currentUser}
        onUserChanged={setCurrentUser}
        initialTab={userModalTab}
      />

      {/* Change Password Modal for Admin / Users */}
      <ChangePasswordModal
        isOpen={showChangePasswordModal}
        onClose={() => setShowChangePasswordModal(false)}
        currentUser={currentUser}
        onPasswordChanged={(u) => {
          setCurrentUser(u);
        }}
      />
    </div>
  );
};

export default App;

