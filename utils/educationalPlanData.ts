export interface EducationalPlanLessonRow {
  id: string;
  stt: number;
  topic: string; // Chủ đề
  lessonTitle: string; // Bài học / Nội dung
  periods: string; // Số tiết (VD: "2 LT", "2 TH", "1 LT + 1 TH")
  periodCount: number; // Số tiết dạng số
  ppct: string; // Tiết PPCT (VD: "1, 2")
  week: string; // Thời điểm (VD: "Tuần 1")
  semester: 'HK1' | 'HK2';
  equipment: string; // Thiết bị dạy học & Học liệu
  location: string; // Địa điểm dạy học
  subjectRequirement: string; // YCCĐ môn học theo CT GDPT 2018 & Phụ lục 6
  atmLevel?: 'B' | 'KK'; // [B] Bắt buộc | [KK] Khuyến khích
  atmGroups: string[]; // ATM1..ATM8
  atmRequirement?: string; // [Yêu cầu An toàn mạng toàn diện]
  nlsCodes: string[]; // Mã chỉ báo Năng lực số CV 3456 (Bậc 5 - NC1)
  aiIntegration2422: string; // Tích hợp AI theo Công văn 2422/BGDĐT
  suggestedActivityAndEvidence?: string; // Gợi ý hoạt động dạy học & Minh chứng đánh giá (Bảng 7.1)
}

export interface OtherEducationalTaskRow {
  id: string;
  stt: number;
  content: string; // Nội dung công việc
  targetAudience: string; // Đối tượng
  timeline: string; // Thời gian thực hiện
  location: string; // Địa điểm
  expectedProductAndIntegration: string; // Sản phẩm dự kiến & Tích hợp NLS - ATM - AI
}

export interface TeacherEducationalPlanPL3 {
  schoolName: string;
  departmentName: string;
  teacherName: string;
  schoolYear: string;
  subject: string;
  grade: 'Lớp 10' | 'Lớp 11' | 'Lớp 12';
  orientation: 'Chung' | 'ICT' | 'CS';
  textbook: string;
  lessons: EducationalPlanLessonRow[];
  otherTasks: OtherEducationalTaskRow[];
}

export const DEFAULT_OTHER_EDUCATIONAL_TASKS: Record<'Lớp 10' | 'Lớp 11' | 'Lớp 12', OtherEducationalTaskRow[]> = {
  'Lớp 10': [
    {
      id: 'task-10-1',
      stt: 1,
      content: 'Phụ trách Câu lạc bộ Công dân số & Bàn hỗ trợ kĩ thuật học sinh (Mục 7.4 Tài liệu tập huấn Bộ GD&ĐT)',
      targetAudience: 'Học sinh khối 10 yêu thích Tin học & thành viên CLB Truyền thông/Đoàn trường',
      timeline: 'Cả năm học (Sinh hoạt định kì 2 tuần/lần)',
      location: 'Phòng thực hành Tin học / Không gian sinh hoạt CLB',
      expectedProductAndIntegration:
        'Hỗ trợ bạn học kiểm tra cài đặt bảo mật tài khoản (2FA), nhận diện tin nhắn lừa đảo theo quy trình Nhận biết – Suy xét – Hành động (ATM4); thiết kế bộ Poster truyền thông An toàn mạng trên Inkscape (ATM2, ATM6; NLS: 3.1.NC1a, 4.1.NC1a).',
    },
    {
      id: 'task-10-2',
      stt: 2,
      content: 'Bồi dưỡng học sinh giỏi & Hướng dẫn học sinh sử dụng AI có trách nhiệm trong lập trình Python (CV 2422)',
      targetAudience: 'Đội tuyển HSG Tin học 10 & Nhóm học sinh CLB Lập trình',
      timeline: 'Tháng 10 đến tháng 4 năm học',
      location: 'Phòng thực hành Tin học',
      expectedProductAndIntegration:
        'Bộ chuyên đề thuật toán Python; Quy tắc sử dụng AI hỗ trợ gỡ lỗi code có kiểm chứng bộ test-case độc lập, ghi chú minh bạch phần AI hỗ trợ và không nhập dữ liệu cá nhân vào AI (ATM7; NLS: 3.4.NC1a, 6.2.NC1c, 6.3.NC1a).',
    },
    {
      id: 'task-10-3',
      stt: 3,
      content: 'Sinh hoạt chuyên môn: Tư vấn, hỗ trợ đồng nghiệp tích hợp Năng lực số (CV 3456), AI (CV 2422) và An toàn mạng toàn diện',
      targetAudience: 'Giáo viên Tổ Tin học & Giáo viên các bộ môn trong trường',
      timeline: 'Theo kế hoạch sinh hoạt chuyên môn hằng tháng',
      location: 'Phòng họp Tổ chuyên môn',
      expectedProductAndIntegration:
        'Hồ sơ chuyên đề sinh hoạt chuyên môn theo nghiên cứu bài học (Bài 9, Bài 10, Bài 11 Tin học 10); bộ học liệu dùng chung gồm thẻ tình huống giả định, phiếu học tập SIFT và Rubric đánh giá theo Thông tư 22/2021/TT-BGDĐT.',
    },
  ],
  'Lớp 11': [
    {
      id: 'task-11-1',
      stt: 1,
      content: 'Tổ chức Đội tình nguyện số & Bàn hỗ trợ kĩ thuật kiểm chứng thông tin và bảo vệ dữ liệu cá nhân (Mục 7.4)',
      targetAudience: 'Học sinh khối 11 (Định hướng ICT & CS) và học sinh toàn trường',
      timeline: 'Cả năm học (Đợt cao điểm Tháng Hành động vì An toàn mạng)',
      location: 'Phòng thực hành Tin học & Sân trường',
      expectedProductAndIntegration:
        'Tập huấn kĩ năng kiểm chứng tin tức theo quy trình SIFT (ATM1), rà soát dấu vết số & quyền chia sẻ đám mây (ATM3), phổ biến 4 kênh hỗ trợ khẩn cấp (Tổng đài 111, Công an 113, Báo cáo nền tảng, Tư vấn học đường - ATM2, ATM8).',
    },
    {
      id: 'task-11-2',
      stt: 2,
      content: 'Hướng dẫn dự án sáng tạo sản phẩm số & Phim hoạt hình tuyên truyền An toàn mạng có khai báo AI minh bạch',
      targetAudience: 'Học sinh lớp 11 tham gia cuộc thi Tin học trẻ / KHKT / Sáng tạo thanh thiếu niên',
      timeline: 'Học kì II (Tháng 1 – Tháng 5)',
      location: 'Phòng thực hành Tin học',
      expectedProductAndIntegration:
        'Sản phẩm video/phim hoạt hình ngắn tuyên truyền an toàn mạng cho cộng đồng, tuân thủ giấy phép Creative Commons, ghi nguồn đầy đủ và khai báo minh bạch phần sử dụng công cụ AI theo CV 2422 (ATM6, ATM7; NLS: 3.1.NC1b, 3.3.NC1a).',
    },
    {
      id: 'task-11-3',
      stt: 3,
      content: 'Phối hợp Đoàn Thanh niên & Tổ Tư vấn tâm lí học đường tổ chức diễn đàn "Giao tiếp văn minh & Bảo vệ dữ liệu cá nhân"',
      targetAudience: 'Học sinh toàn khối 11 và Giáo viên chủ nhiệm',
      timeline: 'Học kì I & Học kì II',
      location: 'Hội trường nhà trường',
      expectedProductAndIntegration:
        'Chuyên đề tuyên truyền Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, phòng chống dụ dỗ trực tuyến (grooming) và bắt nạt hội đồng trên mạng, phát huy vai trò người quan sát tích cực (ATM2, ATM3, ATM8).',
    },
  ],
  'Lớp 12': [
    {
      id: 'task-12-1',
      stt: 1,
      content: 'Hướng dẫn học sinh xây dựng Bộ quy tắc "Sử dụng AI có trách nhiệm" & Cân bằng đời sống số mùa ôn thi TN THPT',
      targetAudience: 'Học sinh khối 12 toàn trường',
      timeline: 'Đầu Học kì I & giai đoạn ôn thi Học kì II',
      location: 'Lớp học & Phòng thực hành Tin học',
      expectedProductAndIntegration:
        'Bộ hướng dẫn sử dụng AI có trách nhiệm trong học tập (kiểm chứng chéo ít nhất 2 công cụ AI với SGK, minh bạch khi dùng AI, không nhập dữ liệu nhạy cảm - ATM7, CV 2422) và Kế hoạch cân bằng thời gian màn hình 1 tháng (ATM2, ATM5).',
    },
    {
      id: 'task-12-2',
      stt: 2,
      content: 'Dự án cộng đồng: Thiết kế Website truyền thông An toàn mạng cho học sinh THPT & Hướng dẫn xử lí rác thải điện tử',
      targetAudience: 'Học sinh khối 12 (Nhóm dự án Thiết kế Web HTML/CSS)',
      timeline: 'Học kì II (Tuần 20 – Tuần 26)',
      location: 'Phòng thực hành Tin học',
      expectedProductAndIntegration:
        'Website truyền thông An toàn mạng kèm kế hoạch truyền thông 4 thành phần (ATM8, ATM6), biểu mẫu thu thập dữ liệu tối thiểu có hộp kiểm đồng ý (ATM3) và cẩm nang bảo mật thiết bị trước khi sửa chữa/thanh lí (ATM3, ATM5).',
    },
    {
      id: 'task-12-3',
      stt: 3,
      content: 'Ôn tập và bồi dưỡng học sinh thi Tốt nghiệp THPT môn Tin học theo cấu trúc định dạng mới của Bộ GD&ĐT',
      targetAudience: 'Học sinh lớp 12 đăng kí dự thi môn Tin học kì thi TN THPT',
      timeline: 'Cả năm học (Tăng cường Học kì II)',
      location: 'Lớp học & Phòng thực hành Tin học',
      expectedProductAndIntegration:
        'Hệ thống đề ôn luyện chuẩn cấu trúc TN THPT (Phần chung + Định hướng ICT/CS), tích hợp câu hỏi tình huống vận dụng Năng lực số (CV 3456), Đạo đức AI (CV 2422) và An toàn mạng toàn diện (ATM1–ATM8).',
    },
  ],
};

