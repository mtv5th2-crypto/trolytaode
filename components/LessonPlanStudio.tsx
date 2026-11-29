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
  Layers,
  Clock,
  Trash2,
  FolderOpen,
  X,
  FileCheck,
  GraduationCap,
  ArrowRight,
} from 'lucide-react';
import { CURRICULUM_DATA } from '../constants';
import { LessonPlan5512, LessonPlanGenerationOptions, User } from '../types';
import { generateLessonPlan5512 } from '../services/geminiService';
import { generateLessonPlan5512Docx } from '../utils/lessonPlanDocxGenerator';

interface Props {
  currentUser?: User | null;
  onCreateTestFromLesson?: (grade: string, topic: string, lessonTitle: string) => void;
}

const DIGITAL_DOMAINS_3456 = [
  'Miền 1: Khai thác dữ liệu và thông tin (NLS 1.1 - 1.3)',
  'Miền 2: Giao tiếp và hợp tác trong môi trường số (NLS 2.1 - 2.4)',
  'Miền 3: Sáng tạo nội dung số & Lập trình (NLS 3.1 - 3.4)',
  'Miền 4: An toàn và bảo mật thông tin số (NLS 4.1 - 4.3)',
  'Miền 5: Giải quyết vấn đề với công nghệ số (NLS 5.1 - 5.3)',
  'Miền 6: Ứng dụng Trí tuệ nhân tạo - AI (NLS 6.1 - 6.2)',
];

const AI_MODES_2422 = [
  'Tư duy lấy con người làm trung tâm & Nhận thức nguyên lý, giới hạn của AI (CV 2422)',
  'Kỹ năng đặt câu lệnh (Prompt) & Khai thác công cụ AI hỗ trợ học tập, lập trình, gỡ lỗi, thiết kế số (CV 2422)',
  'Đạo đức AI, Kiểm chứng thông tin AI với SGK & Bảo mật dữ liệu cá nhân (CV 2422)',
];

const SAVED_PLANS_STORAGE_KEY = 'saved_lesson_plans_5512_v1';

