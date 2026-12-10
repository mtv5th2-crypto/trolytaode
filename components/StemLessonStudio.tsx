import React, { useEffect, useRef, useState } from 'react';
import FileSaver from 'file-saver';
import {
  FlaskConical,
  Download,
  Printer,
  ImagePlus,
  RefreshCw,
  Upload,
  Trash2,
  FolderOpen,
  BookOpenCheck,
  ClipboardList,
  Layers,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  Star,
  Sparkles,
} from 'lucide-react';
import { StemLessonPlan, StemProductIllustration, User } from '../types';
import { CURRICULUM_DATA } from '../constants';
import { authService } from '../services/authService';
import { generateStemLessonDocx } from '../utils/stemLessonDocxGenerator';
import stemHandmadeImg from '../src/assets/images/stem_handmade_geometry_1796563338696.jpg';
import stemIotWateringImg from '../src/assets/images/stem_iot_watering_1796563335500.jpg';
import stemLanNetworkImg from '../src/assets/images/stem_lan_network_1796563338565.jpg';
import stemSolarHouseImg from '../src/assets/images/stem_solar_house_1796563340241.jpg';

interface Props {
  currentUser?: User | null;
}

interface StemPresetTemplate {
  id: 'handmade_geometry' | 'iot_watering' | 'lan_network' | 'solar_house';
  label: string;
  grade: string;
  topic: string;
  lessonTitle: string;
  productName: string;
  periods: number;
  showcaseImage: string;
  showcaseCaption: string;
}

const INFORMATICS_SUBJECT = 'Tin học (GDPT 2018) - Kết nối tri thức với cuộc sống';
const WHOLE_TOPIC_VALUE = 'Tất cả các bài trong chủ đề';
const GRADES = Object.keys(CURRICULUM_DATA); // ['Lớp 10', 'Lớp 11', 'Lớp 12']

function getTopicsForGrade(grade: string): string[] {
  return Object.keys(CURRICULUM_DATA[grade] || {});
}

function getLessonsForTopic(grade: string, topic: string): string[] {
  return (CURRICULUM_DATA[grade]?.[topic] || []).filter((item) => item !== WHOLE_TOPIC_VALUE);
}

function getAppProposedProducts(grade: string, topic: string, lessonTitle: string): string[] {
  const isWholeTopic = lessonTitle === WHOLE_TOPIC_VALUE;
  const target = (isWholeTopic ? topic : `${topic} ${lessonTitle}`).toLowerCase();

  if (/ứng dụng tin học/.test(target) && /lớp 10/.test(grade.toLowerCase()) || /đồ hoạ|đối tượng đường|hình ảnh đồ hoạ/.test(target)) {
    return [
      'Đèn bàn đa diện & bộ ấn phẩm trang trí in cắt từ thiết kế đồ họa vector Inkscape',
      'Bộ logo, áp phích tuyên truyền trường học xanh & móc khóa in cắt từ bản vẽ vector',
      'Bộ thẻ học tập trực quan & mô hình gấp giấy 3D thiết kế bằng phần mềm đồ họa',
    ];
  }
  if (/mạng máy tính|thiết bị mạng|giao thức mạng|chia sẻ tài nguyên/.test(target)) {
    return [
      'Sa bàn mô hình mạng LAN phòng thực hành Tin học kết nối Switch và Wi-Fi Router',
      'Mô hình mô phỏng mạng cục bộ gia đình tích hợp cấu hình chia sẻ tài nguyên an toàn',
      'Bảng sơ đồ kết nối thiết bị mạng thông minh kèm hộp định tuyến mô phỏng thực tế',
    ];
  }
  if (/kết nối.*thiết bị số|bên trong máy tính|hệ điều hành/.test(target)) {
    return [
      'Mô hình kết nối máy tính với thiết bị số & hệ thống tưới cây tự động dùng cảm biến',
      'Mô hình cắt lớp kiến trúc bên trong máy tính (CPU, RAM, ROM, Bus) có đèn LED chỉ dẫn',
      'Trạm đo nhiệt độ - độ ẩm lớp học kết nối cảm biến số hiển thị dữ liệu lên máy tính',
    ];
  }
  if (/thiết bị thông minh|xã hội tri thức/.test(target) && /lớp 10/.test(grade.toLowerCase())) {
    return [
      'Mô hình ngôi nhà thông minh ứng dụng thiết bị số, cảm biến ánh sáng và năng lượng mặt trời',
      'Bảng mạch mô phỏng hệ nhị phân và cổng lôgic cơ bản bằng công tắc & đèn LED',
      'Mô hình hệ thống cảnh báo thông minh hỗ trợ an toàn học đường',
    ];
  }
  if (/html|css|trang web|biểu mẫu|liên kết|thanh điều hướng/.test(target)) {
    return [
      'Website thư viện số & giới thiệu hoạt động STEM của lớp thiết kế bằng HTML và CSS',
      'Cổng thông tin điện tử quảng bá di sản địa phương có thanh điều hướng và biểu mẫu tương tác',
      'Trang web quản lí câu lạc bộ học sinh tích hợp đa phương tiện và bảng biểu chuẩn CSS',
    ];
  }
  if (/python|giải quyết vấn đề/.test(target) && /lớp 10/.test(grade.toLowerCase())) {
    return [
      'Ứng dụng Python quản lí điểm số, phân tích kết quả học tập và gợi ý kế hoạch ôn luyện',
      'Phần mềm Python tính toán hóa đơn điện nước tiết kiệm năng lượng cho hộ gia đình',
      'Chương trình Python tạo trò chơi trắc nghiệm ôn tập kiến thức có thống kê tự động',
    ];
  }
  if (/cơ sở dữ liệu|csdl|sql|bảng|khoá/.test(target)) {
    return [
      'Hệ thống CSDL quan hệ quản lí mượn - trả sách thư viện trường học bằng SQL',
      'Hệ thống CSDL quản lí thiết bị phòng thực hành Tin học & truy vấn thống kê tự động',
      'Hệ thống CSDL quản lí điểm thi đua và hoạt động ngoại khóa của lớp học',
    ];
  }
  if (/chỉnh sửa ảnh|ảnh động|làm phim|phim hoạt hình/.test(target)) {
    return [
      'Phim hoạt hình ngắn & bộ áp phích số tuyên truyền bảo vệ môi trường học đường',
      'Bộ ảnh động minh họa quy trình thí nghiệm khoa học kết hợp video biên tập hoàn chỉnh',
      'Tạp chí ảnh số kỷ yếu lớp học và video phóng sự ngắn về trường THPT',
    ];
  }
  if (/trí tuệ nhân tạo/.test(target)) {
    return [
      'Mô hình ứng dụng AI nhận diện phân loại rác thải tái chế tại trường học',
      'Trợ lí hỏi đáp tra cứu nội quy và lịch học ứng dụng Trí tuệ nhân tạo',
      'Mô hình nhận diện biển báo giao thông thông minh bằng công cụ học máy trực quan',
    ];
  }
  if (/đạo đức|pháp luật|văn hoá|an toàn|ứng xử|giao tiếp|bản quyền/.test(target)) {
    return [
      'Bộ cẩm nang số tương tác & mô hình trò chơi tình huống phòng chống lừa đảo trực tuyến',
      'Bảng tuyên truyền trực quan bộ quy tắc ứng xử văn minh và bảo vệ bản quyền số',
      'Sổ tay số hướng dẫn nhận biết tin giả và bảo mật tài khoản cá nhân trên Internet',
    ];
  }
  if (/lưu trữ|tìm kiếm|thư điện tử|mạng xã hội/.test(target)) {
    return [
      'Kho học liệu số dùng chung của lớp trên đám mây có phân quyền và quy trình tìm kiếm chuẩn',
      'Hệ thống quản lí hồ sơ nhóm học tập trực tuyến kết hợp chia sẻ tệp an toàn',
      'Cẩm nang số hướng dẫn khai thác tài nguyên học tập và giao tiếp chuyên nghiệp qua email',
    ];
  }
  if (/hướng nghiệp|nghề/.test(target)) {
    return [
      'Bản đồ lộ trình nghề nghiệp CNTT & bộ hồ sơ mô phỏng dự án kỹ sư phần mềm / quản trị mạng',
      'Mô hình triển lãm hướng nghiệp ngành Tin học kèm ấn phẩm số giới thiệu vị trí việc làm',
      'Bộ thẻ chân dung nghề nghiệp Công nghệ thông tin kèm kế hoạch rèn luyện kỹ năng THPT',
    ];
  }
  const baseLabel = isWholeTopic ? topic : lessonTitle;
  return [
    `Sản phẩm STEM ứng dụng ${baseLabel} (${grade})`,
    `Mô hình trực quan minh họa kiến thức trọng tâm ${baseLabel} (${grade})`,
    `Bộ học cụ / sản phẩm số giải quyết vấn đề thực tiễn từ ${baseLabel} (${grade})`,
  ];
}