// ============================================================================
// 1. KẾ HOẠCH DẠY HỌC MÔN TIN HỌC LỚP 10 (70 TIẾT - 35 TUẦN)
// Nguồn: Phụ lục 6 (trang 129-137) & Bảng 7.1 (trang 62-65) Tài liệu tập huấn Bộ GD&ĐT
// ============================================================================
const GRADE_10_LESSONS: EducationalPlanLessonRow[] = [
  {
    id: 'g10-1',
    stt: 1,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 1. Thông tin và xử lí thông tin',
    periods: '2 LT',
    periodCount: 2,
    ppct: '1, 2',
    week: 'Tuần 1',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK Tin học 10, phiếu học tập phân biệt dữ liệu và thông tin',
    location: 'Lớp học',
    subjectRequirement:
      'Phân biệt được thông tin và dữ liệu; chuyển đổi được giữa các đơn vị lưu trữ dữ liệu; nêu được sự ưu việt của việc lưu trữ, xử lí và truyền thông tin bằng thiết bị số.',
    atmGroups: [],
    nlsCodes: ['1.1.NC1a'],
    aiIntegration2422:
      'Giới thiệu cách hệ thống AI thu thập dữ liệu đầu vào để xử lí thành thông tin có ích; lưu ý kiểm chứng nguồn dữ liệu.',
  },
  {
    id: 'g10-2',
    stt: 2,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 2. Vai trò của thiết bị thông minh và tin học đối với xã hội',
    periods: '2 LT',
    periodCount: 2,
    ppct: '3, 4',
    week: 'Tuần 2',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK, hình ảnh/video minh họa thành tựu Cách mạng công nghiệp 4.0',
    location: 'Lớp học',
    subjectRequirement:
      'Nêu được vai trò của thiết bị thông minh đối với sự phát triển của xã hội và cuộc cách mạng công nghiệp lần thứ tư; nhận biết được một số thành tựu phát triển của Tin học.',
    atmGroups: [],
    nlsCodes: ['2.1.NC1a', '2.1.NC1b'],
    aiIntegration2422:
      'Phân tích vai trò của Trí tuệ nhân tạo (AI), IoT, Big Data trong xã hội tri thức theo định hướng CV 2422.',
  },
  {
    id: 'g10-3',
    stt: 3,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 7. Thực hành sử dụng thiết bị số thông dụng',
    periods: '2 TH',
    periodCount: 2,
    ppct: '5, 6',
    week: 'Tuần 3',
    semester: 'HK1',
    equipment: 'Phòng máy tính/thiết bị thông minh, tệp số liệu thời gian màn hình giả định, phiếu khảo sát cá nhân',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Khai thác được một số chức năng cơ bản và nâng cao của thiết bị số thông dụng phục vụ học tập và đời sống.',
    atmLevel: 'KK',
    atmGroups: ['ATM5'],
    atmRequirement:
      'Sử dụng được tính năng theo dõi thời gian màn hình có sẵn trên thiết bị (hoặc tệp số liệu giả định); xác định được mô hình sử dụng thiết bị của bản thân theo ít nhất ba chiều đo lường được: thời lượng trung bình ngày/tuần, loại nội dung chiếm nhiều thời gian nhất, khung giờ sử dụng nhiều nhất (đặc biệt giờ trước khi ngủ). Dữ liệu là riêng tư, học sinh tự nguyện chia sẻ.',
    nlsCodes: ['4.3.NC1a', '5.2.NC1c', '2.1.NC1a', '2.2.NC1a'],
    aiIntegration2422:
      'Khai thác trợ lí ảo/tiện ích thông minh trên thiết bị số có kiểm soát thời gian, không phụ thuộc thụ động vào gợi ý thuật toán.',
    suggestedActivityAndEvidence:
      'Hoạt động: Đọc số liệu thời gian màn hình trên thiết bị cá nhân hoặc bộ số liệu giả định. Minh chứng: Phiếu tự phân tích mô hình sử dụng thiết bị theo 3 chiều (không bắt buộc công khai số liệu cá nhân).',
  },
  {
    id: 'g10-4',
    stt: 4,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 3. Một số kiểu dữ liệu và dữ liệu văn bản',
    periods: '2 LT',
    periodCount: 2,
    ppct: '7, 8',
    week: 'Tuần 4',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK, bảng mã ASCII và Unicode minh họa',
    location: 'Lớp học',
    subjectRequirement:
      'Nhận biết được sự khác nhau giữa các kiểu dữ liệu thông dụng; giải thích được cách số hoá văn bản, bảng mã ASCII, bảng mã Unicode và bộ mã tiếng Việt.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Liên hệ cách các mô hình ngôn ngữ lớn (LLM) mã hóa văn bản tiếng Việt qua chuẩn Unicode để xử lí ngôn ngữ tự nhiên.',
  },
  {
    id: 'g10-5',
    stt: 5,
    topic: 'Chủ đề 2 & Chủ đề 3. Mạng máy tính, Internet và Đạo đức, pháp luật trong môi trường số',
    lessonTitle: 'Bài 9. An toàn trên không gian mạng',
    periods: '2 LT',
    periodCount: 2,
    ppct: '9, 10',
    week: 'Tuần 5',
    semester: 'HK1',
    equipment:
      'Máy tính, máy chiếu, Bộ ngữ liệu "Hồ sơ tin nhắn" (6 mẫu tin nhắn giả định), Phiếu học tập khổ A3, Bảng kiểm an toàn tài khoản',
    location: 'Lớp học',
    subjectRequirement:
      'Nêu được một số nguy cơ trên mạng (tin giả, lừa đảo, lộ thông tin cá nhân, phần mềm độc hại) và cách phòng tránh; biết cách bảo vệ thông tin cá nhân và tài khoản.',
    atmLevel: 'B',
    atmGroups: ['ATM4'],
    atmRequirement:
      'Nhận diện được ít nhất ba thủ đoạn lừa đảo trực tuyến phổ biến với học sinh THPT (tuyển cộng tác viên kèm yêu cầu giấy tờ, tài khoản ngân hàng; giả danh tổ chức kèm mã QR/OTP; tài khoản người quen bị chiếm) qua dấu hiệu bất thường; vận dụng quy trình Nhận biết – Suy xét – Hành động để xử lí và hướng dẫn được người khác cách ứng phó.',
    nlsCodes: ['4.1.NC1a', '4.1.NC1b', '4.1.NC1c', '4.1.NC1d', '4.2.NC1a', '2.6.NC1b'],
    aiIntegration2422:
      'Nhận diện các thủ đoạn lừa đảo sử dụng AI (giả giọng nói/video người thân Deepfake, chatbot giả danh tuyển dụng); tuyệt đối không cung cấp OTP/CCCD cho bất kì hệ thống tự động nào.',
    suggestedActivityAndEvidence:
      'Hoạt động: Phân tích 5–6 mẫu tin nhắn/bài đăng lừa đảo giả định theo nhóm bằng quy trình Nhận biết – Suy xét – Hành động. Minh chứng: Phiếu phân tích nhóm (chỉ rõ dấu hiệu, thủ đoạn, bước xử lí) và câu hướng dẫn cho người thân (KHBD minh họa Phụ lục 7).',
  },
  {
    id: 'g10-6',
    stt: 6,
    topic: 'Chủ đề 2. Mạng máy tính và Internet',
    lessonTitle: 'Bài 10. Thực hành khai thác tài nguyên trên Internet',
    periods: '2 TH',
    periodCount: 2,
    ppct: '11, 12',
    week: 'Tuần 6',
    semester: 'HK1',
    equipment: 'Phòng máy có kết nối Internet, bộ 3 nguồn tài liệu đối chiếu, phiếu đánh giá học liệu trực tuyến',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Khai thác được một số dịch vụ, tài nguyên học tập và phần mềm dịch tự động trên Internet phục vụ học tập.',
    atmLevel: 'B',
    atmGroups: ['ATM1'],
    atmRequirement:
      'Đánh giá được độ tin cậy của một học liệu/tài nguyên trên Internet theo ít nhất bốn tiêu chí (tác giả/tổ chức, mục đích xuất bản, bằng chứng dẫn chiếu, ngày cập nhật, nhà tài trợ); đối chiếu được bản dịch máy với nguồn gốc để phát hiện sai lệch trước khi sử dụng.',
    nlsCodes: ['1.2.NC1a', '1.1.NC1b', '1.3.NC1a', '2.2.NC1a', '2.3.NC1b', '2.6.NC1c'],
    aiIntegration2422:
      'Sử dụng công cụ dịch thuật AI và tóm tắt học liệu có kiểm chứng: đối chiếu thuật ngữ chuyên ngành với văn bản gốc và nguồn SGK độc lập theo CV 2422.',
    suggestedActivityAndEvidence:
      'Hoạt động: Thẩm định 3 nguồn tài liệu về cùng một chủ đề (1 nguồn uy tín, 1 nguồn thương mại ngụy trang, 1 bản dịch máy có lỗi thuật ngữ). Minh chứng: Phiếu đánh giá độ tin cậy theo 4 tiêu chí và bản dịch đã hiệu đính.',
  },
  {
    id: 'g10-7',
    stt: 7,
    topic: 'Chủ đề 3. Đạo đức, pháp luật và văn hoá trong môi trường số',
    lessonTitle: 'Bài 11. Ứng xử trên môi trường số. Nghĩa vụ tôn trọng bản quyền',
    periods: '2 LT',
    periodCount: 2,
    ppct: '13, 14',
    week: 'Tuần 7',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK, bộ thẻ tình huống pháp luật và bản quyền số, trích lục quy định pháp luật',
    location: 'Lớp học',
    subjectRequirement:
      'Tuân thủ quy tắc ứng xử trên mạng xã hội và quy định của pháp luật về chia sẻ thông tin; tôn trọng bản quyền thông tin và sản phẩm số.',
    atmLevel: 'B',
    atmGroups: ['ATM2', 'ATM6'],
    atmRequirement:
      'Xác định được ít nhất ba hình thức quấy rối trực tuyến (tấn công hội đồng, bôi nhọ bằng ảnh cắt ghép, công khai thông tin cá nhân của người khác) và cơ quan, tổ chức có thẩm quyền tiếp nhận; xác định được ít nhất ba hành vi trên môi trường mạng có thể bị xử lí theo quy định của pháp luật (phát tán thông tin sai sự thật, xúc phạm danh dự, chia sẻ hình ảnh riêng tư khi chưa được đồng ý) và phân biệt được hành vi vi phạm pháp luật với hành vi vi phạm chuẩn mực, xác định được kênh báo cáo phù hợp; giải thích được vai trò của người quan sát tích cực; ghi nguồn đầy đủ khi đăng lại nội dung của người khác và nhận diện được hành vi vi phạm bản quyền khi chia sẻ lại bài viết, sản phẩm số.',
    nlsCodes: ['2.5.NC1a', '3.3.NC1a', '4.1.NC1b', '4.3.NC1a', '4.3.NC1b'],
    aiIntegration2422:
      'Tuân thủ đạo đức AI và bản quyền số: không dùng AI cắt ghép hình ảnh bôi nhọ người khác; ghi nguồn minh bạch khi sử dụng nội dung có sự hỗ trợ của AI.',
    suggestedActivityAndEvidence:
      'Hoạt động: Phân loại thẻ tình huống (vi phạm chuẩn mực / vi phạm pháp luật / vi phạm bản quyền) và chọn phương án ứng xử của người quan sát tích cực. Minh chứng: Bảng phân loại tình huống kèm căn cứ, kênh báo cáo và đoạn trích dẫn có ghi nguồn đúng chuẩn.',
  },
  {
    id: 'g10-8',
    stt: 8,
    topic: 'Chủ đề 2. Mạng máy tính và Internet',
    lessonTitle: 'Bài 8. Mạng máy tính trong cuộc sống hiện đại',
    periods: '2 LT',
    periodCount: 2,
    ppct: '15, 16',
    week: 'Tuần 8',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, sơ đồ mạng LAN/Internet và thiết bị IoT gia đình/trường học',
    location: 'Lớp học',
    subjectRequirement:
      'Phân biệt được mạng LAN và Internet; nêu được vai trò của Internet, điện toán đám mây và kết nối vạn vật (IoT) trong đời sống.',
    atmLevel: 'KK',
    atmGroups: ['ATM4'],
    atmRequirement:
      'Nhận diện được ít nhất ba rủi ro an ninh của thiết bị IoT trong gia đình, trường học (mật khẩu mặc định, camera kết nối Internet để chế độ công khai, phần mềm không được cập nhật) và đề xuất được biện pháp khắc phục tương ứng.',
    nlsCodes: ['4.1.NC1b', '1.3.NC1a', '2.2.NC1a'],
    aiIntegration2422:
      'Tìm hiểu ứng dụng AI kết hợp IoT (AIoT) trong nhà thông minh và yêu cầu bảo mật quyền riêng tư đối với dữ liệu cảm biến/camera.',
    suggestedActivityAndEvidence:
      'Hoạt động: Rà soát sơ đồ "Ngôi nhà thông minh giả định" để tìm lỗ hổng bảo mật IoT. Minh chứng: Danh mục ít nhất 3 rủi ro IoT kèm biện pháp khắc phục.',
  },
  {
    id: 'g10-9',
    stt: 9,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra giữa học kì I',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '17, 18',
    week: 'Tuần 9',
    semester: 'HK1',
    equipment: 'Đề kiểm tra giữa kì I theo ma trận đặc tả, phòng máy hoặc giấy kiểm tra',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Hệ thống hóa và đánh giá mức độ đạt YCCĐ các Chủ đề 1, 2, 3 và các năng lực số, an toàn mạng toàn diện đã học (ATM1, ATM2, ATM4, ATM5, ATM6).',
    atmGroups: ['ATM1', 'ATM2', 'ATM4', 'ATM6'],
    nlsCodes: ['1.2.NC1a', '2.5.NC1a', '4.1.NC1a', '4.2.NC1a'],
    aiIntegration2422:
      'Đánh giá nhận thức về kiểm chứng thông tin số, an toàn dữ liệu và đạo đức khi sử dụng công cụ số/AI.',
  },
  {
    id: 'g10-10',
    stt: 10,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 4. Hệ nhị phân và dữ liệu số nguyên',
    periods: '2 LT',
    periodCount: 2,
    ppct: '19, 20',
    week: 'Tuần 10',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK, phiếu bài tập chuyển đổi hệ đếm nhị phân – thập phân',
    location: 'Lớp học',
    subjectRequirement:
      'Đổi được biểu diễn số nguyên dương giữa hệ nhị phân và hệ thập phân; thực hiện được phép cộng, phép nhân hai số nhị phân.',
    atmGroups: [],
    nlsCodes: ['5.2.NC1b'],
    aiIntegration2422:
      'Hướng dẫn HS tự tính toán trước, sau đó mới đối chiếu kết quả chuyển đổi hệ nhị phân bằng công cụ máy tính/AI để rèn tư duy độc lập.',
  },
  {
    id: 'g10-11',
    stt: 11,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 5. Dữ liệu lôgic',
    periods: '1 LT',
    periodCount: 1,
    ppct: '21',
    week: 'Tuần 11',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK, bảng chân trị các phép toán lôgic AND, OR, NOT',
    location: 'Lớp học',
    subjectRequirement:
      'Biết dữ liệu lôgic chỉ có hai giá trị Đúng/Sai và thực hiện được các phép toán lôgic cơ bản (AND, OR, NOT).',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Vận dụng tư duy lôgic để đặt điều kiện lọc thông tin và xây dựng câu lệnh truy vấn (prompt) chặt chẽ.',
  },
  {
    id: 'g10-12',
    stt: 12,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 6. Dữ liệu âm thanh và hình ảnh',
    periods: '1 LT',
    periodCount: 1,
    ppct: '22',
    week: 'Tuần 11',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, tệp âm thanh và hình ảnh bitmap/vector minh họa',
    location: 'Lớp học',
    subjectRequirement:
      'Giải thích được khái niệm số hoá âm thanh và số hoá hình ảnh (hình ảnh bitmap, độ phân giải, độ sâu màu).',
    atmGroups: [],
    nlsCodes: ['5.2.NC1b'],
    aiIntegration2422:
      'Giới thiệu nguyên lí cơ bản khi AI nhận diện hình ảnh/giọng nói từ dữ liệu số hoá và lưu ý cảnh giác với âm thanh/hình ảnh giả mạo (Deepfake).',
  },
  {
    id: 'g10-13',
    stt: 13,
    topic: 'Chủ đề 4. Ứng dụng tin học (Thiết kế đồ hoạ trên Inkscape)',
    lessonTitle: 'Bài 12. Phần mềm thiết kế đồ hoạ',
    periods: '1 LT + 1 TH',
    periodCount: 2,
    ppct: '23, 24',
    week: 'Tuần 12',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt phần mềm đồ họa vector Inkscape, SGK, tệp mẫu thực hành',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Phân biệt được đồ hoạ vector và đồ hoạ điểm ảnh; nhận biết được giao diện và vẽ được các hình khối cơ bản trong Inkscape.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'So sánh hình ảnh vector do người thiết kế trực tiếp trên Inkscape với hình ảnh sinh bởi AI về tính chủ động chỉnh sửa và bản quyền.',
  },
  {
    id: 'g10-14',
    stt: 14,
    topic: 'Chủ đề 4. Ứng dụng tin học',
    lessonTitle: 'Bài 13. Bổ sung các đối tượng đồ hoạ',
    periods: '1 LT + 1 TH',
    periodCount: 2,
    ppct: '25, 26',
    week: 'Tuần 13',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt Inkscape, SGK, phiếu hướng dẫn thực hành phép ghép đối tượng',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Tạo được các đối tượng đồ hoạ mới bằng các phép toán hợp, giao, hiệu, chia cắt và tuỳ chỉnh màu tô, màu vẽ trong Inkscape.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Khuyến khích sáng tạo biểu tượng đồ họa nguyên bản, không sao chép trái phép biểu tượng có bản quyền.',
  },
  {
    id: 'g10-15',
    stt: 15,
    topic: 'Chủ đề 4. Ứng dụng tin học',
    lessonTitle: 'Bài 14. Làm việc với đối tượng đường và văn bản',
    periods: '1 LT + 1 TH',
    periodCount: 2,
    ppct: '27, 28',
    week: 'Tuần 14',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt Inkscape, bộ phông chữ tiếng Việt mã nguồn mở hợp lệ',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Vẽ và chỉnh sửa được đối tượng đường cong Bezier; bổ sung và định dạng được đối tượng văn bản đặt theo đường dẫn.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Sử dụng AI gợi ý khẩu hiệu (slogan) ngắn gọn về văn hóa số, sau đó học sinh tự chọn lọc và trình bày đồ họa trên Inkscape.',
  },
  {
    id: 'g10-16',
    stt: 16,
    topic: 'Chủ đề 4. Ứng dụng tin học',
    lessonTitle: 'Bài 15. Hoàn thiện hình ảnh đồ hoạ',
    periods: '2 TH',
    periodCount: 2,
    ppct: '29, 30',
    week: 'Tuần 15',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt Inkscape, kho biểu tượng/phông chữ giấy phép mở (Creative Commons/Public Domain)',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Hoàn thiện được sản phẩm thiết kế đồ hoạ tổng hợp và xuất ra tệp ảnh điểm ảnh (.png) để sử dụng.',
    atmLevel: 'KK',
    atmGroups: ['ATM2', 'ATM6'],
    atmRequirement:
      'Thiết kế được một áp phích truyền thông về an toàn mạng hướng tới học sinh nhỏ tuổi hơn hoặc phụ huynh, có thông điệp rõ ràng, nội dung thực tế; ghi nguồn đầy đủ cho mọi tư liệu (hình ảnh, biểu tượng, phông chữ) được sử dụng.',
    nlsCodes: ['2.2.NC1c', '3.1.NC1b', '3.1.NC1a', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Nếu có dùng AI hỗ trợ lên ý tưởng bố cục hoặc sinh biểu tượng minh họa, học sinh phải ghi chú minh bạch ở góc áp phích theo CV 2422.',
    suggestedActivityAndEvidence:
      'Hoạt động: Thiết kế áp phích truyền thông về một chủ đề an toàn mạng đã học (lừa đảo trực tuyến, ứng xử văn minh, thời gian màn hình) trên Inkscape. Minh chứng: Tệp thiết kế áp phích hoàn chỉnh có phần ghi nguồn tư liệu ở góc dưới.',
  },
  {
    id: 'g10-17',
    stt: 17,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 16. Ngôn ngữ lập trình bậc cao và Python',
    periods: '2 LT',
    periodCount: 2,
    ppct: '31, 32',
    week: 'Tuần 16',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt Python (IDLE/Thonny/VS Code), máy chiếu, SGK',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Phân biệt được ngôn ngữ máy, hợp ngữ và ngôn ngữ bậc cao; làm quen với môi trường lập trình Python và viết được lệnh in ra màn hình.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Giới thiệu nguyên tắc học lập trình thời đại AI: tự viết và hiểu từng dòng lệnh cơ bản trước khi dùng công cụ hỗ trợ.',
  },
  {
    id: 'g10-18',
    stt: 18,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 17. Biến và lệnh gán',
    periods: '2 LT',
    periodCount: 2,
    ppct: '33, 34',
    week: 'Tuần 17',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt Python, SGK, phiếu bài tập biểu thức số học',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Biết cách tạo biến, thực hiện lệnh gán, đặt tên biến đúng quy tắc và sử dụng các phép toán số học trên Python.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Rèn thói quen đặt tên biến có ý nghĩa, rõ ràng; không đưa thông tin định danh cá nhân thật vào dữ liệu mẫu trong mã nguồn.',
  },
  {
    id: 'g10-19',
    stt: 19,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra cuối học kì I',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '35, 36',
    week: 'Tuần 18',
    semester: 'HK1',
    equipment: 'Đề kiểm tra cuối học kì I theo ma trận đặc tả, phòng máy tính',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá tổng hợp kết quả học tập Học kì I (Chủ đề 1, 2, 3, 4 và mở đầu Chủ đề 5), bao gồm yêu cầu Năng lực số và An toàn mạng toàn diện.',
    atmGroups: ['ATM1', 'ATM2', 'ATM4', 'ATM5', 'ATM6'],
    nlsCodes: ['1.2.NC1a', '3.1.NC1a', '3.4.NC1a', '4.1.NC1a'],
    aiIntegration2422:
      'Đánh giá năng lực vận dụng kiến thức Tin học, kiểm chứng thông tin và ứng xử có trách nhiệm trong môi trường số.',
  },
  {
    id: 'g10-20',
    stt: 20,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 18. Các lệnh vào ra đơn giản',
    periods: '2 TH',
    periodCount: 2,
    ppct: '37, 38',
    week: 'Tuần 19',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, phiếu bài tập thực hành vào/ra dữ liệu',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được các lệnh input(), print() và các hàm chuyển đổi kiểu dữ liệu cơ bản int(), float(), str() để viết chương trình đơn giản.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Lưu ý kiểm tra kiểu dữ liệu đầu vào hợp lệ để chương trình hoạt động an toàn, tránh lỗi dừng đột ngột.',
  },
  {
    id: 'g10-21',
    stt: 21,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 19. Câu lệnh rẽ nhánh if',
    periods: '2 LT',
    periodCount: 2,
    ppct: '39, 40',
    week: 'Tuần 20',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, sơ đồ khối cấu trúc rẽ nhánh',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Viết được biểu thức lôgic và sử dụng được câu lệnh rẽ nhánh if, if - else trong Python để giải quyết bài toán có điều kiện.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Liên hệ cấu trúc điều kiện if-else với quy tắc lọc tin nhắn rác/cảnh báo đăng nhập bất thường trong an toàn thông tin.',
  },
  {
    id: 'g10-22',
    stt: 22,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 20. Câu lệnh lặp for',
    periods: '2 LT',
    periodCount: 2,
    ppct: '41, 42',
    week: 'Tuần 21',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, SGK',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Giải thích được hoạt động của vòng lặp với số lần biết trước và sử dụng được lệnh for kết hợp vùng giá trị range() trong Python.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Hướng dẫn HS tự chạy từng bước (trace) vòng lặp for để hiểu bản chất thuật toán trước khi nhờ công cụ số kiểm tra.',
  },
  {
    id: 'g10-23',
    stt: 23,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 21. Câu lệnh lặp while',
    periods: '2 LT',
    periodCount: 2,
    ppct: '43, 44',
    week: 'Tuần 22',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, SGK',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được câu lệnh lặp while với số lần chưa biết trước và nhận biết, phòng tránh được hiện tượng lặp vô hạn.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Liên hệ vòng lặp while với cơ chế giới hạn số lần nhập sai mật khẩu (ví dụ tối đa 5 lần) để chống tấn công dò mật khẩu.',
  },
  {
    id: 'g10-24',
    stt: 24,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 22. Kiểu dữ liệu danh sách',
    periods: '2 LT',
    periodCount: 2,
    ppct: '45, 46',
    week: 'Tuần 23',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, SGK',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Khởi tạo, truy cập từng phần tử và duyệt được các phần tử của danh sách (list) trong Python.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Thực hành quản lí danh sách dữ liệu học tập bằng dữ liệu giả định, tuân thủ nguyên tắc bảo vệ dữ liệu cá nhân.',
  },
  {
    id: 'g10-25',
    stt: 25,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 23. Một số lệnh làm việc với dữ liệu danh sách',
    periods: '1 LT + 1 TH',
    periodCount: 2,
    ppct: '47, 48',
    week: 'Tuần 24',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, phiếu bài tập thao tác trên list',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Thực hiện được các phương thức thêm, xoá, chèn, tìm kiếm phần tử trong danh sách Python.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Kiểm thử chương trình với các trường hợp danh sách rỗng hoặc chỉ số vượt giới hạn để rèn tư duy lập trình an toàn.',
  },
  {
    id: 'g10-26',
    stt: 26,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 24. Xâu kí tự',
    periods: '1 LT',
    periodCount: 1,
    ppct: '49',
    week: 'Tuần 25',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, SGK',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Biết xâu kí tự là một dãy các kí tự, truy cập được từng kí tự qua chỉ số và duyệt xâu trong Python.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Tạo nền tảng xử lí văn bản và kiểm tra định dạng dữ liệu đầu vào.',
  },
  {
    id: 'g10-27',
    stt: 27,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 25. Một số lệnh làm việc với xâu kí tự',
    periods: '1 LT + 2 TH',
    periodCount: 3,
    ppct: '50, 51, 52',
    week: 'Tuần 25 - 26',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, phiếu yêu cầu tiêu chí mật khẩu mạnh & giải thích 2FA',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được các lệnh và phương thức xử lí xâu kí tự (find, split, join, tìm kiếm, thay thế, kiểm tra kí tự) để giải bài toán thực tế.',
    atmLevel: 'KK',
    atmGroups: ['ATM4'],
    atmRequirement:
      'Viết được chương trình kiểm tra độ mạnh của mật khẩu theo các tiêu chí (độ dài, có chữ hoa, chữ thường, chữ số, kí tự đặc biệt, không chứa thông tin cá nhân dễ đoán) và giải thích được vì sao cần kết hợp mật khẩu mạnh với xác thực hai lớp.',
    nlsCodes: ['4.1.NC1c', '3.4.NC1a'],
    aiIntegration2422:
      'Đối chiếu thuật toán kiểm tra mật khẩu do học sinh tự viết với gợi ý tối ưu mã của AI; không nhập mật khẩu thật đang sử dụng vào chương trình thử nghiệm hoặc công cụ AI.',
    suggestedActivityAndEvidence:
      'Hoạt động: Lập trình hàm kiểm tra mật khẩu mạnh bằng các thao tác xử lí xâu Python. Minh chứng: Tệp chương trình Python chạy đúng với bộ dữ liệu thử và phần chú thích giải thích vai trò của 2FA.',
  },
  {
    id: 'g10-28',
    stt: 28,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra giữa học kì II',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '53, 54',
    week: 'Tuần 27',
    semester: 'HK2',
    equipment: 'Đề kiểm tra giữa học kì II (Lý thuyết + Thực hành Python), phòng máy',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá mức độ nắm vững cấu trúc điều khiển, kiểu danh sách và xâu kí tự trong Python gắn với bài toán thực tiễn và an toàn thông tin (ATM4).',
    atmGroups: ['ATM4'],
    nlsCodes: ['3.4.NC1a', '4.1.NC1c'],
    aiIntegration2422:
      'Đánh giá kĩ năng tự viết và kiểm thử chương trình độc lập của học sinh.',
  },
  {
    id: 'g10-29',
    stt: 29,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 26. Hàm trong Python',
    periods: '2 LT',
    periodCount: 2,
    ppct: '55, 56',
    week: 'Tuần 28',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, SGK',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Biết cách định nghĩa hàm bằng từ khoá def, gọi hàm và trả về giá trị bằng lệnh return trong Python.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Rèn kĩ năng viết hàm mô-đun hóa kèm chú thích chức năng rõ ràng.',
  },
  {
    id: 'g10-30',
    stt: 30,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 27. Tham số của hàm',
    periods: '1 LT + 1 TH',
    periodCount: 2,
    ppct: '57, 58',
    week: 'Tuần 29',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, phiếu bài tập thực hành truyền tham số',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Phân biệt được tham số hình thức và đối số truyền vào khi gọi hàm; viết và sử dụng được hàm có tham số.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Thực hành kiểm tra tính hợp lệ của đối số đầu vào khi xây dựng chương trình con.',
  },
  {
    id: 'g10-31',
    stt: 31,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 28. Phạm vi của biến',
    periods: '1 LT + 1 TH',
    periodCount: 2,
    ppct: '59, 60',
    week: 'Tuần 30',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, SGK',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Phân biệt được biến cục bộ bên trong hàm và biến toàn cục bên ngoài hàm; sử dụng được từ khoá global khi cần thiết.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Giải thích vì sao hạn chế lạm dụng biến toàn cục giúp chương trình an toàn, tránh rò rỉ hoặc ghi đè dữ liệu ngoài ý muốn.',
  },
  {
    id: 'g10-32',
    stt: 32,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 29. Nhận biết lỗi chương trình',
    periods: '1 LT + 1 TH',
    periodCount: 2,
    ppct: '61, 62',
    week: 'Tuần 31',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, bộ mã nguồn mẫu có lỗi cú pháp, lỗi ngoại lệ và lỗi lôgic',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Phân biệt được ba loại lỗi chương trình (lỗi cú pháp SyntaxError, lỗi ngoại lệ lúc chạy Runtime Exception, lỗi ngữ nghĩa/lôgic) và biết cách đọc thông báo lỗi.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a', '5.1.NC1a'],
    aiIntegration2422:
      'Hướng dẫn HS tự đọc thông báo lỗi của trình thông dịch Python trước; khi tham khảo giải thích lỗi từ AI cần kiểm tra lại bằng bộ dữ liệu thực tế.',
  },
  {
    id: 'g10-33',
    stt: 33,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 30. Kiểm thử và gỡ lỗi chương trình',
    periods: '1 LT + 1 TH',
    periodCount: 2,
    ppct: '63, 64',
    week: 'Tuần 32',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, công cụ Debug trên Thonny/IDLE, bộ test-case mẫu',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Biết sử dụng bộ dữ liệu kiểm thử (test-case) và công cụ gỡ lỗi để theo dõi giá trị biến, phát hiện và sửa lỗi lôgic.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a', '5.1.NC1a'],
    aiIntegration2422:
      'Xây dựng bộ test-case bao phủ cả trường hợp biên để kiểm chứng độ chính xác của mã nguồn (kể cả mã nguồn có sự gợi ý của AI).',
  },
  {
    id: 'g10-34',
    stt: 34,
    topic: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 31. Thực hành viết chương trình đơn giản',
    periods: '2 TH',
    periodCount: 2,
    ppct: '65, 66',
    week: 'Tuần 33',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, phiếu thực hành kiểm chứng mã nguồn AI, bộ dữ liệu kiểm thử',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Phân tích bài toán, thiết kế thuật toán, viết, kiểm thử và hoàn thiện được chương trình Python giải quyết bài toán thực tế.',
    atmLevel: 'KK',
    atmGroups: ['ATM7'],
    atmRequirement:
      'Khi sử dụng công cụ AI hỗ trợ viết hoặc gỡ lỗi chương trình: kiểm thử lại toàn bộ mã do AI gợi ý, chỉ ra được ít nhất một chỗ sai hoặc chưa tối ưu (nếu có), ghi chú minh bạch phần có sự hỗ trợ của AI trong bài làm và không nhập thông tin cá nhân vào công cụ AI.',
    nlsCodes: ['3.4.NC1a', '6.3.NC1a', '6.2.NC1c'],
    aiIntegration2422:
      'Trọng tâm CV 2422: Học sinh tự viết chương trình trước, đối chiếu với đoạn mã gợi ý từ AI, chạy kiểm thử biên để phát hiện lỗi/chỗ chưa tối ưu của AI, ghi chú minh bạch phần AI hỗ trợ và tuyệt đối không nhập thông tin cá nhân vào công cụ AI.',
    suggestedActivityAndEvidence:
      'Hoạt động: Viết chương trình Python, sau đó đối chiếu với gợi ý của AI (hoặc đoạn mã do AI sinh có cài sẵn lỗi biên) để kiểm thử và hiệu chỉnh. Minh chứng: Tệp mã nguồn có chú thích rõ phần tự viết, phần tham khảo AI, kết quả kiểm thử và ít nhất 1 nhận xét về hạn chế của mã AI.',
  },
  {
    id: 'g10-35',
    stt: 35,
    topic: 'Chủ đề 5 & Chủ đề 6. Hướng nghiệp với Tin học',
    lessonTitle: 'Bài 32. Ôn tập lập trình Python & Bài 33. Nghề thiết kế đồ hoạ máy tính',
    periods: '1 TH + 1 LT',
    periodCount: 2,
    ppct: '67, 68',
    week: 'Tuần 34',
    semester: 'HK2',
    equipment: 'Phòng máy tính, máy chiếu, tài liệu hướng nghiệp ngành Thiết kế đồ họa số',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Hệ thống hoá kiến thức lập trình Python cơ bản; nêu được đặc điểm, yêu cầu kiến thức – kĩ năng và triển vọng của nghề thiết kế đồ hoạ máy tính.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a', '1.1.NC1a', '1.2.NC1a', '2.2.NC1a'],
    aiIntegration2422:
      'Thảo luận sự thay đổi của nghề Thiết kế đồ họa khi có công cụ AI tạo sinh hình ảnh và yêu cầu đạo đức nghề nghiệp, tôn trọng bản quyền tác giả.',
  },
  {
    id: 'g10-36',
    stt: 36,
    topic: 'Chủ đề 6. Hướng nghiệp với Tin học & Kiểm tra cuối năm',
    lessonTitle: 'Bài 34. Nghề phát triển phần mềm & Kiểm tra cuối học kì II',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '69, 70',
    week: 'Tuần 35',
    semester: 'HK2',
    equipment: 'Tài liệu hướng nghiệp Phát triển phần mềm, Đề kiểm tra cuối học kì II theo ma trận đặc tả',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Nêu được các công việc chính và triển vọng của nghề phát triển phần mềm; hoàn thành bài kiểm tra đánh giá cuối năm học.',
    atmGroups: ['ATM4', 'ATM7'],
    nlsCodes: ['1.1.NC1a', '1.2.NC1a', '2.2.NC1a', '3.4.NC1a', '6.3.NC1a'],
    aiIntegration2422:
      'Định hướng nghề phát triển phần mềm trong kỉ nguyên AI: làm chủ tư duy thuật toán, bảo mật phần mềm (Secure Coding) và sử dụng trợ lí lập trình AI có trách nhiệm.',
  },
];