const SAMPLE_LESSON_PLAN_5512: LessonPlan5512 = {
  id: 'KHBD-5512-01',
  schoolName: 'TRƯỜNG THPT CHUYÊN / THPT ...',
  departmentName: 'TỔ: TOÁN - TIN HỌC',
  teacherName: 'Thầy Mai Thanh Vũ',
  subject: 'Tin học',
  grade: 'Lớp 12',
  topic: 'Chủ đề 1: Máy tính và xã hội tri thức',
  lessonTitle: 'Bài 1: Làm quen với Trí tuệ nhân tạo',
  periods: 2,
  textbookName: 'Kết nối tri thức với cuộc sống',
  sourceFileName: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
  createdAt: new Date().toISOString(),
  objectives: {
    knowledge: [
      'Giải thích được sơ lược về khái niệm Trí tuệ nhân tạo (AI) theo nội dung SGK Tin học 12 Kết nối tri thức với cuộc sống.',
      'Nêu được các đặc trưng cơ bản của AI: khả năng học, khả năng suy luận, khả năng nhận thức, khả năng hiểu ngôn ngữ và khả năng giải quyết vấn đề.',
      'Phân biệt được Trí tuệ nhân tạo hẹp (ANI) và Trí tuệ nhân tạo tổng quát (AGI); nêu được ví dụ minh họa ứng dụng AI trong đời sống.',
    ],
    generalCompetencies: [
      {
        name: 'Tự chủ và tự học',
        description: 'Chủ động đọc hiểu nội dung mục 1, mục 2 trong file SGK Tin học 12 đính kèm và hoàn thành phiếu học tập khám phá đặc trưng của AI.',
      },
      {
        name: 'Giao tiếp và hợp tác',
        description: 'Thảo luận nhóm đôi/nhóm 4 để phân tích các tình huống thực tế của hệ thống AI (nhận dạng khuôn mặt, trợ lý ảo, dịch máy).',
      },
      {
        name: 'Giải quyết vấn đề và sáng tạo',
        description: 'Đề xuất cách ứng dụng công cụ AI hỗ trợ việc học tập môn Tin học hiệu quả và có kiểm chứng.',
      },
    ],
    informaticsCompetencies: [
      {
        code: 'NLa',
        name: 'Sử dụng và quản lí các phương tiện công nghệ thông tin và truyền thông',
        description: 'Nhận diện và tương tác đúng cách với các hệ thống, phần mềm tích hợp Trí tuệ nhân tạo thông dụng.',
      },
      {
        code: 'NLb',
        name: 'Ứng xử phù hợp trong môi trường số',
        description: 'Tuân thủ đạo đức số, tôn trọng bản quyền và quyền riêng tư khi sử dụng các hệ thống AI tạo sinh.',
      },
      {
        code: 'NLd',
        name: 'Ứng dụng CNTT-TT trong học và tự học',
        description: 'Sử dụng trợ lý AI như một công cụ tra cứu, giải thích khái niệm có đối chiếu với sách giáo khoa.',
      },
    ],
    digitalCompetencies3456: [
      {
        code: 'NLS 1.2',
        domain: 'Miền 1: Khai thác dữ liệu và thông tin',
        indicator: 'Đánh giá được độ tin cậy và tính chính xác của dữ liệu, thông tin do các công cụ số và hệ thống AI cung cấp.',
        applicationInLesson: 'Tích hợp tại Hoạt động 2.1 và Hoạt động 3: Học sinh đối chiếu câu trả lời của AI với hộp Kiến thức trong SGK Tin học 12 (trang 5-9).',
      },
      {
        code: 'NLS 4.2',
        domain: 'Miền 4: An toàn số',
        indicator: 'Bảo vệ dữ liệu cá nhân và quyền riêng tư khi tương tác với các nền tảng trực tuyến và ứng dụng AI.',
        applicationInLesson: 'Tích hợp tại Hoạt động 2.2: Học sinh nhận biết các dữ liệu sinh trắc học (vân tay, khuôn mặt, giọng nói) cần được bảo mật khi dùng AI.',
      },
      {
        code: 'NLS 6.1',
        domain: 'Miền 6: Ứng dụng Trí tuệ nhân tạo (AI)',
        indicator: 'Hiểu nguyên lý hoạt động cơ bản, phân loại AI hẹp/AI rộng và sử dụng công cụ AI để giải quyết nhiệm vụ học tập.',
        applicationInLesson: 'Tích hợp xuyên suốt Hoạt động 1, Hoạt động 2 và Hoạt động 4 khi học sinh thực hành tương tác và phân tích đặc trưng của AI.',
      },
    ],
    aiCompetencies2422: [
      {
        competencyArea: 'Tư duy lấy con người làm trung tâm & Nhận thức về AI (CV 2422)',
        learningObjective: 'Học sinh phân biệt rõ phần mềm lập trình theo quy tắc cố định với hệ thống AI có khả năng học từ dữ liệu; hiểu con người luôn giữ vai trò quyết định.',
        aiToolAndMethod: 'GV trình chiếu tình huống so sánh máy tính bỏ túi với hệ thống nhận dạng chữ viết tay và trợ lý ảo để HS phân tích.',
        ethicalAndSafetyNote: 'Khẳng định AI chỉ là công cụ hỗ trợ con người, không thay thế tư duy độc lập của học sinh.',
      },
      {
        competencyArea: 'Kỹ năng đặt câu lệnh (Prompt) & Khai thác AI trong học tập (CV 2422)',
        learningObjective: 'Học sinh biết cấu trúc một câu lệnh (Prompt) rõ ngữ cảnh để yêu cầu trợ lý AI lấy ví dụ minh họa về 5 đặc trưng của AI.',
        aiToolAndMethod: 'Tại Hoạt động 4 (Vận dụng), HS thực hành viết câu lệnh prompt theo công thức: Vai trò + Nhiệm vụ + Ràng buộc kiến thức SGK Tin học 12.',
        ethicalAndSafetyNote: 'Bắt buộc kiểm chứng (Fact-check) kết quả AI sinh ra với định nghĩa chuẩn trong SGK Tin học 12.',
      },
      {
        competencyArea: 'Đạo đức AI & An toàn dữ liệu (CV 2422)',
        learningObjective: 'Học sinh nhận diện được nguy cơ thông tin sai lệch (ảo giác AI) và rủi ro lộ dữ liệu cá nhân.',
        aiToolAndMethod: 'Thảo luận tình huống thực tế về việc không nhập thông tin CCCD, mật khẩu hoặc ảnh cá nhân nhạy cảm lên các công cụ AI công cộng.',
        ethicalAndSafetyNote: 'Tuân thủ nghiêm quy tắc bảo mật dữ liệu cá nhân và liêm chính học thuật theo Công văn 2422/BGDĐT-GDTrH.',
      },
    ],
    qualities: [
      {
        name: 'Chăm chỉ',
        description: 'Tích cực đọc tài liệu SGK, chủ động tìm tòi các ví dụ ứng dụng AI trong khoa học và đời sống.',
      },
      {
        name: 'Trung thực & Trách nhiệm',
        description: 'Trung thực trong học thuật khi sử dụng AI; có trách nhiệm kiểm chứng thông tin và bảo vệ an toàn dữ liệu trên không gian mạng.',
      },
    ],
  },
  equipmentAndMaterials: {
    teacherPreparation: [
      'Sách giáo khoa Tin học 12 - Bộ Kết nối tri thức với cuộc sống (File SGK_TinHoc_12_KetNoiTriThuc.pdf đính kèm, Bài 1, trang 5-10).',
      'Kế hoạch bài dạy soạn theo mẫu Công văn 5512/BGDĐT-GDTrH, tích hợp Năng lực số CV 3456 và AI CV 2422.',
      'Máy tính, máy chiếu, phiếu học tập số và đoạn video/hình ảnh minh họa hệ thống nhận dạng khuôn mặt, xe tự lái, dịch máy.',
    ],
    studentPreparation: [
      'Sách giáo khoa Tin học 12 (Kết nối tri thức với cuộc sống), vở ghi, phiếu học tập nhóm.',
      'Đọc trước Bài 1: Làm quen với Trí tuệ nhân tạo và tìm hiểu 2 ứng dụng AI trên điện thoại thông minh.',
    ],
  },
  activities: [
    {
      id: 'ACT-1',
      title: 'Hoạt động 1: Xác định vấn đề / Mở đầu (Khởi động)',
      durationMinutes: 10,
      objective: 'Tạo hứng thú học tập, giúp học sinh nhận thấy sự khác biệt giữa chương trình máy tính truyền thống và hệ thống có tích hợp Trí tuệ nhân tạo (AI).',
      content: 'Tình huống mở đầu trong SGK Tin học 12 (trang 5): So sánh việc mở khóa điện thoại bằng mật khẩu số với việc mở khóa bằng nhận dạng khuôn mặt (FaceID) ngay cả khi người dùng đội mũ hoặc đeo kính.',
      product: 'Câu trả lời của học sinh chỉ ra được: Hệ thống nhận dạng khuôn mặt có khả năng "nhận thức" và "học" các đặc điểm khuôn mặt thay vì chỉ so khớp chuỗi số cố định.',
      implementation: {
        step1TransferTask: 'GV trình chiếu tình huống mở đầu từ file SGK Tin học 12 đính kèm và đặt câu hỏi: "Vì sao điện thoại thông minh có thể nhận ra khuôn mặt chủ nhân ngay cả khi thay đổi kiểu tóc hoặc đeo kính? Khả năng đó khác gì với việc kiểm tra mật khẩu số thông thường?".',
        step2PerformTask: 'HS suy nghĩ cá nhân trong 2 phút, sau đó trao đổi nhanh với bạn cùng bàn để tìm điểm khác biệt cốt lõi.',
        step3ReportDiscuss: 'GV mời 2-3 HS trình bày ý kiến. Các HS khác nhận xét, bổ sung ví dụ thực tế (như tìm kiếm bằng giọng nói, gợi ý video).',
        step4ConcludeJudge: 'GV nhận xét, đánh giá câu trả lời của HS và dẫn dắt vào bài học mới: Bài 1 - Làm quen với Trí tuệ nhân tạo.',
      },
      digitalCompetencyIntegration3456: '[NLS 6.1 - Ứng dụng AI]: Học sinh nhận diện được sự hiện diện của công nghệ AI trong các thiết bị số quen thuộc hằng ngày.',
      aiIntegration2422: '[Định hướng CV 2422]: Khơi gợi tư duy khám phá cách máy tính mô phỏng trí tuệ con người và vai trò của con người trong việc thiết kế hệ thống AI.',
    },
    {
      id: 'ACT-2-1',
      title: 'Hoạt động 2.1: Hình thành kiến thức mới — Khái niệm và các đặc trưng cơ bản của AI',
      durationMinutes: 25,
      objective: 'Học sinh phát biểu được khái niệm AI và phân tích được 5 đặc trưng cơ bản của AI theo Mục 1 SGK Tin học 12.',
      content: 'Nghiên cứu Mục 1. Khái niệm về Trí tuệ nhân tạo (AI) và Hoạt động 1 trong file SGK đính kèm: Tìm hiểu khái niệm AI và 5 đặc trưng cốt lõi (Khả năng học, Khả năng suy luận, Khả năng nhận thức, Khả năng hiểu ngôn ngữ, Khả năng giải quyết vấn đề).',
      product: 'Phiếu học tập số 1 hoàn chỉnh của các nhóm: Nêu đúng định nghĩa AI và ghép nối chính xác 5 đặc trưng của AI với các hệ thống thực tế trong SGK.',
      implementation: {
        step1TransferTask: 'GV chia lớp thành 4 nhóm, yêu cầu đọc Mục 1 trong file SGK đính kèm và hoàn thành Phiếu học tập số 1: (1) AI là gì? (2) Phân tích 5 đặc trưng của AI qua các ví dụ: hệ thống dự báo thời tiết, trợ lý ảo Siri/Google Assistant, phần mềm đọc chữ viết tay, xe tự lái.',
        step2PerformTask: 'HS đọc SGK, thảo luận nhóm để điền thông tin vào bảng phân tích 5 đặc trưng của AI. GV quan sát, hướng dẫn các nhóm phân biệt rõ "Khả năng nhận thức" (thu nhận dữ liệu qua cảm biến/camera) và "Khả năng suy luận" (áp dụng quy tắc logic để ra quyết định).',
        step3ReportDiscuss: 'Đại diện 2 nhóm lên bảng trình bày kết quả Phiếu học tập số 1. Các nhóm còn lại đặt câu hỏi phản biện và đối chiếu với SGK.',
        step4ConcludeJudge: 'GV chuẩn hóa kiến thức theo Hộp kiến thức SGK Tin học 12: AI là khả năng của máy tính thực hiện các công việc mang tính trí tuệ của con người, bao gồm 5 đặc trưng cơ bản: Học, Suy luận, Nhận thức, Hiểu ngôn ngữ và Giải quyết vấn đề.',
      },
      digitalCompetencyIntegration3456: '[NLS 1.2 & NLS 2.2]: Học sinh khai thác thông tin có cấu trúc từ tài liệu SGK số hóa và hợp tác nhóm để hệ thống hóa 5 đặc trưng của AI.',
      aiIntegration2422: '[Định hướng CV 2422]: Giúp học sinh hiểu bản chất khoa học của AI (học từ dữ liệu, nhận thức qua cảm biến) thay vì thần thánh hóa AI.',
    },
    {
      id: 'ACT-2-2',
      title: 'Hoạt động 2.2: Hình thành kiến thức mới — Phân loại AI và một số lĩnh vực ứng dụng của AI',
      durationMinutes: 25,
      objective: 'Phân biệt được AI hẹp (ANI) và AI tổng quát (AGI); kể tên và mô tả được các ứng dụng tiêu biểu của AI trong đời sống.',
      content: 'Nghiên cứu Mục 2 trong file SGK Tin học 12 đính kèm: Phân biệt Trí tuệ nhân tạo hẹp (AI yếu) và Trí tuệ nhân tạo tổng quát (AI mạnh); tìm hiểu các ứng dụng: Hệ chuyên gia MYCIN, người máy thông minh Asimo, Google Dịch, nhận dạng khuôn mặt và chữ viết tay.',
      product: 'Bảng so sánh AI hẹp (ANI) và AI tổng quát (AGI) cùng sơ đồ tư duy các ứng dụng AI tiêu biểu.',
      implementation: {
        step1TransferTask: 'GV giao nhiệm vụ cho HS đọc Mục 2 trong SGK và trả lời 2 câu hỏi: (1) Các hệ thống AI hiện nay (như ChatGPT, phần mềm cờ vua AlphaGo, nhận dạng vân tay) thuộc loại AI hẹp hay AI tổng quát? Vì sao? (2) Nêu vai trò của hệ chuyên gia MYCIN và robot Asimo trong SGK.',
        step2PerformTask: 'HS làm việc theo cặp đôi, đọc thông tin trong SGK, thảo luận và ghi câu trả lời vào vở.',
        step3ReportDiscuss: 'GV gọi đại diện các cặp trình bày bảng so sánh ANI và AGI. GV tổ chức thảo luận nhanh về tính an toàn dữ liệu khi sử dụng ứng dụng nhận dạng khuôn mặt.',
        step4ConcludeJudge: 'GV chốt kiến thức theo Hộp kiến thức SGK: (1) AI hẹp được thiết kế để giải quyết một nhiệm vụ cụ thể; (2) AI tổng quát là mục tiêu dài hạn nhằm tự học và thực hiện nhiều công việc giống con người; (3) AI ứng dụng rộng rãi trong y tế, giao thông, giáo dục, dịch thuật.',
      },
      digitalCompetencyIntegration3456: '[NLS 4.2 & NLS 6.1]: Học sinh đánh giá được phạm vi ứng dụng của AI hẹp và biết cách bảo vệ dữ liệu sinh trắc học cá nhân khi sử dụng các ứng dụng nhận dạng.',
      aiIntegration2422: '[Định hướng CV 2422]: Giáo dục học sinh thái độ sử dụng AI có trách nhiệm, hiểu rõ các hệ thống AI hiện tại đều là AI hẹp và có thể mắc sai sót nên luôn cần con người kiểm tra.',
    },
    {
      id: 'ACT-3',
      title: 'Hoạt động 3: Luyện tập',
      durationMinutes: 15,
      objective: 'Củng cố kiến thức về khái niệm, đặc trưng và ứng dụng của AI thông qua hệ thống câu hỏi Luyện tập trong SGK.',
      content: 'Giải quyết các câu hỏi phần Luyện tập trong file SGK Tin học 12 đính kèm:\n- Câu 1: Nêu ví dụ về một ứng dụng AI và chỉ rõ các đặc trưng trí tuệ nhân tạo thể hiện trong ứng dụng đó.\n- Câu 2: Phân biệt chương trình tính lương tự động bằng công thức cố định trong bảng tính với hệ thống AI dự đoán xu hướng mua sắm của khách hàng.',
      product: 'Lời giải chi tiết của học sinh:\n- Câu 1: Ví dụ xe ô tô tự lái (Khả năng nhận thức: camera/cảm biến nhận biết vật cản, biển báo; Khả năng suy luận & giải quyết vấn đề: tính toán lộ trình, phanh hoặc đánh lái an toàn; Khả năng học: học từ dữ liệu hành trình).\n- Câu 2: Chương trình tính lương chỉ thực hiện công thức cố định do người lập trình đặt sẵn (không phải AI), còn hệ thống dự đoán xu hướng mua sắm có khả năng tự học từ dữ liệu lịch sử khách hàng (là ứng dụng AI).',
      implementation: {
        step1TransferTask: 'GV chiếu 2 câu hỏi Luyện tập bám sát SGK và yêu cầu HS hoàn thành cá nhân vào phiếu trả lời nhanh.',
        step2PerformTask: 'HS độc lập vận dụng kiến thức vừa học ở Mục 1 và Mục 2 để phân tích và viết câu trả lời.',
        step3ReportDiscuss: 'GV mời 2 HS trình bày bài làm trước lớp; các HS khác chấm chéo theo đáp án hiển thị trên màn hình.',
        step4ConcludeJudge: 'GV nhận xét, tuyên dương các HS trả lời chính xác và lưu ý lỗi thường gặp khi nhầm lẫn giữa phần mềm tự động hóa thông thường với hệ thống AI.',
      },
      digitalCompetencyIntegration3456: '[NLS 5.1 - Giải quyết vấn đề số]: Học sinh phân tích và phân loại chính xác các giải pháp phần mềm truyền thống và giải pháp tích hợp AI.',
      aiIntegration2422: '[Định hướng CV 2422]: Rèn luyện tư duy phản biện khi đánh giá một công cụ phần mềm có thực sự ứng dụng Trí tuệ nhân tạo hay không.',
    },
    {
      id: 'ACT-4',
      title: 'Hoạt động 4: Vận dụng (Tích hợp thực hành Năng lực số CV 3456 & AI CV 2422)',
      durationMinutes: 15,
      objective: 'Vận dụng kiến thức bài học để khai thác công cụ AI có trách nhiệm và tìm hiểu ứng dụng AI trong lĩnh vực học tập.',
      content: 'Thực hiện nhiệm vụ phần Vận dụng trong SGK kết hợp thực hành theo Công văn 2422/BGDĐT-GDTrH: Thiết kế một câu lệnh (Prompt) chuẩn mực để hỏi trợ lý AI về 3 ứng dụng của AI trong y tế hoặc giáo dục tại Việt Nam, sau đó kiểm chứng lại thông tin bằng SGK và nguồn tin chính thống.',
      product: 'Báo cáo ngắn của học sinh gồm: (1) Câu lệnh Prompt đã dùng; (2) Tóm tắt 3 ứng dụng AI thu được; (3) Kết quả kiểm chứng độ chính xác (Fact-check) gắn với các đặc trưng của AI đã học trong SGK.',
      implementation: {
        step1TransferTask: 'GV hướng dẫn HS cấu trúc viết Prompt an toàn, hiệu quả theo CV 2422 (Nêu rõ bối cảnh + Yêu cầu cụ thể + Yêu cầu trích dẫn rõ đặc trưng AI) và giao nhiệm vụ thực hiện tại lớp hoặc hoàn thiện ở nhà.',
        step2PerformTask: 'HS phác thảo câu lệnh Prompt, trao đổi nhóm để tối ưu câu lệnh và kiểm chứng thông tin đối chiếu với kiến thức SGK.',
        step3ReportDiscuss: 'Đại diện 1-2 nhóm chia sẻ mẫu câu lệnh Prompt và cách kiểm chứng thông tin do AI cung cấp.',
        step4ConcludeJudge: 'GV tổng kết bài học, nhấn mạnh thông điệp của Công văn 2422/BGDĐT-GDTrH: "Sử dụng AI thông minh, có đạo đức, luôn kiểm chứng thông tin và bảo mật dữ liệu cá nhân".',
      },
      digitalCompetencyIntegration3456: '[NLS 1.2, NLS 3.1 & NLS 6.2]: Học sinh sáng tạo nội dung báo cáo số, biết cách khai thác và kiểm chứng thông tin từ công cụ AI.',
      aiIntegration2422: '[Định hướng CV 2422]: Học sinh thực hành trực tiếp kỹ năng viết Prompt, kiểm chứng thông tin (chống ảo giác AI) và tuân thủ liêm chính học thuật.',
    },
  ],
  assessmentRubric: [
    {
      criteria: '1. Kiến thức cốt lõi theo SGK (CV 5512)',
      levelGood: 'Giải thích chính xác khái niệm AI, phân tích rõ 5 đặc trưng của AI và phân biệt chuẩn xác AI hẹp (ANI) với AI tổng quát (AGI) kèm ví dụ thực tế.',
      levelPass: 'Nêu được khái niệm AI, kể tên được các đặc trưng cơ bản và phân biệt được AI hẹp với AI tổng quát nhưng ví dụ còn đơn giản.',
      levelNeedEffort: 'Chưa nêu đầy đủ các đặc trưng của AI hoặc còn nhầm lẫn giữa phần mềm tự động thông thường với hệ thống AI.',
    },
    {
      criteria: '2. Năng lực số (Theo Công văn 3456/BGDĐT-GDTrH)',
      levelGood: 'Chủ động khai thác thông tin số, hợp tác nhóm hiệu quả, biết bảo vệ dữ liệu sinh trắc học/cá nhân và đánh giá đúng độ tin cậy của thông tin.',
      levelPass: 'Thực hiện được việc tra cứu thông tin và làm việc nhóm trong môi trường số theo hướng dẫn của giáo viên.',
      levelNeedEffort: 'Cần hỗ trợ thêm trong kỹ năng chọn lọc và đánh giá độ tin cậy của thông tin số.',
    },
    {
      criteria: '3. Năng lực ứng dụng AI có trách nhiệm (Theo Công văn 2422/BGDĐT-GDTrH)',
      levelGood: 'Viết được câu lệnh (Prompt) rõ ràng, kiểm chứng chéo kết quả của AI với SGK Tin học và tuân thủ tuyệt đối đạo đức AI, bảo mật dữ liệu.',
      levelPass: 'Biết đặt câu hỏi cho công cụ AI và bước đầu có đối chiếu kết quả với kiến thức trong sách giáo khoa.',
      levelNeedEffort: 'Sao chép thụ động câu trả lời của AI mà chưa kiểm chứng hoặc chưa rõ nguyên tắc an toàn dữ liệu.',
    },
  ],
};