const STEM_PRESETS: StemPresetTemplate[] = [
  {
    id: 'handmade_geometry',
    label: 'Lớp 10 · Cả Chủ đề 4 (Đồ họa)',
    grade: 'Lớp 10',
    topic: 'Chủ đề 4: Ứng dụng tin học',
    lessonTitle: WHOLE_TOPIC_VALUE,
    productName: 'Đèn bàn đa diện & bộ ấn phẩm trang trí in cắt từ thiết kế đồ họa vector Inkscape',
    periods: 3,
    showcaseImage: stemHandmadeImg,
    showcaseCaption: 'Ảnh mẫu sản phẩm hoàn thiện: Mô hình đèn đa diện và hình khối lắp ghép thiết kế bằng đồ họa vector',
  },
  {
    id: 'iot_watering',
    label: 'Lớp 11 · Bài 5 (Kết nối thiết bị số)',
    grade: 'Lớp 11',
    topic: 'Chủ đề 1: Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 5: Kết nối máy tính với các thiết bị số',
    productName: 'Mô hình kết nối máy tính với thiết bị số & hệ thống tưới cây tự động dùng cảm biến',
    periods: 3,
    showcaseImage: stemIotWateringImg,
    showcaseCaption: 'Ảnh mẫu sản phẩm hoàn thiện: Mô hình kết nối cảm biến độ ẩm, vi điều khiển và máy bơm tưới cây tự động',
  },
  {
    id: 'lan_network',
    label: 'Lớp 12 · Cả Chủ đề 2 (Mạng LAN)',
    grade: 'Lớp 12',
    topic: 'Chủ đề 2: Mạng máy tính và Internet',
    lessonTitle: WHOLE_TOPIC_VALUE,
    productName: 'Sa bàn mô hình mạng LAN phòng thực hành Tin học kết nối Switch và Wi-Fi Router',
    periods: 3,
    showcaseImage: stemLanNetworkImg,
    showcaseCaption: 'Ảnh mẫu sản phẩm hoàn thiện: Sa bàn mô hình kết nối mạng LAN phòng máy với Switch và Router Wi-Fi',
  },
  {
    id: 'solar_house',
    label: 'Lớp 10 · Bài 2 (Thiết bị thông minh)',
    grade: 'Lớp 10',
    topic: 'Chủ đề 1: Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 2: Vai trò của thiết bị thông minh và tin học đối với xã hội',
    productName: 'Mô hình ngôi nhà thông minh ứng dụng thiết bị số, cảm biến ánh sáng và năng lượng mặt trời',
    periods: 3,
    showcaseImage: stemSolarHouseImg,
    showcaseCaption: 'Ảnh mẫu sản phẩm hoàn thiện: Ngôi nhà thông minh dùng pin mặt trời và mạch đèn LED chiếu sáng',
  },
];

const STORAGE_KEY = 'stem_lessons_local_v1';

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(amount) || 0)) + ' đ';
}