// ============================================================================
// 2. KẾ HOẠCH DẠY HỌC MÔN TIN HỌC LỚP 11 - PHẦN CHUNG (BÀI 1 - 16)
// Nguồn: Phụ lục 6 (trang 137-141) & Bảng 7.1 (trang 66-69)
// ============================================================================
const GRADE_11_COMMON_LESSONS: EducationalPlanLessonRow[] = [
  {
    id: 'g11-1',
    stt: 1,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 1. Hệ điều hành',
    periods: '2 LT',
    periodCount: 2,
    ppct: '1, 2',
    week: 'Tuần 1',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK Tin học 11, sơ đồ lịch sử phát triển hệ điều hành PC và di động',
    location: 'Lớp học',
    subjectRequirement:
      'Trình bày được sơ lược lịch sử phát triển, chức năng cơ bản của hệ điều hành máy tính cá nhân và hệ điều hành cho thiết bị di động; phân biệt được hệ điều hành với phần mềm ứng dụng.',
    atmGroups: [],
    nlsCodes: ['5.2.NC1b'],
    aiIntegration2422:
      'Tìm hiểu cách các hệ điều hành hiện đại tích hợp nhân xử lí AI (NPU) và quyền kiểm soát tính năng AI của người dùng.',
  },
  {
    id: 'g11-2',
    stt: 2,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 2. Thực hành sử dụng hệ điều hành',
    periods: '2 TH',
    periodCount: 2,
    ppct: '3, 4',
    week: 'Tuần 2',
    semester: 'HK1',
    equipment: 'Phòng máy tính, bảng kiểm cấu hình bảo mật hệ điều hành',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được một số chức năng cơ bản của hệ điều hành và tiện ích quản lí tệp, thư mục, tối ưu hệ thống.',
    atmLevel: 'KK',
    atmGroups: ['ATM4'],
    atmRequirement:
      'Thiết lập được các tuỳ chọn bảo mật cơ bản của hệ điều hành: tài khoản người dùng có mật khẩu, khoá màn hình tự động, bật cập nhật tự động, kiểm tra trạng thái tường lửa và phần mềm chống mã độc.',
    nlsCodes: ['4.1.NC1a', '5.2.NC1c'],
    aiIntegration2422:
      'Kiểm tra quyền truy cập hệ thống của các ứng dụng cài đặt trên máy, chỉ cấp quyền tối thiểu cần thiết.',
    suggestedActivityAndEvidence:
      'Hoạt động: Thực hành kiểm tra và cấu hình bảo mật hệ điều hành trên máy thực hành theo bảng kiểm. Minh chứng: Bảng kiểm đã hoàn thành kèm ảnh chụp màn hình các thiết lập chính.',
  },
  {
    id: 'g11-3',
    stt: 3,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 3. Phần mềm nguồn mở và phần mềm chạy trên Internet',
    periods: '2 LT',
    periodCount: 2,
    ppct: '5, 6',
    week: 'Tuần 3',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, bộ tình huống giấy phép phần mềm & Creative Commons (BY, BY-SA, BY-NC, BY-ND)',
    location: 'Lớp học',
    subjectRequirement:
      'So sánh được phần mềm nguồn mở và phần mềm thương mại; nêu được vai trò của phần mềm nguồn mở và phần mềm chạy trên Internet.',
    atmLevel: 'KK',
    atmGroups: ['ATM6'],
    atmRequirement:
      'Phân biệt được các loại giấy phép phần mềm (thương mại, miễn phí, nguồn mở) và các loại giấy phép Creative Commons phổ biến (BY, BY-SA, BY-NC, BY-ND); xác định đúng điều kiện sử dụng, sửa đổi, phân phối lại trong ít nhất ba tình huống cụ thể.',
    nlsCodes: ['3.3.NC1a', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Nhận biết giấy phép của các mô hình AI nguồn mở và nghĩa vụ tôn trọng bản quyền khi khai thác phần mềm trực tuyến.',
    suggestedActivityAndEvidence:
      'Hoạt động: Xử lí 3–4 tình huống lựa chọn và tuân thủ giấy phép phần mềm, học liệu số. Minh chứng: Phiếu giải quyết tình huống chỉ rõ loại giấy phép, điều kiện được làm và không được làm.',
  },
  {
    id: 'g11-4',
    stt: 4,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 4. Bên trong máy tính',
    periods: '2 LT',
    periodCount: 2,
    ppct: '7, 8',
    week: 'Tuần 4',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, linh kiện mẫu (CPU, RAM, ROM, ổ cứng SSD/HDD, bo mạch chủ)',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Nhận diện được các bộ phận chính bên trong thân máy tính (CPU, RAM, ROM, bộ nhớ ngoài); hiểu nguyên lí hoạt động của mạch lôgic và thông số hiệu năng.',
    atmGroups: [],
    nlsCodes: ['5.2.NC1b'],
    aiIntegration2422:
      'Liên hệ vai trò của GPU/NPU chuyên dụng trong xử lí các tác vụ tính toán song song và Trí tuệ nhân tạo.',
  },
  {
    id: 'g11-5',
    stt: 5,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 5. Kết nối máy tính với các thiết bị số',
    periods: '2 LT',
    periodCount: 2,
    ppct: '9, 10',
    week: 'Tuần 5',
    semester: 'HK1',
    equipment: 'Máy tính, các loại cáp kết nối (HDMI, USB-C, LAN), thiết bị ngoại vi, phiếu tình huống kết nối',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Đọc hiểu được thông số kĩ thuật cơ bản của các thiết bị số thông dụng và biết cách kết nối máy tính với thiết bị ngoại vi qua có dây hoặc không dây.',
    atmLevel: 'KK',
    atmGroups: ['ATM4'],
    atmRequirement:
      'Nhận diện được rủi ro khi kết nối với thiết bị và cổng kết nối không rõ nguồn gốc (USB lạ, cổng sạc công cộng, Bluetooth/chia sẻ không dây để chế độ mở) và áp dụng được biện pháp kết nối an toàn tương ứng.',
    nlsCodes: ['4.1.NC1b', '5.1.NC1b', '5.2.NC1c'],
    aiIntegration2422:
      'Thảo luận rủi ro bảo mật phần cứng khi kết nối thiết bị ngoại vi thông minh không rõ nguồn gốc.',
    suggestedActivityAndEvidence:
      'Hoạt động: Phân tích tình huống kết nối thiết bị nơi công cộng và trong trường học. Minh chứng: Bảng đối chiếu rủi ro – biện pháp phòng tránh cho 3 loại kết nối (USB, cổng sạc, kết nối không dây).',
  },
  {
    id: 'g11-6',
    stt: 6,
    topic: 'Chủ đề 2. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin',
    lessonTitle: 'Bài 6. Lưu trữ và chia sẻ tệp tin trên Internet',
    periods: '2 TH',
    periodCount: 2,
    ppct: '11, 12',
    week: 'Tuần 6',
    semester: 'HK1',
    equipment: 'Phòng máy kết nối Internet, tài khoản lưu trữ đám mây học tập, bộ tệp thực hành phân quyền',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được một số công cụ trực tuyến để lưu trữ, đồng bộ và chia sẻ tệp tin, thư mục trên đám mây.',
    atmLevel: 'KK',
    atmGroups: ['ATM3'],
    atmRequirement:
      'Thiết lập được quyền chia sẻ phù hợp cho từng đối tượng (xem, nhận xét, chỉnh sửa; giới hạn người có đường liên kết); rà soát và thu hồi được các đường liên kết chia sẻ công khai không cần thiết; không chia sẻ tệp chứa dữ liệu cá nhân của mình và người khác khi chưa được phép.',
    nlsCodes: ['1.3.NC1a', '1.3.NC1b', '2.2.NC1a', '4.2.NC1b', '2.1.NC1a', '2.3.NC1b'],
    aiIntegration2422:
      'Rà soát nội dung tệp trước khi tải lên đám mây hoặc công cụ AI trực tuyến; không để lộ tệp chứa danh sách thông tin cá nhân ở chế độ công khai.',
    suggestedActivityAndEvidence:
      'Hoạt động: Thực hành phân quyền chia sẻ thư mục dự án nhóm trên dịch vụ lưu trữ đám mây và kiểm tra chéo quyền truy cập giữa các nhóm. Minh chứng: Kết quả thiết lập quyền chia sẻ đúng yêu cầu cho 3 nhóm đối tượng và danh sách liên kết đã rà soát, thu hồi.',
  },
  {
    id: 'g11-7',
    stt: 7,
    topic: 'Chủ đề 2. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin',
    lessonTitle: 'Bài 7. Thực hành tìm kiếm thông tin trên Internet',
    periods: '2 TH',
    periodCount: 2,
    ppct: '13, 14',
    week: 'Tuần 7',
    semester: 'HK1',
    equipment: 'Phòng máy có Internet, phiếu thực hành quy trình SIFT, mẫu tin tức/hình ảnh lan truyền cần kiểm chứng',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được máy tìm kiếm trên PC và thiết bị di động với từ khoá, toán tử tìm kiếm, tìm kiếm bằng giọng nói và hình ảnh để khai thác thông tin hiệu quả.',
    atmLevel: 'B',
    atmGroups: ['ATM1'],
    atmRequirement:
      'Tự đề xuất được chiến lược tìm kiếm (toán tử tìm kiếm, lọc theo thời gian, tìm kiếm ngược hình ảnh) để kiểm chứng một tin tức đang lan truyền theo quy trình SIFT; phân tích được chiến lược của một chiến dịch thông tin sai lệch cụ thể: phương thức lan truyền, đối tượng mục tiêu, cảm xúc được khai thác, mục đích thực sự.',
    nlsCodes: ['1.1.NC1b', '1.1.NC1d', '1.2.NC1a'],
    aiIntegration2422:
      'Kiểm chứng kết quả trả lời của công cụ tìm kiếm tích hợp AI (AI Overview/Chatbot) bằng cách truy xuất về nguồn gốc xuất bản độc lập theo quy trình SIFT (CV 2422).',
    suggestedActivityAndEvidence:
      'Hoạt động: Thực hành truy nguyên nguồn gốc một tin tức và một hình ảnh đang lan truyền bằng quy trình SIFT và công cụ tìm kiếm nâng cao. Minh chứng: Hồ sơ kiểm chứng SIFT gồm câu lệnh tìm kiếm đã dùng, nguồn gốc tìm được, phân tích 4 yếu tố của chiến dịch tin sai lệch và kết luận.',
  },
  {
    id: 'g11-8',
    stt: 8,
    topic: 'Chủ đề 2. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin',
    lessonTitle: 'Bài 8. Thực hành nâng cao sử dụng thư điện tử và mạng xã hội',
    periods: '2 TH',
    periodCount: 2,
    ppct: '15, 16',
    week: 'Tuần 8',
    semester: 'HK1',
    equipment: 'Phòng máy có Internet, bản trích lược chính sách quyền riêng tư, phiếu quản lí dấu vết số',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được các chức năng nâng cao của dịch vụ thư điện tử (nhãn, bộ lọc, tìm kiếm) và mạng xã hội phục vụ học tập, giao tiếp.',
    atmLevel: 'B',
    atmGroups: ['ATM3'],
    atmRequirement:
      'Thiết lập được bảo mật nâng cao cho tài khoản thư điện tử, mạng xã hội (xác thực hai lớp, quản lí phiên đăng nhập, thư khôi phục); giải thích được các tuyên bố trong chính sách quyền riêng tư của một nền tảng cụ thể (dữ liệu nào được thu thập, chia sẻ với ai, mục đích gì); rà soát dấu vết số của bản thân và lập được kế hoạch quản lí danh tính số dài hạn.',
    nlsCodes: ['2.1.NC1a', '2.1.NC1b', '2.2.NC1a', '2.6.NC1b', '4.2.NC1c', '1.3.NC1a'],
    aiIntegration2422:
      'Phân tích điều khoản thu thập dữ liệu người dùng để huấn luyện AI trên các nền tảng mạng xã hội và cách tắt chia sẻ dữ liệu cá nhân nhạy cảm.',
    suggestedActivityAndEvidence:
      'Hoạt động: Thực hành bật 2FA, kiểm tra thiết bị đang đăng nhập; đọc phân tích một bản trích lược chính sách quyền riêng tư và tự rà soát dấu vết số. Minh chứng: Phiếu tóm tắt chính sách quyền riêng tư (3 nội dung) và bản kế hoạch quản lí danh tính số cá nhân.',
  },
  {
    id: 'g11-9',
    stt: 9,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra giữa học kì I',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '17, 18',
    week: 'Tuần 9',
    semester: 'HK1',
    equipment: 'Đề kiểm tra giữa học kì I theo ma trận đặc tả, phòng máy tính',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá mức độ đạt YCCĐ Chủ đề 1 và Chủ đề 2 cùng các yêu cầu Năng lực số, An toàn mạng toàn diện (ATM1, ATM3, ATM4, ATM6).',
    atmGroups: ['ATM1', 'ATM3', 'ATM4', 'ATM6'],
    nlsCodes: ['1.2.NC1a', '3.3.NC1a', '4.1.NC1a', '4.2.NC1c'],
    aiIntegration2422:
      'Đánh giá kĩ năng kiểm chứng thông tin SIFT và bảo vệ danh tính số, dữ liệu cá nhân.',
  },
  {
    id: 'g11-10',
    stt: 10,
    topic: 'Chủ đề 3. Đạo đức, pháp luật và văn hoá trong môi trường số',
    lessonTitle: 'Bài 9. Giao tiếp an toàn trên Internet',
    periods: '2 LT',
    periodCount: 2,
    ppct: '19, 20',
    week: 'Tuần 10',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, kịch bản tình huống giả định, sơ đồ 4 kênh hỗ trợ sự cố số nghiêm trọng',
    location: 'Lớp học',
    subjectRequirement:
      'Nhận biết và phòng tránh được một số dạng lừa đảo, ứng xử văn minh, nhân văn và giao tiếp an toàn trên môi trường mạng.',
    atmLevel: 'B',
    atmGroups: ['ATM2', 'ATM8'],
    atmRequirement:
      'Nhận diện được dấu hiệu của dụ dỗ trực tuyến và bắt nạt mạng theo nhóm; giải thích được vì sao im lặng khi chứng kiến nội dung xúc phạm trực tuyến là đồng lõa tiêu cực; xác định được ít nhất bốn kênh hỗ trợ khi gặp sự cố số nghiêm trọng (Tổng đài 111, Công an – số 113 hoặc công an cấp xã, tính năng báo cáo của nền tảng, tư vấn tâm lí học đường) và trình tự tìm kiếm hỗ trợ.',
    nlsCodes: ['2.5.NC1a', '2.5.NC1b', '4.1.NC1b', '4.2.NC1a', '4.3.NC1b', '4.1.NC1a', '4.1.NC1d'],
    aiIntegration2422:
      'Cảnh giác với tài khoản ảo/chatbot AI mạo danh làm quen, thao túng tâm lí (grooming) hoặc tống tiền bằng hình ảnh cắt ghép AI.',
    suggestedActivityAndEvidence:
      'Hoạt động: Thảo luận kịch bản giả định về dụ dỗ trực tuyến và bắt nạt mạng theo nhóm; lập sơ đồ quy trình tìm kiếm hỗ trợ. Minh chứng: Phiếu phân tích tình huống và "Thẻ thông tin hỗ trợ khẩn cấp" ghi đủ 4 kênh hỗ trợ cùng trình tự hành động.',
  },
  {
    id: 'g11-11',
    stt: 11,
    topic: 'Chủ đề 4. Giải quyết vấn đề với sự trợ giúp của máy tính (Cơ sở dữ liệu)',
    lessonTitle: 'Bài 10. Lưu trữ dữ liệu và khai thác thông tin phục vụ quản lí',
    periods: '2 LT',
    periodCount: 2,
    ppct: '21, 22',
    week: 'Tuần 11',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK, ví dụ bài toán quản lí điểm và hồ sơ học sinh',
    location: 'Lớp học',
    subjectRequirement:
      'Nhận biết được nhu cầu lưu trữ dữ liệu và khai thác thông tin phục vụ quản lí; nêu được khái niệm cập nhật dữ liệu, truy xuất dữ liệu và khai thác thông tin.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b'],
    aiIntegration2422:
      'Liên hệ vai trò của dữ liệu có cấu trúc chuẩn xác đối với hệ thống phân tích và hỗ trợ ra quyết định.',
  },
  {
    id: 'g11-12',
    stt: 12,
    topic: 'Chủ đề 4. Cơ sở dữ liệu',
    lessonTitle: 'Bài 11. Cơ sở dữ liệu',
    periods: '2 LT',
    periodCount: 2,
    ppct: '23, 24',
    week: 'Tuần 12',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK, sơ đồ hệ cơ sở dữ liệu',
    location: 'Lớp học',
    subjectRequirement:
      'Diễn đạt được khái niệm Cơ sở dữ liệu (CSDL), các thuộc tính cơ bản của CSDL và phân biệt được CSDL với Hệ quản trị CSDL.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b', '5.2.NC1b'],
    aiIntegration2422:
      'Tìm hiểu tính toàn vẹn và nhất quán của dữ liệu trong các hệ thống thông tin hiện đại.',
  },
  {
    id: 'g11-13',
    stt: 13,
    topic: 'Chủ đề 4. Cơ sở dữ liệu',
    lessonTitle: 'Bài 12. Hệ quản trị cơ sở dữ liệu và hệ cơ sở dữ liệu',
    periods: '2 LT',
    periodCount: 2,
    ppct: '25, 26',
    week: 'Tuần 13',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK, sơ đồ hệ CSDL tập trung và hệ CSDL phân tán',
    location: 'Lớp học',
    subjectRequirement:
      'Trình bày được các chức năng của Hệ quản trị CSDL, thành phần của Hệ CSDL và phân biệt được hệ CSDL tập trung với hệ CSDL phân tán.',
    atmGroups: [],
    nlsCodes: ['5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Nhận biết vai trò của nhật kí hệ thống (log) và cơ chế kiểm soát truy cập trong Hệ quản trị CSDL.',
  },
  {
    id: 'g11-14',
    stt: 14,
    topic: 'Chủ đề 4. Cơ sở dữ liệu',
    lessonTitle: 'Bài 13. Cơ sở dữ liệu quan hệ',
    periods: '2 LT',
    periodCount: 2,
    ppct: '27, 28',
    week: 'Tuần 14',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK, phiếu bài tập xác định khóa chính và khóa ngoài',
    location: 'Lớp học',
    subjectRequirement:
      'Giải thích được các khái niệm cơ bản của CSDL quan hệ: bảng (quan hệ), bản ghi (bộ), trường (thuộc tính), khoá chính, khoá ngoài và liên kết giữa các bảng.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b'],
    aiIntegration2422:
      'Rèn tư duy thiết kế cấu trúc bảng dữ liệu chặt chẽ, tránh dư thừa và mâu thuẫn dữ liệu.',
  },
  {
    id: 'g11-15',
    stt: 15,
    topic: 'Chủ đề 4. Cơ sở dữ liệu',
    lessonTitle: 'Bài 14. SQL – Ngôn ngữ truy vấn có cấu trúc',
    periods: '2 LT',
    periodCount: 2,
    ppct: '29, 30',
    week: 'Tuần 15',
    semester: 'HK1',
    equipment: 'Phòng máy tính cài đặt hệ quản trị CSDL (MySQL/SQLite/HeidiSQL), phiếu câu lệnh SQL cơ bản',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Viết được các câu lệnh SQL cơ bản để khởi tạo bảng, cập nhật dữ liệu và truy vấn dữ liệu (SELECT ... FROM ... WHERE ...).',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Khi tham khảo AI hỗ trợ chuyển yêu cầu tự nhiên sang câu lệnh SQL, học sinh phải kiểm tra lại điều kiện kết nối bảng (JOIN/WHERE) để tránh sai lệch kết quả truy vấn.',
  },
  {
    id: 'g11-16',
    stt: 16,
    topic: 'Chủ đề 4. Cơ sở dữ liệu',
    lessonTitle: 'Bài 15. Bảo mật và an toàn hệ cơ sở dữ liệu',
    periods: '2 LT',
    periodCount: 2,
    ppct: '31, 32',
    week: 'Tuần 16',
    semester: 'HK1',
    equipment:
      'Máy tính, máy chiếu, trích lục Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, sơ đồ CSDL Quản lí học sinh giả định',
    location: 'Lớp học',
    subjectRequirement:
      'Nêu được tầm quan trọng của bảo mật và an toàn hệ CSDL; trình bày được các giải pháp chính bảo đảm an toàn, bảo mật hệ CSDL.',
    atmLevel: 'B',
    atmGroups: ['ATM3'],
    atmRequirement:
      'Xác định được các quyền của chủ thể dữ liệu theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (quyền được biết, đồng ý, truy cập, chỉnh sửa, xoá, phản đối xử lí dữ liệu); phân loại được dữ liệu cá nhân cần bảo mật cao trong một cơ sở dữ liệu quản lí học sinh và đề xuất được biện pháp phân quyền, mã hoá, sao lưu phù hợp.',
    nlsCodes: ['4.2.NC1a', '4.2.NC1c', '4.1.NC1a', '4.1.NC1b', '4.1.NC1c'],
    aiIntegration2422:
      'Nguyên tắc bảo mật dữ liệu theo CV 2422: Tuyệt đối không tải bảng CSDL chứa thông tin định danh học sinh thật lên các công cụ AI công cộng để phân tích.',
    suggestedActivityAndEvidence:
      'Hoạt động: Phân tích bảng cấu trúc CSDL quản lí học sinh giả định để phân loại mức độ nhạy cảm của các trường dữ liệu và thiết kế bảng phân quyền truy cập. Minh chứng: Bảng phân loại trường dữ liệu + ma trận phân quyền cho các vai trò (học sinh, giáo viên bộ môn, giáo viên chủ nhiệm, quản trị viên) kèm căn cứ pháp lí.',
  },
  {
    id: 'g11-17',
    stt: 17,
    topic: 'Chủ đề 6. Hướng nghiệp với Tin học',
    lessonTitle: 'Bài 16. Công việc quản trị cơ sở dữ liệu',
    periods: '2 LT',
    periodCount: 2,
    ppct: '33, 34',
    week: 'Tuần 17',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, tài liệu hướng nghiệp nghề Quản trị cơ sở dữ liệu',
    location: 'Lớp học',
    subjectRequirement:
      'Nêu được công việc chính, yêu cầu phẩm chất, năng lực và triển vọng nghề nghiệp của nhà quản trị cơ sở dữ liệu.',
    atmGroups: [],
    nlsCodes: ['1.1.NC1a', '1.2.NC1a', '2.2.NC1a'],
    aiIntegration2422:
      'Thảo luận trách nhiệm đạo đức nghề nghiệp và tuân thủ pháp luật bảo vệ dữ liệu cá nhân của người làm quản trị CSDL trong thời đại AI.',
  },
  {
    id: 'g11-18',
    stt: 18,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra cuối học kì I',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '35, 36',
    week: 'Tuần 18',
    semester: 'HK1',
    equipment: 'Đề kiểm tra cuối học kì I theo ma trận đặc tả, phòng máy tính',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá tổng hợp kết quả học tập Học kì I (Phần chung Bài 1–16), tích hợp Năng lực số và các địa chỉ An toàn mạng bắt buộc (ATM1, ATM2, ATM3, ATM8).',
    atmGroups: ['ATM1', 'ATM2', 'ATM3', 'ATM8'],
    nlsCodes: ['1.2.NC1a', '2.5.NC1a', '4.2.NC1a', '4.2.NC1c'],
    aiIntegration2422:
      'Đánh giá năng lực bảo mật CSDL, quyền chủ thể dữ liệu và ứng phó sự cố an toàn mạng.',
  },
];

