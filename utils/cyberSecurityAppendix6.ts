export interface Appendix6LessonSecurityMapping {
  grade: 'Lớp 10' | 'Lớp 11' | 'Lớp 12';
  lessonNumber: number;
  lessonTitle: string;
  periods: string;
  ppctPeriods: string;
  orientation?: 'Chung' | 'ICT' | 'CS';
  level?: 'B' | 'KK'; // [B] Bắt buộc | [KK] Khuyến khích
  atmGroups: string[]; // Ví dụ: ['ATM4'], ['ATM2', 'ATM6'], ['ATM7']
  nlsCodes: string[]; // Ví dụ: ['4.1.NC1a', '4.1.NC1b', '4.1.NC1c', '4.1.NC1d', '4.2.NC1a', '2.6.NC1b']
  cyberSecurityRequirement?: string; // [Yêu cầu An toàn mạng toàn diện]
  suggestedProductsAndActivities?: string; // Sản phẩm học tập / phiếu học tập tích hợp gợi ý
  isExemplarAppendix7?: boolean; // Bài 9 Lớp 10 (KHBD minh họa Phụ lục 7)
}

export const ATM_GROUP_DESCRIPTIONS: Record<string, string> = {
  ATM1: 'Nhóm ATM1: Kiểm chứng độ tin cậy thông tin, tài nguyên học liệu số & nhận diện thông tin sai lệch (quy trình SIFT, đối chiếu bản dịch máy/nguồn độc lập)',
  ATM2: 'Nhóm ATM2: Ứng xử văn minh trên môi trường số, nhận diện & phòng vệ trước quấy rối/dụ dỗ/bắt nạt mạng, vai trò người quan sát tích cực',
  ATM3: 'Nhóm ATM3: Bảo vệ dữ liệu cá nhân, quyền riêng tư (Luật Bảo vệ dữ liệu cá nhân), phân quyền chia sẻ tệp/biểu mẫu và quản lí dấu vết số',
  ATM4: 'Nhóm ATM4: Phòng chống lừa đảo trực tuyến (quy trình Nhận biết – Suy xét – Hành động), phần mềm độc hại, kết nối mạng/thiết bị/IoT an toàn và sao lưu 3-2-1',
  ATM5: 'Nhóm ATM5: Cân bằng đời sống số, quản lí thời gian màn hình, sức khỏe tinh thần và hạn chế tác động môi trường từ rác thải điện tử',
  ATM6: 'Nhóm ATM6: Tôn trọng bản quyền thông tin/sản phẩm số, giấy phép phần mềm & Creative Commons, ranh giới đạo đức khi chỉnh sửa ảnh/video và truyền thông an toàn mạng',
  ATM7: 'Nhóm ATM7: An toàn, đạo đức và trách nhiệm khi sử dụng Trí tuệ nhân tạo (AI) & Học máy (kiểm thử mã nguồn AI, kiểm chứng chéo, nhận diện thiên lệch dữ liệu, không nhập dữ liệu nhạy cảm)',
  ATM8: 'Nhóm ATM8: Kết nối kênh hỗ trợ sự cố số nghiêm trọng (Tổng đài 111, Công an 113/cấp xã, báo cáo nền tảng, tư vấn tâm lí) và chiến dịch truyền thông cộng đồng về an toàn mạng',
};