export const StemLessonStudio: React.FC<Props> = ({ currentUser }) => {
  // Form inputs — strictly bound to SGK Tin học 10, 11, 12 (Chủ đề hoặc Bài học), tên sản phẩm do App tự đề xuất
  const [schoolName, setSchoolName] = useState('TRƯỜNG THPT');
  const [departmentName, setDepartmentName] = useState('TỔ TIN HỌC');
  const [teacherName, setTeacherName] = useState(
    () => (currentUser?.fullName || 'Giáo viên bộ môn').replace(/^(?:Thầy\s+giáo|Cô\s+giáo|Thầy|Cô)\s+/i, '').trim()
  );
  const [grade, setGrade] = useState<string>(STEM_PRESETS[2].grade);
  const [selectedTopic, setSelectedTopic] = useState<string>(STEM_PRESETS[2].topic);
  const [lessonTitle, setLessonTitle] = useState<string>(STEM_PRESETS[2].lessonTitle);
  const [proposalIndex, setProposalIndex] = useState<number>(0);
  const [periods, setPeriods] = useState<number>(STEM_PRESETS[2].periods);
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(STEM_PRESETS[2].id);

  const topicsForGrade = getTopicsForGrade(grade);
  const lessonsForTopic = getLessonsForTopic(grade, selectedTopic);
  const proposedProducts = getAppProposedProducts(grade, selectedTopic, lessonTitle);
  const activeProposedProduct = proposedProducts[proposalIndex % proposedProducts.length] || proposedProducts[0];

  // Active plan & history
  const [currentPlan, setCurrentPlan] = useState<StemLessonPlan | null>(null);
  const [savedPlans, setSavedPlans] = useState<StemLessonPlan[]>([]);
  const [activePreviewTab, setActivePreviewTab] = useState<'lesson' | 'images' | 'worksheet'>('lesson');
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  // Generation & UI states
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [diagramViewType, setDiagramViewType] = useState<'technical_blueprint' | 'product_showcase' | 'workflow_diagram'>('product_showcase');
  const [customImagePrompt, setCustomImagePrompt] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (currentUser?.fullName) {
      setTeacherName(currentUser.fullName.replace(/^(?:Thầy\s+giáo|Cô\s+giáo|Thầy|Cô)\s+/i, '').trim());
    }
  }, [currentUser]);

  // Load saved STEM plans from local storage + server
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const localList = JSON.parse(raw);
        if (Array.isArray(localList)) {
          setSavedPlans(localList);
        }
      }
    } catch {
      // ignore local parse error
    }

    const fetchServerPlans = async () => {
      try {
        const res = await fetch('/api/stem-lessons', {
          headers: { ...authService.getAuthHeaders() },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setSavedPlans((prev) => {
            const map = new Map<string, StemLessonPlan>();
            for (const item of [...data, ...prev]) {
              if (item && item.id && !map.has(item.id)) {
                map.set(item.id, item);
              }
            }
            const merged = Array.from(map.values()).slice(0, 50);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            } catch {
              // ignore quota error
            }
            return merged;
          });
        }
      } catch {
        // offline / unauthenticated fallback already handled
      }
    };
    fetchServerPlans();
  }, []);

  const persistLocalAndServer = async (plan: StemLessonPlan) => {
    setSavedPlans((prev) => {
      const next = [plan, ...prev.filter((p) => p.id !== plan.id)].slice(0, 50);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota error
      }
      return next;
    });
    try {
      await fetch('/api/stem-lessons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders(),
        },
        body: JSON.stringify(plan),
      });
    } catch {
      // local copy already saved
    }
  };

  const applyPreset = (preset: StemPresetTemplate) => {
    setSelectedPresetId(preset.id);
    setGrade(preset.grade);
    setSelectedTopic(preset.topic);
    setLessonTitle(preset.lessonTitle);
    setProposalIndex(0);
    setPeriods(preset.periods);
    setStatusMessage(null);
  };

  const handleGradeChange = (newGrade: string) => {
    const nextTopics = getTopicsForGrade(newGrade);
    const firstTopic = nextTopics[0] || '';
    setGrade(newGrade);
    setSelectedTopic(firstTopic);
    setLessonTitle(WHOLE_TOPIC_VALUE);
    setProposalIndex(0);
    const matched = STEM_PRESETS.find((p) => p.grade === newGrade && p.topic === firstTopic && p.lessonTitle === WHOLE_TOPIC_VALUE);
    setSelectedPresetId(matched ? matched.id : 'custom');
    setStatusMessage(null);
  };

  const handleTopicChange = (newTopic: string) => {
    setSelectedTopic(newTopic);
    setLessonTitle(WHOLE_TOPIC_VALUE);
    setProposalIndex(0);
    const matched = STEM_PRESETS.find((p) => p.grade === grade && p.topic === newTopic && p.lessonTitle === WHOLE_TOPIC_VALUE);
    setSelectedPresetId(matched ? matched.id : 'custom');
    setStatusMessage(null);
  };

  const handleLessonChange = (newLesson: string) => {
    setLessonTitle(newLesson);
    setProposalIndex(0);
    const matched = STEM_PRESETS.find(
      (p) => p.grade === grade && p.topic === selectedTopic && p.lessonTitle === newLesson
    );
    setSelectedPresetId(matched ? matched.id : 'custom');
    setStatusMessage(null);
  };

  const handleGenerateStemLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopic.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Vui lòng chọn Chủ đề hoặc Bài học trong danh mục SGK Tin học 10, 11, 12.',
      });
      return;
    }

    setIsGenerating(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/generate-stem-lesson', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders(),
        },
        body: JSON.stringify({
          schoolName,
          departmentName,
          teacherName,
          subject: INFORMATICS_SUBJECT,
          grade,
          stemTheme: selectedTopic,
          lessonTitle,
          productName: activeProposedProduct,
          periods,
          additionalInstructions,
          presetCategory: selectedPresetId || 'custom',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Không thể soạn bài dạy STEM. Vui lòng thử lại.');
      }

      const plan = data as StemLessonPlan;
      // Attach matched high-resolution showcase product photo when the chosen SGK topic/lesson matches a showcase preset
      const matchedPreset = STEM_PRESETS.find(
        (p) =>
          p.id === selectedPresetId ||
          (p.grade === grade && p.topic === selectedTopic && (p.lessonTitle === lessonTitle || lessonTitle === WHOLE_TOPIC_VALUE))
      );
      const nextIllustrations: StemProductIllustration[] = [...(plan.illustrations || [])];
      if (matchedPreset) {
        nextIllustrations.unshift({
          id: `STEM-SHOWCASE-${Date.now()}`,
          title: `Ảnh sản phẩm mẫu: ${plan.productName}`,
          caption: matchedPreset.showcaseCaption,
          viewType: 'prototype_photo',
          imageUrl: matchedPreset.showcaseImage,
          materialsCallouts: plan.designNotes?.materialsPrep?.slice(0, 6) || [],
        });
      }

      const enrichedPlan: StemLessonPlan = {
        ...plan,
        illustrations: nextIllustrations,
      };

      setCurrentPlan(enrichedPlan);
      setActivePreviewTab('lesson');
      await persistLocalAndServer(enrichedPlan);
      setStatusMessage({
        type: 'success',
        text: 'Đã soạn hoàn chỉnh bài dạy STEM (9 bước), Phiếu học tập Thiết kế Kỹ thuật (7 bước) và hình ảnh minh họa sản phẩm.',
      });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Đã xảy ra lỗi khi soạn bài dạy STEM.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateExtraIllustration = async () => {
    if (!currentPlan) return;
    setIsGeneratingImage(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/generate-stem-product-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders(),
        },
        body: JSON.stringify({
          productName: currentPlan.productName,
          lessonTitle: currentPlan.lessonTitle,
          stemTheme: currentPlan.stemTheme,
          materials: currentPlan.designNotes?.materialsPrep || [],
          viewType: diagramViewType,
          customPrompt: customImagePrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Không thể tạo thêm hình minh họa.');
      }
      const updatedPlan: StemLessonPlan = {
        ...currentPlan,
        illustrations: [...(currentPlan.illustrations || []), data as StemProductIllustration],
      };
      setCurrentPlan(updatedPlan);
      setCustomImagePrompt('');
      await persistLocalAndServer(updatedPlan);
      setStatusMessage({
        type: 'success',
        text: 'Đã tạo thêm hình minh họa sản phẩm STEM mới.',
      });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Không thể tạo hình minh họa sản phẩm.',
      });
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleUploadCustomProductPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentPlan) return;
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setStatusMessage({
        type: 'error',
        text: 'Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WEBP.',
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setStatusMessage({
        type: 'error',
        text: 'Dung lượng ảnh không được vượt quá 5MB.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const uploadedItem: StemProductIllustration = {
        id: `STEM-UP-${Date.now()}`,
        title: `Ảnh sản phẩm thực tế: ${file.name.replace(/\.[^.]+$/, '')}`,
        caption: `Hình ảnh sản phẩm mẫu thực tế do giáo viên tải lên cho bài "${currentPlan.lessonTitle}"`,
        viewType: 'uploaded_photo',
        imageUrl: result,
      };
      const updatedPlan: StemLessonPlan = {
        ...currentPlan,
        illustrations: [...(currentPlan.illustrations || []), uploadedItem],
      };
      setCurrentPlan(updatedPlan);
      await persistLocalAndServer(updatedPlan);
      setStatusMessage({
        type: 'success',
        text: 'Đã thêm ảnh sản phẩm thực tế vào bài dạy STEM.',
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveIllustration = async (illustrationId: string) => {
    if (!currentPlan) return;
    const updatedPlan: StemLessonPlan = {
      ...currentPlan,
      illustrations: (currentPlan.illustrations || []).filter((i) => i.id !== illustrationId),
    };
    setCurrentPlan(updatedPlan);
    await persistLocalAndServer(updatedPlan);
  };

  const handleDownloadIllustrationPng = (ill: StemProductIllustration, index: number) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 960;
      canvas.height = img.naturalHeight || 640;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) {
          FileSaver.saveAs(blob, `STEM-San-Pham-${index + 1}.png`);
        }
      }, 'image/png');
    };
    img.src = ill.imageUrl;
  };

  const handleExportWord = async () => {
    if (!currentPlan) return;
    setIsExportingDocx(true);
    setStatusMessage(null);
    try {
      const blob = await generateStemLessonDocx(currentPlan);
      const safeName = (currentPlan.lessonTitle || 'Bai_Day_STEM')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .slice(0, 48);
      FileSaver.saveAs(blob, `KHBD_STEM_${safeName}.docx`);
      setStatusMessage({
        type: 'success',
        text: 'Đã xuất file Word (.docx) đầy đủ Kế hoạch bài dạy STEM, hình ảnh sản phẩm minh họa và Phiếu học tập học sinh.',
      });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: 'Không thể xuất file Word: ' + (err?.message || 'Lỗi không xác định'),
      });
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleDeleteSavedPlan = async (planId: string) => {
    setSavedPlans((prev) => {
      const next = prev.filter((p) => p.id !== planId);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    if (currentPlan?.id === planId) {
      setCurrentPlan(null);
    }
    try {
      await fetch(`/api/stem-lessons/${encodeURIComponent(planId)}`, {
        method: 'DELETE',
        headers: { ...authService.getAuthHeaders() },
      });
    } catch {
      // ignore
    }
  };

  const totalEstimatedCost = (currentPlan?.studentWorksheet?.step7Share?.estimatedCosts || []).reduce(
    (sum, item) => sum + (Number(item.totalPrice) || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Studio Header Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600 text-white shrink-0">
              <FlaskConical className="w-5 h-5" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              Soạn Bài Dạy STEM &amp; Hình Ảnh Sản Phẩm Minh Họa
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            Chuẩn 9 bước thiết kế bài học STEM · Tích hợp S-T-E-M · Phiếu học tập Quy trình Thiết kế Kỹ thuật 7 bước &amp; Đánh giá chéo
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowSavedDrawer((v) => !v)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <FolderOpen className="w-4 h-4 text-slate-600" />
            <span>Kho bài STEM ({savedPlans.length})</span>
          </button>

          {currentPlan && (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <Printer className="w-4 h-4 text-slate-600" />
                <span>In A4</span>
              </button>
              <button
                type="button"
                onClick={handleExportWord}
                disabled={isExportingDocx}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
              >
                {isExportingDocx ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>Xuất Word (.docx)</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Saved STEM Plans Drawer */}
      {showSavedDrawer && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 print:hidden space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Danh sách bài dạy STEM đã lưu</h3>
            <button
              type="button"
              onClick={() => setShowSavedDrawer(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Đóng
            </button>
          </div>
          {savedPlans.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">Chưa có bài dạy STEM nào được lưu.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedPlans.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 bg-slate-50/70 flex flex-col justify-between gap-2.5 transition"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 line-clamp-2">{item.lessonTitle}</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {item.grade} · {item.periods} tiết · {item.illustrations?.length || 0} hình minh họa
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/80">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPlan(item);
                        setShowSavedDrawer(false);
                      }}
                      className="text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                    >
                      Mở bài dạy
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSavedPlan(item.id)}
                      className="text-xs text-rose-600 hover:text-rose-800 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Feedback Banner */}
      {statusMessage && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center gap-2 print:hidden ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Configuration Form */}
        <form
          onSubmit={handleGenerateStemLesson}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 print:hidden"
        >
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Chọn chủ đề STEM gợi ý (có ảnh mẫu thực tế)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {STEM_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`text-left p-2.5 rounded-xl border transition flex items-center gap-3 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/60 text-indigo-950'
                        : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <img
                      src={preset.showcaseImage}
                      alt={preset.label}
                      referrerPolicy="no-referrer"
                      className="w-12 h-10 rounded-lg object-cover shrink-0 bg-slate-100"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{preset.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {preset.grade} · {preset.periods} tiết
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
              <span className="font-bold text-slate-800">Môn học: </span>
              {INFORMATICS_SUBJECT}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Khối lớp (SGK Tin học) *</label>
                <select
                  value={grade}
                  onChange={(e) => handleGradeChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:border-indigo-500 focus:outline-none"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Số tiết</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={periods}
                  onChange={(e) => setPeriods(Math.min(12, Math.max(1, Number(e.target.value) || 2)))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chủ đề (SGK Tin học {grade}) *</label>
              <select
                value={selectedTopic}
                onChange={(e) => handleTopicChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:border-indigo-500 focus:outline-none"
              >
                {topicsForGrade.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phạm vi / Bài học STEM (chọn cả Chủ đề hoặc từng Bài trong SGK Tin học {grade}) *
              </label>
              <select
                value={lessonTitle}
                onChange={(e) => handleLessonChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:border-indigo-500 focus:outline-none"
              >
                <option value={WHOLE_TOPIC_VALUE}>
                  Toàn bộ chủ đề ({selectedTopic}) — Bài STEM tích hợp cả chủ đề
                </option>
                {lessonsForTopic.map((lesson) => (
                  <option key={lesson} value={lesson}>
                    {lesson}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/50 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Sản phẩm STEM do ứng dụng đề xuất</span>
                </span>
                <button
                  type="button"
                  onClick={() => setProposalIndex((prev) => (prev + 1) % proposedProducts.length)}
                  className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 whitespace-nowrap"
                  title="Xem đề xuất sản phẩm STEM khác cho chủ đề/bài học này"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Đổi đề xuất ({(proposalIndex % proposedProducts.length) + 1}/{proposedProducts.length})</span>
                </button>
              </div>
              <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                {activeProposedProduct}
              </p>
              <p className="text-[11px] text-slate-600">
                Ứng dụng tự động đề xuất và chuẩn hóa tên sản phẩm STEM phù hợp nhất với {lessonTitle === WHOLE_TOPIC_VALUE ? 'toàn bộ chủ đề' : 'bài học'} đã chọn.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Trường</label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tổ chuyên môn</label>
                <input
                  type="text"
                  value={departmentName}
                  onChange={(e) => setDepartmentName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Giáo viên thực hiện</label>
              <input
                type="text"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Yêu cầu bổ sung (vật liệu địa phương, chi phí tối đa, thiết bị...)
              </label>
              <textarea
                rows={3}
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
                placeholder="Ví dụ: Ưu tiên vật liệu tái chế dễ kiếm, chi phí dưới 50.000đ/nhóm, làm việc theo 8 nhóm..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 transition"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang soạn bài dạy STEM &amp; bản vẽ sản phẩm...</span>
                </>
              ) : (
                <>
                  <FlaskConical className="w-4 h-4" />
                  <span>Soạn bài dạy STEM &amp; tạo hình minh họa</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right Zone: Preview & Visual Studio */}
        <div className="lg:col-span-8 space-y-4">
          {!currentPlan ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="space-y-2 max-w-2xl">
                <h3 className="text-lg font-bold text-slate-900">
                  Khung thiết kế bài dạy STEM theo danh mục SGK Tin học 10, 11, 12
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Chọn khối lớp (10, 11, 12), chủ đề và đúng bài học trong sách giáo khoa Tin học ở cột bên trái để tự động biên soạn đồng bộ:
                  Kế hoạch bài dạy STEM 9 bước, hình ảnh sản phẩm minh họa, bản vẽ kỹ thuật và bộ Phiếu học tập học sinh 7 bước.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {STEM_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="group text-left rounded-xl border border-slate-200 hover:border-indigo-400 overflow-hidden bg-slate-50/50 transition"
                  >
                    <div className="aspect-4/3 w-full overflow-hidden bg-slate-100">
                      <img
                        src={preset.showcaseImage}
                        alt={preset.productName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-3.5 space-y-1">
                      <p className="text-xs font-bold text-slate-900 line-clamp-1">
                        {preset.grade} · {preset.lessonTitle === WHOLE_TOPIC_VALUE ? preset.topic : preset.lessonTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-2">{preset.productName}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Sub-navigation tabs inside STEM result */}
              <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 overflow-x-auto print:hidden">
                <button
                  type="button"
                  onClick={() => setActivePreviewTab('lesson')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                    activePreviewTab === 'lesson'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BookOpenCheck className="w-4 h-4 shrink-0" />
                  <span>1. Bài dạy STEM (9 bước)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePreviewTab('images')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                    activePreviewTab === 'images'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ImagePlus className="w-4 h-4 shrink-0" />
                  <span>2. Hình ảnh sản phẩm ({currentPlan.illustrations?.length || 0})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePreviewTab('worksheet')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                    activePreviewTab === 'worksheet'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ClipboardList className="w-4 h-4 shrink-0" />
                  <span>3. Phiếu học tập HS (7 bước &amp; Đánh giá chéo)</span>
                </button>
              </div>

              {/* TAB 1: BÀI DẠY STEM (9 BƯỚC) */}
              {activePreviewTab === 'lesson' && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-7">
                  {/* Document Header */}
                  <div className="text-center border-b border-slate-200 pb-5 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500">
                      {currentPlan.schoolName} · {currentPlan.departmentName}
                    </p>
                    <h2 className="text-xl font-bold text-slate-900 text-balance">
                      {currentPlan.lessonTitle}
                    </h2>
                    <p className="text-xs text-slate-600">
                      Môn học: {currentPlan.subject} · {currentPlan.grade} · Thời lượng: {currentPlan.periods} tiết ({currentPlan.periods * 45} phút) · GV: {currentPlan.teacherName}
                    </p>
                    <p className="text-sm font-semibold text-indigo-700 pt-1">
                      Sản phẩm STEM: {currentPlan.productName}
                    </p>
                  </div>

                  {/* Quick Visual Preview Strip */}
                  {currentPlan.illustrations && currentPlan.illustrations.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900">Hình ảnh sản phẩm minh họa</h3>
                        <button
                          type="button"
                          onClick={() => setActivePreviewTab('images')}
                          className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 print:hidden"
                        >
                          Quản lý / tạo thêm hình minh họa
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {currentPlan.illustrations.slice(0, 2).map((ill, idx) => (
                          <figure key={ill.id} className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                            <div className="aspect-3/2 w-full bg-white flex items-center justify-center overflow-hidden">
                              <img
                                src={ill.imageUrl}
                                alt={ill.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <figcaption className="px-3.5 py-2.5 text-xs text-slate-600 border-t border-slate-200">
                              <span className="font-semibold text-slate-900">Hình {idx + 1}.</span> {ill.caption}
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* I. Tích hợp S-T-E-M & Yêu cầu bài học */}
                  <section className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900">
                      I. Tích hợp kiến thức S-T-E-M và Yêu cầu bài học STEM
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        { key: 'S · Khoa học (Science)', text: currentPlan.requirementsMet?.stemIntegration?.science },
                        { key: 'T · Công nghệ (Technology)', text: currentPlan.requirementsMet?.stemIntegration?.technology },
                        { key: 'E · Kỹ thuật (Engineering)', text: currentPlan.requirementsMet?.stemIntegration?.engineering },
                        { key: 'M · Toán học (Mathematics)', text: currentPlan.requirementsMet?.stemIntegration?.mathematics },
                      ].map((pillar) => (
                        <div key={pillar.key} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
                          <p className="text-xs font-bold text-indigo-700">{pillar.key}</p>
                          <p className="text-xs text-slate-700 leading-relaxed">{pillar.text}</p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                      <div className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                        <p className="text-xs font-bold text-slate-900">Tính thực tiễn</p>
                        <p className="text-xs text-slate-600 leading-relaxed">{currentPlan.requirementsMet?.practicalValue}</p>
                      </div>
                      <div className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                        <p className="text-xs font-bold text-slate-900">Khuyến khích tư duy sáng tạo</p>
                        <p className="text-xs text-slate-600 leading-relaxed">{currentPlan.requirementsMet?.creativeThinking}</p>
                      </div>
                      <div className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                        <p className="text-xs font-bold text-slate-900">Vận dụng kiến thức vào thực tế</p>
                        <p className="text-xs text-slate-600 leading-relaxed">{currentPlan.requirementsMet?.realWorldApplication}</p>
                      </div>
                    </div>
                  </section>

                  {/* II. Mục tiêu & Tiêu chí sản phẩm */}
                  <section className="space-y-3 border-t border-slate-200 pt-5">
                    <h3 className="text-base font-bold text-slate-900">II. Mục tiêu bài học và Tiêu chí sản phẩm</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-slate-900">1. Kiến thức</p>
                        <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                          {(currentPlan.objectives?.knowledge || []).map((k, i) => (
                            <li key={i}>{k}</li>
                          ))}
                        </ul>
                        <p className="text-xs font-bold text-slate-900 pt-2">2. Năng lực STEM</p>
                        <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                          {(currentPlan.objectives?.stemCompetencies || []).map((k, i) => (
                            <li key={i}>{k}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-slate-900">3. Phẩm chất</p>
                        <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                          {(currentPlan.objectives?.qualities || []).map((k, i) => (
                            <li key={i}>{k}</li>
                          ))}
                        </ul>
                        <p className="text-xs font-bold text-slate-900 pt-2">4. Tiêu chí sản phẩm STEM</p>
                        <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                          {(currentPlan.productCriteria || []).map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </section>

                  {/* III. Lưu ý thiết kế & Nguyên vật liệu */}
                  <section className="space-y-3 border-t border-slate-200 pt-5">
                    <h3 className="text-base font-bold text-slate-900">III. Lưu ý thiết kế bài học STEM và Nguyên vật liệu</h3>
                    <div className="space-y-2 text-xs text-slate-700 leading-relaxed">
                      <p>
                        <span className="font-bold text-slate-900">Lựa chọn vấn đề phù hợp: </span>
                        {currentPlan.designNotes?.problemSelection}
                      </p>
                      <p>
                        <span className="font-bold text-slate-900">Kế hoạch chi tiết: </span>
                        {currentPlan.designNotes?.detailedPlanNote}
                      </p>
                      <p>
                        <span className="font-bold text-slate-900">Môi trường học tập tích cực: </span>
                        {currentPlan.designNotes?.positiveEnvironment}
                      </p>
                      <div>
                        <p className="font-bold text-slate-900 mb-1">Chuẩn bị nguyên vật liệu &amp; dụng cụ:</p>
                        <ul className="list-disc pl-5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                          {(currentPlan.designNotes?.materialsPrep || []).map((m, i) => (
                            <li key={i}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </section>

                  {/* IV. Tiến trình 9 bước thiết kế bài học STEM */}
                  <section className="space-y-3 border-t border-slate-200 pt-5">
                    <h3 className="text-base font-bold text-slate-900">
                      IV. Tiến trình tổ chức dạy học STEM (9 bước)
                    </h3>
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 text-slate-800 border-b border-slate-200">
                            <th className="p-3 font-bold w-40">Bước &amp; Thời lượng</th>
                            <th className="p-3 font-bold">Mục tiêu &amp; Hoạt động GV</th>
                            <th className="p-3 font-bold">Hoạt động của Học sinh</th>
                            <th className="p-3 font-bold w-44">Sản phẩm dự kiến</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 align-top">
                          {(currentPlan.steps9 || []).map((step) => (
                            <tr key={step.stepNumber} className="hover:bg-slate-50/70">
                              <td className="p-3">
                                <p className="font-bold text-slate-900">{step.stepName}</p>
                                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                                  {step.durationMinutes} phút
                                </p>
                              </td>
                              <td className="p-3 space-y-1.5 text-slate-700 leading-relaxed">
                                <p className="italic text-slate-600">
                                  <span className="font-semibold not-italic text-slate-800">Mục tiêu:</span> {step.objective}
                                </p>
                                <p>{step.teacherActivity}</p>
                              </td>
                              <td className="p-3 text-slate-700 leading-relaxed">{step.studentActivity}</td>
                              <td className="p-3 text-slate-700 leading-relaxed">{step.expectedProduct}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {/* V. Bảng Rubric đánh giá */}
                  <section className="space-y-3 border-t border-slate-200 pt-5">
                    <h3 className="text-base font-bold text-slate-900">
                      V. Bảng tiêu chí đánh giá (Rubric định tính &amp; định lượng)
                    </h3>
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 text-slate-800 border-b border-slate-200">
                            <th className="p-3 font-bold">Tiêu chí</th>
                            <th className="p-3 font-bold text-center w-16">Điểm</th>
                            <th className="p-3 font-bold">Xuất sắc / Tốt</th>
                            <th className="p-3 font-bold">Khá</th>
                            <th className="p-3 font-bold">Đạt</th>
                            <th className="p-3 font-bold">Cần cải thiện</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 align-top">
                          {(currentPlan.assessmentRubric || []).map((r, i) => (
                            <tr key={i}>
                              <td className="p-3 font-semibold text-slate-900">{r.criteria}</td>
                              <td className="p-3 text-center font-bold tabular-nums text-indigo-700">{r.maxScore}</td>
                              <td className="p-3 text-slate-700">{r.excellent}</td>
                              <td className="p-3 text-slate-700">{r.good}</td>
                              <td className="p-3 text-slate-700">{r.pass}</td>
                              <td className="p-3 text-slate-700">{r.needImprovement}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {/* TAB 2: HÌNH ẢNH SẢN PHẨM MINH HỌA */}
              {activePreviewTab === 'images' && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Thư viện hình ảnh sản phẩm minh họa &amp; Bản vẽ kỹ thuật
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Tất cả hình ảnh tại đây sẽ tự động được nhúng vào file Word (.docx) khi bạn xuất giáo án STEM.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleUploadCustomProductPhoto}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Tải ảnh sản phẩm mẫu</span>
                      </button>
                    </div>
                  </div>

                  {/* Generator Controls for Extra Visual Views */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 print:hidden">
                    <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      <span>Tạo thêm bản vẽ / sơ đồ minh họa sản phẩm bằng AI</span>
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <select
                        value={diagramViewType}
                        onChange={(e) =>
                          setDiagramViewType(
                            e.target.value as 'technical_blueprint' | 'product_showcase' | 'workflow_diagram'
                          )
                        }
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="product_showcase">Phối cảnh 3D sản phẩm hoàn thiện</option>
                        <option value="technical_blueprint">Bản vẽ cấu tạo &amp; kích thước kỹ thuật</option>
                        <option value="workflow_diagram">Sơ đồ nguyên lí hoạt động</option>
                      </select>
                      <input
                        type="text"
                        value={customImagePrompt}
                        onChange={(e) => setCustomImagePrompt(e.target.value)}
                        placeholder="Mô tả chi tiết muốn nhấn mạnh (không bắt buộc)..."
                        className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateExtraIllustration}
                      disabled={isGeneratingImage}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      {isGeneratingImage ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Đang vẽ hình minh họa...</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>Tạo hình minh họa sản phẩm</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Gallery Grid */}
                  {!currentPlan.illustrations || currentPlan.illustrations.length === 0 ? (
                    <div className="text-center py-10 border border-dashed border-slate-300 rounded-xl space-y-2">
                      <p className="text-sm font-semibold text-slate-700">Chưa có hình ảnh minh họa nào</p>
                      <p className="text-xs text-slate-500">
                        Nhấn &ldquo;Tạo hình minh họa sản phẩm&rdquo; hoặc tải ảnh thực tế từ máy tính của bạn.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-5">
                      {currentPlan.illustrations.map((ill, idx) => (
                        <div
                          key={ill.id}
                          className="rounded-xl border border-slate-200 overflow-hidden bg-white"
                        >
                          <div className="bg-slate-50 p-4 flex items-center justify-center">
                            <img
                              src={ill.imageUrl}
                              alt={ill.title}
                              referrerPolicy="no-referrer"
                              className="max-h-[440px] w-auto object-contain rounded-lg"
                            />
                          </div>
                          <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div className="space-y-0.5">
                              <p className="text-sm font-bold text-slate-900">
                                Hình {idx + 1}. {ill.title}
                              </p>
                              <p className="text-xs text-slate-600">{ill.caption}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 print:hidden">
                              <button
                                type="button"
                                onClick={() => handleDownloadIllustrationPng(ill, idx)}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Tải PNG</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveIllustration(ill.id)}
                                className="px-3 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Xóa</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PHIẾU HỌC TẬP HỌC SINH (7 BƯỚC THIẾT KẾ KỸ THUẬT & ĐÁNH GIÁ CHÉO) */}
              {activePreviewTab === 'worksheet' && currentPlan.studentWorksheet && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
                  <div className="text-center border-b border-slate-200 pb-4 space-y-1">
                    <h3 className="text-lg font-bold text-slate-900">
                      PHIẾU HỌC TẬP HỌC SINH — QUY TRÌNH THIẾT KẾ KỸ THUẬT (7 BƯỚC)
                    </h3>
                    <p className="text-xs text-slate-600">
                      Bài học STEM: {currentPlan.lessonTitle} · Sản phẩm: {currentPlan.productName}
                    </p>
                    <p className="text-xs text-slate-500 pt-1">
                      Tên nhóm: ................................. · Lớp: ............... · Thành viên: .................................................................
                    </p>
                  </div>

                  {/* Bước 1: Vấn đề */}
                  <section className="space-y-2.5">
                    <h4 className="text-sm font-bold text-indigo-800">1. Vấn đề</h4>
                    <p className="text-xs text-slate-800 leading-relaxed">
                      <span className="font-semibold">Vấn đề cần giải quyết: </span>
                      {currentPlan.studentWorksheet.step1Problem?.problemStatement}
                    </p>
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-900">Câu hỏi tìm hiểu kiến thức nền:</p>
                      <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-700">
                        {(currentPlan.studentWorksheet.step1Problem?.backgroundQuestions || []).map((q, i) => (
                          <li key={i}>
                            <p>{q}</p>
                            <div className="border-b border-dotted border-slate-300 h-4 mt-1" />
                          </li>
                        ))}
                      </ol>
                    </div>
                    <p className="text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">Vật liệu / dụng cụ cung cấp: </span>
                      {(currentPlan.studentWorksheet.step1Problem?.providedMaterials || []).join(', ')}
                    </p>
                  </section>

                  {/* Bước 2: Ý tưởng (4 ô phác thảo) */}
                  <section className="space-y-2.5 border-t border-slate-200 pt-4">
                    <h4 className="text-sm font-bold text-indigo-800">2. Ý tưởng</h4>
                    <p className="text-xs text-slate-700">
                      {currentPlan.studentWorksheet.step2Ideas?.instruction}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {[1, 2, 3, 4].map((num) => (
                        <div
                          key={num}
                          className="h-32 rounded-xl border border-slate-300 p-3 text-xs font-semibold text-slate-600 bg-slate-50/40"
                        >
                          Ý tưởng {num}
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Bước 3: Lập kế hoạch */}
                  <section className="space-y-2.5 border-t border-slate-200 pt-4">
                    <h4 className="text-sm font-bold text-indigo-800">3. Lập kế hoạch</h4>
                    <p className="text-xs text-slate-700">
                      {currentPlan.studentWorksheet.step3Plan?.sketchInstruction}
                    </p>
                    <div className="h-44 rounded-xl border border-slate-300 p-3 text-xs text-slate-500 bg-slate-50/40">
                      Khung phác họa sản phẩm (vẽ hình, ghi kích thước, vật liệu và chú thích nguyên lí/kiến thức nền áp dụng)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl border border-slate-200">
                        <p className="font-bold text-slate-900 mb-1">Danh sách vật liệu cần chuẩn bị</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                          {(currentPlan.studentWorksheet.step3Plan?.requiredMaterialsHint || []).map((m, i) => (
                            <li key={i}>{m}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-3 rounded-xl border border-slate-200">
                        <p className="font-bold text-slate-900 mb-1">Phân công công việc trong nhóm</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                          {(currentPlan.studentWorksheet.step3Plan?.teamRoles || []).map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </section>

                  {/* Bước 4: Tạo dựng */}
                  <section className="space-y-2.5 border-t border-slate-200 pt-4">
                    <h4 className="text-sm font-bold text-indigo-800">4. Tạo dựng</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                        <p className="font-bold text-slate-900">Quy trình chế tạo nguyên mẫu</p>
                        <ol className="list-decimal pl-4 space-y-1 text-slate-700">
                          {(currentPlan.studentWorksheet.step4Create?.buildSteps || []).map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ol>
                      </div>
                      <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 space-y-1">
                        <p className="font-bold text-amber-900">Lưu ý an toàn khi sử dụng dụng cụ, thiết bị</p>
                        <ul className="list-disc pl-4 space-y-1 text-amber-900/90">
                          {(currentPlan.studentWorksheet.step4Create?.safetyNotes || []).map((n, i) => (
                            <li key={i}>{n}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </section>

                  {/* Bước 5: Kiểm tra */}
                  <section className="space-y-3 border-t border-slate-200 pt-4">
                    <h4 className="text-sm font-bold text-indigo-800">5. Kiểm tra</h4>
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 border-b border-slate-200">
                            <th className="p-2.5 font-bold">Câu hỏi kiểm tra thử nghiệm</th>
                            <th className="p-2.5 font-bold text-center w-20">Có</th>
                            <th className="p-2.5 font-bold text-center w-20">Chưa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {(currentPlan.studentWorksheet.step5Test?.testQuestions || []).map((q, i) => (
                            <tr key={i}>
                              <td className="p-2.5 text-slate-700">{q}</td>
                              <td className="p-2.5 text-center text-slate-400">☐</td>
                              <td className="p-2.5 text-center text-slate-400">☐</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="min-h-24 p-3 rounded-xl border border-emerald-200 bg-emerald-50/40">
                        <p className="font-bold text-emerald-900">Thành phần tốt</p>
                      </div>
                      <div className="min-h-24 p-3 rounded-xl border border-rose-200 bg-rose-50/40">
                        <p className="font-bold text-rose-900">Thành phần chưa tốt</p>
                      </div>
                    </div>
                  </section>

                  {/* Bước 6: Cải thiện */}
                  <section className="space-y-2 border-t border-slate-200 pt-4">
                    <h4 className="text-sm font-bold text-indigo-800">6. Cải thiện</h4>
                    <ul className="list-disc pl-5 space-y-2 text-xs text-slate-700">
                      {(currentPlan.studentWorksheet.step6Improve?.guidingQuestions || []).map((q, i) => (
                        <li key={i}>
                          <p>{q}</p>
                          <div className="border-b border-dotted border-slate-300 h-4 mt-1" />
                        </li>
                      ))}
                    </ul>
                  </section>

                  {/* Bước 7: Chia sẻ (Chi phí + Thuyết trình + Đánh giá chéo) */}
                  <section className="space-y-4 border-t border-slate-200 pt-4">
                    <h4 className="text-sm font-bold text-indigo-800">7. Chia sẻ</h4>

                    {/* Bảng tính chi phí 5 cột */}
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-slate-900">a) Bảng tính chi phí dự kiến sản phẩm</p>
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-100 border-b border-slate-200">
                              <th className="p-2.5 font-bold">Tên vật liệu</th>
                              <th className="p-2.5 font-bold text-center">Đơn vị tính</th>
                              <th className="p-2.5 font-bold text-right">Đơn giá</th>
                              <th className="p-2.5 font-bold text-center">Số lượng</th>
                              <th className="p-2.5 font-bold text-right">Thành tiền</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 tabular-nums">
                            {(currentPlan.studentWorksheet.step7Share?.estimatedCosts || []).map((item, idx) => (
                              <tr key={idx}>
                                <td className="p-2.5 text-slate-800">{item.name}</td>
                                <td className="p-2.5 text-center text-slate-600">{item.unit}</td>
                                <td className="p-2.5 text-right text-slate-700">{formatVnd(item.unitPrice)}</td>
                                <td className="p-2.5 text-center text-slate-700">{item.quantity}</td>
                                <td className="p-2.5 text-right font-semibold text-slate-900">
                                  {formatVnd(item.totalPrice)}
                                </td>
                              </tr>
                            ))}
                            <tr className="bg-slate-50 font-bold">
                              <td colSpan={4} className="p-2.5 text-right text-slate-900">
                                TỔNG CHI PHÍ DỰ KIẾN
                              </td>
                              <td className="p-2.5 text-right text-indigo-700">{formatVnd(totalEstimatedCost)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Dàn ý thuyết trình 6 mục a..g */}
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-slate-900">b) Dàn ý thuyết trình chia sẻ sản phẩm</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                        {(currentPlan.studentWorksheet.step7Share?.presentationOutline || []).map((sec, idx) => (
                          <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                            <p className="font-bold text-slate-900">
                              {sec.label}. {sec.title}
                            </p>
                            <p className="text-slate-600 mt-0.5">{sec.prompt}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Phiếu đánh giá chéo các nhóm (Nhóm 1..8 x 7 tiêu chí, thang 5 sao) */}
                    <div className="space-y-2 pt-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">c) Phiếu đánh giá chéo giữa các nhóm</p>
                        <p className="text-[11px] text-slate-600 flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-500" />
                          <span>Xuất sắc: 5 · Tốt: 4 · Khá: 3 · Trung bình: 2 · Yếu: 1</span>
                        </p>
                      </div>
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-100 border-b border-slate-200">
                              <th className="p-2 font-bold text-center w-10">STT</th>
                              <th className="p-2 font-bold">Tiêu chí đánh giá</th>
                              {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
                                <th key={g} className="p-2 font-bold text-center w-10">
                                  N{g}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {(currentPlan.studentWorksheet.step7Share?.peerEvaluationCriteria || [])
                              .slice(0, 7)
                              .map((crit, idx) => (
                                <tr key={idx}>
                                  <td className="p-2 text-center font-semibold tabular-nums text-slate-700">
                                    {idx + 1}
                                  </td>
                                  <td className="p-2 text-slate-800">{crit}</td>
                                  {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
                                    <td key={g} className="p-2 text-center text-slate-300">
                                      …
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            <tr className="bg-slate-50 font-bold">
                              <td colSpan={2} className="p-2 text-right text-slate-900">
                                Tổng điểm
                              </td>
                              {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
                                <td key={g} className="p-2 text-center text-slate-400">
                                  /35
                                </td>
                              ))}
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </section>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