// ============================================================================
// 2A. LỚP 11 - ĐỊNH HƯỚNG TIN HỌC ỨNG DỤNG (ICT: BÀI 17 - 31, TIẾT 37 - 70)
// Nguồn: Phụ lục 6 (trang 141-144) & Bảng 7.1 (trang 69-70)
// ============================================================================
const GRADE_11_ICT_SPECIFIC_LESSONS: EducationalPlanLessonRow[] = [
  {
    id: 'g11-ict-19',
    stt: 19,
    topic: 'Chủ đề 5 (ICT). Ứng dụng tin học – Thực hành CSDL',
    lessonTitle: 'Bài 17. Quản trị cơ sở dữ liệu trên máy tính',
    periods: '2 LT',
    periodCount: 2,
    ppct: '37, 38',
    week: 'Tuần 19',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt MySQL và HeidiSQL, máy chiếu, SGK',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Biết lợi ích của việc quản trị CSDL trên máy tính và làm quen với phần mềm MySQL cùng công cụ khách HeidiSQL.',
    atmGroups: [],
    nlsCodes: ['5.2.NC1a', '5.2.NC1b', '5.2.NC1c'],
    aiIntegration2422:
      'Thiết lập mật khẩu quản trị root an toàn khi cài đặt và kết nối hệ quản trị CSDL.',
  },
  {
    id: 'g11-ict-20',
    stt: 20,
    topic: 'Chủ đề 5 (ICT). Thực hành CSDL',
    lessonTitle: 'Bài 18. Thực hành xác định cấu trúc bảng và các trường khoá',
    periods: '2 TH',
    periodCount: 2,
    ppct: '39, 40',
    week: 'Tuần 20',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt MySQL/HeidiSQL, phiếu thiết kế cấu trúc bảng CSDL Âm nhạc',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Xác định được danh sách các bảng, cấu trúc trường dữ liệu, khoá chính và khoá ngoài cho bài toán quản lí thực tế.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b'],
    aiIntegration2422:
      'Tuân thủ nguyên tắc thu thập dữ liệu tối thiểu cần thiết ngay từ bước thiết kế cấu trúc bảng.',
  },
  {
    id: 'g11-ict-21',
    stt: 21,
    topic: 'Chủ đề 5 (ICT). Thực hành CSDL',
    lessonTitle: 'Bài 19. Thực hành tạo lập cơ sở dữ liệu và các bảng',
    periods: '2 TH',
    periodCount: 2,
    ppct: '41, 42',
    week: 'Tuần 21',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt MySQL/HeidiSQL, tài liệu hướng dẫn thực hành',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Tạo lập được CSDL mới và các bảng dữ liệu đơn giản có khai báo kiểu dữ liệu, khoá chính trên HeidiSQL.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b'],
    aiIntegration2422:
      'Thực hành đặt tên bảng, trường chuẩn mực và kiểm tra ràng buộc toàn vẹn dữ liệu.',
  },
  {
    id: 'g11-ict-22',
    stt: 22,
    topic: 'Chủ đề 5 (ICT). Thực hành CSDL',
    lessonTitle: 'Bài 20. Thực hành tạo lập các bảng có khoá ngoài',
    periods: '2 TH',
    periodCount: 2,
    ppct: '43, 44',
    week: 'Tuần 22',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt MySQL/HeidiSQL, CSDL mẫu',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Tạo lập được các bảng có chứa khoá ngoài và thiết lập ràng buộc tham chiếu giữa các bảng trong CSDL.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b'],
    aiIntegration2422:
      'Hiểu vai trò của khoá ngoài trong việc ngăn chặn xóa hoặc sửa nhầm dữ liệu liên quan.',
  },
  {
    id: 'g11-ict-23',
    stt: 23,
    topic: 'Chủ đề 5 (ICT). Thực hành CSDL',
    lessonTitle: 'Bài 21. Thực hành cập nhật và truy xuất dữ liệu các bảng',
    periods: '2 TH',
    periodCount: 2,
    ppct: '45, 46',
    week: 'Tuần 23',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt MySQL/HeidiSQL, bộ dữ liệu mẫu giả định',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Thực hiện được việc thêm, sửa, xoá bản ghi và truy xuất, sắp xếp, lọc dữ liệu từ một bảng trên HeidiSQL.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b'],
    aiIntegration2422:
      'Sử dụng dữ liệu giả định trong quá trình thực hành; kiểm chứng tính chính xác của kết quả lọc và sắp xếp.',
  },
  {
    id: 'g11-ict-24',
    stt: 24,
    topic: 'Chủ đề 5 (ICT). Thực hành CSDL',
    lessonTitle: 'Bài 22. Thực hành cập nhật bảng dữ liệu có tham chiếu',
    periods: '2 TH',
    periodCount: 2,
    ppct: '47, 48',
    week: 'Tuần 24',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt MySQL/HeidiSQL, CSDL mẫu',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Cập nhật được dữ liệu trên các bảng có ràng buộc khoá ngoài đảm bảo tính toàn vẹn tham chiếu.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b'],
    aiIntegration2422:
      'Rèn kĩ năng kiểm soát lỗi vi phạm ràng buộc khóa ngoài khi nhập liệu.',
  },
  {
    id: 'g11-ict-25',
    stt: 25,
    topic: 'Chủ đề 5 (ICT). Thực hành CSDL',
    lessonTitle: 'Bài 23. Thực hành truy xuất dữ liệu qua liên kết các bảng',
    periods: '2 TH',
    periodCount: 2,
    ppct: '49, 50',
    week: 'Tuần 25',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt MySQL/HeidiSQL, phiếu bài tập truy vấn JOIN nhiều bảng',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Viết và thực thi được các truy vấn kết nối nhiều bảng để khai thác thông tin tổng hợp phục vụ quản lí.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b', '3.4.NC1a'],
    aiIntegration2422:
      'Khi dùng công cụ AI hỗ trợ viết truy vấn SQL phức tạp, học sinh đối chiếu số lượng bản ghi kết quả với dữ liệu gốc để kiểm chứng.',
  },
  {
    id: 'g11-ict-26',
    stt: 26,
    topic: 'Chủ đề 5 (ICT). Thực hành CSDL',
    lessonTitle: 'Bài 24. Thực hành sao lưu dữ liệu',
    periods: '2 TH',
    periodCount: 2,
    ppct: '51, 52',
    week: 'Tuần 26',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt MySQL/HeidiSQL, phiếu lập phương án sao lưu 3-2-1',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Thực hiện được thao tác sao lưu (Export SQL) và phục hồi (Import SQL) cơ sở dữ liệu trên hệ quản trị CSDL.',
    atmLevel: 'KK',
    atmGroups: ['ATM4'],
    atmRequirement:
      'Lập được phương án sao lưu theo nguyên tắc 3-2-1 (ba bản sao, hai loại phương tiện, một bản lưu ở nơi khác) cho dữ liệu học tập của bản thân; thực hiện được khôi phục dữ liệu trong tình huống giả định (xoá nhầm, máy nhiễm mã độc tống tiền).',
    nlsCodes: ['4.1.NC1a', '5.1.NC1b', '4.1.NC1c', '4.2.NC1b'],
    aiIntegration2422:
      'Nhận thức vai trò của sao lưu ngoại tuyến (offline backup) trong việc phòng chống mã độc tống tiền (ransomware) tự động hóa.',
    suggestedActivityAndEvidence:
      'Hoạt động: Lập kế hoạch sao lưu 3-2-1 và thực hành sao lưu – khôi phục CSDL/thư mục dữ liệu học tập trong tình huống giả định bị xoá dữ liệu. Minh chứng: Phiếu phương án sao lưu 3-2-1 và kết quả khôi phục dữ liệu thành công trên máy thực hành.',
  },
  {
    id: 'g11-ict-27',
    stt: 27,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra giữa học kì II',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '53, 54',
    week: 'Tuần 27',
    semester: 'HK2',
    equipment: 'Đề kiểm tra thực hành CSDL MySQL/HeidiSQL theo ma trận đặc tả, phòng máy',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá kĩ năng thiết kế, tạo lập, truy vấn và sao lưu khôi phục CSDL theo nguyên tắc an toàn dữ liệu (ATM4).',
    atmGroups: ['ATM4'],
    nlsCodes: ['1.3.NC1a', '3.4.NC1a', '4.1.NC1a'],
    aiIntegration2422:
      'Đánh giá kĩ năng thực hành quản trị và bảo vệ an toàn dữ liệu độc lập trên máy tính.',
  },
  {
    id: 'g11-ict-28',
    stt: 28,
    topic: 'Chủ đề 5 (ICT). Phần mềm chỉnh sửa ảnh và làm video',
    lessonTitle: 'Bài 25. Phần mềm chỉnh sửa ảnh & Bài 26. Công cụ tinh chỉnh màu sắc và công cụ chọn',
    periods: '1 LT + 2 TH',
    periodCount: 3,
    ppct: '55, 56, 57',
    week: 'Tuần 28 - 29',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt phần mềm chỉnh sửa ảnh GIMP, bộ ảnh mẫu hợp lệ',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Thực hiện được các thao tác cơ bản trên ảnh (cắt, xoay, chỉnh độ sáng, tương phản, cân bằng màu) và sử dụng các công cụ chọn vùng trong GIMP.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.1.NC1b', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Sử dụng nguồn ảnh có giấy phép hợp lệ để thực hành chỉnh sửa trên GIMP.',
  },
  {
    id: 'g11-ict-29',
    stt: 29,
    topic: 'Chủ đề 5 (ICT). Phần mềm chỉnh sửa ảnh và làm video',
    lessonTitle: 'Bài 27. Công cụ vẽ và một số ứng dụng',
    periods: '1 LT + 1 TH',
    periodCount: 2,
    ppct: '58, 59',
    week: 'Tuần 29 - 30',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt GIMP, bộ tình huống phân định ranh giới chỉnh sửa ảnh/ghép mặt AI',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được lớp ảnh (layer), kênh alpha và các công cụ vẽ, tẩy, clone, healing để tẩy xoá vết xước và ghép ảnh trong GIMP.',
    atmLevel: 'KK',
    atmGroups: ['ATM6'],
    atmRequirement:
      'Giải thích được ranh giới giữa sáng tạo và vi phạm khi chỉnh sửa hình ảnh của người khác (ảnh chế, ghép mặt bằng AI, nhại lại, châm biếm): khi nào có thể chấp nhận, khi nào xâm phạm quyền đối với hình ảnh, danh dự; nhận biết được một số dấu hiệu của ảnh đã bị chỉnh sửa, cắt ghép.',
    nlsCodes: ['3.3.NC1a', '3.2.NC1a', '3.1.NC1a', '3.1.NC1b', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Nhận diện dấu hiệu ảnh cắt ghép/Deepfake sinh bởi AI và tuân thủ quy định pháp luật: tuyệt đối không dùng công cụ chỉnh sửa ảnh hoặc AI để ghép mặt, chế ảnh xâm phạm danh dự người khác (CV 2422).',
    suggestedActivityAndEvidence:
      'Hoạt động: Thảo luận các trường hợp chỉnh sửa ảnh và thực hành chỉnh sửa ảnh đúng mục đích với tư liệu được phép sử dụng. Minh chứng: Phiếu phân tích tình huống (chỉ rõ ranh giới được phép/vi phạm) và sản phẩm chỉnh sửa ảnh kèm ghi chú nguồn ảnh gốc.',
  },
  {
    id: 'g11-ict-30',
    stt: 30,
    topic: 'Chủ đề 5 (ICT). Phần mềm chỉnh sửa ảnh và làm video',
    lessonTitle: 'Bài 28. Tạo ảnh động',
    periods: '2 TH',
    periodCount: 2,
    ppct: '60, 61',
    week: 'Tuần 30 - 31',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt GIMP, bộ khung hình mẫu tạo ảnh động GIF',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Tạo được ảnh động từ nhiều lớp ảnh với hiệu ứng tự thiết kế hoặc hiệu ứng có sẵn trong GIMP.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.1.NC1b', '3.2.NC1a'],
    aiIntegration2422:
      'Tự thiết kế ảnh động truyền tải thông điệp tích cực, ghi nguồn hình ảnh thành phần.',
  },
  {
    id: 'g11-ict-31',
    stt: 31,
    topic: 'Chủ đề 5 (ICT). Phần mềm chỉnh sửa ảnh và làm video',
    lessonTitle: 'Bài 29. Khám phá phần mềm làm phim & Bài 30. Biên tập phim',
    periods: '1 LT + 3 TH',
    periodCount: 4,
    ppct: '62, 63, 64, 65',
    week: 'Tuần 31 - 33',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt phần mềm biên tập video (VideoPad/CapCut/OpenShot), kho âm thanh/hình ảnh mở',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Nhận biết giao diện phần mềm làm phim; thực hiện được các thao tác biên tập phân cảnh, chèn âm thanh, phụ đề và hiệu ứng chuyển cảnh.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.1.NC1b', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Nếu sử dụng tính năng tạo phụ đề tự động hoặc giọng đọc AI trong phần mềm làm phim, cần kiểm tra lại lỗi chính tả và khai báo minh bạch.',
  },
  {
    id: 'g11-ict-32',
    stt: 32,
    topic: 'Chủ đề 5 (ICT). Phần mềm chỉnh sửa ảnh và làm video',
    lessonTitle: 'Bài 31. Thực hành tạo phim hoạt hình',
    periods: '3 TH',
    periodCount: 3,
    ppct: '66, 67, 68',
    week: 'Tuần 33 - 34',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt phần mềm làm phim, kho tư liệu Creative Commons, kịch bản tuyên truyền ATM',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Tạo được đoạn phim hoạt hình ngắn từ hình ảnh, hội thoại, âm thanh và xuất ra tệp video hoàn chỉnh.',
    atmLevel: 'KK',
    atmGroups: ['ATM6'],
    atmRequirement:
      'Tạo được một video/phim hoạt hình ngắn phục vụ cộng đồng về chủ đề an toàn mạng, sử dụng đúng tư liệu có giấy phép, ghi rõ nguồn và loại giấy phép của từng tư liệu, khai báo phần có sử dụng AI (nếu có).',
    nlsCodes: ['3.1.NC1b', '3.3.NC1a', '2.2.NC1c', '3.1.NC1a', '3.2.NC1a'],
    aiIntegration2422:
      'Tích hợp CV 2422 & ATM6: Khai báo minh bạch ở phần Credit cuối phim các khâu có sử dụng công cụ AI (nếu có: gợi ý kịch bản, giọng đọc AI, hình minh họa) cùng giấy phép của toàn bộ tư liệu âm thanh, hình ảnh.',
    suggestedActivityAndEvidence:
      'Hoạt động: Sản xuất video ngắn (60–90 giây) truyền thông một thông điệp an toàn mạng cho cộng đồng trường học. Minh chứng: Sản phẩm video có phần "Ghi nguồn tư liệu & Khai báo AI" ở cuối video đúng quy chuẩn.',
  },
  {
    id: 'g11-ict-33',
    stt: 33,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra cuối học kì II',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '69, 70',
    week: 'Tuần 35',
    semester: 'HK2',
    equipment: 'Đề kiểm tra cuối học kì II (Thực hành CSDL & Đa phương tiện), phòng máy tính',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá tổng hợp kết quả học tập cả năm học Lớp 11 định hướng Tin học ứng dụng (ICT) cùng năng lực số, đạo đức bản quyền và an toàn dữ liệu.',
    atmGroups: ['ATM3', 'ATM4', 'ATM6'],
    nlsCodes: ['1.3.NC1a', '3.1.NC1b', '3.3.NC1a', '4.1.NC1a'],
    aiIntegration2422:
      'Đánh giá sản phẩm thực hành đa phương tiện có tuân thủ bản quyền và khai báo AI minh bạch.',
  },
];