export const APPENDIX_6_CYBER_SECURITY_MAPPINGS: Appendix6LessonSecurityMapping[] = [
  // ==================== LỚP 10 ====================
  {
    grade: 'Lớp 10',
    lessonNumber: 1,
    lessonTitle: 'Bài 1: Thông tin và xử lí thông tin',
    periods: '2 LT',
    ppctPeriods: '1, 2',
    atmGroups: [],
    nlsCodes: ['1.1.NC1a'],
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 2,
    lessonTitle: 'Bài 2: Vai trò của thiết bị thông minh và tin học đối với xã hội',
    periods: '2 LT',
    ppctPeriods: '3, 4',
    atmGroups: [],
    nlsCodes: ['2.1.NC1a', '2.1.NC1b'],
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 7,
    lessonTitle: 'Bài 7: Thực hành sử dụng thiết bị số thông dụng',
    periods: '2 TH',
    ppctPeriods: '5, 6',
    level: 'KK',
    atmGroups: ['ATM5'],
    nlsCodes: ['2.1.NC1a', '2.2.NC1a'],
    cyberSecurityRequirement:
      'Sử dụng được tính năng theo dõi thời gian màn hình có sẵn trên thiết bị (hoặc tệp số liệu giả định); xác định được mô hình sử dụng thiết bị của bản thân theo ít nhất ba chiều đo lường được: thời lượng trung bình ngày/tuần, loại nội dung chiếm nhiều thời gian nhất, khung giờ sử dụng nhiều nhất (đặc biệt giờ trước khi ngủ). Dữ liệu là riêng tư, học sinh tự nguyện chia sẻ.',
    suggestedProductsAndActivities:
      'Phiếu khảo sát/bảng phân tích mô hình thời gian màn hình theo 3 chiều đo lường và kế hoạch điều chỉnh khung giờ trước khi ngủ.',
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 8,
    lessonTitle: 'Bài 8: Mạng máy tính trong cuộc sống hiện đại',
    periods: '2 LT',
    ppctPeriods: '15, 16',
    level: 'KK',
    atmGroups: ['ATM4'],
    nlsCodes: ['1.3.NC1a', '2.2.NC1a'],
    cyberSecurityRequirement:
      'Nhận diện được ít nhất ba rủi ro an ninh của thiết bị IoT trong gia đình, trường học (mật khẩu mặc định, camera kết nối Internet để chế độ công khai, phần mềm không được cập nhật) và đề xuất được biện pháp khắc phục tương ứng.',
    suggestedProductsAndActivities:
      'Bảng rà soát 3 rủi ro an ninh thiết bị IoT (camera, router, thiết bị thông minh) và giải pháp khắc phục tương ứng.',
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 9,
    lessonTitle: 'Bài 9: An toàn trên không gian mạng',
    periods: '2 LT',
    ppctPeriods: '9, 10',
    level: 'B',
    atmGroups: ['ATM4'],
    nlsCodes: ['4.1.NC1a', '4.1.NC1b', '4.1.NC1c', '4.1.NC1d', '4.2.NC1a', '2.6.NC1b'],
    cyberSecurityRequirement:
      'Nhận diện được ít nhất ba thủ đoạn lừa đảo trực tuyến phổ biến với học sinh THPT (tuyển cộng tác viên kèm yêu cầu giấy tờ, tài khoản ngân hàng; giả danh tổ chức kèm mã QR/OTP; tài khoản người quen bị chiếm) qua dấu hiệu bất thường; vận dụng quy trình Nhận biết – Suy xét – Hành động để xử lí và hướng dẫn được người khác cách ứng phó.',
    suggestedProductsAndActivities:
      'Bộ ngữ liệu "Hồ sơ tin nhắn" (6 mẫu tin nhắn giả định: 5 mẫu lừa đảo + 1 mẫu hợp lệ); Phiếu học tập số 1 "Phân tích Nhận biết – Suy xét – Hành động" (khổ A3); Bảng kiểm tự rà soát an toàn tài khoản (5 câu); Sơ đồ ứng phó khi nghi thiết bị/tài khoản bị xâm nhập; Rubric đánh giá 4 mức (Tốt, Khá, Đạt, Chưa đạt theo TT 22/2021/TT-BGDĐT).',
    isExemplarAppendix7: true,
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 10,
    lessonTitle: 'Bài 10: Thực hành khai thác tài nguyên trên Internet',
    periods: '2 TH',
    ppctPeriods: '11, 12',
    level: 'B',
    atmGroups: ['ATM1'],
    nlsCodes: ['1.3.NC1a', '2.2.NC1a', '2.3.NC1b', '2.6.NC1c'],
    cyberSecurityRequirement:
      'Đánh giá được độ tin cậy của một học liệu/tài nguyên trên Internet theo ít nhất bốn tiêu chí (tác giả/tổ chức, mục đích xuất bản, bằng chứng dẫn chiếu, ngày cập nhật, nhà tài trợ); đối chiếu được bản dịch máy với nguồn gốc để phát hiện sai lệch trước khi sử dụng.',
    suggestedProductsAndActivities:
      'Phiếu đánh giá độ tin cậy học liệu trực tuyến theo 4 tiêu chí và bảng đối chiếu bản dịch máy với văn bản gốc.',
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 11,
    lessonTitle: 'Bài 11: Ứng xử trên môi trường số. Nghĩa vụ tôn trọng bản quyền',
    periods: '2 LT',
    ppctPeriods: '13, 14',
    level: 'B',
    atmGroups: ['ATM2', 'ATM6'],
    nlsCodes: ['4.1.NC1b', '4.3.NC1a', '4.3.NC1b'],
    cyberSecurityRequirement:
      'Xác định được ít nhất ba hình thức quấy rối trực tuyến (tấn công hội đồng, bôi nhọ bằng ảnh cắt ghép, công khai thông tin cá nhân của người khác) và cơ quan, tổ chức có thẩm quyền tiếp nhận; xác định được ít nhất ba hành vi trên môi trường mạng có thể bị xử lí theo quy định của pháp luật (phát tán thông tin sai sự thật, xúc phạm danh dự, chia sẻ hình ảnh riêng tư khi chưa được đồng ý) và phân biệt được hành vi vi phạm pháp luật với hành vi vi phạm chuẩn mực, xác định được kênh báo cáo phù hợp; giải thích được vai trò của người quan sát tích cực; ghi nguồn đầy đủ khi đăng lại nội dung của người khác và nhận diện được hành vi vi phạm bản quyền khi chia sẻ lại bài viết, sản phẩm số.',
    suggestedProductsAndActivities:
      'Phiếu phân tích tình huống phân biệt hành vi vi phạm pháp luật và vi phạm chuẩn mực trên mạng, kênh báo cáo có thẩm quyền và quy tắc ghi nguồn bản quyền.',
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 12,
    lessonTitle: 'Bài 12: Phần mềm thiết kế đồ hoạ',
    periods: '1 LT + 1 TH',
    ppctPeriods: '17, 18',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '5.2.NC1a', '5.2.NC1b'],
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 13,
    lessonTitle: 'Bài 13: Bổ sung các đối tượng đồ hoạ',
    periods: '1 LT + 1 TH',
    ppctPeriods: '19, 20',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 14,
    lessonTitle: 'Bài 14: Làm việc với đối tượng đường và văn bản',
    periods: '1 LT + 1 TH',
    ppctPeriods: '21, 22',
    atmGroups: [],
    nlsCodes: ['3.1.NC1a', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 15,
    lessonTitle: 'Bài 15: Hoàn thiện hình ảnh đồ hoạ',
    periods: '2 TH',
    ppctPeriods: '23, 24',
    level: 'KK',
    atmGroups: ['ATM2', 'ATM6'],
    nlsCodes: ['3.1.NC1a', '3.2.NC1a', '5.2.NC1a', '5.2.NC1b'],
    cyberSecurityRequirement:
      'Thiết kế được một áp phích truyền thông về an toàn mạng hướng tới học sinh nhỏ tuổi hơn hoặc phụ huynh, có thông điệp rõ ràng, nội dung thực tế; ghi nguồn đầy đủ cho mọi tư liệu (hình ảnh, biểu tượng, phông chữ) được sử dụng.',
    suggestedProductsAndActivities:
      'Sản phẩm đồ họa Áp phích (Poster) truyền thông về an toàn mạng trên Inkscape có thông điệp rõ ràng và mục ghi nguồn tư liệu (hình ảnh, biểu tượng, phông chữ).',
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 25,
    lessonTitle: 'Bài 25: Một số lệnh làm việc với xâu kí tự',
    periods: '1 LT + 2 TH',
    ppctPeriods: '46, 47, 48',
    level: 'KK',
    atmGroups: ['ATM4'],
    nlsCodes: ['3.4.NC1a'],
    cyberSecurityRequirement:
      'Viết được chương trình kiểm tra độ mạnh của mật khẩu theo các tiêu chí (độ dài, có chữ hoa, chữ thường, chữ số, kí tự đặc biệt, không chứa thông tin cá nhân dễ đoán) và giải thích được vì sao cần kết hợp mật khẩu mạnh với xác thực hai lớp.',
    suggestedProductsAndActivities:
      'Chương trình Python kiểm tra độ mạnh mật khẩu theo 5 tiêu chí và phiếu giải thích vai trò của xác thực hai lớp (2FA).',
  },
  {
    grade: 'Lớp 10',
    lessonNumber: 31,
    lessonTitle: 'Bài 31: Thực hành viết chương trình đơn giản',
    periods: '2 TH',
    ppctPeriods: '61, 62',
    level: 'KK',
    atmGroups: ['ATM7'],
    nlsCodes: ['3.4.NC1a', '6.3.NC1a', '6.2.NC1c'],
    cyberSecurityRequirement:
      'Khi sử dụng công cụ AI hỗ trợ viết hoặc gỡ lỗi chương trình: kiểm thử lại toàn bộ mã do AI gợi ý, chỉ ra được ít nhất một chỗ sai hoặc chưa tối ưu (nếu có), ghi chú minh bạch phần có sự hỗ trợ của AI trong bài làm và không nhập thông tin cá nhân vào công cụ AI.',
    suggestedProductsAndActivities:
      'Mã nguồn chương trình Python có chú thích minh bạch phần AI hỗ trợ, bảng kiểm thử bộ test-case phát hiện chỗ chưa tối ưu của AI và cam kết không nhập dữ liệu cá nhân.',
  },

  // ==================== LỚP 11 ====================
  {
    grade: 'Lớp 11',
    lessonNumber: 2,
    lessonTitle: 'Bài 2: Thực hành sử dụng hệ điều hành',
    periods: '2 TH',
    ppctPeriods: '3, 4',
    level: 'KK',
    atmGroups: ['ATM4'],
    nlsCodes: ['4.1.NC1a', '5.2.NC1c'],
    cyberSecurityRequirement:
      'Thiết lập được các tuỳ chọn bảo mật cơ bản của hệ điều hành: tài khoản người dùng có mật khẩu, khoá màn hình tự động, bật cập nhật tự động, kiểm tra trạng thái tường lửa và phần mềm chống mã độc.',
    suggestedProductsAndActivities:
      'Bảng kiểm thực hành cấu hình 4 tùy chọn bảo mật hệ điều hành (mật khẩu tài khoản, khóa màn hình tự động, cập nhật tự động, tường lửa & chống mã độc).',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 3,
    lessonTitle: 'Bài 3: Phần mềm nguồn mở và phần mềm chạy trên Internet',
    periods: '2 LT',
    ppctPeriods: '5, 6',
    level: 'KK',
    atmGroups: ['ATM6'],
    nlsCodes: ['3.3.NC1a', '3.2.NC1a'],
    cyberSecurityRequirement:
      'Phân biệt được các loại giấy phép phần mềm (thương mại, miễn phí, nguồn mở) và các loại giấy phép Creative Commons phổ biến (BY, BY-SA, BY-NC, BY-ND); xác định đúng điều kiện sử dụng, sửa đổi, phân phối lại trong ít nhất ba tình huống cụ thể.',
    suggestedProductsAndActivities:
      'Phiếu học tập phân loại giấy phép phần mềm (thương mại, miễn phí, nguồn mở) và xử lí 3 tình huống áp dụng giấy phép Creative Commons (BY, BY-SA, BY-NC, BY-ND).',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 5,
    lessonTitle: 'Bài 5: Kết nối máy tính với các thiết bị số',
    periods: '2 LT',
    ppctPeriods: '9, 10',
    level: 'KK',
    atmGroups: ['ATM4'],
    nlsCodes: ['4.1.NC1b', '5.1.NC1b'],
    cyberSecurityRequirement:
      'Nhận diện được rủi ro khi kết nối với thiết bị và cổng kết nối không rõ nguồn gốc (USB lạ, cổng sạc công cộng, Bluetooth/chia sẻ không dây để chế độ mở) và áp dụng được biện pháp kết nối an toàn tương ứng.',
    suggestedProductsAndActivities:
      'Bảng phân tích rủi ro và quy tắc kết nối an toàn khi sử dụng USB lạ, cổng sạc công cộng (Juice Jacking) và Bluetooth/AirDrop/Quick Share.',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 6,
    lessonTitle: 'Bài 6: Lưu trữ và chia sẻ tệp tin trên Internet',
    periods: '2 TH',
    ppctPeriods: '11, 12',
    level: 'KK',
    atmGroups: ['ATM3'],
    nlsCodes: ['1.3.NC1a', '1.3.NC1b', '2.2.NC1a', '4.2.NC1b'],
    cyberSecurityRequirement:
      'Thiết lập được quyền chia sẻ phù hợp cho từng đối tượng (xem, nhận xét, chỉnh sửa; giới hạn người có đường liên kết); rà soát và thu hồi được các đường liên kết chia sẻ công khai không cần thiết; không chia sẻ tệp chứa dữ liệu cá nhân của mình và người khác khi chưa được phép.',
    suggestedProductsAndActivities:
      'Ảnh chụp màn hình/Phiếu thực hành thiết lập phân quyền chia sẻ đám mây (Xem/Nhận xét/Chỉnh sửa), thu hồi liên kết công khai và kiểm tra dữ liệu cá nhân trước khi chia sẻ.',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 7,
    lessonTitle: 'Bài 7: Thực hành tìm kiếm thông tin trên Internet',
    periods: '2 TH',
    ppctPeriods: '13, 14',
    level: 'B',
    atmGroups: ['ATM1'],
    nlsCodes: ['1.1.NC1b', '1.1.NC1d', '1.2.NC1a'],
    cyberSecurityRequirement:
      'Tự đề xuất được chiến lược tìm kiếm (toán tử tìm kiếm, lọc theo thời gian, tìm kiếm ngược hình ảnh) để kiểm chứng một tin tức đang lan truyền theo quy trình SIFT; phân tích được chiến lược của một chiến dịch thông tin sai lệch cụ thể: phương thức lan truyền, đối tượng mục tiêu, cảm xúc được khai thác, mục đích thực sự.',
    suggestedProductsAndActivities:
      'Phiếu thực hành kiểm chứng tin tức theo quy trình SIFT (Stop – Investigate – Find – Trace) bằng toán tử tìm kiếm/tìm kiếm ngược hình ảnh và báo cáo phân tích chiến dịch thông tin sai lệch.',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 8,
    lessonTitle: 'Bài 8: Thực hành nâng cao sử dụng thư điện tử và mạng xã hội',
    periods: '2 TH',
    ppctPeriods: '15, 16',
    level: 'B',
    atmGroups: ['ATM3'],
    nlsCodes: ['2.1.NC1a', '2.1.NC1b', '2.2.NC1a', '2.6.NC1b', '4.2.NC1c'],
    cyberSecurityRequirement:
      'Thiết lập được bảo mật nâng cao cho tài khoản thư điện tử, mạng xã hội (xác thực hai lớp, quản lí phiên đăng nhập, thư khôi phục); giải thích được các tuyên bố trong chính sách quyền riêng tư của một nền tảng cụ thể (dữ liệu nào được thu thập, chia sẻ với ai, mục đích gì); rà soát dấu vết số của bản thân và lập được kế hoạch quản lí danh tính số dài hạn.',
    suggestedProductsAndActivities:
      'Bảng kiểm bảo mật tài khoản (2FA, phiên đăng nhập, email khôi phục), phiếu tóm tắt chính sách quyền riêng tư của nền tảng và kế hoạch quản lí dấu vết số/danh tính số cá nhân.',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 9,
    lessonTitle: 'Bài 9: Giao tiếp an toàn trên Internet',
    periods: '2 LT',
    ppctPeriods: '19, 20',
    level: 'B',
    atmGroups: ['ATM2', 'ATM8'],
    nlsCodes: ['2.5.NC1a', '2.5.NC1b', '4.1.NC1b', '4.2.NC1a', '4.3.NC1b'],
    cyberSecurityRequirement:
      'Nhận diện được dấu hiệu của dụ dỗ trực tuyến và bắt nạt mạng theo nhóm; giải thích được vì sao im lặng khi chứng kiến nội dung xúc phạm trực tuyến là đồng lõa tiêu cực; xác định được ít nhất bốn kênh hỗ trợ khi gặp sự cố số nghiêm trọng (Tổng đài 111, Công an – số 113 hoặc công an cấp xã, tính năng báo cáo của nền tảng, tư vấn tâm lí học đường) và trình tự tìm kiếm hỗ trợ.',
    suggestedProductsAndActivities:
      'Phiếu phân tích tình huống nhận diện dụ dỗ trực tuyến/bắt nạt hội đồng, vai trò người quan sát tích cực và Sơ đồ 4 kênh hỗ trợ khẩn cấp (Tổng đài 111, Công an 113/cấp xã, Báo cáo nền tảng, Tư vấn tâm lí học đường).',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 15,
    lessonTitle: 'Bài 15: Bảo mật và an toàn hệ cơ sở dữ liệu',
    periods: '2 LT',
    ppctPeriods: '31, 32',
    level: 'B',
    atmGroups: ['ATM3'],
    nlsCodes: ['4.2.NC1a', '4.2.NC1c'],
    cyberSecurityRequirement:
      'Xác định được các quyền của chủ thể dữ liệu theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (quyền được biết, đồng ý, truy cập, chỉnh sửa, xoá, phản đối xử lí dữ liệu); phân loại được dữ liệu cá nhân cần bảo mật cao trong một cơ sở dữ liệu quản lí học sinh và đề xuất được biện pháp phân quyền, mã hoá, sao lưu phù hợp.',
    suggestedProductsAndActivities:
      'Bảng phân loại dữ liệu cá nhân trong CSDL Quản lí học sinh theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và phương án phân quyền, mã hóa, sao lưu.',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 24,
    lessonTitle: 'Bài 24: Thực hành sao lưu dữ liệu',
    periods: '2 TH',
    ppctPeriods: '53, 54',
    orientation: 'ICT',
    level: 'KK',
    atmGroups: ['ATM4'],
    nlsCodes: ['4.1.NC1a', '5.1.NC1b'],
    cyberSecurityRequirement:
      'Lập được phương án sao lưu theo nguyên tắc 3-2-1 (ba bản sao, hai loại phương tiện, một bản lưu ở nơi khác) cho dữ liệu học tập của bản thân; thực hiện được khôi phục dữ liệu trong tình huống giả định (xoá nhầm, máy nhiễm mã độc tống tiền).',
    suggestedProductsAndActivities:
      'Phương án sao lưu dữ liệu học tập cá nhân theo quy tắc 3-2-1 và biên bản thực hành khôi phục dữ liệu khi giả định máy bị xóa nhầm hoặc nhiễm ransomware.',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 27,
    lessonTitle: 'Bài 27: Công cụ vẽ và một số ứng dụng',
    periods: '1 LT + 1 TH',
    ppctPeriods: '59, 60',
    orientation: 'ICT',
    level: 'KK',
    atmGroups: ['ATM6'],
    nlsCodes: ['3.3.NC1a', '3.2.NC1a'],
    cyberSecurityRequirement:
      'Giải thích được ranh giới giữa sáng tạo và vi phạm khi chỉnh sửa hình ảnh của người khác (ảnh chế, ghép mặt bằng AI, nhại lại, châm biếm): khi nào có thể chấp nhận, khi nào xâm phạm quyền đối với hình ảnh, danh dự; nhận biết được một số dấu hiệu của ảnh đã bị chỉnh sửa, cắt ghép.',
    suggestedProductsAndActivities:
      'Phiếu thảo luận tình huống phân định ranh giới sáng tạo và xâm phạm quyền hình ảnh/danh dự (ảnh chế, Deepfake/ghép mặt bằng AI) kèm danh sách dấu hiệu nhận biết ảnh bị cắt ghép.',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 31,
    lessonTitle: 'Bài 31: Thực hành tạo phim hoạt hình',
    periods: '2 TH',
    ppctPeriods: '67, 68',
    orientation: 'ICT',
    level: 'KK',
    atmGroups: ['ATM6'],
    nlsCodes: ['3.1.NC1b', '3.3.NC1a'],
    cyberSecurityRequirement:
      'Tạo được một video/phim hoạt hình ngắn phục vụ cộng đồng về chủ đề an toàn mạng, sử dụng đúng tư liệu có giấy phép, ghi rõ nguồn và loại giấy phép của từng tư liệu, khai báo phần có sử dụng AI (nếu có).',
    suggestedProductsAndActivities:
      'Sản phẩm video/phim hoạt hình ngắn tuyên truyền về an toàn mạng, có phần Credit cuối phim ghi rõ nguồn, loại giấy phép tư liệu và khai báo minh bạch phần sử dụng AI.',
  },
  {
    grade: 'Lớp 11',
    lessonNumber: 30,
    lessonTitle: 'Bài 30: Thiết lập thư viện cho chương trình',
    periods: '2 LT',
    ppctPeriods: '65, 66',
    orientation: 'CS',
    level: 'KK',
    atmGroups: ['ATM4', 'ATM6'],
    nlsCodes: ['3.3.NC1a', '3.4.NC1a', '4.1.NC1b'],
    cyberSecurityRequirement:
      'Đánh giá được độ tin cậy của thư viện/mã nguồn bên thứ ba trước khi sử dụng (nguồn phát hành chính thức, tác giả, tình trạng cập nhật, giấy phép mã nguồn mở) và ghi nguồn, tuân thủ giấy phép khi tái sử dụng mã nguồn.',
    suggestedProductsAndActivities:
      'Phiếu kiểm định độ tin cậy thư viện bên thứ ba (nguồn chính thức, tác giả, lịch sử cập nhật, giấy phép开源) và chuẩn ghi chú bản quyền trong mã nguồn.',
  },

  // ==================== LỚP 12 ====================
  {
    grade: 'Lớp 12',
    lessonNumber: 1,
    lessonTitle: 'Bài 1: Làm quen với trí tuệ nhân tạo',
    periods: '2 LT',
    ppctPeriods: '1, 2',
    level: 'B',
    atmGroups: ['ATM7'],
    nlsCodes: ['6.1.CB2a'],
    cyberSecurityRequirement:
      'Phân tích được cách AI hoạt động trong một ứng dụng quen thuộc; xác định được ít nhất hai rủi ro pháp lí và đạo đức khi sử dụng AI tạo sinh không đúng cách (vi phạm bản quyền, gian lận học tập, tạo nội dung giả mạo bằng AI, phát tán thông tin sai); không nhập dữ liệu cá nhân nhạy cảm vào công cụ AI công cộng.',
    suggestedProductsAndActivities:
      'Phiếu học tập phân tích cơ chế hoạt động của 1 ứng dụng AI, bảng nhận diện rủi ro pháp lí/đạo đức của AI tạo sinh (bản quyền, gian lận học thuật, Deepfake, ảo giác AI) và quy tắc bảo vệ dữ liệu cá nhân nhạy cảm khi dùng AI.',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 2,
    lessonTitle: 'Bài 2: Trí tuệ nhân tạo trong khoa học và đời sống',
    periods: '2 LT',
    ppctPeriods: '3, 4',
    level: 'B',
    atmGroups: ['ATM7'],
    nlsCodes: ['6.2.NC1c', '6.3.CB1a'],
    cyberSecurityRequirement:
      'Đánh giá được tính chính xác, độ tin cậy của kết quả do ít nhất hai công cụ AI khác nhau tạo ra về cùng một chủ đề học tập, dựa trên kiểm chứng với nguồn độc lập, chỉ ra điểm khác biệt và lí giải nguyên nhân; xây dựng được bộ hướng dẫn sử dụng AI có trách nhiệm cho nhóm/lớp (minh bạch khi dùng AI, cách ghi chú trong bài làm, cách kiểm chứng, giới hạn đạo đức).',
    suggestedProductsAndActivities:
      'Bảng đối chiếu & kiểm chứng chéo kết quả của 2 công cụ AI với nguồn SGK độc lập; Bộ quy tắc "Hướng dẫn sử dụng AI có trách nhiệm" cho nhóm/lớp.',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 4,
    lessonTitle: 'Bài 4: Giao thức mạng',
    periods: '2 LT',
    ppctPeriods: '7, 8',
    level: 'KK',
    atmGroups: ['ATM4'],
    nlsCodes: ['4.1.NC1d', '5.2.NC1b'],
    cyberSecurityRequirement:
      'Nhận biết được dấu hiệu của kết nối an toàn (HTTPS, cảnh báo chứng chỉ của trình duyệt, tên miền chính xác) và rủi ro khi đăng nhập, giao dịch qua Wi-Fi công cộng; áp dụng được biện pháp phòng tránh phù hợp.',
    suggestedProductsAndActivities:
      'Phiếu nhận diện chứng chỉ bảo mật HTTPS, tên miền giả mạo (Typosquatting) và quy tắc an toàn khi sử dụng Wi-Fi công cộng.',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 5,
    lessonTitle: 'Bài 5: Thực hành chia sẻ tài nguyên trên mạng',
    periods: '2 TH',
    ppctPeriods: '9, 10',
    level: 'KK',
    atmGroups: ['ATM4'],
    nlsCodes: ['4.1.NC1c', '2.2.NC1a'],
    cyberSecurityRequirement:
      'Thiết lập được quyền truy cập phù hợp khi chia sẻ thư mục trong mạng cục bộ; tắt được chế độ chia sẻ, phát hiện mạng khi kết nối mạng công cộng.',
    suggestedProductsAndActivities:
      'Bảng kiểm thực hành phân quyền chia sẻ thư mục LAN (Read/Read-Write) và thao tác tắt Network Discovery/File Sharing khi chuyển sang mạng công cộng.',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 6,
    lessonTitle: 'Bài 6: Giao tiếp và ứng xử trong không gian mạng',
    periods: '2 LT',
    ppctPeriods: '11, 12',
    level: 'B',
    atmGroups: ['ATM2', 'ATM5'],
    nlsCodes: ['2.2.NC1a', '2.5.NC1a', '4.3.NC1a'],
    cyberSecurityRequirement:
      'Phân tích được ảnh hưởng của “hiệu ứng đám đông mạng” và vai trò của người quan sát tích cực; đánh giá được thói quen sử dụng thiết bị của bản thân, mối liên hệ giữa thói quen dùng màn hình với giấc ngủ, tâm trạng và xây dựng được kế hoạch cân bằng đời sống số trong một tháng (mục tiêu đo lường được, lịch theo dõi tuần, điều chỉnh sau hai tuần).',
    suggestedProductsAndActivities:
      'Phiếu phân tích tình huống "Hiệu ứng đám đông mạng" & vai trò người quan sát tích cực; Bản kế hoạch 1 tháng cân bằng đời sống số (mục tiêu đo lường được, lịch theo dõi tuần, đánh giá sau 2 tuần).',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 11,
    lessonTitle: 'Bài 11: Chèn tệp tin đa phương tiện và khung nội tuyến vào trang web',
    periods: '2 TH',
    ppctPeriods: '23, 24',
    level: 'KK',
    atmGroups: ['ATM6'],
    nlsCodes: ['2.2.NC1c', '3.3.NC1a', '3.4.NC1a'],
    cyberSecurityRequirement:
      'Chỉ sử dụng tư liệu đa phương tiện có giấy phép phù hợp hoặc thuộc phạm vi công cộng; ghi nguồn và loại giấy phép ngay trên trang web; giải thích được rủi ro bản quyền khi nhúng nội dung của người khác.',
    suggestedProductsAndActivities:
      'Trang web HTML nhúng đa phương tiện có thẻ chú thích rõ nguồn tác giả, loại giấy phép (CC/Public Domain) và giải thích rủi ro bản quyền/bảo mật khi nhúng iframe bên ngoài.',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 12,
    lessonTitle: 'Bài 12: Tạo biểu mẫu',
    periods: '2 TH',
    ppctPeriods: '25, 26',
    level: 'KK',
    atmGroups: ['ATM3'],
    nlsCodes: ['4.2.NC1c', '4.2.NC1b'],
    cyberSecurityRequirement:
      'Thiết kế được biểu mẫu chỉ thu thập dữ liệu cá nhân tối thiểu cần thiết, có thông báo rõ mục đích sử dụng và lựa chọn đồng ý của người dùng; giải thích được vì sao cần như vậy theo quy định về bảo vệ dữ liệu cá nhân.',
    suggestedProductsAndActivities:
      'Mã nguồn HTML Form tuân thủ nguyên tắc tối thiểu hóa dữ liệu cá nhân, có thông báo mục đích thu thập và hộp kiểm (checkbox) xác nhận đồng ý của chủ thể dữ liệu.',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 18,
    lessonTitle: 'Bài 18: Thực hành tổng hợp thiết kế trang web',
    periods: '3 TH',
    ppctPeriods: '39, 40, 41',
    level: 'KK',
    atmGroups: ['ATM8', 'ATM6'],
    nlsCodes: ['2.3.NC1b', '3.3.NC1a', '3.4.NC1a'],
    cyberSecurityRequirement:
      'Xây dựng được trang web thông tin về an toàn mạng phục vụ cộng đồng trường/lớp, kèm kế hoạch truyền thông gồm bốn thành phần: đối tượng mục tiêu, thông điệp chính, kênh truyền thông, cách đo lường tác động; ghi nguồn đầy đủ cho nội dung sử dụng.',
    suggestedProductsAndActivities:
      'Sản phẩm Website tuyên truyền An toàn mạng cho cộng đồng trường/lớp (HTML + CSS), đi kèm Kế hoạch truyền thông 4 thành phần và mục ghi nguồn bản quyền đầy đủ.',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 19,
    lessonTitle: 'Bài 19: Dịch vụ sửa chữa và bảo trì máy tính',
    periods: '1 LT + 1 TH',
    ppctPeriods: '42, 43',
    level: 'KK',
    atmGroups: ['ATM3', 'ATM5'],
    nlsCodes: ['1.1.NC1a', '1.1.NC1b', '2.2.NC1a', '4.2.NC1a', '4.4.NC1a', '5.2.NC1a', '5.2.NC1b'],
    cyberSecurityRequirement:
      'Thực hiện được quy trình chuẩn bị trước khi mang thiết bị đi sửa chữa hoặc thanh lí (sao lưu, đăng xuất tài khoản, xoá dữ liệu an toàn); trình bày được các cách hạn chế tác động môi trường của thiết bị số (kéo dài tuổi thọ, sửa chữa, xử lí pin và rác thải điện tử đúng nơi quy định).',
    suggestedProductsAndActivities:
      'Checklist quy trình bảo mật dữ liệu trước khi mang thiết bị đi sửa chữa/thanh lí và cẩm nang xử lí rác thải điện tử (e-waste) bảo vệ môi trường.',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 22,
    lessonTitle: 'Bài 22: Thực hành kết nối các thiết bị số',
    periods: '2 TH',
    ppctPeriods: '51, 52',
    orientation: 'ICT',
    level: 'KK',
    atmGroups: ['ATM4'],
    nlsCodes: ['4.1.NC1a', '5.1.NC1b'],
    cyberSecurityRequirement:
      'Thiết lập được kết nối an toàn cho thiết bị số trong gia đình: đổi mật khẩu mặc định của thiết bị, đặt mật khẩu mạnh cho Wi-Fi, cập nhật phần mềm thiết bị, tắt các kết nối không sử dụng.',
    suggestedProductsAndActivities:
      'Phiếu thực hành thiết lập an toàn cho hệ sinh thái thiết bị số gia đình (đổi mật khẩu mặc định, cấu hình Wi-Fi mạnh, cập nhật Firmware, tắt kết nối thừa).',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 24,
    lessonTitle: 'Bài 24: Sơ bộ về thiết kế mạng',
    periods: '2 LT',
    ppctPeriods: '55, 56',
    orientation: 'CS',
    level: 'KK',
    atmGroups: ['ATM4'],
    nlsCodes: ['4.1.NC1c', '5.2.NC1b'],
    cyberSecurityRequirement:
      'Đưa được giải pháp bảo mật vào thiết kế mạng: mã hoá Wi-Fi (WPA2/WPA3), mạng khách tách biệt, đổi mật khẩu quản trị mặc định của thiết bị mạng, phân vùng thiết bị IoT.',
    suggestedProductsAndActivities:
      'Sơ đồ thiết kế mạng LAN trường học/tổ chức tích hợp 4 lớp bảo mật: WPA2/WPA3, Guest Wi-Fi tách biệt, đổi mật khẩu Admin Router và phân vùng VLAN cho IoT.',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 25,
    lessonTitle: 'Bài 25: Làm quen với Học máy',
    periods: '2 LT',
    ppctPeriods: '57, 58',
    orientation: 'CS',
    level: 'KK',
    atmGroups: ['ATM7'],
    nlsCodes: ['6.1.NC1a', '6.3.NC1b'],
    cyberSecurityRequirement:
      'Giải thích được vì sao dữ liệu huấn luyện thiếu đa dạng có thể làm hệ thống học máy cho kết quả thiên lệch; đưa ra được nhận xét về độ tin cậy của kết quả một hệ thống AI qua ví dụ cụ thể.',
    suggestedProductsAndActivities:
      'Phiếu phân tích tình huống thiên lệch dữ liệu (Data Bias) trong mô hình Học máy và đánh giá độ tin cậy của hệ thống AI.',
  },
  {
    grade: 'Lớp 12',
    lessonNumber: 26,
    lessonTitle: 'Bài 26: Làm quen với Khoa học dữ liệu',
    periods: '2 LT',
    ppctPeriods: '59, 60',
    orientation: 'CS',
    level: 'KK',
    atmGroups: ['ATM3'],
    nlsCodes: ['4.2.NC1c', '2.6.NC1c'],
    cyberSecurityRequirement:
      'Giải thích được mô hình kinh doanh dữ liệu của các nền tảng số (dữ liệu người dùng được thu thập, phân tích và sử dụng để cá nhân hoá nội dung, quảng cáo như thế nào); chỉ ra được ít nhất hai rủi ro về quyền riêng tư vẫn tồn tại ngay cả khi người dùng đã đồng ý với điều khoản dịch vụ và điều chỉnh được cài đặt quyền riêng tư của tài khoản cá nhân cho phù hợp.',
    suggestedProductsAndActivities:
      'Sơ đồ giải thích mô hình kinh doanh dữ liệu của nền tảng số, phân tích 2 rủi ro quyền riêng tư tiềm ẩn trong Điều khoản dịch vụ (ToS) và hướng dẫn tối ưu cài đặt quyền riêng tư.',
  },
];