export const LessonPlanStudio: React.FC<Props> = ({
  currentUser,
  onCreateTestFromLesson,
}) => {
  const grades = Object.keys(CURRICULUM_DATA);
  const [selectedGrade, setSelectedGrade] = useState<string>('Lớp 12');
  const topicsForGrade = Object.keys(CURRICULUM_DATA[selectedGrade] || {});
  const [selectedTopic, setSelectedTopic] = useState<string>(topicsForGrade[0] || '');
  const lessonsForTopic = (CURRICULUM_DATA[selectedGrade]?.[selectedTopic] || []).filter(
    (l) => !l.toLowerCase().includes('tất cả các bài')
  );
  const [selectedLesson, setSelectedLesson] = useState<string>(lessonsForTopic[0] || '');
  const [customLessonTitle, setCustomLessonTitle] = useState<string>('');
  const [periods, setPeriods] = useState<number>(2);

  // School & Teacher Info (Phụ lục IV - CV 5512)
  const [schoolName, setSchoolName] = useState<string>('TRƯỜNG THPT ...');
  const [departmentName, setDepartmentName] = useState<string>('TỔ: TOÁN - TIN HỌC');
  const [teacherName, setTeacherName] = useState<string>(
    currentUser?.fullName || 'Thầy Mai Thanh Vũ'
  );

  // CV 3456 & CV 2422 checkboxes
  const [selectedDomains3456, setSelectedDomains3456] = useState<string[]>(DIGITAL_DOMAINS_3456);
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
      ...SAMPLE_LESSON_PLAN_5512,
      id: 'KHBD-5512-MAU',
      schoolName: schoolName || SAMPLE_LESSON_PLAN_5512.schoolName,
      departmentName: departmentName || SAMPLE_LESSON_PLAN_5512.departmentName,
      teacherName: teacherName || SAMPLE_LESSON_PLAN_5512.teacherName,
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
      FileSaver.saveAs(blob, `KHBD_5512_3456_2422_${lessonPlan.grade.replace(/\s+/g, '')}_${safeName}.docx`);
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
                    Mẫu CV 5512 • Năng lực số CV 3456 • AI CV 2422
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
                <span>1. Nguồn dữ liệu Sách giáo khoa đính kèm:</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Tin học 10, 11, 12
                </span>
              </label>

              {/* Built-in SGK badge */}
              <div className="mb-2 p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center gap-2 text-[11px] text-emerald-900">
                <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold truncate">Đã nạp sẵn: {builtInSgkFileName}</div>
                  <div className="text-[10px] text-emerald-700">
                    Bộ SGK Tin học {selectedGrade} - Kết nối tri thức với cuộc sống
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
                      Đính kèm thêm file SGK (.pdf, .docx, .txt, ảnh trang SGK)
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Kéo thả hoặc nhấn để chọn file bài học SGK (hoặc dùng trực tiếp SGK tích hợp sẵn ở trên)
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

            {/* 4. Tích hợp Năng lực số theo Công văn 3456 */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-900 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                  <span>4. Tích hợp Năng lực số (CV 3456/BGDĐT):</span>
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

            {/* 5. Tích hợp AI theo Công văn 2422 */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-900 flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-amber-600" />
                  <span>5. Tích hợp Trí tuệ nhân tạo AI (CV 2422/BGDĐT):</span>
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

            {/* 6. Ghi chú bổ sung */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Ghi chú / Yêu cầu sư phạm bổ sung (tùy chọn):
              </label>
              <textarea
                rows={2}
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
                placeholder="VD: Thiết kế hoạt động thực hành trên phòng máy, sử dụng trò chơi khởi động, phiếu học tập nhóm đôi..."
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
                    ? 'Đang soạn Kế hoạch bài dạy 5512...'
                    : 'Soạn Kế hoạch bài dạy (Mẫu 5512 + CV 3456 + CV 2422)'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleLoadSample}
                disabled={isLoading}
                className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition flex items-center justify-center gap-1.5 text-xs"
              >
                <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                <span>Xem ngay Mẫu KHBD 5512 chuẩn (Tích hợp CV 3456 & CV 2422)</span>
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
              AI đang biên soạn Kế hoạch bài dạy theo mẫu Công văn 5512...
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Đang trích xuất nội dung từ SGK đính kèm ({attachedFile?.name || builtInSgkFileName}), thiết kế 4 chuỗi hoạt động dạy học (Mở đầu, Hình thành kiến thức, Luyện tập, Vận dụng), tích hợp Khung năng lực số (CV 3456) và ứng dụng AI có trách nhiệm (CV 2422).
            </p>
          </div>
        )}

        {!isLoading && !lessonPlan && (
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-teal-200/80 text-center flex flex-col items-center justify-center min-h-[460px]">
            <div className="w-16 h-16 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center mb-4 border border-teal-200">
              <BookOpen className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">
              Soạn Kế hoạch bài dạy Tin học 10, 11, 12 (Chuẩn Công văn 5512)
            </h2>
            <p className="text-slate-500 max-w-xl text-xs sm:text-sm leading-relaxed">
              Chọn bài học từ bộ SGK Tin học 10, 11, 12 hoặc đính kèm file SGK ở cột bên trái để tự động biên soạn Kế hoạch bài dạy chuẩn <strong>Phụ lục IV - Công văn 5512/BGDĐT-GDTrH</strong>, có bảng tích hợp <strong>Năng lực số theo Công văn 3456</strong> và <strong>Trí tuệ nhân tạo (AI) theo Công văn 2422</strong> của Bộ Giáo dục và Đào tạo.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl text-left">
              <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200">
                <div className="text-xs font-extrabold text-teal-800 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Chuẩn mẫu Công văn 5512</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Đầy đủ I. Mục tiêu, II. Thiết bị & học liệu, III. Tiến trình 4 hoạt động (Mục tiêu, Nội dung, Sản phẩm, 4 bước Tổ chức thực hiện).
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200">
                <div className="text-xs font-extrabold text-indigo-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Năng lực số (CV 3456)</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Tích hợp mã chỉ báo năng lực số (NLS 1.1 – 6.2) thuộc 6 miền năng lực số cốt lõi gắn với từng hoạt động học tập.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="text-xs font-extrabold text-amber-800 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Tích hợp AI (CV 2422)</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Hướng dẫn GV & HS khai thác AI có trách nhiệm, kỹ năng đặt câu lệnh Prompt, kiểm chứng với SGK và bảo mật dữ liệu.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLoadSample}
              className="mt-6 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-sm transition"
            >
              <span>Xem mẫu Kế hoạch bài dạy 5512 (Tin học 12 - Bài 1)</span>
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
                  <span>{isExportingWord ? 'Đang xuất Word...' : 'Tải Word (.docx chuẩn 5512)'}</span>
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

            {/* Printable Lesson Plan Document (Phụ lục IV - Công văn 5512) */}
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
                    Mẫu Phụ lục IV - Công văn 5512/BGDĐT-GDTrH
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                    Tích hợp Năng lực số CV 3456/BGDĐT-GDTrH
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    Tích hợp AI CV 2422/BGDĐT-GDTrH
                  </span>
                </div>

                <h1 className="text-lg sm:text-xl font-black uppercase text-slate-900">
                  TÊN BÀI DẠY: {lessonPlan.lessonTitle}
                </h1>
                <p className="text-sm font-bold text-slate-800">
                  Môn học/Hoạt động giáo dục: {lessonPlan.subject}; Lớp: {lessonPlan.grade}
                </p>
                <p className="text-xs sm:text-sm italic text-slate-600">
                  {lessonPlan.topic} — Bộ SGK: {lessonPlan.textbookName}
                  {lessonPlan.sourceFileName ? ` (Nguồn SGK: ${lessonPlan.sourceFileName})` : ''}
                </p>
                <p className="text-sm font-bold italic text-teal-800 flex items-center justify-center gap-1">
                  <Clock className="w-4 h-4 print:hidden" />
                  <span>Thời gian thực hiện: ({lessonPlan.periods} tiết)</span>
                </p>
              </div>

              {/* I. MỤC TIÊU */}
              <div className="space-y-4">
                <h2 className="text-base sm:text-lg font-black uppercase text-teal-900 border-b-2 border-teal-600 pb-1">
                  I. MỤC TIÊU
                </h2>

                {/* 1. Về kiến thức */}
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900">1. Về kiến thức:</h3>
                  <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm text-justify">
                    {(lessonPlan.objectives?.knowledge || []).map((k, idx) => (
                      <li key={idx} className="text-justify leading-relaxed">{k}</li>
                    ))}
                  </ul>
                </div>

                {/* 2. Về năng lực */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">2. Về năng lực:</h3>

                  {/* a) Năng lực chung */}
                  <div className="pl-2 space-y-1">
                    <div className="text-xs sm:text-sm font-bold italic text-slate-800">
                      a) Năng lực chung:
                    </div>
                    <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm text-justify">
                      {(lessonPlan.objectives?.generalCompetencies || []).map((g, idx) => (
                        <li key={idx} className="text-justify leading-relaxed">
                          <strong>{g.name}:</strong> {g.description}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* b) Năng lực tin học đặc thù */}
                  <div className="pl-2 space-y-1">
                    <div className="text-xs sm:text-sm font-bold italic text-slate-800">
                      b) Năng lực Tin học đặc thù (Chương trình GDPT 2018):
                    </div>
                    <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm text-justify">
                      {(lessonPlan.objectives?.informaticsCompetencies || []).map((inf, idx) => (
                        <li key={idx} className="text-justify leading-relaxed">
                          <strong>
                            [{inf.code}] {inf.name}:
                          </strong>{' '}
                          {inf.description}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* c) Tích hợp Năng lực số theo Công văn 3456/BGDĐT-GDTrH */}
                  <div className="pl-2 space-y-2">
                    <div className="text-xs sm:text-sm font-bold italic text-indigo-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-indigo-600 print:hidden" />
                      <span>
                        c) Tích hợp Năng lực số cho học sinh theo Công văn 3456/BGDĐT-GDTrH:
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-slate-300 text-xs">
                        <thead>
                          <tr className="bg-indigo-50 text-indigo-950">
                            <th className="border border-slate-300 p-2 text-center w-24">Mã NLS</th>
                            <th className="border border-slate-300 p-2 text-left w-1/4">
                              Miền năng lực số (CV 3456)
                            </th>
                            <th className="border border-slate-300 p-2 text-left">
                              Chỉ báo biểu hiện cần đạt
                            </th>
                            <th className="border border-slate-300 p-2 text-left">
                              Địa chỉ & Cách thức tổ chức trong bài dạy
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {(lessonPlan.objectives?.digitalCompetencies3456 || []).map((nls, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="border border-slate-300 p-2 text-center font-mono font-bold text-indigo-700 align-top">
                                {nls.code}
                              </td>
                              <td className="border border-slate-300 p-2 font-semibold text-justify align-top leading-relaxed">
                                {nls.domain}
                              </td>
                              <td className="border border-slate-300 p-2 text-justify align-top leading-relaxed">{nls.indicator}</td>
                              <td className="border border-slate-300 p-2 text-justify align-top leading-relaxed">
                                {nls.applicationInLesson}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* d) Tích hợp AI theo Công văn 2422/BGDĐT-GDTrH */}
                  <div className="pl-2 space-y-2">
                    <div className="text-xs sm:text-sm font-bold italic text-amber-900 flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-amber-600 print:hidden" />
                      <span>
                        d) Tích hợp Trí tuệ nhân tạo (AI) theo Công văn 2422/BGDĐT-GDTrH:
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
                              <td className="border border-slate-300 p-2 text-justify align-top leading-relaxed">{ai.aiToolAndMethod}</td>
                              <td className="border border-slate-300 p-2 text-justify align-top leading-relaxed">
                                {ai.ethicalAndSafetyNote}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* 3. Về phẩm chất */}
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900">3. Về phẩm chất:</h3>
                  <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm text-justify">
                    {(lessonPlan.objectives?.qualities || []).map((q, idx) => (
                      <li key={idx} className="text-justify leading-relaxed">
                        <strong>{q.name}:</strong> {q.description}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU */}
              <div className="space-y-3">
                <h2 className="text-base sm:text-lg font-black uppercase text-teal-900 border-b-2 border-teal-600 pb-1">
                  II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-1.5">1. Đối với giáo viên:</h3>
                    <ul className="list-disc pl-5 space-y-1 text-justify">
                      {(lessonPlan.equipmentAndMaterials?.teacherPreparation || []).map((item, idx) => (
                        <li key={idx} className="text-justify leading-relaxed">{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-1.5">2. Đối với học sinh:</h3>
                    <ul className="list-disc pl-5 space-y-1 text-justify">
                      {(lessonPlan.equipmentAndMaterials?.studentPreparation || []).map((item, idx) => (
                        <li key={idx} className="text-justify leading-relaxed">{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* III. TIẾN TRÌNH DẠY HỌC */}
              <div className="space-y-5">
                <h2 className="text-base sm:text-lg font-black uppercase text-teal-900 border-b-2 border-teal-600 pb-1">
                  III. TIẾN TRÌNH DẠY HỌC (THEO MẪU CÔNG VĂN 5512/BGDĐT-GDTrH)
                </h2>

                {(lessonPlan.activities || []).map((act, idx) => (
                  <div
                    key={act.id || idx}
                    className="rounded-2xl border border-slate-300 overflow-hidden bg-white shadow-2xs"
                  >
                    <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-black text-slate-900">
                        {act.title}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-800 border border-teal-200">
                        Thời lượng: {act.durationMinutes || 15} phút
                      </span>
                    </div>

                    <div className="p-4 space-y-2.5 text-xs sm:text-sm">
                      <div className="text-justify leading-relaxed">
                        <strong className="text-slate-900">a) Mục tiêu: </strong>
                        <span className="whitespace-pre-line">{act.objective}</span>
                      </div>
                      <div className="text-justify leading-relaxed">
                        <strong className="text-slate-900">b) Nội dung (Bám sát SGK đính kèm): </strong>
                        <span className="whitespace-pre-line">{act.content}</span>
                      </div>
                      <div className="text-justify leading-relaxed">
                        <strong className="text-slate-900">c) Sản phẩm: </strong>
                        <span className="whitespace-pre-line">{act.product}</span>
                      </div>

                      <div className="pt-1">
                        <strong className="text-slate-900 block mb-2">
                          d) Tổ chức thực hiện (4 bước theo Công văn 5512):
                        </strong>

                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse border border-slate-300 text-xs">
                            <thead>
                              <tr className="bg-slate-100 text-slate-900">
                                <th className="border border-slate-300 p-2.5 text-center w-7/12">
                                  HOẠT ĐỘNG CỦA GIÁO VIÊN VÀ HỌC SINH (4 BƯỚC CV 5512)
                                </th>
                                <th className="border border-slate-300 p-2.5 text-center w-5/12">
                                  SẢN PHẨM CẦN ĐẠT & TÍCH HỢP NLS (CV 3456) / AI (CV 2422)
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td className="border border-slate-300 p-3 space-y-2.5 align-top text-justify leading-relaxed">
                                  <div>
                                    <div className="font-bold text-teal-900">
                                      * Bước 1: Chuyển giao nhiệm vụ:
                                    </div>
                                    <p className="whitespace-pre-line mt-0.5 text-justify">
                                      {act.implementation?.step1TransferTask}
                                    </p>
                                  </div>
                                  <div>
                                    <div className="font-bold text-teal-900">
                                      * Bước 2: Thực hiện nhiệm vụ:
                                    </div>
                                    <p className="whitespace-pre-line mt-0.5 text-justify">
                                      {act.implementation?.step2PerformTask}
                                    </p>
                                  </div>
                                  <div>
                                    <div className="font-bold text-teal-900">
                                      * Bước 3: Báo cáo, thảo luận:
                                    </div>
                                    <p className="whitespace-pre-line mt-0.5 text-justify">
                                      {act.implementation?.step3ReportDiscuss}
                                    </p>
                                  </div>
                                  <div>
                                    <div className="font-bold text-teal-900">
                                      * Bước 4: Kết luận, nhận định:
                                    </div>
                                    <p className="whitespace-pre-line mt-0.5 text-justify">
                                      {act.implementation?.step4ConcludeJudge}
                                    </p>
                                  </div>
                                </td>
                                <td className="border border-slate-300 p-3 space-y-3 align-top bg-slate-50/50 text-justify leading-relaxed">
                                  <div>
                                    <div className="font-bold text-slate-900">
                                      1. Nội dung / Sản phẩm cốt lõi:
                                    </div>
                                    <p className="whitespace-pre-line mt-0.5 text-justify">{act.product}</p>
                                  </div>

                                  <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200">
                                    <div className="font-bold text-indigo-900 flex items-center gap-1">
                                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                      <span>2. Tích hợp Năng lực số (CV 3456):</span>
                                    </div>
                                    <p className="whitespace-pre-line mt-1 text-indigo-950 text-justify">
                                      {act.digitalCompetencyIntegration3456}
                                    </p>
                                  </div>

                                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                                    <div className="font-bold text-amber-900 flex items-center gap-1">
                                      <Cpu className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                      <span>3. Tích hợp AI có trách nhiệm (CV 2422):</span>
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

              {/* IV. BẢNG RUBRIC ĐÁNH GIÁ */}
              {Array.isArray(lessonPlan.assessmentRubric) &&
                lessonPlan.assessmentRubric.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="text-base sm:text-lg font-black uppercase text-teal-900 border-b-2 border-teal-600 pb-1">
                      IV. HỒ SƠ ĐÁNH GIÁ & RUBRIC (ĐÁNH GIÁ YCCĐ, NĂNG LỰC SỐ CV 3456 & AI CV 2422)
                    </h2>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-slate-300 text-xs">
                        <thead>
                          <tr className="bg-teal-50 text-teal-950">
                            <th className="border border-slate-300 p-2.5 text-center w-1/4">
                              Tiêu chí đánh giá
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-1/4">
                              Mức Tốt (8.0 – 10 điểm)
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-1/4">
                              Mức Đạt (5.0 – 7.9 điểm)
                            </th>
                            <th className="border border-slate-300 p-2.5 text-center w-1/4">
                              Cần cố gắng (&lt; 5.0 điểm)
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {lessonPlan.assessmentRubric.map((r, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="border border-slate-300 p-2.5 font-bold text-justify align-top leading-relaxed">
                                {r.criteria}
                              </td>
                              <td className="border border-slate-300 p-2.5 text-justify align-top leading-relaxed">{r.levelGood}</td>
                              <td className="border border-slate-300 p-2.5 text-justify align-top leading-relaxed">{r.levelPass}</td>
                              <td className="border border-slate-300 p-2.5 text-justify align-top leading-relaxed">{r.levelNeedEffort}</td>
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