// ============================================================================
// 2B. LỚP 11 - ĐỊNH HƯỚNG KHOA HỌC MÁY TÍNH (CS: BÀI 17 - 31, TIẾT 37 - 70)
// Nguồn: Phụ lục 6 (trang 144-148) & Bảng 7.1 (trang 70-71)
// ============================================================================
const GRADE_11_CS_SPECIFIC_LESSONS: EducationalPlanLessonRow[] = [
  {
    id: 'g11-cs-19',
    stt: 19,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 17. Dữ liệu mảng một chiều và hai chiều',
    periods: '2 LT',
    periodCount: 2,
    ppct: '37, 38',
    week: 'Tuần 19',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, SGK Tin học 11 CS',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Biết cách biểu diễn và xử lí cấu trúc dữ liệu mảng một chiều và mảng hai chiều bằng danh sách (list) trong Python.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Tự cài đặt các thao tác duyệt mảng 1 chiều, 2 chiều để nắm vững chỉ số hàng và cột.',
  },
  {
    id: 'g11-cs-20',
    stt: 20,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 18. Thực hành dữ liệu mảng một chiều và hai chiều',
    periods: '2 TH',
    periodCount: 2,
    ppct: '39, 40',
    week: 'Tuần 20',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, phiếu bài tập thực hành mảng',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Viết được chương trình Python nhập, xuất, tính toán và xử lí bài toán thực tế trên mảng một chiều và hai chiều.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Kiểm thử chương trình với các bộ dữ liệu biên (mảng 1 phần tử, giá trị âm/dương).',
  },
  {
    id: 'g11-cs-21',
    stt: 21,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 19. Bài toán tìm kiếm',
    periods: '2 LT',
    periodCount: 2,
    ppct: '41, 42',
    week: 'Tuần 21',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, bộ thẻ số mô phỏng tìm kiếm tuần tự và nhị phân',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Giải thích được thuật toán tìm kiếm tuần tự và tìm kiếm nhị phân; biểu diễn được thuật toán bằng sơ đồ khối hoặc mã giả.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'So sánh hiệu quả số bước lặp giữa tìm kiếm tuần tự và tìm kiếm nhị phân trên tập dữ liệu lớn.',
  },
  {
    id: 'g11-cs-22',
    stt: 22,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 20. Thực hành bài toán tìm kiếm',
    periods: '2 TH',
    periodCount: 2,
    ppct: '43, 44',
    week: 'Tuần 22',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, phiếu bài tập lập trình tìm kiếm',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Cài đặt và chạy thử nghiệm được chương trình tìm kiếm tuần tự và tìm kiếm nhị phân bằng ngôn ngữ Python.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Kiểm chứng điều kiện mảng đã sắp xếp trước khi áp dụng thuật toán tìm kiếm nhị phân.',
  },
  {
    id: 'g11-cs-23',
    stt: 23,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 21. Các thuật toán sắp xếp đơn giản',
    periods: '2 LT',
    periodCount: 2,
    ppct: '45, 46',
    week: 'Tuần 23',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, mô phỏng trực quan sắp xếp chèn, chọn, nổi bọt',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Giải thích được nguyên lí hoạt động của các thuật toán sắp xếp đơn giản: sắp xếp chèn (Insertion Sort), sắp xếp chọn (Selection Sort), sắp xếp nổi bọt (Bubble Sort).',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Tự mô phỏng từng bước đổi chỗ phần tử trên giấy trước khi chạy chương trình.',
  },
  {
    id: 'g11-cs-24',
    stt: 24,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 22. Thực hành bài toán sắp xếp',
    periods: '2 TH',
    periodCount: 2,
    ppct: '47, 48',
    week: 'Tuần 24',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, bộ dữ liệu thực hành sắp xếp',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Viết được chương trình Python cài đặt các thuật toán sắp xếp đơn giản để giải bài toán thực tế.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Sử dụng bộ test-case đa dạng để kiểm chứng tính đúng đắn của các hàm sắp xếp.',
  },
  {
    id: 'g11-cs-25',
    stt: 25,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 23. Kiểm thử và đánh giá chương trình',
    periods: '2 LT',
    periodCount: 2,
    ppct: '49, 50',
    week: 'Tuần 25',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, SGK',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Biết các phương pháp kiểm thử chương trình, thiết kế bộ dữ liệu kiểm thử và hiểu khái niệm độ phức tạp thời gian của thuật toán.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a', '5.1.NC1a'],
    aiIntegration2422:
      'Vận dụng tư duy kiểm thử để đánh giá độ phức tạp và tính đúng đắn của các đoạn mã do AI gợi ý (CV 2422).',
  },
  {
    id: 'g11-cs-26',
    stt: 26,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 24. Đánh giá độ phức tạp thời gian thuật toán',
    periods: '2 LT',
    periodCount: 2,
    ppct: '51, 52',
    week: 'Tuần 26',
    semester: 'HK2',
    equipment: 'Máy tính, máy chiếu, phiếu bài tập xác định kí hiệu O-lớn',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Xác định được độ phức tạp thời gian theo kí hiệu O-lớn: O(1), O(log n), O(n), O(n²) cho các thuật toán tìm kiếm và sắp xếp đã học.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Phân tích vì sao một đoạn mã chạy ra kết quả đúng với n nhỏ nhưng vẫn có thể gây quá tải hệ thống (DoS) khi n lớn nếu độ phức tạp O(n²).',
  },
  {
    id: 'g11-cs-27',
    stt: 27,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra giữa học kì II',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '53, 54',
    week: 'Tuần 27',
    semester: 'HK2',
    equipment: 'Đề kiểm tra giữa học kì II (Lập trình thuật toán tìm kiếm, sắp xếp & độ phức tạp), phòng máy',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá mức độ đạt YCCĐ về mảng, thuật toán tìm kiếm, sắp xếp và đánh giá độ phức tạp thuật toán.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a', '5.1.NC1a'],
    aiIntegration2422:
      'Đánh giá năng lực tự thiết kế thuật toán và bộ dữ liệu kiểm thử độc lập.',
  },
  {
    id: 'g11-cs-28',
    stt: 28,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 25. Thực hành xác định độ phức tạp thời gian thuật toán',
    periods: '2 TH',
    periodCount: 2,
    ppct: '55, 56',
    week: 'Tuần 28',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, phiếu bài tập đo và phân tích số phép toán',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Thực hành phân tích, đếm số phép toán cơ bản và xác định độ phức tạp thời gian của các chương trình cụ thể.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Thực hành tối ưu hóa thuật toán để giảm độ phức tạp thời gian.',
  },
  {
    id: 'g11-cs-29',
    stt: 29,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 26. Phương pháp làm mịn dần trong thiết kế chương trình',
    periods: '2 LT',
    periodCount: 2,
    ppct: '57, 58',
    week: 'Tuần 29',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, máy chiếu, sơ đồ thiết kế từ trên xuống',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Vận dụng được phương pháp làm mịn dần từng bước từ trên xuống để phân rã bài toán lớn thành các bài toán con.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Sử dụng tư duy làm mịn dần để chia nhỏ yêu cầu khi giải quyết vấn đề phức tạp.',
  },
  {
    id: 'g11-cs-30',
    stt: 30,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 27. Thực hành thiết kế chương trình theo phương pháp làm mịn dần',
    periods: '2 TH',
    periodCount: 2,
    ppct: '59, 60',
    week: 'Tuần 30',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, phiếu thực hành thiết kế chương trình',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Thiết kế và viết được chương trình Python hoàn chỉnh theo phương pháp làm mịn dần.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Kiểm thử từng hàm con độc lập trước khi ghép nối thành chương trình tổng thể.',
  },
  {
    id: 'g11-cs-31',
    stt: 31,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 28. Thiết kế chương trình theo mô đun & Bài 29. Thực hành thiết kế theo mô đun',
    periods: '2 LT + 2 TH',
    periodCount: 4,
    ppct: '61, 62, 63, 64',
    week: 'Tuần 31 - 32',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, bài toán dự án chia tách mô đun',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Hiểu lợi ích của thiết kế chương trình theo mô đun; tách được bài toán thành các mô đun độc lập và kết nối chúng trong Python.',
    atmGroups: [],
    nlsCodes: ['3.4.NC1a'],
    aiIntegration2422:
      'Ghi chú rõ đầu vào, đầu ra và tác giả của từng mô đun khi làm việc nhóm.',
  },
  {
    id: 'g11-cs-32',
    stt: 32,
    topic: 'Chủ đề 5 (CS). Giải quyết vấn đề với sự trợ giúp của máy tính',
    lessonTitle: 'Bài 30. Thiết lập thư viện cho chương trình & Bài 31. Thực hành thiết lập thư viện',
    periods: '2 LT + 2 TH',
    periodCount: 4,
    ppct: '65, 66, 67, 68',
    week: 'Tuần 33 - 34',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt Python, phiếu thẩm định độ tin cậy thư viện bên thứ ba & giấy phép nguồn mở',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Tạo lập được thư viện hàm riêng (module .py) và nhập (import) thư viện vào chương trình khác để tái sử dụng.',
    atmLevel: 'KK',
    atmGroups: ['ATM4', 'ATM6'],
    atmRequirement:
      'Đánh giá được độ tin cậy của thư viện/mã nguồn bên thứ ba trước khi sử dụng (nguồn phát hành chính thức, tác giả, tình trạng cập nhật, giấy phép mã nguồn mở) và ghi nguồn, tuân thủ giấy phép khi tái sử dụng mã nguồn.',
    nlsCodes: ['3.3.NC1a', '3.4.NC1a', '4.1.NC1b'],
    aiIntegration2422:
      'Cảnh giác với rủi ro "ảo giác gói thư viện" (AI gợi ý lệnh cài đặt thư viện không tồn tại hoặc gói giả mạo chứa mã độc typosquatting); luôn kiểm chứng trên kho chính thức PyPI trước khi dùng (CV 2422 & ATM4).',
    suggestedActivityAndEvidence:
      'Hoạt động: Đánh giá 2–3 gói thư viện/đoạn mã nguồn mở trước khi tích hợp vào chương trình nhóm. Minh chứng: Phiếu thẩm định thư viện và tệp mã nguồn có phần ghi chú nguồn, giấy phép ở đầu tệp.',
  },
  {
    id: 'g11-cs-33',
    stt: 33,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra cuối học kì II',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '69, 70',
    week: 'Tuần 35',
    semester: 'HK2',
    equipment: 'Đề kiểm tra cuối học kì II theo ma trận đặc tả (Lý thuyết & Thực hành Python CS), phòng máy',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá tổng hợp kết quả học tập cả năm học Lớp 11 định hướng Khoa học máy tính (CS), tích hợp Năng lực số, An toàn mã nguồn và Đạo đức AI.',
    atmGroups: ['ATM3', 'ATM4', 'ATM6'],
    nlsCodes: ['3.3.NC1a', '3.4.NC1a', '4.1.NC1b'],
    aiIntegration2422:
      'Đánh giá năng lực thiết kế mô đun, kiểm định thư viện an toàn và tuân thủ bản quyền mã nguồn mở.',
  },
];