export function findAppendix6CyberSecurityForLesson(
  grade: string,
  lessonTitle: string
): Appendix6LessonSecurityMapping {
  const cleanGrade = (grade.includes('10')
    ? 'Lớp 10'
    : grade.includes('11')
    ? 'Lớp 11'
    : 'Lớp 12') as 'Lớp 10' | 'Lớp 11' | 'Lớp 12';

  const normalizedInput = (lessonTitle || '').toLowerCase().trim();
  const lessonNumMatch = normalizedInput.match(/bài\s*(\d+)/i);
  const lessonNum = lessonNumMatch ? parseInt(lessonNumMatch[1], 10) : null;

  const candidates = APPENDIX_6_CYBER_SECURITY_MAPPINGS.filter((m) => m.grade === cleanGrade);

  // 1. Exact title keyword match
  for (const item of candidates) {
    const cleanItemTitle = item.lessonTitle.toLowerCase();
    const titleWithoutPrefix = cleanItemTitle.replace(/^bài\s*\d+\s*[:.]\s*/i, '').trim();
    if (titleWithoutPrefix && normalizedInput.includes(titleWithoutPrefix)) {
      return item;
    }
  }

  // 2. Match by lesson number
  if (lessonNum !== null) {
    const byNum = candidates.filter((m) => m.lessonNumber === lessonNum);
    if (byNum.length === 1) return byNum[0];
    if (byNum.length > 1) {
      // Disambiguate ICT vs CS by keywords
      const matched = byNum.find((m) => {
        const kw = m.lessonTitle.toLowerCase().replace(/^bài\s*\d+\s*[:.]\s*/i, '').slice(0, 18);
        return normalizedInput.includes(kw);
      });
      return matched || byNum[0];
    }
  }

  // 3. Fallback default mapping for lessons in that grade
  if (cleanGrade === 'Lớp 10') {
    return {
      grade: 'Lớp 10',
      lessonNumber: lessonNum || 9,
      lessonTitle: lessonTitle || 'Bài học Tin học 10',
      periods: '2 tiết',
      ppctPeriods: 'Theo PPCT Phụ lục 6',
      level: 'KK',
      atmGroups: ['ATM4'],
      nlsCodes: ['3.4.NC1a', '4.1.NC1a', '4.1.NC1b'],
      cyberSecurityRequirement:
        'Vận dụng kiến thức bài học gắn với quy tắc an toàn thông tin, bảo vệ thiết bị, dữ liệu cá nhân và kiểm chứng độ tin cậy khi thao tác trong môi trường số theo Phụ lục 6.',
      suggestedProductsAndActivities:
        'Phiếu học tập thực hành theo quy trình Nhận biết – Suy xét – Hành động và sản phẩm học tập kiểm chứng an toàn số.',
    };
  }

  if (cleanGrade === 'Lớp 11') {
    return {
      grade: 'Lớp 11',
      lessonNumber: lessonNum || 8,
      lessonTitle: lessonTitle || 'Bài học Tin học 11',
      periods: '2 tiết',
      ppctPeriods: 'Theo PPCT Phụ lục 6',
      level: 'KK',
      atmGroups: ['ATM3', 'ATM4'],
      nlsCodes: ['4.1.NC1a', '4.2.NC1a', '5.2.NC1a'],
      cyberSecurityRequirement:
        'Thực hiện đúng nguyên tắc bảo mật hệ thống, phân quyền truy cập, sao lưu an toàn và bảo vệ dữ liệu cá nhân khi khai thác phần mềm, cơ sở dữ liệu và tài nguyên trực tuyến theo Phụ lục 6.',
      suggestedProductsAndActivities:
        'Phiếu học tập rà soát an toàn dữ liệu và sản phẩm thực hành tuân thủ bảo mật thông tin.',
    };
  }

  return {
    grade: 'Lớp 12',
    lessonNumber: lessonNum || 1,
    lessonTitle: lessonTitle || 'Bài học Tin học 12',
    periods: '2 tiết',
    ppctPeriods: 'Theo PPCT Phụ lục 6',
    level: 'KK',
    atmGroups: ['ATM4', 'ATM7'],
    nlsCodes: ['3.4.NC1a', '5.2.NC1a', '6.1.CB2a'],
    cyberSecurityRequirement:
      'Khai thác công nghệ số, mạng máy tính, thiết kế web và công cụ AI một cách an toàn, minh bạch, tôn trọng bản quyền, kiểm chứng thông tin với nguồn độc lập và không nhập dữ liệu cá nhân nhạy cảm theo Phụ lục 6.',
    suggestedProductsAndActivities:
      'Phiếu học tập phân tích Nhận biết – Suy xét – Hành động và sản phẩm thực hành đảm bảo an toàn mạng & đạo đức số.',
  };
}
