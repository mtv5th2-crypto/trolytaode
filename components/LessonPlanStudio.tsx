import React, { useState, useEffect, useRef } from 'react';
import FileSaver from 'file-saver';
import {
  BookOpen,
  UploadCloud,
  Sparkles,
  FileText,
  Printer,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  ShieldAlert,
  Layers,
  Clock,
  Trash2,
  FolderOpen,
  X,
  FileCheck,
  GraduationCap,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { CURRICULUM_DATA } from '../constants';
import { LessonPlan5512, LessonPlanGenerationOptions, User } from '../types';
import { generateLessonPlan5512 } from '../services/geminiService';
import { generateLessonPlan5512Docx } from '../utils/lessonPlanDocxGenerator';
import {
  findAppendix6CyberSecurityForLesson,
  ATM_GROUP_DESCRIPTIONS,
} from '../utils/cyberSecurityAppendix6';

interface Props {
  currentUser?: User | null;
  onCreateTestFromLesson?: (grade: string, topic: string, lessonTitle: string) => void;
}

const DIGITAL_DOMAINS_3456 = [
  'Miền 1: Khai thác dữ liệu và thông tin (NLS 1.1 - 1.3)',
  'Miền 2: Giao tiếp và hợp tác trong môi trường số (NLS 2.1 - 2.6)',
  'Miền 3: Sáng tạo nội dung số & Lập trình (NLS 3.1 - 3.4)',
  'Miền 4: An toàn và bảo mật thông tin số (NLS 4.1 - 4.4)',
  'Miền 5: Giải quyết vấn đề với công nghệ số (NLS 5.1 - 5.3)',
  'Miền 6: Ứng dụng Trí tuệ nhân tạo - AI (NLS 6.1 - 6.3)',
];

const CYBER_SECURITY_ATM_GROUPS = [
  'ATM1: Kiểm chứng độ tin cậy học liệu, quy trình SIFT & nhận diện tin sai lệch (Phụ lục 6)',
  'ATM2: Ứng xử văn minh, phòng vệ quấy rối/dụ dỗ/bắt nạt mạng & người quan sát tích cực (Phụ lục 6)',
  'ATM3: Bảo vệ dữ liệu cá nhân (Luật 91/2025/QH15), quyền riêng tư, phân quyền & dấu vết số (Phụ lục 6)',
  'ATM4: Phòng chống lừa đảo trực tuyến (Nhận biết – Suy xét – Hành động), mã độc, kết nối/IoT & sao lưu 3-2-1 (Phụ lục 6-7)',
  'ATM5: Cân bằng đời sống số, quản lí thời gian màn hình & giảm thiểu rác thải điện tử (Phụ lục 6)',
  'ATM6: Tôn trọng bản quyền, giấy phép phần mềm/Creative Commons & truyền thông an toàn mạng (Phụ lục 6)',
  'ATM7: An toàn, đạo đức, kiểm thử & trách nhiệm khi sử dụng Trí tuệ nhân tạo (AI) / Học máy (Phụ lục 6)',
  'ATM8: Kết nối 4 kênh hỗ trợ sự cố số (Tổng đài 111, Công an 113, Báo cáo nền tảng, Tư vấn tâm lí) & dự án cộng đồng (Phụ lục 6)',
];

const AI_MODES_2422 = [
  'Tư duy lấy con người làm trung tâm & Nhận thức nguyên lý, giới hạn của AI (CV 2422)',
  'Kỹ năng đặt câu lệnh (Prompt) & Khai thác công cụ AI hỗ trợ học tập, lập trình, gỡ lỗi, thiết kế số (CV 2422)',
  'Đạo đức AI, Kiểm chứng thông tin AI với SGK & Bảo mật dữ liệu cá nhân (CV 2422 & ATM7)',
];

const SAVED_PLANS_STORAGE_KEY = 'saved_lesson_plans_5512_v1';

// Mẫu KHBD Minh họa Phụ lục 7 (Bài 9: An toàn trên không gian mạng - Tin học 10)
const SAMPLE_APPENDIX_7_BAI_9_PLAN: LessonPlan5512 = {
  id: 'KHBD-PL7-BAI9',
  schoolName: 'TRƯỜNG THPT CHUYÊN / THPT ...',
  departmentName: 'TỔ: TOÁN - TIN HỌC',
  teacherName: 'Thầy Mai Thanh Vũ',
  subject: 'Tin học',
  grade: 'Lớp 10',
  topic: 'Chủ đề 2: Mạng máy tính và Internet',
  lessonTitle: 'BÀI 9: AN TOÀN TRÊN KHÔNG GIAN MẠNG',
  integrationSubtitle:
    '(Tích hợp Năng lực số – Mã 4.1.NC1a, 4.1.NC1b, 4.1.NC1c, 4.1.NC1d, 4.2.NC1a, 2.6.NC1b & An toàn mạng toàn diện – Nhóm ATM4 [B])',
  ppctInfo: '02 tiết (tiết 9, 10 theo PPCT – Phụ lục 6)',
  periods: 2,
  textbookName: 'Kết nối tri thức với cuộc sống',
  sourceFileName: 'MAU_KHBD_PhuLuc7_Bai9_Tin10.pdf',
  createdAt: new Date().toISOString(),
  objectives: {
    knowledge: [
      'Những nguy cơ và tác hại khi tham gia các hoạt động trên Internet một cách thiếu hiểu biết và bất cẩn và một số cách đề phòng những tác hại đó.',
      'Cách phòng vệ khi bị bắt nạt trên mạng; Cách bảo vệ dữ liệu cá nhân.',
      'Các phần mềm xấu (mã độc); Một số công cụ để phòng chống phần mềm xấu.',
    ],
    informaticsCompetencies: [
      {
        code: 'NLa',
        name: 'Nhận diện nguy cơ trên Internet',
        description:
          'Nêu được những nguy cơ và tác hại khi tham gia các hoạt động trên Internet một cách thiếu hiểu biết và bất cẩn; trình bày được một số cách đề phòng những tác hại đó.',
      },
      {
        code: 'NLb',
        name: 'Phòng vệ bắt nạt mạng và bảo vệ dữ liệu',
        description:
          'Nêu được một vài cách phòng vệ khi bị bắt nạt trên mạng; biết cách bảo vệ dữ liệu cá nhân.',
      },
      {
        code: 'NLc',
        name: 'Phòng chống phần mềm độc hại',
        description:
          'Trình bày được sơ lược về các phần mềm xấu (mã độc); biết sử dụng một số công cụ để phòng chống phần mềm xấu.',
      },
    ],
    digitalCompetencies3456: [
      {
        code: '4.1.NC1a',
        domain: 'Miền 4: An toàn và bảo mật thiết bị, nội dung số',
        indicator: 'Áp dụng được các cách khác nhau để bảo vệ thiết bị và nội dung số',
        applicationInLesson: 'Hoạt động 2.4, Hoạt động 3',
      },
      {
        code: '4.1.NC1b',
        domain: 'Miền 4: Nhận thức rủi ro và đe dọa số',
        indicator: 'Nhận thức được sự đa dạng của các rủi ro và đe dọa trong môi trường số',
        applicationInLesson: 'Hoạt động 1, Hoạt động 2.1, Hoạt động 2.2, Hoạt động 2.4',
      },
      {
        code: '4.1.NC1c',
        domain: 'Miền 4: Biện pháp an toàn và bảo mật',
        indicator: 'Áp dụng được các biện pháp an toàn và bảo mật',
        applicationInLesson: 'Hoạt động 2.2, Hoạt động 3, Hoạt động 4',
      },
      {
        code: '4.1.NC1d',
        domain: 'Miền 4: Kiểm chứng độ tin cậy và quyền riêng tư',
        indicator: 'Sử dụng được các cách thức khác nhau để quan tâm đến mức độ tin cậy và quyền riêng tư',
        applicationInLesson: 'Hoạt động 2.2',
      },
      {
        code: '4.2.NC1a',
        domain: 'Miền 4: Bảo vệ dữ liệu cá nhân và quyền riêng tư',
        indicator: 'Áp dụng được các cách thức khác nhau để bảo vệ dữ liệu cá nhân và quyền riêng tư trong môi trường số',
        applicationInLesson: 'Hoạt động 2.3, Hoạt động 3',
      },
      {
        code: '2.6.NC1b',
        domain: 'Miền 2: Quản lí và bảo vệ danh tính số',
        indicator: 'Áp dụng được các cách khác nhau để bảo vệ danh tính trực tuyến của bản thân',
        applicationInLesson: 'Hoạt động 2.3, Hoạt động 3, Hoạt động 4',
      },
    ],
    cyberSecurityCompetenciesAtm: [
      {
        atmGroup: 'Nhóm ATM4',
        level: '[B]',
        requirement:
          'Nhận diện được ít nhất ba thủ đoạn lừa đảo trực tuyến phổ biến với học sinh THPT (tuyển cộng tác viên kèm yêu cầu giấy tờ, tài khoản ngân hàng; giả danh tổ chức kèm mã QR/OTP; tài khoản người quen bị chiếm) qua dấu hiệu bất thường; vận dụng quy trình Nhận biết – Suy xét – Hành động để xử lí và hướng dẫn được người khác cách ứng phó.',
        processAndSkills:
          'Vận dụng quy trình 3 bước Nhận biết (chỉ ra dấu hiệu bất thường) – Suy xét (phân tích thủ đoạn tâm lí, nguy cơ và kiểm chứng qua kênh độc lập) – Hành động (không bấm link lạ, không cung cấp mật khẩu/OTP, lưu bằng chứng, báo cáo và hướng dẫn người thân – biểu hiện Bậc 5).',
        expectedProduct:
          'Bộ ngữ liệu "Hồ sơ tin nhắn" (6 mẫu tin nhắn giả định); Phiếu học tập số 1 "Phân tích Nhận biết – Suy xét – Hành động" (khổ A3); Bảng kiểm tự rà soát an toàn tài khoản (5 câu) & kế hoạch 3 việc; Phiếu "Sơ đồ ứng phó khi nghi thiết bị, tài khoản bị xâm nhập" và ghi chép hướng dẫn người thân.',
      },
    ],
    generalCompetencies: [
      {
        name: 'Tự chủ và tự học',
        description: 'Chủ động phân tích tình huống, tự rà soát mức độ an toàn tài khoản của bản thân.',
      },
      {
        name: 'Giao tiếp và hợp tác',
        description:
          'Thảo luận nhóm, phản biện kết quả phân tích của nhóm bạn để hoàn thành Phiếu học tập số 1 “Phân tích Nhận biết – Suy xét – Hành động”.',
      },
      {
        name: 'Giải quyết vấn đề và sáng tạo',
        description:
          'Đề xuất được chuỗi hành động ứng phó an toàn, có thứ tự, phù hợp với từng tình huống.',
      },
    ],
    aiCompetencies2422: [
      {
        competencyArea: 'Nhận diện lừa đảo công nghệ cao & AI giả mạo (CV 2422 & ATM4)',
        learningObjective:
          'Học sinh nhận thức được các thủ đoạn lừa đảo trực tuyến có thể kết hợp tin nhắn tự động hoặc giả mạo giọng nói/hình ảnh, từ đó luôn kiểm chứng qua kênh độc lập.',
        aiToolAndMethod:
          'GV kết hợp phân tích 6 mẫu thẻ "Hồ sơ tin nhắn" và nhấn mạnh quy tắc xác minh trực tiếp (gọi điện nghe giọng, hỏi GVCN, mở ứng dụng chính thức).',
        ethicalAndSafetyNote:
          'Tuyệt đối không cung cấp CCCD, số tài khoản, mã OTP hoặc mật khẩu lên bất kì đường link lạ hay công cụ trực tuyến không rõ nguồn gốc.',
      },
    ],
    qualities: [
      {
        name: 'Trách nhiệm',
        description:
          'Có ý thức bảo vệ thông tin, tài khoản của bản thân và người thân; không chia sẻ, lan truyền tin nhắn lừa đảo; cảnh báo cho người khác khi phát hiện nguy cơ.',
      },
      {
        name: 'Trung thực',
        description:
          'Không sử dụng tài khoản, thông tin của người khác; tôn trọng quyền riêng tư của bạn bè trong thảo luận.',
      },
      {
        name: 'Chăm chỉ',
        description: 'Tích cực tham gia nhiệm vụ nhóm, nhiệm vụ thực hành và nhiệm vụ về nhà.',
      },
    ],
    integratedObjective:
      'Học sinh nêu được những nguy cơ, tác hại khi tham gia các hoạt động trên Internet một cách thiếu hiểu biết, bất cẩn và cách đề phòng; trình bày được sơ lược về phần mềm độc hại và sử dụng được công cụ phòng chống (YCCĐ Tin học 10); nhận diện được ít nhất ba thủ đoạn lừa đảo trực tuyến qua dấu hiệu bất thường trên thẻ tin nhắn giả định, xử lí theo quy trình Nhận biết – Suy xét – Hành động (không bấm đường liên kết lạ, không cung cấp mật khẩu/OTP, kiểm chứng qua kênh độc lập, báo cáo) và hướng dẫn được người thân cách ứng phó (4.1.NC1b; 4.1.NC1c; 4.1.NC1d – ATM4).',
  },
  equipmentAndMaterials: {
    teacherPreparation: [
      'SGK Tin học 10 (Kết nối tri thức với cuộc sống), Bài 9, trang 43 – 48.',
      'Máy tính, máy chiếu; phòng máy có hệ điều hành Windows hoặc phần mềm phòng chống phần mềm độc hại nhà trường đang sử dụng (dùng cho Hoạt động 2.4, 3, 4 ở tiết thứ hai).',
      'Bộ ngữ liệu “Hồ sơ tin nhắn” gồm 6 mẫu tin nhắn giả định (5 mẫu lừa đảo đặc thù lứa tuổi THPT và 1 mẫu thông báo hợp lệ – mục 7.3.2), in thành thẻ cho 6 nhóm.',
      'Phiếu học tập số 1 “Phân tích Nhận biết – Suy xét – Hành động” (khổ A3), bút dạ; rubric đánh giá (mục IV).',
      'Bảng kiểm tự rà soát an toàn tài khoản (5 câu) và phiếu “Sơ đồ ứng phó khi nghi thiết bị, tài khoản bị xâm nhập” (in hoặc chiếu).',
    ],
    studentPreparation: [
      'SGK Tin học 10, vở ghi; không cần mang điện thoại cá nhân (các hoạt động không yêu cầu học sinh truy cập tài khoản thật trên lớp).',
    ],
  },
  activities: [
    {
      id: 'ACT-1',
      title: '1. Hoạt động 1: Mở đầu – Xác định vấn đề',
      durationMinutes: 5,
      objective:
        'Học sinh nhận ra Internet là môi trường mở, vừa thuận tiện vừa tiềm ẩn nhiều rủi ro, từ đó xác định vấn đề cần giải quyết của bài học: làm thế nào để nhận diện, phòng tránh và xử lí đúng các nguy cơ trên không gian mạng.',
      integrationCode:
        'NLS 4.1.NC1b (bước đầu nhận thức được sự đa dạng của rủi ro, đe dọa trong môi trường số); ATM4.',
      content:
        'Học sinh đọc đoạn mở đầu Bài 9 (SGK trang 43) và trả lời câu hỏi: “Không gian mạng là môi trường rất mở. Cần tự bảo vệ mình như thế nào?”; GV khảo sát nhanh bằng giơ tay: “Trong tháng vừa qua, em có nhận được tin nhắn, quảng cáo hay lời mời nào mà em thấy đáng ngờ không?” (chỉ giơ tay, không yêu cầu kể chi tiết).',
      product: 'Câu trả lời cá nhân của học sinh; kết quả khảo sát nhanh của lớp.',
      implementation: {
        step1TransferTask: 'GV chiếu đoạn mở đầu Bài 9, nêu câu hỏi và tiến hành khảo sát giơ tay.',
        step2PerformTask: 'HS suy nghĩ độc lập 1 phút.',
        step3ReportDiscuss: 'GV gọi 2 – 3 HS trả lời; HS khác bổ sung.',
        step4ConcludeJudge:
          'GV nhận xét, dẫn dắt: phần lớn lớp đã từng gặp tin nhắn, lời mời đáng ngờ; vậy làm thế nào để nhận diện, phòng tránh và xử lí đúng? Đó là vấn đề bài học cần giải quyết.',
      },
      digitalCompetencyIntegration3456:
        'NLS 4.1.NC1b: Bước đầu nhận thức được sự đa dạng của rủi ro, đe dọa trong môi trường số.',
      cyberSecurityIntegrationAtm:
        'Nhóm ATM4 [B]: Khơi gợi nhận thức thực tế về các tin nhắn, lời mời đáng ngờ trên không gian mạng mà không xâm phạm quyền riêng tư của học sinh.',
      aiIntegration2422:
        'Nhận diện các tin nhắn quảng cáo/lừa đảo tự động phát tán hàng loạt trên môi trường Internet.',
    },
    {
      id: 'ACT-2-1',
      title: '2.1. Hoạt động 2.1: Tìm hiểu nguy cơ và tác hại khi tham gia Internet',
      durationMinutes: 8,
      objective:
        'Học sinh nêu được năm nhóm nguy cơ trên mạng theo SGK (tin giả, tin phản văn hoá; lừa đảo trên mạng; lộ thông tin cá nhân; bắt nạt trên không gian mạng; nghiện mạng) và tác hại tương ứng; lấy được ví dụ về nguy cơ khi kết bạn, xem tin tức, tải phần mềm.',
      integrationCode: 'NLS 4.1.NC1b; ATM4.',
      content:
        'HS đọc mục 1 SGK trang 43 – 44, liệt kê năm nhóm nguy cơ trên mạng và thực hiện Hoạt động 1 SGK (mỗi nhóm cho một ví dụ về một trong ba tình huống: kết bạn, xem tin tức, tải phần mềm).',
      product: 'Bảng liệt kê năm nhóm nguy cơ, tác hại và ví dụ của nhóm.',
      implementation: {
        step1TransferTask:
          'GV chia lớp thành 6 nhóm (6 – 7 HS/nhóm, giữ nguyên nhóm cho nội dung 2.2 và Hoạt động 4), giao nhiệm vụ đọc SGK và thực hiện Hoạt động 1 SGK.',
        step2PerformTask: 'Các nhóm đọc SGK, thảo luận trong 5 phút.',
        step3ReportDiscuss: 'Đại diện 2 nhóm trình bày nhanh; các nhóm khác bổ sung ví dụ.',
        step4ConcludeJudge:
          'GV chuẩn hoá năm nhóm nguy cơ (SGK); nhấn mạnh lừa đảo trực tuyến là nguy cơ gây hậu quả trực tiếp về tài khoản, tài chính và chuyển sang nội dung 2.2.',
      },
      digitalCompetencyIntegration3456:
        'NLS 4.1.NC1b: Phân loại được 5 nhóm rủi ro và đe dọa phổ biến khi tham gia Internet.',
      cyberSecurityIntegrationAtm:
        'Nhóm ATM4 [B]: Xác định lừa đảo trực tuyến và lộ thông tin cá nhân là nguy cơ trọng tâm cần rèn luyện kĩ năng ứng phó.',
      aiIntegration2422:
        'Lưu ý nguy cơ tin giả, tin sai lệch do công cụ tự động tạo ra khi xem tin tức trên mạng.',
    },
    {
      id: 'ACT-2-2',
      title: '2.2. Hoạt động 2.2: “Phòng phân tích tin nhắn: Nhận biết – Suy xét – Hành động” (Trọng tâm tích hợp)',
      durationMinutes: 22,
      psychologicalSafetyNote:
        'Các mẫu tin nhắn là giả định, không dùng tên thật của ngân hàng, cơ sở giáo dục, cá nhân; GV không yêu cầu học sinh kể lại trải nghiệm bị lừa đảo của bản thân hay gia đình trước lớp. Nếu học sinh tự nguyện chia sẻ, GV tiếp nhận không phán xét và trao đổi riêng khi cần.',
      objective:
        'Học sinh nhận diện được ít nhất ba thủ đoạn lừa đảo trực tuyến phổ biến với học sinh THPT (tuyển cộng tác viên kèm yêu cầu giấy tờ, tài khoản ngân hàng; giả danh tổ chức kèm mã QR/OTP; tài khoản người quen bị chiếm) qua dấu hiệu bất thường; phân biệt được tin nhắn lừa đảo với thông báo bảo mật hợp lệ nhờ kiểm chứng qua kênh độc lập; lập được chuỗi hành động ứng phó theo quy trình Nhận biết – Suy xét – Hành động và viết được lời khuyên hướng dẫn người thân cách ứng phó.',
      integrationCode:
        'NLS 4.1.NC1b (Nhận biết), 4.1.NC1d (Suy xét – kiểm chứng độ tin cậy), 4.1.NC1c (Hành động); Yêu cầu An toàn mạng toàn diện – Nhóm ATM4 [B].',
      content:
        'Các nhóm phân tích 2 mẫu tin nhắn giả định được giao theo ba bước Nhận biết – Suy xét – Hành động và viết lời khuyên cho người thân.',
      product:
        'Phiếu học tập số 1 “Phân tích Nhận biết – Suy xét – Hành động” do các nhóm hoàn thành, chỉ rõ kết luận (lừa đảo/hợp lệ), dấu hiệu bất thường, thủ đoạn tâm lí bị khai thác, cách kiểm chứng, chuỗi hành động an toàn và lời khuyên cho người thân.',
      implementation: {
        step1TransferTask:
          'Mỗi nhóm nhận 2 thẻ “Hồ sơ tin nhắn” (Nhóm 1: Mẫu 1, 6; Nhóm 2: Mẫu 2, 4; Nhóm 3: Mẫu 3, 5; Nhóm 4: Mẫu 1, 3; Nhóm 5: Mẫu 2, 5; Nhóm 6: Mẫu 4, 6 – mỗi mẫu được hai nhóm phân tích độc lập để đối chiếu). Nhóm kết luận mẫu nào là lừa đảo, mẫu nào hợp lệ, hoàn thành Phiếu học tập số 1 theo ba cột Nhận biết – Suy xét – Hành động và viết một câu lời khuyên gửi người thân.',
        step2PerformTask:
          'HS làm việc nhóm trong 12 phút; khoanh tròn các dấu hiệu bất thường trực tiếp trên thẻ tin nhắn; thống nhất chuỗi hành động theo đúng thứ tự. GV quan sát, gợi ý cho nhóm còn lúng túng bằng câu hỏi: “Tin nhắn muốn em làm gì? Vì sao lại gấp như vậy? Em có thể kiểm tra điều này qua kênh nào khác?”',
        step3ReportDiscuss:
          'Các nhóm dán phiếu lên bảng. Đại diện 3 nhóm trình bày (ưu tiên các cặp nhóm cùng phân tích một mẫu để so sánh). Các nhóm khác phản biện, đặc biệt với Mẫu 6: “Có phải mọi thông báo bảo mật đều là lừa đảo? Dựa vào đâu để phân biệt?”',
        step4ConcludeJudge:
          'GV nhận xét, chuẩn hoá quy trình Nhận biết – Suy xét – Hành động; chốt nguyên tắc: không cung cấp mã OTP, mật khẩu cho bất kì ai; luôn kiểm chứng qua kênh độc lập; khi đã lỡ cung cấp thông tin, hành động ngay (đổi mật khẩu, liên hệ ngân hàng/nhà cung cấp dịch vụ, báo người lớn). GV dùng Phiếu học tập số 1 của các nhóm và rubric (mục IV) để nhận xét mức độ đạt yêu cầu ATM4 và các chỉ báo 4.1.NC1b, 4.1.NC1d, 4.1.NC1c trong đánh giá thường xuyên; không lập hồ sơ minh chứng riêng.',
      },
      digitalCompetencyIntegration3456:
        'NLS 4.1.NC1b (Nhận biết dấu hiệu), NLS 4.1.NC1d (Suy xét – kiểm chứng độ tin cậy qua kênh độc lập), NLS 4.1.NC1c (Hành động bảo mật an toàn).',
      cyberSecurityIntegrationAtm:
        'Nhóm ATM4 [B]: Hoàn thành Phiếu học tập số 1 phân tích 6 mẫu "Hồ sơ tin nhắn" (5 mẫu lừa đảo + 1 mẫu hợp lệ) theo đúng 3 bước Nhận biết – Suy xét – Hành động và viết lời khuyên cho người thân.',
      aiIntegration2422:
        'Phân biệt thông báo hệ thống tự động hợp lệ trong ứng dụng (Mẫu 6) với tin nhắn giả mạo đính kèm đường link rút gọn/mã QR độc hại.',
    },
    {
      id: 'ACT-2-3',
      title: '2.3. Hoạt động 2.3: Bảo vệ dữ liệu cá nhân và phòng vệ khi bị bắt nạt trên mạng',
      durationMinutes: 10,
      objective:
        'Học sinh nêu được các biện pháp bảo vệ thông tin cá nhân, tài khoản (mật khẩu mạnh, không dùng chung, xác thực hai lớp, không chia sẻ mã OTP, đăng xuất khi dùng máy chung) và một vài cách phòng vệ khi bị bắt nạt trên mạng; chỉ ra được các tình huống có thể làm lộ mật khẩu tài khoản.',
      integrationCode: 'NLS 4.2.NC1a, 2.6.NC1b; ATM4.',
      content:
        'HS đọc hai khung biện pháp trong SGK (bảo vệ thông tin cá nhân; phòng chống hành vi bắt nạt) và trả lời câu hỏi (1) SGK trang 44: Đưa ra một số tình huống có thể làm lộ mật khẩu tài khoản.',
      product: 'Câu trả lời của học sinh ghi vào vở.',
      implementation: {
        step1TransferTask:
          'GV giao câu hỏi SGK, yêu cầu HS làm theo kĩ thuật suy nghĩ – cặp đôi – chia sẻ.',
        step2PerformTask: 'HS đọc SGK và suy nghĩ cá nhân 3 phút, trao đổi cặp đôi 3 phút.',
        step3ReportDiscuss:
          'GV gọi 1 – 2 cặp trình bày (ví dụ tình huống lộ mật khẩu: ghi mật khẩu ở nơi người khác đọc được; quên đăng xuất ở máy tính dùng chung; đăng nhập qua Wi-Fi công cộng; nhập mật khẩu vào trang giả mạo; dùng một mật khẩu cho nhiều tài khoản).',
        step4ConcludeJudge:
          'GV chốt các biện pháp bảo vệ thông tin cá nhân, tài khoản và 5 việc nên làm khi bị bắt nạt trên mạng (không đáp trả, lưu bằng chứng, chia sẻ với bố mẹ/thầy cô, chặn và báo cáo, báo cơ quan công an khi sự việc nghiêm trọng). Cuối tiết thứ nhất, GV dặn HS đọc trước mục 2 SGK (Phần mềm độc hại).',
      },
      digitalCompetencyIntegration3456:
        'NLS 4.2.NC1a (Bảo vệ dữ liệu cá nhân và quyền riêng tư), NLS 2.6.NC1b (Bảo vệ danh tính trực tuyến của bản thân).',
      cyberSecurityIntegrationAtm:
        'Nhóm ATM4 [B]: Thực hành nhận diện 5 tình huống lộ mật khẩu và 5 nguyên tắc tự vệ khi bị bắt nạt trên không gian mạng.',
      aiIntegration2422:
        'Bảo mật thông tin tài khoản và không chia sẻ dữ liệu nhạy cảm lên các nền tảng trực tuyến.',
    },
    {
      id: 'ACT-2-4',
      title: '2.4. Hoạt động 2.4: Tìm hiểu phần mềm độc hại',
      durationMinutes: 12,
      objective:
        'Học sinh trình bày được sơ lược về phần mềm độc hại (virus, worm, trojan và các dạng spyware, keylogger, backdoor, rootkit), tác hại và cách phòng chống; nhận ra đường liên kết, tệp đính kèm lạ trong tin nhắn lừa đảo cũng là con đường phát tán phần mềm độc hại.',
      integrationCode: 'NLS 4.1.NC1b, 4.1.NC1a; ATM4.',
      content:
        'HS trả lời câu hỏi Hoạt động 2 SGK trang 44 (“Em hiểu gì về virus máy tính? Có phải tất cả phần mềm độc hại đều là virus?”); đọc mục 2 SGK trang 44 – 46 (cơ chế hoạt động; tác hại qua các ví dụ Melissa, Code Red, WannaCry, tấn công từ chối dịch vụ; biện pháp phòng chống) và hoàn thành bảng tổng kết ba loại phần mềm độc hại.',
      product:
        'Bảng tổng kết theo cặp: Virus – không hoàn chỉnh (đoạn mã gắn vào phần mềm khác), lây khi chạy phần mềm đã nhiễm, phá hoại phần mềm, dữ liệu; Worm – phần mềm hoàn chỉnh, tự lây qua lỗ hổng bảo mật hoặc lừa người dùng chạy, lây lan nhanh, có thể gây quá tải hệ thống; Trojan – phần mềm hoàn chỉnh, không tự lây (người dùng bị lừa cài đặt), đánh cắp thông tin, chiếm quyền điều khiển máy.',
      implementation: {
        step1TransferTask:
          'Đầu tiết thứ hai, GV nêu câu hỏi Hoạt động 2 SGK, mời 1 – 2 HS trả lời nhanh; sau đó giao nhiệm vụ đọc SGK và hoàn thành bảng tổng kết theo cặp.',
        step2PerformTask: 'HS đọc SGK, thảo luận cặp đôi 7 phút.',
        step3ReportDiscuss:
          'Đại diện 2 cặp trình bày bảng tổng kết; lớp nhận xét. GV liên hệ nội dung 2.2: đường liên kết lạ trong Mẫu 4, Mẫu 5 cũng là con đường phát tán phần mềm độc hại.',
        step4ConcludeJudge:
          'GV chốt Hộp kiến thức: không tải, sao chép phần mềm không rõ nguồn; không mở liên kết, tệp đính kèm khi chưa rõ nguồn gốc (kể cả từ bạn bè – cần xác minh qua kênh khác); không để lộ mật khẩu; sử dụng phần mềm phòng chống phần mềm độc hại.',
      },
      digitalCompetencyIntegration3456:
        'NLS 4.1.NC1b (Nhận thức cơ chế lây lan của Virus, Worm, Trojan), NLS 4.1.NC1a (Biện pháp bảo vệ thiết bị và nội dung số).',
      cyberSecurityIntegrationAtm:
        'Nhóm ATM4 [B]: Kết nối trực tiếp nguy cơ bấm vào đường liên kết lạ trong tin nhắn lừa đảo (Mẫu 4, Mẫu 5) với nguy cơ nhiễm Trojan/Spyware đánh cắp tài khoản.',
      aiIntegration2422:
        'Hiểu cơ chế phần mềm bảo mật hiện đại cập nhật mẫu nhận diện tự động để phát hiện mã độc mới.',
    },
    {
      id: 'ACT-3',
      title: '3. Hoạt động 3: Luyện tập',
      durationMinutes: 20,
      objective:
        'Học sinh sử dụng được phần mềm phòng chống phần mềm độc hại để thiết lập tuỳ chọn và quét virus; tự rà soát được mức độ an toàn của một tài khoản quan trọng theo bảng kiểm và lập được kế hoạch ba việc cải thiện.',
      integrationCode: 'NLS 4.1.NC1a, 4.1.NC1c, 2.6.NC1b, 4.2.NC1a; ATM4.',
      content:
        '- Nhiệm vụ 1 (theo cặp, 13 phút): Thực hiện phần THỰC HÀNH SGK trang 46 – 48: mở Windows Security > Virus & threat protection; tìm hiểu các kiểu quét (Quick scan, Full scan, Custom scan); quét nhanh hệ thống và quét một thư mục bằng lệnh Scan with Microsoft Defender; trả lời câu Luyện tập 2 SGK trang 48.\n- Nhiệm vụ 2 (cá nhân, 7 phút): Tự đánh giá (trên giấy, không đăng nhập) một tài khoản quan trọng nhất của mình theo bảng kiểm 5 câu (mật khẩu riêng, đủ mạnh; đã bật xác thực hai lớp; thư/số điện thoại khôi phục còn dùng được; đã kiểm tra thiết bị đăng nhập; không dùng chung mật khẩu với tài khoản khác) – chỉ đánh dấu Có/Chưa, không ghi mật khẩu hay tên tài khoản; HS chưa có tài khoản riêng đánh giá một tài khoản giả định do GV mô tả; viết ba việc sẽ làm trong tuần.',
      product:
        'Ảnh chụp màn hình kết quả quét nộp vào thư mục lớp; câu trả lời Luyện tập 2 (các trường hợp có thể bị nhiễm phần mềm độc hại và biện pháp phòng chống tương ứng); phiếu tự rà soát và kế hoạch ba việc (HS tự giữ, chỉ chia sẻ khi tự nguyện).',
      implementation: {
        step1TransferTask:
          'GV làm mẫu trên máy chiếu các bước truy cập chức năng bảo vệ, giao Nhiệm vụ 1; sau đó chiếu bảng kiểm 5 câu và giao Nhiệm vụ 2.',
        step2PerformTask:
          'HS thực hành theo cặp trên máy tính, GV quan sát, hỗ trợ; HS làm bảng kiểm cá nhân trên giấy, không đăng nhập tài khoản cá nhân trên máy phòng thực hành.',
        step3ReportDiscuss:
          'GV mời 1 – 2 HS trình bày kết quả quét và giải thích ý nghĩa các kiểu quét; mời 2 HS tự nguyện chia sẻ kế hoạch ba việc (không chia sẻ thông tin tài khoản).',
        step4ConcludeJudge:
          'GV nhận xét, nhấn mạnh việc cập nhật hệ điều hành và mẫu nhận diện virus thường xuyên; không tắt phần mềm bảo vệ để cài phần mềm không rõ nguồn; dùng mật khẩu riêng, đủ mạnh kết hợp xác thực hai lớp.',
      },
      digitalCompetencyIntegration3456:
        'NLS 4.1.NC1a, 4.1.NC1c, 2.6.NC1b, 4.2.NC1a: Thực hành quét mã độc bằng Windows Security và tự rà soát bảo mật tài khoản.',
      cyberSecurityIntegrationAtm:
        'Nhóm ATM4 [B]: Sản phẩm Bảng kiểm tự rà soát an toàn tài khoản (5 câu) trên giấy (đảm bảo tuyệt đối không đăng nhập tài khoản thật trên máy phòng thực hành) và kế hoạch 3 việc cải thiện.',
      aiIntegration2422:
        'Rèn luyện thói quen kiểm tra bảo mật định kì và bảo vệ thông tin định danh cá nhân.',
    },
    {
      id: 'ACT-4',
      title: '4. Hoạt động 4: Vận dụng (13 phút trên lớp và nhiệm vụ về nhà)',
      durationMinutes: 13,
      objective:
        'Học sinh vận dụng kiến thức cả bài để lập phương án ứng phó khi nghi thiết bị, tài khoản bị xâm nhập (nhận diện dấu hiệu bị xâm phạm, khôi phục tài khoản); hướng dẫn được người thân nhận diện và ứng phó với một thủ đoạn lừa đảo đã học (biểu hiện Bậc 5); mở rộng hiểu biết về tấn công mạng.',
      integrationCode:
        'NLS 4.1.NC1c, 2.6.NC1b; ATM4 (biểu hiện Bậc 5: hướng dẫn được người khác cách ứng phó).',
      content:
        '- Trên lớp: Các nhóm lập “Sơ đồ ứng phó khi nghi máy tính hoặc tài khoản bị xâm nhập” theo Nhận biết – Suy xét – Hành động: nêu ít nhất ba dấu hiệu bị xâm phạm (đăng nhập từ thiết bị lạ; nhận mã OTP hoặc thông báo đổi mật khẩu mà mình không yêu cầu; tin nhắn tự gửi đi; xuất hiện ứng dụng lạ) và các bước xử lí (ngắt kết nối mạng, quét phần mềm độc hại, đổi mật khẩu từ một thiết bị an toàn khác, đăng xuất các phiên đăng nhập lạ, bật xác thực hai lớp, báo cáo nền tảng, thông báo cho người liên hệ, báo người có trách nhiệm).\n- Về nhà: (1) Hướng dẫn một người thân nhận diện và ứng phó với một thủ đoạn lừa đảo đã học, ghi chép ngắn (thủ đoạn đã hướng dẫn, lời khuyên, phản hồi của người thân); (2) thực hiện Vận dụng 1 hoặc 2 SGK trang 48 (tìm hiểu tấn công từ chối dịch vụ hoặc một loại worm), sử dụng ít nhất hai nguồn tin cậy và ghi nguồn; (3) trả lời câu hỏi (2) SGK trang 44.',
      product:
        'Sơ đồ ứng phó của nhóm; ghi chép ngắn về việc hướng dẫn người thân; bài tìm hiểu ngắn có ghi nguồn (nộp ở tiết học sau).',
      implementation: {
        step1TransferTask:
          'GV giao nhiệm vụ lập sơ đồ ứng phó (giữ nguyên nhóm như nội dung 2.2) và nhiệm vụ về nhà.',
        step2PerformTask: 'HS làm việc nhóm 7 phút.',
        step3ReportDiscuss: 'Đại diện 1 nhóm trình bày sơ đồ; các nhóm khác bổ sung.',
        step4ConcludeJudge:
          'GV tổng kết Bài 9 bằng sơ đồ: Nguy cơ – Dấu hiệu – Nhận biết – Suy xét – Hành động – Phòng chống phần mềm độc hại; dặn dò HS hoàn thành nhiệm vụ về nhà. Ở tiết học sau, GV dùng ghi chép hướng dẫn người thân làm minh chứng bổ sung cho tiêu chí 4 của rubric (biểu hiện Bậc 5).',
      },
      digitalCompetencyIntegration3456:
        'NLS 4.1.NC1c, 2.6.NC1b: Thiết lập quy trình khôi phục tài khoản và bảo vệ danh tính số khi có sự cố.',
      cyberSecurityIntegrationAtm:
        'Nhóm ATM4 [B] (Biểu hiện Bậc 5): Lập Sơ đồ ứng phó khi nghi thiết bị/tài khoản bị xâm nhập và trực tiếp hướng dẫn người thân cách nhận diện, phòng tránh lừa đảo.',
      aiIntegration2422:
        'Tra cứu mở rộng về tấn công DoS/Worm từ ít nhất 2 nguồn tin cậy và ghi rõ nguồn trích dẫn.',
    },
  ],
  assessmentRubric: [
    {
      criteria: '1. NHẬN BIẾT – Nhận diện dấu hiệu (4.1.NC1b; ATM4)',
      levelGood:
        'Kết luận đúng cả 2 mẫu; nêu được từ 3 dấu hiệu bất thường trở lên mỗi mẫu lừa đảo.',
      levelFair: 'Kết luận đúng cả 2 mẫu; nêu được 2 dấu hiệu mỗi mẫu.',
      levelPass: 'Kết luận đúng; nêu được 1 dấu hiệu chính.',
      levelNeedEffort: 'Kết luận sai hoặc không chỉ ra dấu hiệu nào.',
    },
    {
      criteria: '2. SUY XÉT – Phân tích thủ đoạn và kiểm chứng (4.1.NC1d; ATM4)',
      levelGood:
        'Gọi tên đúng thủ đoạn tâm lí, nêu nguy cơ cụ thể và cách kiểm chứng qua kênh độc lập phù hợp.',
      levelFair: 'Gọi tên đúng thủ đoạn và nêu được cách kiểm chứng.',
      levelPass: 'Nêu được thủ đoạn hoặc cách kiểm chứng.',
      levelNeedEffort: 'Không nêu được thủ đoạn và cách kiểm chứng.',
    },
    {
      criteria: '3. HÀNH ĐỘNG – Hành động an toàn (4.1.NC1c; ATM4)',
      levelGood:
        'Chuỗi hành động đầy đủ, đúng thứ tự; có xử lí trường hợp đã lỡ cung cấp thông tin.',
      levelFair: 'Chuỗi hành động đúng, còn thiếu một bước.',
      levelPass:
        'Nêu được hành động an toàn cơ bản (không bấm, không gửi, báo người lớn).',
      levelNeedEffort: 'Đề xuất hành động gây thêm rủi ro hoặc không đề xuất.',
    },
    {
      criteria: '4. Hướng dẫn người khác (biểu hiện Bậc 5; ATM4)',
      levelGood:
        'Lời khuyên đúng, nêu được cả dấu hiệu nhận diện và việc cần làm, ngắn gọn, phù hợp người nhận, dễ ghi nhớ.',
      levelFair: 'Lời khuyên đúng nhưng còn dài hoặc chưa phù hợp người nhận.',
      levelPass: 'Lời khuyên đúng một phần (chỉ nêu dấu hiệu hoặc chỉ nêu việc cần làm).',
      levelNeedEffort: 'Không có hoặc lời khuyên sai.',
    },
  ],
  rubricConclusionRule:
    'Nhóm đạt yêu cầu ATM4 và chỉ báo 4.1.NC1b, 4.1.NC1d, 4.1.NC1c khi đạt từ mức Đạt trở lên ở cả bốn tiêu chí; tiêu chí 4 đồng thời là minh chứng cho biểu hiện Bậc 5 (hướng dẫn người khác cách ứng phó). Kết quả dùng để nhận xét trong đánh giá thường xuyên (Thông tư số 22/2021/TT-BGDĐT), không quy đổi điểm, không lập hồ sơ minh chứng riêng.',
  worksheetSampleAnswers: [
    {
      sampleAndConclusion: 'Mẫu 1\n❌ Lừa đảo',
      recognizeSigns:
        '- Thu nhập cao bất hợp lí, việc nhẹ.\n- Đòi ảnh CCCD, số tài khoản.\n- Tạo khan hiếm: “chỉ 10 bạn hôm nay”.',
      considerTacticsAndVerify:
        'Đánh vào lòng tham và áp lực thời gian. Nguy cơ: bị dùng giấy tờ, tài khoản để nhận tiền lừa đảo; cho mượn, mua bán tài khoản ngân hàng có thể bị xử lí theo pháp luật. Kiểm chứng: tra cứu pháp nhân, hỏi người lớn.',
      safeActionSequence:
        'Không gửi thông tin → chụp màn hình lưu bằng chứng → chặn, báo cáo tài khoản → báo cha mẹ/GVCN.',
      adviceForRelatives:
        '“Việc làm thật không bao giờ đòi ảnh CCCD và số tài khoản qua tin nhắn.”',
    },
    {
      sampleAndConclusion: 'Mẫu 2\n❌ Lừa đảo',
      recognizeSigns:
        '- Giả danh “Phòng Đào tạo”.\n- Mã QR lạ; đòi mã OTP.\n- Hạn chót gấp “trước 17h”.',
      considerTacticsAndVerify:
        'Giả danh tổ chức tin cậy, đánh vào lòng tham. Nguy cơ: mất tiền trong tài khoản. Kiểm chứng: hỏi trực tiếp GVCN, xem thông báo trên kênh chính thức của trường.',
      safeActionSequence:
        'Không quét mã, không nhập OTP → lưu bằng chứng → báo cáo tin nhắn rác → báo GVCN để nhà trường cảnh báo chung.',
      adviceForRelatives:
        '“Không ai được hỏi mã OTP của con, kể cả thầy cô hay ngân hàng.”',
    },
    {
      sampleAndConclusion: 'Mẫu 3\n❌ Lừa đảo',
      recognizeSigns:
        '- Nhờ chuyển tiền gấp.\n- Tài khoản nhận mang tên người khác.\n- Né tránh gọi điện.',
      considerTacticsAndVerify:
        'Tài khoản người quen đã bị chiếm; khai thác lòng tin và sự khẩn cấp. Kiểm chứng: gọi điện thoại trực tiếp hoặc gặp mặt bạn.',
      safeActionSequence:
        'Không chuyển tiền, không trả lời thêm → lưu bằng chứng → báo cáo tài khoản trên nền tảng → báo cho bạn biết tài khoản bị chiếm để khôi phục, cảnh báo nhóm bạn chung.',
      adviceForRelatives:
        '“Ai nhắn mượn tiền, hãy gọi điện nghe giọng trước khi chuyển.”',
    },
    {
      sampleAndConclusion: 'Mẫu 4\n❌ Lừa đảo',
      recognizeSigns:
        '- Quà miễn phí hấp dẫn.\n- Đường liên kết rút gọn.\n- Đòi đăng nhập qua trang lạ.',
      considerTacticsAndVerify:
        'Đánh vào lòng tham; trang giả mạo đánh cắp mật khẩu. Kiểm chứng: chỉ nhận quà trong ứng dụng, trang chính thức của trò chơi.',
      safeActionSequence:
        'Không bấm link → lưu bằng chứng → báo cáo tin nhắn → nếu đã đăng nhập: đổi mật khẩu ngay, bật xác thực hai lớp, báo người lớn.',
      adviceForRelatives:
        '“Quà thật nằm trong game, không nằm ở đường link lạ.”',
    },
    {
      sampleAndConclusion: 'Mẫu 5\n❌ Lừa đảo',
      recognizeSigns:
        '- Dọa xoá tài khoản trong 24h.\n- Tên miền không chính thức.\n- Đòi đăng nhập qua link.',
      considerTacticsAndVerify:
        'Đánh vào nỗi sợ; trang giả mạo đánh cắp tài khoản. Kiểm chứng: tự mở ứng dụng chính thức, xem mục thông báo/hỗ trợ.',
      safeActionSequence:
        'Không bấm link → lưu bằng chứng (chụp màn hình, giữ nguyên thư) → báo cáo thư lừa đảo → tự mở ứng dụng chính thức để kiểm tra.',
      adviceForRelatives:
        '“Bị dọa khoá tài khoản thì tự mở ứng dụng kiểm tra, đừng bấm link trong thư.”',
    },
    {
      sampleAndConclusion: 'Mẫu 6\n✅ Hợp lệ',
      recognizeSigns:
        '- Hiển thị trong chính ứng dụng.\n- Không kèm link, không đòi thông tin.\n- Hướng dẫn tự vào Cài đặt.',
      considerTacticsAndVerify:
        'Đây là cảnh báo bảo mật thông thường. Nguy cơ thật (nếu không phải mình đăng nhập): tài khoản bị xâm nhập. Kiểm chứng: xem danh sách thiết bị đăng nhập trong ứng dụng.',
      safeActionSequence:
        'Nếu là mình: không cần làm gì. Nếu không phải mình: đổi mật khẩu, đăng xuất thiết bị lạ, bật xác thực hai lớp.',
      adviceForRelatives:
        '“Cảnh báo thật chỉ bảo mình tự vào cài đặt, không bắt bấm link hay gửi mã.”',
    },
  ],
};

export const LessonPlanStudio: React.FC<Props> = ({
  currentUser,
  onCreateTestFromLesson,
}) => {
  const grades = Object.keys(CURRICULUM_DATA);
  const [selectedGrade, setSelectedGrade] = useState<string>('Lớp 10');
  const topicsForGrade = Object.keys(CURRICULUM_DATA[selectedGrade] || {});
  const [selectedTopic, setSelectedTopic] = useState<string>(
    topicsForGrade.find((t) => t.toLowerCase().includes('mạng máy tính')) || topicsForGrade[0] || ''
  );
  const lessonsForTopic = (CURRICULUM_DATA[selectedGrade]?.[selectedTopic] || []).filter(
    (l) => !l.toLowerCase().includes('tất cả các bài')
  );
  const [selectedLesson, setSelectedLesson] = useState<string>(
    lessonsForTopic.find((l) => l.toLowerCase().includes('bài 9')) || lessonsForTopic[0] || ''
  );
  const [customLessonTitle, setCustomLessonTitle] = useState<string>('');
  const [periods, setPeriods] = useState<number>(2);

  // School & Teacher Info (Phụ lục IV - CV 5512)
  const [schoolName, setSchoolName] = useState<string>('TRƯỜNG THPT ...');
  const [departmentName, setDepartmentName] = useState<string>('TỔ: TOÁN - TIN HỌC');
  const [teacherName, setTeacherName] = useState<string>(
    currentUser?.fullName || 'Thầy Mai Thanh Vũ'
  );

  // CV 3456, An toàn mạng (Phụ lục 6-7) & CV 2422 checkboxes
  const [selectedDomains3456, setSelectedDomains3456] = useState<string[]>(DIGITAL_DOMAINS_3456);
  const [selectedAtmGroups, setSelectedAtmGroups] = useState<string[]>(CYBER_SECURITY_ATM_GROUPS);
  const [selectedAiModes2422, setSelectedAiModes2422] = useState<string[]>(AI_MODES_2422);
  const [additionalInstructions, setAdditionalInstructions] = useState<string>('');

  // Attached SGK File state
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generated Plan & Saved Evidence History
  const [lessonPlan, setLessonPlan] = useState<LessonPlan5512 | null>(null);
  const [savedPlans, setSavedPlans] = useState<LessonPlan5512[]>([]);
  const [showSavedList, setShowSavedList] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isExportingWord, setIsExportingWord] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Tra cứu tự động chỉ số Phụ lục 6 (NLS + ATM) cho bài học đang chọn
  const currentAppendix6Mapping = findAppendix6CyberSecurityForLesson(
    selectedGrade,
    customLessonTitle.trim() || selectedLesson
  );

  useEffect(() => {
    if (currentUser?.fullName) {
      setTeacherName(currentUser.fullName);
    }
  }, [currentUser?.fullName]);

  // Load & synchronize saved lesson plans between localStorage and server (PC <-> Mobile)
  const syncLessonPlansWithServer = async (autoSelectLatest = false) => {
    let localPlans: LessonPlan5512[] = [];
    try {
      const raw = localStorage.getItem(SAVED_PLANS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          localPlans = parsed;
          setSavedPlans(parsed);
        }
      }
    } catch (_) {}

    try {
      if (localPlans.length > 0) {
        const res = await fetch('/api/lesson-plans/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localPlans),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.plans)) {
            setSavedPlans(data.plans);
            try {
              localStorage.setItem(SAVED_PLANS_STORAGE_KEY, JSON.stringify(data.plans));
            } catch (_) {}
            if (autoSelectLatest && data.plans.length > 0) {
              setLessonPlan((curr) => curr || data.plans[0]);
            }
            return;
          }
        }
      }

      const res = await fetch(`/api/lesson-plans?_t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const serverPlans = await res.json();
        if (Array.isArray(serverPlans)) {
          setSavedPlans(serverPlans);
          try {
            localStorage.setItem(SAVED_PLANS_STORAGE_KEY, JSON.stringify(serverPlans));
          } catch (_) {}
          if (autoSelectLatest && serverPlans.length > 0) {
            setLessonPlan((curr) => curr || serverPlans[0]);
          }
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    syncLessonPlansWithServer(true);

    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/events');
      es.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (
            parsed.type === 'lesson_plan:created' ||
            parsed.type === 'lesson_plan:updated' ||
            parsed.type === 'lesson_plan:deleted'
          ) {
            syncLessonPlansWithServer(parsed.type === 'lesson_plan:created');
          }
        } catch (_) {}
      };
    } catch (_) {}

    const handleWakeSync = () => {
      if (document.visibilityState === 'visible') {
        syncLessonPlansWithServer(false);
      }
    };

    document.addEventListener('visibilitychange', handleWakeSync);
    window.addEventListener('pageshow', handleWakeSync);
    window.addEventListener('focus', handleWakeSync);
    window.addEventListener('online', handleWakeSync);

    return () => {
      if (es) es.close();
      document.removeEventListener('visibilitychange', handleWakeSync);
      window.removeEventListener('pageshow', handleWakeSync);
      window.removeEventListener('focus', handleWakeSync);
      window.removeEventListener('online', handleWakeSync);
    };
  }, []);

  const savePlanToEvidenceStore = (plan: LessonPlan5512) => {
    setSavedPlans((prev) => {
      const filtered = prev.filter((p) => p.id !== plan.id);
      const next = [plan, ...filtered].slice(0, 50);
      try {
        localStorage.setItem(SAVED_PLANS_STORAGE_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    fetch('/api/lesson-plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(plan),
    }).catch(() => {});
  };

  const handleDeleteSavedPlan = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedPlans((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem(SAVED_PLANS_STORAGE_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    fetch(`/api/lesson-plans/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => {});
  };

  // Sync topic and lesson when grade changes
  const handleGradeChange = (newGrade: string) => {
    setSelectedGrade(newGrade);
    const nextTopics = Object.keys(CURRICULUM_DATA[newGrade] || {});
    const firstTopic = nextTopics[0] || '';
    setSelectedTopic(firstTopic);
    const nextLessons = (CURRICULUM_DATA[newGrade]?.[firstTopic] || []).filter(
      (l) => !l.toLowerCase().includes('tất cả các bài')
    );
    setSelectedLesson(nextLessons[0] || '');
  };

  const handleTopicChange = (newTopic: string) => {
    setSelectedTopic(newTopic);
    const nextLessons = (CURRICULUM_DATA[selectedGrade]?.[newTopic] || []).filter(
      (l) => !l.toLowerCase().includes('tất cả các bài')
    );
    setSelectedLesson(nextLessons[0] || '');
  };

  const toggleDomain3456 = (domain: string) => {
    setSelectedDomains3456((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  };

  const toggleAtmGroup = (group: string) => {
    setSelectedAtmGroups((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
    );
  };

  const toggleAiMode2422 = (mode: string) => {
    setSelectedAiModes2422((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  const handleFileSelect = (file: File) => {
    setError(null);
    const validExts = ['.pdf', '.docx', '.doc', '.txt', '.png', '.jpg', '.jpeg', '.webp'];
    const lower = file.name.toLowerCase();
    if (!validExts.some((ext) => lower.endsWith(ext))) {
      setError('Vui lòng đính kèm file SGK định dạng .pdf, .docx, .txt hoặc ảnh trang SGK (.png, .jpg).');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError('Kích thước file SGK đính kèm không vượt quá 25MB.');
      return;
    }
    setAttachedFile(file);
  };

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        resolve(res.includes(',') ? res.split(',')[1] : res);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      let fileBase64: string | undefined;
      let fileName: string | undefined;
      let mimeType: string | undefined;

      if (attachedFile) {
        fileBase64 = await readFileAsBase64(attachedFile);
        fileName = attachedFile.name;
        mimeType =
          attachedFile.type ||
          (attachedFile.name.toLowerCase().endsWith('.pdf')
            ? 'application/pdf'
            : attachedFile.name.toLowerCase().endsWith('.docx')
            ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            : 'text/plain');
      }

      const finalLessonTitle = customLessonTitle.trim() || selectedLesson;
      const options: LessonPlanGenerationOptions = {
        schoolName,
        departmentName,
        teacherName,
        grade: selectedGrade,
        topic: selectedTopic,
        lessonTitle: finalLessonTitle,
        periods,
        textbookName: 'Kết nối tri thức với cuộc sống',
        selectedDigitalDomains3456: selectedDomains3456,
        selectedCyberSecurityAtmGroups: selectedAtmGroups,
        selectedAiModes2422: selectedAiModes2422,
        additionalInstructions: additionalInstructions.trim() || undefined,
        fileBase64,
        fileName,
        mimeType,
      };

      const generated = await generateLessonPlan5512(options);
      setLessonPlan(generated);
      savePlanToEvidenceStore(generated);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Đã có lỗi xảy ra khi soạn Kế hoạch bài dạy. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = () => {
    const sample: LessonPlan5512 = {
      ...SAMPLE_APPENDIX_7_BAI_9_PLAN,
      id: 'KHBD-PL7-BAI9',
      schoolName: schoolName || SAMPLE_APPENDIX_7_BAI_9_PLAN.schoolName,
      departmentName: departmentName || SAMPLE_APPENDIX_7_BAI_9_PLAN.departmentName,
      teacherName: teacherName || SAMPLE_APPENDIX_7_BAI_9_PLAN.teacherName,
      createdAt: new Date().toISOString(),
    };
    setLessonPlan(sample);
    savePlanToEvidenceStore(sample);
    setError(null);
  };

  const handleExportWord = async () => {
    if (!lessonPlan) return;
    setIsExportingWord(true);
    try {
      const blob = await generateLessonPlan5512Docx(lessonPlan);
      const safeName = lessonPlan.lessonTitle
        .replace(/[^a-zA-Z0-9_\u00C0-\u1EF9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '_');
      FileSaver.saveAs(
        blob,
        `KHBD_5512_NLS_ATM_${lessonPlan.grade.replace(/\s+/g, '')}_${safeName}.docx`
      );
    } catch (e) {
      console.error('Export lesson plan docx error:', e);
      alert('Có lỗi xảy ra khi xuất file Word Kế hoạch bài dạy.');
    } finally {
      setIsExportingWord(false);
    }
  };

  const builtInSgkFileName =
    selectedGrade === 'Lớp 10'
      ? 'SGK_TinHoc_10_KetNoiTriThuc.pdf'
      : selectedGrade === 'Lớp 11'
      ? 'SGK_TinHoc_11_KetNoiTriThuc.pdf'
      : 'SGK_TinHoc_12_KetNoiTriThuc.pdf';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* LEFT PANEL: Configuration & SGK Attachment */}
      <div className="lg:col-span-1 print:hidden space-y-4">
        <div className="bg-white rounded-2xl shadow-md border border-teal-200/80 overflow-hidden">
          <div className="bg-gradient-to-r from-teal-700 via-emerald-700 to-cyan-800 p-4 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/15 rounded-xl backdrop-blur-xs">
                  <BookOpen className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h2 className="text-sm font-black uppercase tracking-wide">
                    Soạn Kế Hoạch Bài Dạy Tin Học
                  </h2>
                  <p className="text-[11px] text-teal-100 font-medium">
                    Mẫu 5512 • NLS CV 3456 • An toàn mạng (Phụ lục 6-7) • AI CV 2422
                  </p>
                </div>
              </div>
              {savedPlans.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSavedList(!showSavedList)}
                  className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold flex items-center gap-1 transition"
                  title="Xem kho Kế hoạch bài dạy đã tự động lưu minh chứng"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-300" />
                  <span>Đã lưu ({savedPlans.length})</span>
                </button>
              )}
            </div>
          </div>

          {/* Saved Lesson Plans Drawer */}
          {showSavedList && savedPlans.length > 0 && (
            <div className="p-3 bg-teal-50/70 border-b border-teal-200 max-h-60 overflow-y-auto space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-teal-900 mb-1">
                <span>🏛️ Hồ sơ minh chứng KHBD đã lưu ({savedPlans.length})</span>
                <button
                  type="button"
                  onClick={() => setShowSavedList(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {savedPlans.map((sp) => (
                <div
                  key={sp.id}
                  onClick={() => {
                    setLessonPlan(sp);
                    setShowSavedList(false);
                  }}
                  className={`p-2 rounded-xl border text-xs cursor-pointer transition flex items-center justify-between gap-2 ${
                    lessonPlan?.id === sp.id
                      ? 'bg-teal-100 border-teal-400 text-teal-950 font-bold'
                      : 'bg-white border-slate-200 hover:border-teal-300 text-slate-700'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold">{sp.lessonTitle}</div>
                    <div className="text-[10px] text-slate-500">
                      {sp.grade} • {sp.periods} tiết • Mã: {sp.id}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSavedPlan(sp.id, e)}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg"
                    title="Xóa KHBD này"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="p-4 space-y-4 text-xs">
            {/* 1. Đính kèm file SGK */}
            <div>
              <label className="block font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                <span>1. Nguồn dữ liệu SGK & Phụ lục 6-7 đính kèm:</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Tin học 10, 11, 12
                </span>
              </label>

              {/* Built-in SGK badge */}
              <div className="mb-2 p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center gap-2 text-[11px] text-emerald-900">
                <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold truncate">
                    Đã nạp sẵn: {builtInSgkFileName} + Phụ lục 6 & 7 (NLS - ATM)
                  </div>
                  <div className="text-[10px] text-emerald-700">
                    Bộ SGK Tin học {selectedGrade} (Kết nối tri thức) & Khung An toàn mạng toàn diện
                  </div>
                </div>
              </div>

              {/* Optional Custom SGK File Upload */}
              <div
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleFileSelect(e.dataTransfer.files[0]);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`p-3 rounded-xl border-2 border-dashed cursor-pointer transition text-center ${
                  dragActive
                    ? 'border-teal-500 bg-teal-50'
                    : attachedFile
                    ? 'border-teal-400 bg-teal-50/50'
                    : 'border-slate-300 hover:border-teal-400 bg-slate-50/60'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg,.webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileSelect(e.target.files[0]);
                    }
                  }}
                />
                {attachedFile ? (
                  <div className="flex items-center justify-between gap-2 text-left">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-5 h-5 text-teal-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-teal-900 truncate">{attachedFile.name}</div>
                        <div className="text-[10px] text-teal-700">
                          Đã đính kèm ({(attachedFile.size / 1024).toFixed(1)} KB) — AI sẽ trích xuất trực tiếp nội dung bài dạy từ file này
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAttachedFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="p-1 text-rose-600 hover:bg-rose-100 rounded-lg"
                      title="Gỡ file đính kèm"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <UploadCloud className="w-6 h-6 text-teal-600 mx-auto" />
                    <div className="font-bold text-slate-700">
                      Đính kèm thêm file SGK / Tài liệu bài dạy (.pdf, .docx, .txt, ảnh)
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Kéo thả hoặc nhấn để chọn file bài học SGK (hoặc dùng trực tiếp SGK & Phụ lục 6-7 tích hợp sẵn)
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Chọn Khối lớp, Chủ đề, Bài học & Số tiết */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="font-bold text-slate-800">2. Chọn bài dạy Tin học 10, 11, 12:</div>

              <div className="grid grid-cols-3 gap-1.5">
                {grades.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleGradeChange(g)}
                    className={`py-2 px-2 rounded-xl font-bold text-xs border transition ${
                      selectedGrade === g
                        ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Tin học {g.replace('Lớp ', '')}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Chủ đề SGK:</label>
                <select
                  value={selectedTopic}
                  onChange={(e) => handleTopicChange(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 focus:border-teal-500 focus:outline-none"
                >
                  {topicsForGrade.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Bài học trong SGK:</label>
                <select
                  value={selectedLesson}
                  onChange={(e) => setSelectedLesson(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 focus:border-teal-500 focus:outline-none"
                >
                  {lessonsForTopic.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              {/* Hộp tra cứu tự động Chỉ số Phụ lục 6 (NLS & An toàn mạng ATM) cho bài học đang chọn */}
              <div className="p-2.5 rounded-xl bg-rose-50/80 border border-rose-200 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-rose-900 flex items-center gap-1 text-[11px]">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>Chỉ số Phụ lục 6 (NLS & An toàn mạng):</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">
                    Tiết PPCT: {currentAppendix6Mapping.ppctPeriods}
                  </span>
                </div>
                <div className="text-[11px] text-slate-700">
                  <strong>Mã NLS:</strong>{' '}
                  <span className="font-mono font-bold text-indigo-700">
                    {currentAppendix6Mapping.nlsCodes.join(', ')}
                  </span>
                </div>
                {currentAppendix6Mapping.atmGroups.length > 0 && (
                  <div className="text-[11px] text-slate-700">
                    <strong>Nhóm An toàn mạng:</strong>{' '}
                    <span className="font-bold text-rose-700">
                      {currentAppendix6Mapping.atmGroups.join(', ')} (Mức [{currentAppendix6Mapping.level || 'KK'}])
                    </span>
                  </div>
                )}
                {currentAppendix6Mapping.cyberSecurityRequirement && (
                  <div className="text-[10px] text-rose-900 italic leading-snug pt-0.5 border-t border-rose-200/60">
                    <strong>[Yêu cầu ATM toàn diện]:</strong> {currentAppendix6Mapping.cyberSecurityRequirement}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Tên bài dạy tùy chỉnh (nếu có):
                  </label>
                  <input
                    type="text"
                    value={customLessonTitle}
                    onChange={(e) => setCustomLessonTitle(e.target.value)}
                    placeholder={selectedLesson}
                    className="w-full p-2 rounded-xl border border-slate-300 text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Số tiết (5512):
                  </label>
                  <select
                    value={periods}
                    onChange={(e) => setPeriods(Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-800"
                  >
                    <option value={1}>1 tiết (45p)</option>
                    <option value={2}>2 tiết (90p)</option>
                    <option value={3}>3 tiết (135p)</option>
                    <option value={4}>4 tiết (180p)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 3. Thông tin hành chính mẫu 5512 */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="font-bold text-slate-800">3. Thông tin tiêu đề mẫu Công văn 5512:</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Trường:</label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Tổ chuyên môn:</label>
                  <input
                    type="text"
                    value={departmentName}
                    onChange={(e) => setDepartmentName(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Họ và tên Giáo viên:</label>
                <input
                  type="text"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs font-semibold"
                />
              </div>
            </div>

            {/* 4. Tích hợp An toàn mạng toàn diện (ATM - Phụ lục 6 & Mẫu KHBD Phụ lục 7) */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-900 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-rose-600" />
                  <span>4. Tích hợp An toàn mạng toàn diện (Phụ lục 6 & 7):</span>
                </span>
              </div>
              <div className="space-y-1 bg-rose-50/60 p-2.5 rounded-xl border border-rose-200/80 max-h-44 overflow-y-auto">
                {CYBER_SECURITY_ATM_GROUPS.map((grp) => (
                  <label key={grp} className="flex items-start gap-2 cursor-pointer text-[11px] text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedAtmGroups.includes(grp)}
                      onChange={() => toggleAtmGroup(grp)}
                      className="mt-0.5 rounded text-rose-600 focus:ring-rose-500"
                    />
                    <span className="leading-snug">{grp}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 5. Tích hợp Năng lực số theo Công văn 3456 */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-900 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                  <span>5. Tích hợp Năng lực số (CV 3456/BGDĐT):</span>
                </span>
              </div>
              <div className="space-y-1 bg-indigo-50/60 p-2.5 rounded-xl border border-indigo-200/80">
                {DIGITAL_DOMAINS_3456.map((domain) => (
                  <label key={domain} className="flex items-start gap-2 cursor-pointer text-[11px] text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedDomains3456.includes(domain)}
                      onChange={() => toggleDomain3456(domain)}
                      className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="leading-snug">{domain}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 6. Tích hợp AI theo Công văn 2422 */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-900 flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-amber-600" />
                  <span>6. Tích hợp Trí tuệ nhân tạo AI (CV 2422/BGDĐT):</span>
                </span>
              </div>
              <div className="space-y-1.5 bg-amber-50/70 p-2.5 rounded-xl border border-amber-200/80">
                {AI_MODES_2422.map((mode) => (
                  <label key={mode} className="flex items-start gap-2 cursor-pointer text-[11px] text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedAiModes2422.includes(mode)}
                      onChange={() => toggleAiMode2422(mode)}
                      className="mt-0.5 rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span className="leading-snug">{mode}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 7. Ghi chú bổ sung */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Ghi chú / Yêu cầu sư phạm bổ sung (tùy chọn):
              </label>
              <textarea
                rows={2}
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
                placeholder="VD: Thiết kế Phiếu học tập số 1 Nhận biết – Suy xét – Hành động, bộ thẻ tình huống giả định, bảng kiểm tự rà soát 5 câu..."
                className="w-full p-2 rounded-xl border border-slate-300 text-xs focus:border-teal-500 focus:outline-none"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-300 text-red-700 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Submit & Sample Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isLoading}
                className="w-full py-3 px-4 bg-gradient-to-r from-teal-600 via-emerald-600 to-cyan-700 hover:from-teal-700 hover:to-cyan-800 text-white font-black rounded-xl shadow-md transition flex items-center justify-center gap-2 text-xs disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>
                  {isLoading
                    ? 'Đang soạn KHBD 5512 tích hợp NLS & An toàn mạng...'
                    : 'Soạn KHBD (Mẫu 5512 + NLS 3456 + An toàn mạng + AI 2422)'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleLoadSample}
                disabled={isLoading}
                className="w-full py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-200 font-bold rounded-xl transition flex items-center justify-center gap-1.5 text-xs"
              >
                <BookOpen className="w-3.5 h-3.5 text-rose-600" />
                <span>Xem ngay Mẫu KHBD Phụ lục 7 (Bài 9 Tin 10 – An toàn mạng ATM4)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Rendered Lesson Plan 5512 */}
      <div className="lg:col-span-2">
        {isLoading && (
          <div className="bg-white rounded-2xl p-10 shadow-md border border-teal-200 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center mx-auto animate-pulse">
              <Sparkles className="w-7 h-7 text-teal-600" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              AI đang biên soạn Kế hoạch bài dạy tích hợp Năng lực số & An toàn mạng toàn diện...
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Đang đối chiếu chỉ số <strong>Phụ lục 6 ({currentAppendix6Mapping.nlsCodes.join(', ')}; {currentAppendix6Mapping.atmGroups.join(', ') || 'ATM'})</strong> và mẫu <strong>Phụ lục 7</strong> để thiết kế tiến trình Nhận biết – Suy xét – Hành động, Rubric đánh giá 4 mức (Thông tư 22/2021) và Gợi ý đáp án Phiếu học tập số 1.
            </p>
          </div>
        )}

        {!isLoading && !lessonPlan && (
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-teal-200/80 text-center flex flex-col items-center justify-center min-h-[460px]">
            <div className="w-16 h-16 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center mb-4 border border-teal-200">
              <BookOpen className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">
              Soạn Kế hoạch bài dạy Tin học 10, 11, 12 (Tích hợp NLS & An toàn mạng Phụ lục 6-7)
            </h2>
            <p className="text-slate-500 max-w-xl text-xs sm:text-sm leading-relaxed">
              Chọn bài học từ bộ SGK Tin học 10, 11, 12 ở cột bên trái để tự động biên soạn Kế hoạch bài dạy chuẩn <strong>Công văn 5512</strong> và <strong>Mẫu KHBD minh họa Phụ lục 7</strong>: tích hợp đầy đủ mã chỉ báo <strong>Năng lực số (CV 3456)</strong>, <strong>[Yêu cầu An toàn mạng toàn diện] (ATM1 – ATM8 theo Phụ lục 6)</strong>, <strong>AI (CV 2422)</strong>, <strong>Rubric 4 mức (Thông tư 22)</strong> và <strong>Bảng gợi ý đáp án Phiếu học tập số 1</strong>.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl text-left">
              <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200">
                <div className="text-xs font-extrabold text-rose-800 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>An toàn mạng (Phụ lục 6-7)</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Tự động tra cứu đúng nhóm ATM1–ATM8, mức [B]/[KK], quy trình Nhận biết – Suy xét – Hành động và Phiếu học tập số 1.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200">
                <div className="text-xs font-extrabold text-indigo-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Năng lực số (CV 3456)</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Gắn chính xác mã chỉ báo (4.1.NC1a, 4.1.NC1b, 2.6.NC1b, 3.4.NC1a...) vào mục tiêu và từng hoạt động dạy học.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200">
                <div className="text-xs font-extrabold text-teal-800 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Rubric & Đáp án Phiếu HT</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Đầy đủ mục IV. Rubric 4 mức (Tốt, Khá, Đạt, Chưa đạt theo TT 22/2021) và mục V. Gợi ý đáp án Phiếu học tập số 1.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLoadSample}
              className="mt-6 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-sm transition"
            >
              <span>Xem Mẫu KHBD Minh họa Phụ lục 7 (Bài 9: An toàn trên không gian mạng - Tin 10)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {!isLoading && lessonPlan && (
          <div className="space-y-4">
            {/* Action Toolbar & Evidence Status Banner */}
            <div className="print:hidden bg-white p-3.5 rounded-2xl border border-teal-200 shadow-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  🏛️ Đã tự động lưu hồ sơ minh chứng KHBD{' '}
                  <span className="font-mono font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded text-emerald-700">
                    {lessonPlan.id}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportWord}
                  disabled={isExportingWord}
                  className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition disabled:opacity-50"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{isExportingWord ? 'Đang xuất Word...' : 'Tải Word (.docx chuẩn Phụ lục 7)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In / Xuất PDF</span>
                </button>

                {onCreateTestFromLesson && (
                  <button
                    type="button"
                    onClick={() =>
                      onCreateTestFromLesson(
                        lessonPlan.grade,
                        lessonPlan.topic,
                        lessonPlan.lessonTitle
                      )
                    }
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition"
                    title="Chuyển sang tạo đề kiểm tra cho bài học này"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Tạo đề kiểm tra bài này</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setLessonPlan(null)}
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-xl text-xs flex items-center gap-1 transition"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Đóng KHBD</span>
                </button>
              </div>
            </div>

            {/* Printable Lesson Plan Document (Chuẩn Phụ lục 7 & Công văn 5512) */}
            <div
              id="print-area"
              className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-10 text-slate-900 space-y-6 leading-relaxed"
            >
              {/* Top Administrative Header */}
              <div className="grid grid-cols-2 gap-4 text-center text-xs sm:text-sm border-b border-slate-200 pb-4">
                <div>
                  <div className="font-bold uppercase">{lessonPlan.schoolName}</div>
                  <div className="font-bold uppercase text-slate-700">{lessonPlan.departmentName}</div>
                </div>
                <div>
                  <div className="font-bold uppercase">HỌ VÀ TÊN GIÁO VIÊN:</div>
                  <div className="font-bold text-teal-800">{lessonPlan.teacherName}</div>
                </div>
              </div>

              {/* Title Block */}
              <div className="text-center space-y-1.5">
                <div className="inline-flex flex-wrap items-center justify-center gap-1.5 mb-2 print:hidden">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
                    Mẫu Công văn 5512 & Phụ lục 7
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                    Năng lực số CV 3456
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                    An toàn mạng toàn diện (Phụ lục 6)
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    Tích hợp AI CV 2422
                  </span>
                </div>

                <h1 className="text-lg sm:text-xl font-black uppercase text-slate-900">
                  {lessonPlan.lessonTitle}
                </h1>

                {lessonPlan.integrationSubtitle && (
                  <p className="text-xs sm:text-sm font-bold italic text-rose-800 max-w-2xl mx-auto">
                    {lessonPlan.integrationSubtitle}
                  </p>
                )}

                <p className="text-xs sm:text-sm font-bold text-slate-800">
                  Môn học: {lessonPlan.subject} | Lớp: {lessonPlan.grade.replace('Lớp ', '')} (SGK{' '}
                  {lessonPlan.textbookName}) | Thời lượng thực hiện:{' '}
                  {lessonPlan.ppctInfo || `0${lessonPlan.periods} tiết (theo PPCT – Phụ lục 6)`}
                </p>
                <p className="text-xs italic text-slate-600">
                  {lessonPlan.topic}
                  {lessonPlan.sourceFileName ? ` • Nguồn học liệu: ${lessonPlan.sourceFileName}` : ''}
                </p>
              </div>

              {/* I. MỤC TIÊU */}
              <div className="space-y-4">
                <h2 className="text-base sm:text-lg font-black uppercase text-teal-900 border-b-2 border-teal-600 pb-1">
                  I. MỤC TIÊU
                </h2>

                {/* 1. Về kiến thức */}
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900">1. Về kiến thức</h3>
                  <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm text-justify">
                    {(lessonPlan.objectives?.knowledge || []).map((k, idx) => (
                      <li key={idx} className="text-justify leading-relaxed">
                        {k}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 2. Về năng lực */}
                <div className="space-y-3.5">
                  <h3 className="text-sm font-bold text-slate-900">2. Về năng lực</h3>

                  {/* a) Năng lực Tin học */}
                  <div className="pl-2 space-y-1">
                    <div className="text-xs sm:text-sm font-bold text-slate-900">
                      a) Năng lực Tin học:
                    </div>
                    <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm text-justify">
                      {(lessonPlan.objectives?.informaticsCompetencies || []).map((inf, idx) => (
                        <li key={idx} className="text-justify leading-relaxed">
                          {inf.code && inf.name ? (
                            <>
                              <strong>
                                [{inf.code}] {inf.name}:
                              </strong>{' '}
                              {inf.description}
                            </>
                          ) : (
                            inf.description
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* b) Năng lực số (CV 3456 & Phụ lục 6-7) */}
                  <div className="pl-2 space-y-2">
                    <div className="text-xs sm:text-sm font-bold text-indigo-950 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-indigo-600 print:hidden" />
                      <span>b) Năng lực số (Theo Công văn 3456/BGDĐT-GDTrH & Phụ lục 6):</span>
                    </div>
                    <ul className="list-none pl-4 space-y-1.5 text-xs sm:text-sm text-justify">
                      {(lessonPlan.objectives?.digitalCompetencies3456 || []).map((nls, idx) => (
                        <li key={idx} className="text-justify leading-relaxed">
                          - <strong className="font-mono text-indigo-800">{nls.code}</strong> –{' '}
                          {nls.indicator}{' '}
                          <span className="italic text-slate-700">({nls.applicationInLesson})</span>.
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* c) [Yêu cầu An toàn mạng toàn diện] (Nhóm ATM... - mức [B]/[KK]) */}
                  {(lessonPlan.objectives?.cyberSecurityCompetenciesAtm || []).length > 0 && (
                    <div className="pl-2 space-y-2">
                      {(lessonPlan.objectives?.cyberSecurityCompetenciesAtm || []).map(
                        (atm, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1.5"
                          >
                            <div className="text-xs sm:text-sm text-rose-950">
                              c) <strong className="italic">[Yêu cầu An toàn mạng toàn diện]</strong>{' '}
                              <span className="font-semibold">
                                ({atm.atmGroup || 'Nhóm ATM4'} – mức {atm.level || '[B]'}):
                              </span>
                            </div>
                            <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm text-justify text-slate-900">
                              <li className="text-justify leading-relaxed">{atm.requirement}</li>
                              {atm.processAndSkills && (
                                <li className="text-justify leading-relaxed">
                                  <strong>Quy trình & Kĩ năng vận dụng:</strong>{' '}
                                  {atm.processAndSkills}
                                </li>
                              )}
                              {atm.expectedProduct && (
                                <li className="text-justify leading-relaxed">
                                  <strong>Sản phẩm học tập tích hợp:</strong> {atm.expectedProduct}
                                </li>
                              )}
                            </ul>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {/* d) Năng lực chung */}
                  <div className="pl-2 space-y-1">
                    <div className="text-xs sm:text-sm font-bold text-slate-900">
                      d) Năng lực chung:
                    </div>
                    <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm text-justify">
                      {(lessonPlan.objectives?.generalCompetencies || []).map((g, idx) => (
                        <li key={idx} className="text-justify leading-relaxed">
                          <strong>{g.name}:</strong> {g.description}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* e) Tích hợp AI theo Công văn 2422/BGDĐT-GDTrH */}
                  {(lessonPlan.objectives?.aiCompetencies2422 || []).length > 0 && (
                    <div className="pl-2 space-y-2">
                      <div className="text-xs sm:text-sm font-bold italic text-amber-900 flex items-center gap-1.5">
                        <Cpu className="w-4 h-4 text-amber-600 print:hidden" />
                        <span>
                          e) Tích hợp Trí tuệ nhân tạo (AI) theo Công văn 2422/BGDĐT-GDTrH:
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse border border-slate-300 text-xs">
                          <thead>
                            <tr className="bg-amber-50 text-amber-950">
                              <th className="border border-slate-300 p-2 text-center w-1/4">
                                Mạch năng lực AI (CV 2422)
                              </th>
                              <th className="border border-slate-300 p-2 text-center w-1/4">
                                Mục tiêu phát triển cho HS
                              </th>
                              <th className="border border-slate-300 p-2 text-center w-1/4">
                                Công cụ & Phương pháp khai thác AI
                              </th>
                              <th className="border border-slate-300 p-2 text-center w-1/4">
                                Đạo đức AI, Kiểm chứng & An toàn số
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {(lessonPlan.objectives?.aiCompetencies2422 || []).map((ai, idx) => (
                              <tr key={idx} className="hover:bg-slate-50">
                                <td className="border border-slate-300 p-2 font-bold text-amber-900 text-justify align-top leading-relaxed">
                                  {ai.competencyArea}
                                </td>
                                <td className="border border-slate-300 p-2 text-justify align-top leading-relaxed">
                                  {ai.learningObjective}
                                </td>
                                <td className="border border-slate-300 p-2 text-justify align-top leading-relaxed">
                                  {ai.aiToolAndMethod}
                                </td>
                                <td className="border border-slate-300 p-2 text-justify align-top leading-relaxed">
                                  {ai.ethicalAndSafetyNote}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Về phẩm chất */}
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900">3. Về phẩm chất</h3>
                  <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm text-justify">
                    {(lessonPlan.objectives?.qualities || []).map((q, idx) => (
                      <li key={idx} className="text-justify leading-relaxed">
                        <strong>{q.name}:</strong> {q.description}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 4. Mục tiêu tích hợp (Chuẩn mẫu KHBD Phụ lục 7) */}
                {lessonPlan.objectives?.integratedObjective && (
                  <div className="space-y-1.5 pt-1">
                    <h3 className="text-sm font-bold text-slate-900">4. Mục tiêu tích hợp</h3>
                    <p className="text-xs sm:text-sm text-justify leading-relaxed pl-2">
                      {lessonPlan.objectives.integratedObjective}
                    </p>
                  </div>
                )}
              </div>

              {/* II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU */}
              <div className="space-y-3">
                <h2 className="text-base sm:text-lg font-black uppercase text-teal-900 border-b-2 border-teal-600 pb-1">
                  II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-1.5">1. Giáo viên:</h3>
                    <ul className="list-disc pl-5 space-y-1 text-justify">
                      {(lessonPlan.equipmentAndMaterials?.teacherPreparation || []).map(
                        (item, idx) => (
                          <li key={idx} className="text-justify leading-relaxed">
                            {item}
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-1.5">2. Học sinh:</h3>
                    <ul className="list-disc pl-5 space-y-1 text-justify">
                      {(lessonPlan.equipmentAndMaterials?.studentPreparation || []).map(
                        (item, idx) => (
                          <li key={idx} className="text-justify leading-relaxed">
                            {item}
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                </div>
              </div>

              {/* III. TIẾN TRÌNH DẠY HỌC */}
              <div className="space-y-5">
                <h2 className="text-base sm:text-lg font-black uppercase text-teal-900 border-b-2 border-teal-600 pb-1">
                  III. TIẾN TRÌNH DẠY HỌC
                </h2>

                {(lessonPlan.activities || []).map((act, idx) => (
                  <div
                    key={act.id || idx}
                    className="rounded-2xl border border-slate-300 overflow-hidden bg-white shadow-2xs"
                  >
                    <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-black text-slate-900">
                        {act.title} ({act.durationMinutes || 15} phút)
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-800 border border-teal-200 print:hidden">
                        Thời lượng: {act.durationMinutes || 15} phút
                      </span>
                    </div>

                    <div className="p-4 space-y-2.5 text-xs sm:text-sm">
                      {act.psychologicalSafetyNote && (
                        <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 italic text-slate-800 text-justify leading-relaxed">
                          <strong>Lưu ý an toàn tâm lí: </strong>
                          {act.psychologicalSafetyNote}
                        </div>
                      )}

                      <div className="text-justify leading-relaxed">
                        <strong className="text-slate-900">a) Mục tiêu: </strong>
                        <span className="whitespace-pre-line">{act.objective}</span>
                      </div>

                      {act.integrationCode && (
                        <div className="text-justify leading-relaxed text-red-700 font-semibold">
                          <strong>Mã chỉ báo tích hợp: </strong>
                          <span>{act.integrationCode}</span>
                        </div>
                      )}

                      <div className="text-justify leading-relaxed">
                        <strong className="text-slate-900">b) Nội dung: </strong>
                        <span className="whitespace-pre-line">{act.content}</span>
                      </div>
                      <div className="text-justify leading-relaxed">
                        <strong className="text-slate-900">c) Sản phẩm: </strong>
                        <span className="whitespace-pre-line">{act.product}</span>
                      </div>

                      <div className="pt-1">
                        <strong className="text-slate-900 block mb-2">
                          d) Tổ chức thực hiện:
                        </strong>

                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse border border-slate-300 text-xs">
                            <thead>
                              <tr className="bg-slate-100 text-slate-900">
                                <th className="border border-slate-300 p-2.5 text-center w-7/12">
                                  HOẠT ĐỘNG CỦA GIÁO VIÊN VÀ HỌC SINH (4 BƯỚC CV 5512)
                                </th>
                                <th className="border border-slate-300 p-2.5 text-center w-5/12">
                                  SẢN PHẨM CẦN ĐẠT & TÍCH HỢP NLS (CV 3456) / AN TOÀN MẠNG (ATM) / AI
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td className="border border-slate-300 p-3 space-y-2.5 align-top text-justify leading-relaxed">
                                  <div>
                                    <div className="font-bold text-teal-900">
                                      - Bước 1 - Chuyển giao nhiệm vụ:
                                    </div>
                                    <p className="whitespace-pre-line mt-0.5 text-justify">
                                      {act.implementation?.step1TransferTask}
                                    </p>
                                  </div>
                                  <div>
                                    <div className="font-bold text-teal-900">
                                      - Bước 2 - Thực hiện nhiệm vụ:
                                    </div>
                                    <p className="whitespace-pre-line mt-0.5 text-justify">
                                      {act.implementation?.step2PerformTask}
                                    </p>
                                  </div>
                                  <div>
                                    <div className="font-bold text-teal-900">
                                      - Bước 3 - Báo cáo, thảo luận:
                                    </div>
                                    <p className="whitespace-pre-line mt-0.5 text-justify">
                                      {act.implementation?.step3ReportDiscuss}
                                    </p>
                                  </div>
                                  <div>
                                    <div className="font-bold text-teal-900">
                                      - Bước 4 - Kết luận, nhận định (lấy minh chứng):
                                    </div>
                                    <p className="whitespace-pre-line mt-0.5 text-justify">
                                      {act.implementation?.step4ConcludeJudge}
                                    </p>
                                  </div>
                                </td>
                                <td className="border border-slate-300 p-3 space-y-2.5 align-top bg-slate-50/50 text-justify leading-relaxed">
                                  <div>
                                    <div className="font-bold text-slate-900">
                                      1. Sản phẩm học tập:
                                    </div>
                                    <p className="whitespace-pre-line mt-0.5 text-justify">
                                      {act.product}
                                    </p>
                                  </div>

                                  <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200">
                                    <div className="font-bold text-indigo-900 flex items-center gap-1">
                                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                      <span>2. Chỉ báo Năng lực số (CV 3456):</span>
                                    </div>
                                    <p className="whitespace-pre-line mt-1 text-indigo-950 text-justify">
                                      {act.digitalCompetencyIntegration3456}
                                    </p>
                                  </div>

                                  {act.cyberSecurityIntegrationAtm && (
                                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                                      <div className="font-bold text-rose-900 flex items-center gap-1">
                                        <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                        <span>3. Tích hợp An toàn mạng toàn diện (ATM):</span>
                                      </div>
                                      <p className="whitespace-pre-line mt-1 text-rose-950 text-justify">
                                        {act.cyberSecurityIntegrationAtm}
                                      </p>
                                    </div>
                                  )}

                                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                                    <div className="font-bold text-amber-900 flex items-center gap-1">
                                      <Cpu className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                      <span>4. Tích hợp AI có trách nhiệm (CV 2422):</span>
                                    </div>
                                    <p className="whitespace-pre-line mt-1 text-amber-950 text-justify">
                                      {act.aiIntegration2422}
                                    </p>
                                  </div>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* IV. CÔNG CỤ ĐÁNH GIÁ HOẠT ĐỘNG TÍCH HỢP NLS - ATM (4 Mức theo Thông tư 22/2021/TT-BGDĐT) */}
              {Array.isArray(lessonPlan.assessmentRubric) &&
                lessonPlan.assessmentRubric.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="text-base sm:text-lg font-black uppercase text-teal-900 border-b-2 border-teal-600 pb-1">
                      IV. CÔNG CỤ ĐÁNH GIÁ HOẠT ĐỘNG TÍCH HỢP NLS - ATM
                    </h2>
                    <p className="text-xs sm:text-sm italic text-slate-700 text-justify">
                      Rubric đánh giá Phiếu học tập số 1 “Phân tích Nhận biết – Suy xét – Hành động” và sản phẩm tích hợp (mức đánh giá theo Thông tư 22/2021/TT-BGDĐT):
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-slate-300 text-xs">
                        <thead>
                          <tr className="bg-sky-100/80 text-slate-900">
                            <th className="border border-slate-300 p-2.5 text-center w-1/5">
                              Tiêu chí (chỉ báo)
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-1/5">
                              Tốt
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-1/5">
                              Khá
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-1/5">
                              Đạt
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-1/5">
                              Chưa đạt
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {lessonPlan.assessmentRubric.map((r, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="border border-slate-300 p-2.5 font-bold text-justify align-top leading-relaxed">
                                {r.criteria}
                              </td>
                              <td className="border border-slate-300 p-2.5 text-justify align-top leading-relaxed">
                                {r.levelGood}
                              </td>
                              <td className="border border-slate-300 p-2.5 text-justify align-top leading-relaxed">
                                {r.levelFair ||
                                  'Thực hiện đúng yêu cầu cơ bản, còn thiếu một bước hoặc chi tiết nhỏ.'}
                              </td>
                              <td className="border border-slate-300 p-2.5 text-justify align-top leading-relaxed">
                                {r.levelPass}
                              </td>
                              <td className="border border-slate-300 p-2.5 text-justify align-top leading-relaxed">
                                {r.levelNeedEffort}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {lessonPlan.rubricConclusionRule && (
                      <p className="text-xs sm:text-sm italic text-slate-800 text-justify leading-relaxed pt-1">
                        <strong>Quy ước kết luận: </strong>
                        {lessonPlan.rubricConclusionRule}
                      </p>
                    )}
                  </div>
                )}

              {/* V. GHI CHÚ CHO GIÁO VIÊN: GỢI Ý ĐÁP ÁN PHIẾU HỌC TẬP SỐ 1 */}
              {Array.isArray(lessonPlan.worksheetSampleAnswers) &&
                lessonPlan.worksheetSampleAnswers.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="text-base sm:text-lg font-black uppercase text-teal-900 border-b-2 border-teal-600 pb-1">
                      V. GHI CHÚ CHO GIÁO VIÊN: GỢI Ý ĐÁP ÁN PHIẾU HỌC TẬP SỐ 1
                    </h2>
                    <p className="text-xs sm:text-sm italic text-slate-700 text-justify">
                      Gợi ý đáp án (tổng hợp kết quả các nhóm) để GV đối chiếu khi nhận xét:
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-slate-300 text-xs">
                        <thead>
                          <tr className="bg-sky-100/80 text-slate-900">
                            <th className="border border-slate-300 p-2.5 text-center w-[14%]">
                              Mẫu / Kết luận
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-[20%]">
                              NHẬN BIẾT – Dấu hiệu bất thường
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-[25%]">
                              SUY XÉT – Thủ đoạn, nguy cơ, cách kiểm chứng
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-[23%]">
                              HÀNH ĐỘNG – Hành động an toàn (theo thứ tự)
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-[18%]">
                              Lời khuyên gửi người thân
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {lessonPlan.worksheetSampleAnswers.map((w, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="border border-slate-300 p-2.5 font-bold whitespace-pre-line align-top leading-relaxed">
                                {w.sampleAndConclusion}
                              </td>
                              <td className="border border-slate-300 p-2.5 whitespace-pre-line text-justify align-top leading-relaxed">
                                {w.recognizeSigns}
                              </td>
                              <td className="border border-slate-300 p-2.5 whitespace-pre-line text-justify align-top leading-relaxed">
                                {w.considerTacticsAndVerify}
                              </td>
                              <td className="border border-slate-300 p-2.5 whitespace-pre-line text-justify align-top leading-relaxed">
                                {w.safeActionSequence}
                              </td>
                              <td className="border border-slate-300 p-2.5 italic whitespace-pre-line text-justify align-top leading-relaxed">
                                {w.adviceForRelatives}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

              {/* Signatures Block */}
              <div className="grid grid-cols-2 gap-4 text-center text-xs sm:text-sm pt-6 border-t border-slate-200">
                <div>
                  <div className="font-bold uppercase">DUYỆT CỦA TỔ CHUYÊN MÔN</div>
                  <div className="italic text-slate-500 text-xs mt-0.5">(Ký và ghi rõ họ tên)</div>
                  <div className="h-16" />
                </div>
                <div>
                  <div className="font-bold uppercase">GIÁO VIÊN SOẠN BÀI</div>
                  <div className="italic text-slate-500 text-xs mt-0.5">(Ký và ghi rõ họ tên)</div>
                  <div className="h-14" />
                  <div className="font-bold text-slate-900">{lessonPlan.teacherName}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