// ============================================================================
// 3. KẾ HOẠCH DẠY HỌC MÔN TIN HỌC LỚP 12 - PHẦN CHUNG (BÀI 1 - 21)
// Nguồn: Phụ lục 6 (trang 149-154) & Bảng 7.1 (trang 72-75)
// ============================================================================
const GRADE_12_COMMON_LESSONS: EducationalPlanLessonRow[] = [
  {
    id: 'g12-1',
    stt: 1,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức (Trí tuệ nhân tạo)',
    lessonTitle: 'Bài 1. Làm quen với trí tuệ nhân tạo',
    periods: '2 LT',
    periodCount: 2,
    ppct: '1, 2',
    week: 'Tuần 1',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, SGK Tin học 12, bộ tình huống rủi ro pháp lí & đạo đức khi sử dụng AI tạo sinh',
    location: 'Lớp học',
    subjectRequirement:
      'Giải thích được sơ lược khái niệm Trí tuệ nhân tạo (AI); phân biệt được AI hẹp và AI tổng quát; nêu được ví dụ ứng dụng AI.',
    atmLevel: 'B',
    atmGroups: ['ATM7'],
    atmRequirement:
      'Phân tích được cách AI hoạt động trong một ứng dụng quen thuộc; xác định được ít nhất hai rủi ro pháp lí và đạo đức khi sử dụng AI tạo sinh không đúng cách (vi phạm bản quyền, gian lận học tập, tạo nội dung giả mạo bằng AI, phát tán thông tin sai); không nhập dữ liệu cá nhân nhạy cảm vào công cụ AI công cộng.',
    nlsCodes: ['6.1.NC1a', '6.2.NC1c'],
    aiIntegration2422:
      'Trọng tâm Công văn 2422/BGDĐT: Hiểu cơ chế hoạt động của AI tạo sinh, nhận diện hiện tượng "ảo giác AI" (hallucination), rủi ro vi phạm bản quyền, Deepfake và quy tắc tuyệt đối không nhập dữ liệu cá nhân nhạy cảm vào AI công cộng.',
    suggestedActivityAndEvidence:
      'Hoạt động: Phân tích một ứng dụng AI quen thuộc và thảo luận 4 tình huống rủi ro pháp lí, đạo đức khi dùng AI tạo sinh trong học tập và đời sống. Minh chứng: Phiếu phân tích nhóm chỉ rõ cơ chế hoạt động, rủi ro pháp lí/đạo đức và nguyên tắc sử dụng an toàn.',
  },
  {
    id: 'g12-2',
    stt: 2,
    topic: 'Chủ đề 1. Máy tính và xã hội tri thức (Trí tuệ nhân tạo)',
    lessonTitle: 'Bài 2. Trí tuệ nhân tạo trong khoa học và đời sống',
    periods: '2 LT',
    periodCount: 2,
    ppct: '3, 4',
    week: 'Tuần 2',
    semester: 'HK1',
    equipment: 'Phòng máy/máy chiếu, bản in kết quả từ 2 công cụ AI khác nhau về cùng 1 câu hỏi học tập, SGK đối chiếu',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Nêu được ứng dụng của AI trong các lĩnh vực khoa học, đời sống và chỉ ra được một số cảnh báo về sự phát triển của AI trong tương lai.',
    atmLevel: 'B',
    atmGroups: ['ATM7'],
    atmRequirement:
      'Đánh giá được tính chính xác, độ tin cậy của kết quả do ít nhất hai công cụ AI khác nhau tạo ra về cùng một chủ đề học tập, dựa trên kiểm chứng với nguồn độc lập, chỉ ra điểm khác biệt và lí giải nguyên nhân; xây dựng được bộ hướng dẫn sử dụng AI có trách nhiệm cho nhóm/lớp (minh bạch khi dùng AI, cách ghi chú trong bài làm, cách kiểm chứng, giới hạn đạo đức).',
    nlsCodes: ['6.1.NC1b', '6.2.NC1c', '6.3.NC1a'],
    aiIntegration2422:
      'Trọng tâm Công văn 2422/BGDĐT: Thực hành kiểm chứng chéo kết quả của ít nhất 2 công cụ AI với nguồn SGK/tài liệu chính thống; xây dựng "Bộ hướng dẫn sử dụng AI có trách nhiệm của lớp".',
    suggestedActivityAndEvidence:
      'Hoạt động: Đối chiếu hai văn bản trả lời của hai công cụ AI về cùng một câu hỏi kiến thức với SGK và nguồn chính thống; sau đó thảo luận xây dựng quy ước sử dụng AI của lớp. Minh chứng: Bảng đối chiếu – kiểm chứng kết quả AI và "Bộ hướng dẫn sử dụng AI có trách nhiệm của lớp" (1 trang A4).',
  },
  {
    id: 'g12-3',
    stt: 3,
    topic: 'Chủ đề 2. Mạng máy tính và Internet',
    lessonTitle: 'Bài 3. Một số thiết bị mạng thông dụng',
    periods: '2 LT',
    periodCount: 2,
    ppct: '5, 6',
    week: 'Tuần 3',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, thiết bị mạng thực tế (Access Point, Switch, Router, Modem)',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Mô tả được chức năng của các thiết bị mạng thông dụng (Access Point, Switch, Router, Modem) và biết cách kết nối các thiết bị mạng.',
    atmGroups: [],
    nlsCodes: ['5.2.NC1b'],
    aiIntegration2422:
      'Lưu ý bảo mật vật lí và đổi mật khẩu quản trị mặc định trên Router/Access Point.',
  },
  {
    id: 'g12-4',
    stt: 4,
    topic: 'Chủ đề 2. Mạng máy tính và Internet',
    lessonTitle: 'Bài 4. Giao thức mạng',
    periods: '2 LT',
    periodCount: 2,
    ppct: '7, 8',
    week: 'Tuần 4',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, hình chụp màn hình các tình huống URL/chứng chỉ HTTPS và Wi-Fi công cộng',
    location: 'Lớp học',
    subjectRequirement:
      'Nêu được khái niệm giao thức mạng và mô tả được chức năng cơ bản của bộ giao thức TCP/IP.',
    atmLevel: 'KK',
    atmGroups: ['ATM4'],
    atmRequirement:
      'Nhận biết được dấu hiệu của kết nối an toàn (HTTPS, cảnh báo chứng chỉ của trình duyệt, tên miền chính xác) và rủi ro khi đăng nhập, giao dịch qua Wi-Fi công cộng; áp dụng được biện pháp phòng tránh phù hợp.',
    nlsCodes: ['4.1.NC1d', '5.2.NC1b'],
    aiIntegration2422:
      'Giải thích vì sao tên miền giả mạo (typosquatting) dù có biểu tượng ổ khóa HTTPS vẫn có thể là trang web lừa đảo.',
    suggestedActivityAndEvidence:
      'Hoạt động: Phân tích các tình huống truy cập web và sử dụng Wi-Fi công cộng qua hình chụp màn hình trình duyệt. Minh chứng: Phiếu nhận diện kết nối an toàn/không an toàn và quy tắc hành động khi dùng Wi-Fi công cộng.',
  },
  {
    id: 'g12-5',
    stt: 5,
    topic: 'Chủ đề 2. Mạng máy tính và Internet',
    lessonTitle: 'Bài 5. Thực hành chia sẻ tài nguyên trên mạng',
    periods: '2 TH',
    periodCount: 2,
    ppct: '9, 10',
    week: 'Tuần 5',
    semester: 'HK1',
    equipment: 'Phòng máy kết nối mạng LAN, bảng kiểm thiết lập quyền chia sẻ thư mục và máy in',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Thực hành chia sẻ được tệp, thư mục và máy in trong mạng cục bộ (LAN) giữa các máy tính.',
    atmLevel: 'KK',
    atmGroups: ['ATM4'],
    atmRequirement:
      'Thiết lập được quyền truy cập phù hợp khi chia sẻ thư mục trong mạng cục bộ; tắt được chế độ chia sẻ, phát hiện mạng khi kết nối mạng công cộng.',
    nlsCodes: ['4.1.NC1c', '2.2.NC1a', '5.2.NC1c'],
    aiIntegration2422:
      'Kiểm soát chặt chẽ quyền Read/Write khi chia sẻ thư mục chung trong phòng máy để tránh lây nhiễm mã độc qua mạng LAN.',
    suggestedActivityAndEvidence:
      'Hoạt động: Thực hành chia sẻ thư mục trong phòng máy với quyền truy cập giới hạn, sau đó chuyển cấu hình về chế độ an toàn cho mạng công cộng. Minh chứng: Kết quả thực hành trên máy theo bảng kiểm của giáo viên.',
  },
  {
    id: 'g12-6',
    stt: 6,
    topic: 'Chủ đề 3. Đạo đức, pháp luật và văn hoá trong môi trường số',
    lessonTitle: 'Bài 6. Giao tiếp và ứng xử trong không gian mạng',
    periods: '2 LT',
    periodCount: 2,
    ppct: '11, 12',
    week: 'Tuần 6',
    semester: 'HK1',
    equipment: 'Máy tính, máy chiếu, tình huống hiệu ứng đám đông mạng, mẫu Kế hoạch cân bằng đời sống số 1 tháng',
    location: 'Lớp học',
    subjectRequirement:
      'Phân tích được ưu và nhược điểm của giao tiếp trong không gian mạng; thể hiện được tính nhân văn, lịch sự khi giao tiếp trực tuyến.',
    atmLevel: 'B',
    atmGroups: ['ATM2', 'ATM5'],
    atmRequirement:
      'Phân tích được ảnh hưởng của “hiệu ứng đám đông mạng” và vai trò của người quan sát tích cực; đánh giá được thói quen sử dụng thiết bị của bản thân, mối liên hệ giữa thói quen dùng màn hình với giấc ngủ, tâm trạng và xây dựng được kế hoạch cân bằng đời sống số trong một tháng (mục tiêu đo lường được, lịch theo dõi tuần, điều chỉnh sau hai tuần).',
    nlsCodes: ['2.2.NC1a', '2.5.NC1a', '4.3.NC1a', '2.5.NC1b', '4.3.NC1b'],
    aiIntegration2422:
      'Nhận diện cách thuật toán đề xuất AI trên mạng xã hội tạo ra "buồng vang thông tin" (echo chamber) kích hoạt hiệu ứng đám đông cực đoan và gây nghiện màn hình.',
    suggestedActivityAndEvidence:
      'Hoạt động: Phân tích tình huống "phán xét tập thể trên mạng" để rút ra nguyên tắc ứng xử của người quan sát tích cực; xây dựng kế hoạch cá nhân cân bằng đời sống số trong 4 tuần. Minh chứng: Phiếu phân tích tình huống và "Kế hoạch cân bằng đời sống số 1 tháng" có mục tiêu đo lường được và mục đánh giá sau 2 tuần.',
  },
  {
    id: 'g12-7',
    stt: 7,
    topic: 'Chủ đề 4. Giải quyết vấn đề với sự trợ giúp của máy tính (Tạo trang web HTML)',
    lessonTitle: 'Bài 7. HTML và cấu trúc trang web',
    periods: '2 LT',
    periodCount: 2,
    ppct: '13, 14',
    week: 'Tuần 7',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt trình soạn thảo code (VS Code/Sublime Text) và trình duyệt web',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Hiểu được HTML là gì, cấu trúc cơ bản của một văn bản HTML (<!DOCTYPE html>, <html>, <head>, <body>) và phần tử HTML.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Tự gõ cấu trúc khung trang web HTML chuẩn thay vì sao chép nguyên mẫu có sẵn.',
  },
  {
    id: 'g12-8',
    stt: 8,
    topic: 'Chủ đề 4. Tạo trang web (HTML)',
    lessonTitle: 'Bài 8. Định dạng văn bản',
    periods: '2 TH',
    periodCount: 2,
    ppct: '15, 16',
    week: 'Tuần 8',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt VS Code, trình duyệt web, phiếu bài tập thẻ định dạng văn bản HTML',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được các thẻ HTML định dạng tiêu đề (h1–h6), đoạn văn (p), chữ đậm, nghiêng, chỉ số trên/dưới để trình bày văn bản web.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Thực hành biên tập nội dung trang web có trích dẫn nguồn thông tin rõ ràng.',
  },
  {
    id: 'g12-9',
    stt: 9,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra giữa học kì I',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '17, 18',
    week: 'Tuần 9',
    semester: 'HK1',
    equipment: 'Đề kiểm tra giữa học kì I theo ma trận đặc tả, phòng máy tính',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá mức độ đạt YCCĐ Chủ đề 1 (AI), Chủ đề 2 (Mạng), Chủ đề 3 (Giao tiếp số) và mở đầu HTML cùng các địa chỉ ATM bắt buộc (ATM2, ATM5, ATM7) và khuyến khích (ATM4).',
    atmGroups: ['ATM2', 'ATM4', 'ATM5', 'ATM7'],
    nlsCodes: ['2.5.NC1a', '4.1.NC1d', '4.3.NC1a', '6.1.NC1a', '6.3.NC1a'],
    aiIntegration2422:
      'Đánh giá năng lực kiểm chứng kết quả AI, sử dụng AI có trách nhiệm theo CV 2422 và cân bằng đời sống số.',
  },
  {
    id: 'g12-10',
    stt: 10,
    topic: 'Chủ đề 4. Tạo trang web (HTML)',
    lessonTitle: 'Bài 9. Tạo danh sách, bảng',
    periods: '2 TH',
    periodCount: 2,
    ppct: '19, 20',
    week: 'Tuần 10',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt VS Code, trình duyệt web, phiếu bài tập thẻ ul, ol, table',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được các thẻ tạo danh sách có thứ tự (ol), không thứ tự (ul) và bảng dữ liệu (table, tr, td, th) trong trang web.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Trình bày bảng tổng hợp dữ liệu trực quan, không đưa dữ liệu cá nhân thật của bạn học lên bảng web mẫu.',
  },
  {
    id: 'g12-11',
    stt: 11,
    topic: 'Chủ đề 4. Tạo trang web (HTML)',
    lessonTitle: 'Bài 10. Tạo liên kết',
    periods: '2 TH',
    periodCount: 2,
    ppct: '21, 22',
    week: 'Tuần 11',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt VS Code, trình duyệt web, bộ trang web mẫu liên kết nội bộ và bên ngoài',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Phân biệt được đường dẫn tương đối và tuyệt đối; sử dụng được thẻ <a> để tạo siêu liên kết giữa các trang web và trong cùng trang.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Kiểm tra kĩ đích đến của siêu liên kết (thuộc tính href) trước khi nhúng vào trang web để tránh dẫn người dùng tới liên kết độc hại.',
  },
  {
    id: 'g12-12',
    stt: 12,
    topic: 'Chủ đề 4. Tạo trang web (HTML)',
    lessonTitle: 'Bài 11. Chèn tệp tin đa phương tiện và khung nội tuyến vào trang web',
    periods: '2 TH',
    periodCount: 2,
    ppct: '23, 24',
    week: 'Tuần 12',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt VS Code, kho ảnh/âm thanh/video giấy phép Creative Commons/Public Domain',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được các thẻ <img>, <audio>, <video> và <iframe> để đưa nội dung đa phương tiện và khung nội tuyến vào trang web.',
    atmLevel: 'KK',
    atmGroups: ['ATM6'],
    atmRequirement:
      'Chỉ sử dụng tư liệu đa phương tiện có giấy phép phù hợp hoặc thuộc phạm vi công cộng; ghi nguồn và loại giấy phép ngay trên trang web; giải thích được rủi ro bản quyền khi nhúng nội dung của người khác.',
    nlsCodes: ['2.2.NC1c', '3.3.NC1a', '3.4.NC1a', '3.1.NC1a'],
    aiIntegration2422:
      'Khai báo rõ nguồn gốc và giấy phép của hình ảnh/video trên trang web; nếu dùng hình minh họa do AI tạo sinh phải ghi chú minh bạch theo CV 2422.',
    suggestedActivityAndEvidence:
      'Hoạt động: Thực hành chèn hình ảnh, âm thanh, video vào trang web kèm phần ghi nguồn và giấy phép chuẩn dưới mỗi tư liệu. Minh chứng: Tệp HTML có đầy đủ thuộc tính mô tả và dòng ghi nguồn, giấy phép cho mọi tư liệu đa phương tiện.',
  },
  {
    id: 'g12-13',
    stt: 13,
    topic: 'Chủ đề 4. Tạo trang web (HTML)',
    lessonTitle: 'Bài 12. Tạo biểu mẫu',
    periods: '2 TH',
    periodCount: 2,
    ppct: '25, 26',
    week: 'Tuần 13',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt VS Code, mẫu thiết kế Form tuân thủ bảo vệ dữ liệu cá nhân',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Hiểu công dụng của biểu mẫu web và sử dụng được thẻ <form>, <input>, <select>, <textarea>, <button> để tạo biểu mẫu nhập liệu.',
    atmLevel: 'KK',
    atmGroups: ['ATM3'],
    atmRequirement:
      'Thiết kế được biểu mẫu chỉ thu thập dữ liệu cá nhân tối thiểu cần thiết, có thông báo rõ mục đích sử dụng và lựa chọn đồng ý của người dùng; giải thích được vì sao cần như vậy theo quy định về bảo vệ dữ liệu cá nhân.',
    nlsCodes: ['4.2.NC1c', '4.2.NC1b', '3.1.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Tuân thủ nguyên tắc bảo vệ dữ liệu cá nhân (Privacy by Design): không thu thập số CCCD, mật khẩu hay dữ liệu nhạy cảm không cần thiết trên biểu mẫu khảo sát học tập.',
    suggestedActivityAndEvidence:
      'Hoạt động: Thiết kế biểu mẫu đăng kí tham gia câu lạc bộ trên trang web tuân thủ nguyên tắc tối thiểu hoá dữ liệu cá nhân. Minh chứng: Tệp HTML biểu mẫu chỉ gồm các trường thực sự cần thiết, có dòng thông báo mục đích thu thập dữ liệu và ô xác nhận đồng ý.',
  },
  {
    id: 'g12-14',
    stt: 14,
    topic: 'Chủ đề 4. Tạo trang web (CSS)',
    lessonTitle: 'Bài 13. Khái niệm, vai trò của CSS',
    periods: '2 LT',
    periodCount: 2,
    ppct: '27, 28',
    week: 'Tuần 14',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt VS Code, máy chiếu, trang web mẫu so sánh khi chưa có và đã có CSS',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Giải thích được khái niệm, vai trò của CSS, cấu trúc một mẫu định dạng CSS và 3 cách thiết lập CSS (trong, ngoài, nội tuyến).',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Hiểu nguyên tắc tách biệt nội dung (HTML) và hình thức trình bày (CSS) để quản lí mã nguồn hiệu quả.',
  },
  {
    id: 'g12-15',
    stt: 15,
    topic: 'Chủ đề 4. Tạo trang web (CSS)',
    lessonTitle: 'Bài 14. Định dạng văn bản bằng CSS',
    periods: '2 TH',
    periodCount: 2,
    ppct: '29, 30',
    week: 'Tuần 15',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt VS Code, phiếu thực hành thuộc tính font, text, color trong CSS',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được các thuộc tính CSS định dạng phông chữ, cỡ chữ, kiểu chữ, màu chữ và căn lề văn bản trên trang web.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Đảm bảo độ tương phản màu chữ và khả năng đọc dễ dàng, thân thiện với thị giác người dùng.',
  },
  {
    id: 'g12-16',
    stt: 16,
    topic: 'Chủ đề 4. Tạo trang web (CSS)',
    lessonTitle: 'Bài 15. Tạo màu cho chữ và nền',
    periods: '2 LT',
    periodCount: 2,
    ppct: '31, 32',
    week: 'Tuần 16',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt VS Code, bảng hệ màu RGB/HSL/Hexa, bài tập bộ chọn quan hệ CSS',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Biết cách thiết lập màu sắc theo hệ RGB, HSL, mã Hexa và sử dụng được các bộ chọn tổ hợp, quan hệ trong CSS.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Tự kiểm chứng cách áp dụng mức độ ưu tiên và tính kế thừa của các bộ chọn CSS.',
  },
  {
    id: 'g12-17',
    stt: 17,
    topic: 'Chủ đề 4. Tạo trang web (CSS)',
    lessonTitle: 'Bài 16. Định dạng khung',
    periods: '2 TH',
    periodCount: 2,
    ppct: '33, 34',
    week: 'Tuần 17',
    semester: 'HK1',
    equipment: 'Phòng máy cài đặt VS Code, sơ đồ Box Model (margin, border, padding, content)',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Phân biệt được phần tử khối (block) và nội tuyến (inline); sử dụng được các thuộc tính khung (margin, border, padding) và bộ chọn lớp (.class), định danh (#id).',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Sử dụng công cụ Developer Tools (Inspect) trên trình duyệt để tự kiểm tra và tinh chỉnh mô hình hộp CSS.',
  },
  {
    id: 'g12-18',
    stt: 18,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra cuối học kì I',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '35, 36',
    week: 'Tuần 18',
    semester: 'HK1',
    equipment: 'Đề kiểm tra cuối học kì I theo ma trận đặc tả (Lý thuyết + Thực hành HTML/CSS), phòng máy',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá tổng hợp kết quả học tập Học kì I Lớp 12 (Chủ đề 1, 2, 3 và thiết kế Web HTML/CSS), tích hợp Năng lực số, Đạo đức AI (CV 2422) và An toàn mạng toàn diện.',
    atmGroups: ['ATM2', 'ATM3', 'ATM4', 'ATM5', 'ATM6', 'ATM7'],
    nlsCodes: ['3.1.NC1a', '3.3.NC1a', '3.4.NC1a', '4.2.NC1c', '6.3.NC1a'],
    aiIntegration2422:
      'Đánh giá toàn diện kĩ năng tạo trang web tuân thủ bản quyền, bảo vệ dữ liệu cá nhân trên biểu mẫu và sử dụng AI có trách nhiệm.',
  },
  {
    id: 'g12-19',
    stt: 19,
    topic: 'Chủ đề 4. Tạo trang web (CSS)',
    lessonTitle: 'Bài 17. Các mức ưu tiên của bộ chọn',
    periods: '2 TH',
    periodCount: 2,
    ppct: '37, 38',
    week: 'Tuần 19',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt VS Code, bài tập thực hành pseudo-class, pseudo-element và trọng số ưu tiên CSS',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Sử dụng được bộ chọn lớp giả (:hover, :link...), phần tử giả và vận dụng đúng quy tắc tính mức ưu tiên trong CSS.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.4.NC1a'],
    aiIntegration2422:
      'Tự giải thích thứ tự ưu tiên áp dụng định dạng CSS trên trang web.',
  },
  {
    id: 'g12-20',
    stt: 20,
    topic: 'Chủ đề 4. Tạo trang web (HTML & CSS tổng hợp)',
    lessonTitle: 'Bài 18. Thực hành tổng hợp thiết kế trang web',
    periods: '3 TH',
    periodCount: 3,
    ppct: '39, 40, 41',
    week: 'Tuần 20 - 21',
    semester: 'HK2',
    equipment: 'Phòng máy cài đặt VS Code, mẫu Kế hoạch truyền thông 4 thành phần, kho tư liệu giấy phép mở',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Vận dụng tổng hợp kiến thức HTML và CSS để xây dựng một trang web hoàn chỉnh có bố cục rõ ràng, thẩm mĩ.',
    atmLevel: 'KK',
    atmGroups: ['ATM8', 'ATM6'],
    atmRequirement:
      'Xây dựng được trang web thông tin về an toàn mạng phục vụ cộng đồng trường/lớp, kèm kế hoạch truyền thông gồm bốn thành phần: đối tượng mục tiêu, thông điệp chính, kênh truyền thông, cách đo lường tác động; ghi nguồn đầy đủ cho nội dung sử dụng.',
    nlsCodes: ['2.3.NC1b', '3.3.NC1a', '3.4.NC1a', '3.1.NC1a'],
    aiIntegration2422:
      'Nếu nhóm có sử dụng AI hỗ trợ kiểm tra lỗi mã HTML/CSS hoặc gợi ý bố cục, cần ghi chú minh bạch ở chân trang (footer) và kiểm chứng toàn bộ thông tin an toàn mạng trên trang web theo CV 2422.',
    suggestedActivityAndEvidence:
      'Hoạt động: Dự án nhóm thiết kế website tuyên truyền một chủ đề an toàn mạng cho học sinh trong trường kèm kế hoạch truyền thông. Minh chứng: Sản phẩm trang web HTML/CSS hoàn chỉnh, ghi nguồn đầy đủ + bản kế hoạch truyền thông 4 thành phần.',
  },
  {
    id: 'g12-21',
    stt: 21,
    topic: 'Chủ đề 5. Hướng nghiệp với Tin học',
    lessonTitle: 'Bài 19. Dịch vụ sửa chữa và bảo trì máy tính',
    periods: '1 LT + 1 TH',
    periodCount: 2,
    ppct: '42, 43',
    week: 'Tuần 21 - 22',
    semester: 'HK2',
    equipment: 'Máy tính, máy chiếu, bảng kiểm chuẩn bị thiết bị trước khi sửa chữa/thanh lí & xử lí rác thải điện tử',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Trình bày được công việc, yêu cầu kiến thức – kĩ năng và nhu cầu nhân lực của nghề sửa chữa và bảo trì máy tính.',
    atmLevel: 'KK',
    atmGroups: ['ATM3', 'ATM5'],
    atmRequirement:
      'Thực hiện được quy trình chuẩn bị trước khi mang thiết bị đi sửa chữa hoặc thanh lí (sao lưu, đăng xuất tài khoản, xoá dữ liệu an toàn); trình bày được các cách hạn chế tác động môi trường của thiết bị số (kéo dài tuổi thọ, sửa chữa, xử lí pin và rác thải điện tử đúng nơi quy định).',
    nlsCodes: ['1.1.NC1a', '1.1.NC1b', '2.2.NC1a', '4.2.NC1a', '4.4.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Lưu ý thu hồi phiên đăng nhập (revoke session/token) của các dịch vụ đám mây và tài khoản AI trên thiết bị trước khi chuyển giao đi sửa chữa hoặc thanh lí.',
    suggestedActivityAndEvidence:
      'Hoạt động: Xây dựng quy trình kiểm tra thiết bị trước khi đem sửa chữa/thanh lí và thảo luận giải pháp giảm rác thải điện tử. Minh chứng: Bảng kiểm 2 phần (Bảo vệ dữ liệu cá nhân khi sửa chữa/thanh lí & Xử lí thiết bị bền vững với môi trường).',
  },
  {
    id: 'g12-22',
    stt: 22,
    topic: 'Chủ đề 5. Hướng nghiệp với Tin học',
    lessonTitle: 'Bài 20. Nhóm nghề quản trị thuộc ngành Công nghệ thông tin',
    periods: '2 LT',
    periodCount: 2,
    ppct: '44, 45',
    week: 'Tuần 22 - 23',
    semester: 'HK2',
    equipment: 'Máy tính, máy chiếu, tài liệu hướng nghiệp Quản trị mạng, Quản trị hệ thống, An toàn thông tin',
    location: 'Lớp học',
    subjectRequirement:
      'Nêu được công việc chính, yêu cầu kiến thức – kĩ năng và triển vọng của nhóm nghề quản trị mạng, quản trị hệ thống và bảo mật hệ thống thông tin.',
    atmGroups: [],
    nlsCodes: ['1.1.NC1a', '1.1.NC1b', '1.2.NC1a', '2.2.NC1a'],
    aiIntegration2422:
      'Tìm hiểu vai trò của chuyên gia An toàn thông tin (Cybersecurity) trong việc bảo vệ hệ thống trước các cuộc tấn công mạng có sử dụng AI.',
  },
  {
    id: 'g12-23',
    stt: 23,
    topic: 'Chủ đề 5. Hướng nghiệp với Tin học',
    lessonTitle: 'Bài 21. Hội thảo hướng nghiệp',
    periods: '3 TH',
    periodCount: 3,
    ppct: '46, 47, 48',
    week: 'Tuần 23 - 24',
    semester: 'HK2',
    equipment: 'Phòng máy tính, máy chiếu, bài trình chiếu báo cáo hướng nghiệp của các nhóm học sinh',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Tìm hiểu, tổng hợp và thuyết trình được thông tin hướng nghiệp về vai trò của chuyên gia CNTT trong các lĩnh vực kinh tế – xã hội.',
    atmGroups: [],
    nlsCodes: ['1.1.NC1a', '1.1.NC1b', '1.2.NC1a', '2.1.NC1a', '2.2.NC1a', '2.2.NC1c', '2.4.NC1a', '3.1.NC1a', '3.2.NC1a'],
    aiIntegration2422:
      'Khi sử dụng AI hỗ trợ tra cứu thông tin thị trường lao động CNTT, nhóm phải kiểm chứng số liệu từ nguồn tuyển dụng/đào tạo chính thống và ghi nguồn đầy đủ theo CV 2422.',
  },
];

// ============================================================================
// 3A. LỚP 12 - ĐỊNH HƯỚNG TIN HỌC ỨNG DỤNG (ICT: BÀI 22 - 28, TIẾT 49 - 70)
// Nguồn: Phụ lục 6 (trang 154-156) & Bảng 7.1 (trang 75)
// ============================================================================
const GRADE_12_ICT_SPECIFIC_LESSONS: EducationalPlanLessonRow[] = [
  {
    id: 'g12-ict-24',
    stt: 24,
    topic: 'Chủ đề A (ICT). Máy tính và xã hội tri thức',
    lessonTitle: 'Bài 22. Thực hành kết nối các thiết bị số',
    periods: '3 TH',
    periodCount: 3,
    ppct: '49, 50, 51',
    week: 'Tuần 25 - 26',
    semester: 'HK2',
    equipment: 'Phòng máy tính, thiết bị trình chiếu không dây, thiết bị IoT/nhà thông minh giả lập, bảng kiểm bảo mật',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Thực hành kết nối máy tính với các thiết bị số thông dụng (ti vi thông minh, điện thoại, thiết bị IoT, nhà thông minh).',
    atmLevel: 'KK',
    atmGroups: ['ATM4'],
    atmRequirement:
      'Thiết lập được kết nối an toàn cho thiết bị số trong gia đình: đổi mật khẩu mặc định của thiết bị, đặt mật khẩu mạnh cho Wi-Fi, cập nhật phần mềm thiết bị, tắt các kết nối không sử dụng.',
    nlsCodes: ['4.1.NC1a', '5.1.NC1b', '5.2.NC1c'],
    aiIntegration2422:
      'Kiểm soát quyền thu âm/ghi hình của loa thông minh và trợ lí ảo AI trong gia đình.',
    suggestedActivityAndEvidence:
      'Hoạt động: Thực hành cấu hình kết nối và bảo mật cho thiết bị số/mô hình giả lập theo quy trình 4 bước. Minh chứng: Bảng kiểm thực hành đã hoàn thành trên thiết bị hoặc môi trường mô phỏng.',
  },
  {
    id: 'g12-ict-25',
    stt: 25,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra giữa học kì II',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '52, 53',
    week: 'Tuần 26 - 27',
    semester: 'HK2',
    equipment: 'Đề kiểm tra giữa học kì II theo ma trận đặc tả, phòng máy tính',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá mức độ đạt YCCĐ về hoàn thiện trang web HTML/CSS, hướng nghiệp CNTT và kết nối thiết bị số an toàn (ATM3, ATM4, ATM5, ATM6, ATM8).',
    atmGroups: ['ATM3', 'ATM4', 'ATM5', 'ATM6', 'ATM8'],
    nlsCodes: ['2.3.NC1b', '3.4.NC1a', '4.1.NC1a', '4.2.NC1a'],
    aiIntegration2422:
      'Đánh giá sản phẩm thiết kế web truyền thông an toàn mạng và kĩ năng bảo mật thiết bị.',
  },
  {
    id: 'g12-ict-26',
    stt: 26,
    topic: 'Chủ đề E (ICT). Ứng dụng tin học – Tạo trang web bằng phần mềm',
    lessonTitle: 'Bài 23. Chuẩn bị xây dựng trang web',
    periods: '2 LT',
    periodCount: 2,
    ppct: '54, 55',
    week: 'Tuần 27 - 28',
    semester: 'HK2',
    equipment: 'Phòng máy tính, phần mềm/nền tảng tạo trang web (Google Sites/Mobirise), phiếu phác thảo cấu trúc web',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Xác định được mục tiêu, đối tượng người xem, định hình cấu trúc, bố cục và chuẩn bị tư liệu xây dựng website.',
    atmGroups: [],
    nlsCodes: ['1.1.NC1a', '1.2.NC1a', '1.3.NC1a', '3.1.NC1a', '3.1.NC1b'],
    aiIntegration2422:
      'Lựa chọn nguồn tư liệu số đáng tin cậy và có bản quyền hợp lệ ngay từ khâu chuẩn bị xây dựng website.',
  },
  {
    id: 'g12-ict-27',
    stt: 27,
    topic: 'Chủ đề E (ICT). Tạo trang web bằng phần mềm',
    lessonTitle: 'Bài 24. Xây dựng phần đầu trang web',
    periods: '2 TH',
    periodCount: 2,
    ppct: '56, 57',
    week: 'Tuần 28 - 29',
    semester: 'HK2',
    equipment: 'Phòng máy tính kết nối Internet, phần mềm thiết kế web',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Tạo được phần đầu trang web (Header), thanh điều hướng (Menu), biểu trưng (Logo) và thiết lập giao diện trên phần mềm tạo web.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.1.NC1b', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Tự thiết kế hoặc ghi nguồn rõ ràng cho biểu trưng (logo) và ảnh bìa phần đầu trang web.',
  },
  {
    id: 'g12-ict-28',
    stt: 28,
    topic: 'Chủ đề E (ICT). Tạo trang web bằng phần mềm',
    lessonTitle: 'Bài 25. Xây dựng phần thân và chân trang web',
    periods: '3 TH',
    periodCount: 3,
    ppct: '58, 59, 60',
    week: 'Tuần 29 - 30',
    semester: 'HK2',
    equipment: 'Phòng máy tính kết nối Internet, phần mềm thiết kế web, bộ tư liệu dự án',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Thiết kế được các khối nội dung phần thân trang web (văn bản, hình ảnh, băng chuyền) và phần chân trang (Footer).',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.1.NC1b', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Đặt thông tin bản quyền, nguồn trích dẫn tư liệu và khai báo sử dụng AI (nếu có) tại phần chân trang (Footer).',
  },
  {
    id: 'g12-ict-29',
    stt: 29,
    topic: 'Chủ đề E (ICT). Tạo trang web bằng phần mềm',
    lessonTitle: 'Bài 26. Liên kết và thanh điều hướng',
    periods: '3 TH',
    periodCount: 3,
    ppct: '61, 62, 63',
    week: 'Tuần 31 - 32',
    semester: 'HK2',
    equipment: 'Phòng máy tính kết nối Internet, phần mềm thiết kế web',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Tạo được các trang con, thanh điều hướng nhiều cấp và liên kết tới các trang web hoặc tài nguyên bên ngoài.',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.1.NC1b', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Kiểm tra tính an toàn và chính xác của toàn bộ liên kết ngoài trước khi xuất bản trang web.',
  },
  {
    id: 'g12-ict-30',
    stt: 30,
    topic: 'Chủ đề E (ICT). Tạo trang web bằng phần mềm',
    lessonTitle: 'Bài 27. Biểu mẫu trên trang web',
    periods: '2 TH',
    periodCount: 2,
    ppct: '64, 65',
    week: 'Tuần 32 - 33',
    semester: 'HK2',
    equipment: 'Phòng máy tính kết nối Internet, phần mềm thiết kế web, công cụ biểu mẫu trực tuyến',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Tạo và nhúng được biểu mẫu thu thập ý kiến phản hồi, liên hệ vào trang web và xem trước trên các thiết bị (PC, điện thoại).',
    atmGroups: ['ATM3'],
    nlsCodes: ['3.1.NC1a', '3.1.NC1b', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Áp dụng nguyên tắc bảo vệ dữ liệu cá nhân (ATM3): biểu mẫu chỉ thu thập thông tin tối thiểu, có thông báo mục đích sử dụng và phân quyền bảo mật bảng tính lưu kết quả phản hồi.',
  },
  {
    id: 'g12-ict-31',
    stt: 31,
    topic: 'Chủ đề E (ICT). Tạo trang web bằng phần mềm',
    lessonTitle: 'Bài 28. Thực hành tổng hợp',
    periods: '3 TH',
    periodCount: 3,
    ppct: '66, 67, 68',
    week: 'Tuần 33 - 34',
    semester: 'HK2',
    equipment: 'Phòng máy tính kết nối Internet, phần mềm thiết kế web, phiếu đánh giá sản phẩm website dự án',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Hoàn thiện, kiểm thử và xuất bản được một website hoàn chỉnh theo chủ đề tự chọn phục vụ học tập và cộng đồng.',
    atmGroups: ['ATM6', 'ATM8'],
    nlsCodes: ['2.1.NC1a', '2.2.NC1a', '2.2.NC1c', '2.4.NC1a', '3.1.NC1a', '3.1.NC1b', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Thuyết trình sản phẩm website trước lớp, thuyết minh rõ nguồn dữ liệu, giấy phép tư liệu và tính minh bạch khi sử dụng công cụ số/AI.',
  },
  {
    id: 'g12-ict-32',
    stt: 32,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra cuối học kì II',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '69, 70',
    week: 'Tuần 35',
    semester: 'HK2',
    equipment: 'Đề kiểm tra cuối năm học chuẩn cấu trúc TN THPT (Định hướng ICT), phòng máy tính',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá tổng hợp kết quả học tập cả năm học Lớp 12 định hướng Tin học ứng dụng (ICT), sẵn sàng cho kì thi Tốt nghiệp THPT.',
    atmGroups: ['ATM2', 'ATM3', 'ATM4', 'ATM5', 'ATM6', 'ATM7', 'ATM8'],
    nlsCodes: ['2.2.NC1a', '3.1.NC1a', '4.1.NC1a', '4.2.NC1c', '6.3.NC1a'],
    aiIntegration2422:
      'Tổng kết năng lực ứng dụng CNTT, An toàn mạng toàn diện và sử dụng AI có trách nhiệm của học sinh cuối cấp THPT.',
  },
];

// ============================================================================
// 3B. LỚP 12 - ĐỊNH HƯỚNG KHOA HỌC MÁY TÍNH (CS: BÀI 22 - 30, TIẾT 49 - 70)
// Nguồn: Phụ lục 6 (trang 156-158) & Bảng 7.1 (trang 75-77)
// ============================================================================
const GRADE_12_CS_SPECIFIC_LESSONS: EducationalPlanLessonRow[] = [
  {
    id: 'g12-cs-24',
    stt: 24,
    topic: 'Chủ đề B (CS). Mạng máy tính và Internet',
    lessonTitle: 'Bài 22. Tìm hiểu thiết bị mạng',
    periods: '2 TH',
    periodCount: 2,
    ppct: '49, 50',
    week: 'Tuần 25',
    semester: 'HK2',
    equipment: 'Phòng máy tính, thiết bị Router/Switch/Access Point, phần mềm mô phỏng mạng',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Nhận diện các cổng kết nối, đèn tín hiệu và thực hành kết nối các thiết bị mạng theo mô hình mạng cục bộ và kết nối Internet.',
    atmGroups: [],
    nlsCodes: ['5.2.NC1c'],
    aiIntegration2422:
      'Thực hành kiểm tra cấu hình vật lí và trạng thái hoạt động của thiết bị mạng.',
  },
  {
    id: 'g12-cs-25',
    stt: 25,
    topic: 'Chủ đề B (CS). Mạng máy tính và Internet',
    lessonTitle: 'Bài 23. Đường truyền mạng và ứng dụng',
    periods: '2 LT',
    periodCount: 2,
    ppct: '51, 52',
    week: 'Tuần 26',
    semester: 'HK2',
    equipment: 'Máy tính, máy chiếu, mẫu cáp xoắn đôi UTP/STP, cáp quang và thiết bị thu phát sóng không dây',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'So sánh được các loại đường truyền hữu tuyến (cáp đồng xoắn đôi, cáp quang) và vô tuyến (Wi-Fi, sóng di động, vệ tinh) cùng phạm vi ứng dụng.',
    atmGroups: [],
    nlsCodes: ['5.2.NC1b'],
    aiIntegration2422:
      'Phân tích đặc tính chống nhiễu và bảo mật tín hiệu trên đường truyền cáp quang so với truyền dẫn vô tuyến.',
  },
  {
    id: 'g12-cs-26',
    stt: 26,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra giữa học kì II',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '53, 54',
    week: 'Tuần 27',
    semester: 'HK2',
    equipment: 'Đề kiểm tra giữa học kì II theo ma trận đặc tả (Định hướng CS), phòng máy tính',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá mức độ đạt YCCĐ về hoàn thiện trang web HTML/CSS, hướng nghiệp CNTT và kiến thức thiết bị, đường truyền mạng (ATM3, ATM5, ATM6, ATM8).',
    atmGroups: ['ATM3', 'ATM5', 'ATM6', 'ATM8'],
    nlsCodes: ['2.3.NC1b', '3.4.NC1a', '4.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Đánh giá sản phẩm thiết kế web và kiến thức hạ tầng mạng máy tính.',
  },
  {
    id: 'g12-cs-27',
    stt: 27,
    topic: 'Chủ đề B (CS). Mạng máy tính và Internet',
    lessonTitle: 'Bài 24. Sơ bộ về thiết kế mạng',
    periods: '2 LT',
    periodCount: 2,
    ppct: '55, 56',
    week: 'Tuần 28',
    semester: 'HK2',
    equipment: 'Máy tính, máy chiếu, phiếu thiết kế sơ đồ mạng LAN cho trường học/tổ chức tích hợp 4 lớp bảo mật',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Trình bày được các bước cơ bản trong thiết kế mạng cục bộ (khảo sát yêu cầu, thiết kế sơ đồ lôgic, sơ đồ vật lí và chọn thiết bị).',
    atmLevel: 'KK',
    atmGroups: ['ATM4'],
    atmRequirement:
      'Đưa được giải pháp bảo mật vào thiết kế mạng: mã hoá Wi-Fi (WPA2/WPA3), mạng khách tách biệt, đổi mật khẩu quản trị mặc định của thiết bị mạng, phân vùng thiết bị IoT.',
    nlsCodes: ['4.1.NC1c', '5.2.NC1b', '5.2.NC1a'],
    aiIntegration2422:
      'Tích hợp nguyên tắc bảo mật ngay từ khâu thiết kế hạ tầng mạng (Security by Design).',
    suggestedActivityAndEvidence:
      'Hoạt động: Thiết kế sơ đồ mạng LAN/Wi-Fi cho một văn phòng nhỏ hoặc câu lạc bộ trường học có tích hợp các yêu cầu bảo mật. Minh chứng: Bản sơ đồ mạng kèm thuyết minh 4 giải pháp bảo mật đã đưa vào thiết kế.',
  },
  {
    id: 'g12-cs-28',
    stt: 28,
    topic: 'Chủ đề F (CS). Giải quyết vấn đề với sự trợ giúp của máy tính (Học máy & Khoa học dữ liệu)',
    lessonTitle: 'Bài 25. Làm quen với Học máy',
    periods: '2 LT',
    periodCount: 2,
    ppct: '57, 58',
    week: 'Tuần 29',
    semester: 'HK2',
    equipment: 'Máy tính, máy chiếu, bộ tình huống thiên lệch dữ liệu (Data Bias) trong mô hình Học máy',
    location: 'Lớp học',
    subjectRequirement:
      'Giải thích được nguyên lí cơ bản của Học máy (Machine Learning), quy trình huấn luyện mô hình và phân biệt học có giám sát với học không giám sát.',
    atmLevel: 'KK',
    atmGroups: ['ATM7'],
    atmRequirement:
      'Giải thích được vì sao dữ liệu huấn luyện thiếu đa dạng có thể làm hệ thống học máy cho kết quả thiên lệch; đưa ra được nhận xét về độ tin cậy của kết quả một hệ thống AI qua ví dụ cụ thể.',
    nlsCodes: ['6.1.NC1a', '6.3.NC1b', '6.1.NC1b'],
    aiIntegration2422:
      'Trọng tâm CV 2422 & ATM7: Hiểu nguyên nhân gốc rễ của hiện tượng thiên lệch thuật toán (Algorithmic/Data Bias) do tập dữ liệu huấn luyện thiếu tính đại diện, từ đó luôn có tư duy phản biện khi đánh giá kết quả dự đoán của AI.',
    suggestedActivityAndEvidence:
      'Hoạt động: Phân tích 2 tình huống thực tế về thiên lệch dữ liệu trong mô hình học máy (ví dụ: nhận diện khuôn mặt, gợi ý tuyển dụng). Minh chứng: Phiếu phân tích chỉ rõ nguyên nhân từ dữ liệu huấn luyện, hệ quả và giải pháp cải thiện.',
  },
  {
    id: 'g12-cs-29',
    stt: 29,
    topic: 'Chủ đề F (CS). Học máy & Khoa học dữ liệu',
    lessonTitle: 'Bài 26. Làm quen với Khoa học dữ liệu',
    periods: '2 LT',
    periodCount: 2,
    ppct: '59, 60',
    week: 'Tuần 30',
    semester: 'HK2',
    equipment: 'Máy tính, máy chiếu, sơ đồ mô hình kinh doanh dữ liệu của nền tảng số & phiếu rà soát quyền riêng tư',
    location: 'Lớp học',
    subjectRequirement:
      'Trình bày được mục tiêu, quy trình của Khoa học dữ liệu (Data Science), vai trò của dữ liệu lớn (Big Data) và các thành tựu tiêu biểu.',
    atmLevel: 'KK',
    atmGroups: ['ATM3'],
    atmRequirement:
      'Giải thích được mô hình kinh doanh dữ liệu của các nền tảng số (dữ liệu người dùng được thu thập, phân tích và sử dụng để cá nhân hoá nội dung, quảng cáo như thế nào); chỉ ra được ít nhất hai rủi ro về quyền riêng tư vẫn tồn tại ngay cả khi người dùng đã đồng ý với điều khoản dịch vụ và điều chỉnh được cài đặt quyền riêng tư của tài khoản cá nhân cho phù hợp.',
    nlsCodes: ['4.2.NC1c', '2.6.NC1c', '1.2.NC1a', '1.3.NC1b'],
    aiIntegration2422:
      'Hiểu cách các hệ thống Khoa học dữ liệu và AI thương mại khai thác dữ liệu hành vi người dùng để cá nhân hóa nội dung/quảng cáo; chủ động giới hạn quyền theo dõi dữ liệu cá nhân.',
    suggestedActivityAndEvidence:
      'Hoạt động: Vẽ sơ đồ luồng dữ liệu của một nền tảng mạng xã hội/thương mại điện tử và thực hành rà soát cài đặt quyền riêng tư. Minh chứng: Sơ đồ mô hình kinh doanh dữ liệu kèm 2 rủi ro quyền riêng tư và danh mục cài đặt đã điều chỉnh.',
  },
  {
    id: 'g12-cs-30',
    stt: 30,
    topic: 'Chủ đề F (CS). Học máy & Khoa học dữ liệu',
    lessonTitle: 'Bài 27. Máy tính và Khoa học dữ liệu',
    periods: '2 TH',
    periodCount: 2,
    ppct: '61, 62',
    week: 'Tuần 31',
    semester: 'HK2',
    equipment: 'Phòng máy tính cài đặt phần mềm bảng tính/Python phân tích dữ liệu, bộ dữ liệu mẫu đã ẩn danh',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Nhận biết được vai trò của máy tính và phần mềm trong các bước thu thập, làm sạch, tiền xử lí và trực quan hoá dữ liệu.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b', '3.1.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Thực hiện ẩn danh hóa (anonymization) các trường định danh cá nhân ở bước làm sạch và tiền xử lí dữ liệu.',
  },
  {
    id: 'g12-cs-31',
    stt: 31,
    topic: 'Chủ đề F (CS). Học máy & Khoa học dữ liệu',
    lessonTitle: 'Bài 28. Thực hành trải nghiệm trích rút thông tin và tri thức',
    periods: '3 TH',
    periodCount: 3,
    ppct: '63, 64, 65',
    week: 'Tuần 32 - 33',
    semester: 'HK2',
    equipment: 'Phòng máy tính, phần mềm phân tích dữ liệu, bộ dữ liệu mở phục vụ học tập',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Thực hành phân tích bảng dữ liệu, tạo biểu đồ trực quan và rút ra nhận xét, tri thức hỗ trợ ra quyết định.',
    atmGroups: [],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b', '3.1.NC1a', '5.2.NC1a', '5.2.NC1b'],
    aiIntegration2422:
      'Đối chiếu nhận xét do học sinh tự phân tích từ biểu đồ với nhận xét tóm tắt của AI để phát hiện sai số hoặc suy diễn chủ quan.',
  },
  {
    id: 'g12-cs-32',
    stt: 32,
    topic: 'Chủ đề F (CS). Mô phỏng trong giải quyết vấn đề',
    lessonTitle: 'Bài 29. Mô phỏng trong giải quyết vấn đề & Bài 30. Ứng dụng mô phỏng trong giáo dục',
    periods: '1 LT + 2 TH',
    periodCount: 3,
    ppct: '66, 67, 68',
    week: 'Tuần 33 - 34',
    semester: 'HK2',
    equipment: 'Phòng máy tính có Internet, phần mềm mô phỏng giáo dục (PhET, GeoGebra, mô phỏng mạng/thuật toán)',
    location: 'Phòng thực hành Tin học',
    subjectRequirement:
      'Nêu được khái niệm, lợi ích của mô phỏng máy tính và thực hành khai thác các phần mềm mô phỏng trong học tập, nghiên cứu.',
    atmGroups: [],
    nlsCodes: ['5.2.NC1a', '5.2.NC1b', '5.3.NC1a', '5.3.NC1b'],
    aiIntegration2422:
      'Hiểu giới hạn của mô hình mô phỏng và AI: kết quả mô phỏng phụ thuộc vào các giả định đầu vào nên cần kiểm chứng với thực nghiệm.',
  },
  {
    id: 'g12-cs-33',
    stt: 33,
    topic: 'Kiểm tra, đánh giá định kì',
    lessonTitle: 'Ôn tập và Kiểm tra cuối học kì II',
    periods: '1 LT + 1 KT',
    periodCount: 2,
    ppct: '69, 70',
    week: 'Tuần 35',
    semester: 'HK2',
    equipment: 'Đề kiểm tra cuối năm học chuẩn cấu trúc TN THPT (Định hướng CS), phòng máy tính',
    location: 'Lớp học / Phòng thực hành Tin học',
    subjectRequirement:
      'Đánh giá tổng hợp kết quả học tập cả năm học Lớp 12 định hướng Khoa học máy tính (CS), sẵn sàng cho kì thi Tốt nghiệp THPT.',
    atmGroups: ['ATM2', 'ATM3', 'ATM4', 'ATM5', 'ATM6', 'ATM7', 'ATM8'],
    nlsCodes: ['2.6.NC1c', '4.1.NC1c', '4.2.NC1c', '6.1.NC1a', '6.3.NC1b'],
    aiIntegration2422:
      'Tổng kết năng lực Khoa học máy tính, Học máy, Khoa học dữ liệu, An toàn mạng toàn diện và Đạo đức AI theo CV 2422.',
  },
];

export function getEducationalPlanLessons(
  grade: 'Lớp 10' | 'Lớp 11' | 'Lớp 12',
  orientation: 'Chung' | 'ICT' | 'CS'
): EducationalPlanLessonRow[] {
  if (grade === 'Lớp 10') {
    return GRADE_10_LESSONS.map((r) => ({ ...r }));
  }
  if (grade === 'Lớp 11') {
    const specific = orientation === 'CS' ? GRADE_11_CS_SPECIFIC_LESSONS : GRADE_11_ICT_SPECIFIC_LESSONS;
    return [...GRADE_11_COMMON_LESSONS, ...specific].map((r) => ({ ...r }));
  }
  const specific12 = orientation === 'CS' ? GRADE_12_CS_SPECIFIC_LESSONS : GRADE_12_ICT_SPECIFIC_LESSONS;
  return [...GRADE_12_COMMON_LESSONS, ...specific12].map((r) => ({ ...r }));
}
