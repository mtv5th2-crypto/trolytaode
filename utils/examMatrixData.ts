/**
 * MODULE QUẢN LÝ VÀ TỰ ĐỘNG TẠO MA TRẬN & BẢNG ĐẶC TẢ ĐỀ KIỂM TRA MÔN TIN HỌC THPT
 * Chuẩn Chương trình Giáo dục Phổ thông 2018 - Bộ Giáo dục và Đào tạo
 * Áp dụng theo mẫu chuẩn MA TRẬN & BẢNG ĐẶC TẢ KIỂM TRA ĐỊNH KỲ / GIỮA KỲ / CUỐI KỲ
 */

import { Test, MultipleChoiceQuestion, TrueFalseQuestion, EssayQuestion } from '../types';
import { findTextbookReferenceForQuestion } from '../data/textbookData';

export interface LearningOutcomeLevel {
  knowledge: string[];      // Nhận biết
  comprehension: string[];  // Thông hiểu
  application: string[];    // Vận dụng
}

export interface UnitCurriculumSpec {
  topicNumber: number;
  topicName: string;
  unitNumber: number;
  unitName: string;
  grade: string;
  mcCompetency?: 'Nla' | 'Nlb' | 'Nlc' | 'Nld' | 'Nle';
  tfCompetency?: 'Nla' | 'Nlb' | 'Nlc' | 'Nld' | 'Nle';
  esCompetency?: 'Nla' | 'Nlb' | 'Nlc' | 'Nld' | 'Nle';
  outcomes: LearningOutcomeLevel;
}

export interface MatrixRowItem {
  tt: number;
  topicName: string;
  unitName: string;
  mcCompetency?: 'Nla' | 'Nlb' | 'Nlc' | 'Nld' | 'Nle';
  tfCompetency?: 'Nla' | 'Nlb' | 'Nlc' | 'Nld' | 'Nle';
  esCompetency?: 'Nla' | 'Nlb' | 'Nlc' | 'Nld' | 'Nle';
  outcomes: LearningOutcomeLevel;
  
  // TNKQ Nhiều lựa chọn (MC)
  mc: {
    knowledge: number;
    comprehension: number;
    application: number;
    qIndicesKnowledge: number[];
    qIndicesComprehension: number[];
    qIndicesApplication: number[];
  };
  
  // TNKQ Đúng - Sai (TF)
  tf: {
    knowledge: number;
    comprehension: number;
    application: number;
    labelsKnowledge: string[];
    labelsComprehension: string[];
    labelsApplication: string[];
  };

  // TNKQ Trả lời ngắn (Short Answer - nếu có)
  shortAnswer: {
    knowledge: number;
    comprehension: number;
    application: number;
    qIndicesKnowledge: number[];
    qIndicesComprehension: number[];
    qIndicesApplication: number[];
  };

  // Tự luận (Essay)
  essay: {
    knowledge: number;
    comprehension: number;
    application: number;
    qIndicesKnowledge: number[];
    qIndicesComprehension: number[];
    qIndicesApplication: number[];
  };

  // Tổng số câu theo từng mức độ
  totalByLevel: {
    knowledge: number;
    comprehension: number;
    application: number;
  };

  // Tổng điểm và tỉ lệ % của đơn vị kiến thức này
  totalPoints: number;
  percentage: number;
}

export interface ExamMatrixData {
  schoolName: string;
  departmentName: string;
  examTitle: string;
  subjectGrade: string;
  schoolYear: string;
  locationAndDate: string;
  examinerTitle: string;
  examinerName?: string;
  leadTitle: string;
  leadName?: string;
  
  rows: MatrixRowItem[];
  
  // Tổng kết các cột
  totals: {
    mc: { knowledge: number; comprehension: number; application: number; total: number; points: number };
    tf: { knowledge: number; comprehension: number; application: number; total: number; points: number };
    shortAnswer: { knowledge: number; comprehension: number; application: number; total: number; points: number };
    essay: { knowledge: number; comprehension: number; application: number; total: number; points: number };
    grandTotalByLevel: { knowledge: number; comprehension: number; application: number; total: number };
    totalPointsByLevel: { knowledge: number; comprehension: number; application: number; total: number };
    percentageByLevel: { knowledge: number; comprehension: number; application: number; total: number };
  };
}

/**
 * KHO DỮ LIỆU YÊU CẦU CẦN ĐẠT CHUẨN GDPT 2018 MÔN TIN HỌC (LỚP 10, 11, 12)
 */
export const CURRICULUM_SPECS_DATABASE: UnitCurriculumSpec[] = [
  // --- TIN HỌC 11 ---
  {
    topicNumber: 1,
    topicName: 'MÁY TÍNH VÀ XÃ HỘI TRI THỨC',
    unitNumber: 1,
    unitName: '1. Khái niệm cơ bản về hệ điều hành và phần mềm ứng dụng',
    grade: 'Lớp 11',
    mcCompetency: 'Nla',
    tfCompetency: 'Nld',
    outcomes: {
      knowledge: [
        'Trình bày được sơ lược lịch sử phát triển của hai hệ điều hành thông dụng cho PC, một hệ điều hành là phần mềm thương mại và hệ điều hành còn lại là phần mềm nguồn mở.',
        'Trình bày được vài nét chính về một hệ điều hành thông dụng cho thiết bị di động.',
      ],
      comprehension: [
        'Trình bày được một cách khái quát mối quan hệ giữa phần cứng, hệ điều hành và phần mềm ứng dụng.',
        'Trình bày được vai trò riêng của mỗi thành phần trên đây (phần cứng, hệ điều hành và phần mềm ứng dụng) trong hoạt động chung của cả hệ thống.',
      ],
      application: [
        'Sử dụng được một số chức năng cơ bản của một trong hai hệ điều hành : hệ điều hành là “phần mềm nguồn đóng” (phần mềm thương mại) và hệ điều hành là phần mềm nguồn mở.',
        'Sử dụng được một số tiện ích cơ bản của hệ điều hành dành cho thiết bị di động.',
      ],
    },
  },
  {
    topicNumber: 1,
    topicName: 'MÁY TÍNH VÀ XÃ HỘI TRI THỨC',
    unitNumber: 2,
    unitName: '2. Phần mềm nguồn mở, phần mềm chạy trên Internet',
    grade: 'Lớp 11',
    mcCompetency: 'Nla',
    esCompetency: 'Nld',
    outcomes: {
      knowledge: [
        'Nêu được vai trò của phần mềm nguồn mở và phần mềm thương mại đối với sự phát triển của ICT.',
        'Nêu được tên một số phần mềm soạn thảo văn bản, phần mềm bảng tính và phần mềm trình chiếu nguồn mở, chẳng hạn Writer, Calc và Impress trong bộ OpenOffice.',
      ],
      comprehension: [
        'Trình bày được một số khái niệm có liên quan tới phần mềm nguồn mở: bản quyền phần mềm, giấy phép công cộng, phần mềm miễn phí.',
        'So sánh được phần mềm nguồn mở với phần mềm thương mại (nguồn đóng).',
      ],
      application: [
        'Sử dụng được một số tiện ích có sẵn của hệ điều hành để nâng cao hiệu suất sử dụng máy tính.',
        'Sử dụng được một vài chức năng cơ bản của một phần mềm soạn thảo văn bản, một phần mềm bảng tính và một phần mềm trình chiếu chạy trên Internet. Ví dụ các phần mềm trong gói Google Docs.',
        'Kích hoạt được một vài chức năng cơ bản của một phần mềm soạn thảo văn bản, một phần mềm bảng tính và một phần mềm trình chiếu chạy trên Internet. Ví dụ các phần mềm trong gói Google Docs.',
      ],
    },
  },
  {
    topicNumber: 1,
    topicName: 'MÁY TÍNH VÀ XÃ HỘI TRI THỨC',
    unitNumber: 3,
    unitName: '3. Những bộ phận chính bên trong máy tính.',
    grade: 'Lớp 11',
    mcCompetency: 'Nld',
    esCompetency: 'Nla',
    outcomes: {
      knowledge: [
        'Biết được thiết bị số cá nhân thông dụng thường có những gì.',
        'Biết được một số tính năng cơ bản tiêu biểu của thiết bị số cá nhân thông dụng.',
      ],
      comprehension: [
        'Hiểu được một số tính năng của thiết bị số cá nhân.',
      ],
      application: [
        'Khởi động được một số thiết bị số thông dụng.',
        'Sử dụng được các tệp dữ liệu, các chức năng và phần mềm ứng dụng cơ bản cài sẵn trên các thiết bị đó.',
      ],
    },
  },
  {
    topicNumber: 1,
    topicName: 'MÁY TÍNH VÀ XÃ HỘI TRI THỨC',
    unitNumber: 4,
    unitName: '4. Chức năng và hoạt động của những thiết bị ngoại vi và thiết bị số thông dụng.',
    grade: 'Lớp 11',
    mcCompetency: 'Nla',
    outcomes: {
      knowledge: [
        'Biết được cách kết nối các bộ phận thân máy, bàn phím, chuột, màn hình của máy tính với nhau.',
      ],
      comprehension: [
        'Đọc hiểu được một số điểm chính trong tài liệu hướng dẫn về thiết bị số thông dụng.',
        'Đọc hiểu được một số thông số cơ bản như kích thước màn hình, CPU, RAM, dung lượng lưu trữ, độ phân giải camera,... của các thiết bị số thông dụng. Ví dụ: PC, máy tính bảng, điện thoại thông minh, tivi có khả năng kết nối Internet,...',
        'Giải thích được một số thông số cơ bản như kích thước màn hình, CPU, RAM, dung lượng lưu trữ, độ phân giải camera,... của các thiết bị số thông dụng. Ví dụ: PC, máy tính bảng, điện thoại thông minh, tivi có khả năng kết nối Internet,...',
      ],
      application: [
        'Thực hiện được một số những chỉ dẫn trong tài liệu hướng dẫn về thiết bị số thông dụng.',
        'Biết được cách kết nối PC với các thiết bị số thông dụng như máy in, điện thoại thông minh, máy ảnh số,...',
      ],
    },
  },
  {
    topicNumber: 2,
    topicName: 'TỔ CHỨC LƯU TRỮ, TÌM KIẾM VÀ TRAO ĐỔI THÔNG TIN',
    unitNumber: 1,
    unitName: '1. Tìm kiếm và trao đổi thông tin trên mạng',
    grade: 'Lớp 11',
    tfCompetency: 'Nld',
    outcomes: {
      knowledge: [
        'Nhận ra được các nhãn, thẻ để phân loại, đánh dấu trong email của một dịch vụ email cụ thể.',
        'Biết cách phân loại và đánh dấu các email.',
        'Kể tên được một số công cụ trực tuyến để lưu trữ và chia sẻ tệp tin.',
      ],
      comprehension: [
        'Giải thích được lợi ích và các mặt trái tiềm ẩn của lưu trữ trực tuyến.',
      ],
      application: [
        'Sử dụng được một số công cụ trực tuyến như Google Drive hay Dropbox,... để lưu trữ và chia sẻ tệp tin.',
        'Sử dụng được máy tìm kiếm, chẳng hạn máy tìm kiếm của Google, Yahoo, Bing,... trên PC và thiết bị số thông minh để tìm kiếm thông tin bằng cách gõ từ khoá hoặc bằng tiếng nói.',
        'Xác lập được các lựa chọn theo tiêu chí tìm kiếm để nâng cao hiệu quả tìm kiếm thông tin.',
      ],
    },
  },
  {
    topicNumber: 3,
    topicName: 'GIỚI THIỆU CÁC HỆ CƠ SỞ DỮ LIỆU',
    unitNumber: 1,
    unitName: '1. Cơ sở dữ liệu và Hệ quản trị cơ sở dữ liệu',
    grade: 'Lớp 11',
    outcomes: {
      knowledge: [
        'Nêu được khái niệm cơ sở dữ liệu (CSDL) và hệ quản trị cơ sở dữ liệu (DBMS).',
        'Biết được vai trò của CSDL trong quản lý thông tin hoạt động thực tế.',
      ],
      comprehension: [
        'Phân biệt được CSDL và tệp văn bản/bảng tính thông thường.',
        'Trình bày được các chức năng cốt lõi của một hệ quản trị CSDL quan hệ.',
      ],
      application: [
        'Nhận biết và chỉ ra được các bảng, trường, bản ghi trong một cơ sở dữ liệu cụ thể.',
      ],
    },
  },
  {
    topicNumber: 3,
    topicName: 'GIỚI THIỆU CÁC HỆ CƠ SỞ DỮ LIỆU',
    unitNumber: 2,
    unitName: '2. Cơ sở dữ liệu quan hệ và Ngôn ngữ SQL',
    grade: 'Lớp 11',
    outcomes: {
      knowledge: [
        'Nêu được khái niệm bảng, khóa chính (Primary Key), khóa ngoài (Foreign Key).',
        'Biết được vai trò của ngôn ngữ SQL trong truy vấn dữ liệu.',
      ],
      comprehension: [
        'Giải thích được tính toàn vẹn dữ liệu và liên kết giữa các bảng.',
        'Hiểu được cú pháp câu lệnh truy vấn SELECT ... FROM ... WHERE.',
      ],
      application: [
        'Xác định được trường khóa chính và thiết lập mối quan hệ giữa các bảng.',
        'Viết và thực thi được câu truy vấn SQL đơn giản để trích xuất dữ liệu.',
      ],
    },
  },

  // --- TIN HỌC 10 ---
  {
    topicNumber: 1,
    topicName: 'MÁY TÍNH VÀ XÃ HỘI TRI THỨC',
    unitNumber: 1,
    unitName: '1. Thông tin và xử lí thông tin',
    grade: 'Lớp 10',
    outcomes: {
      knowledge: [
        'Phân biệt được dữ liệu, thông tin và vật mang tin.',
        'Biết được quá trình xử lý thông tin gồm 4 bước: Thu nhận, Lưu trữ, Xử lý và Truyền đạt.',
        'Nêu được các đơn vị đo lượng thông tin cơ bản: bit, Byte, KB, MB, GB, TB.',
      ],
      comprehension: [
        'Giải thích được mối quan hệ mật thiết giữa dữ liệu và thông tin trong cuộc sống.',
        'Chuyển đổi được giữa các đơn vị đo dung lượng thông tin.',
      ],
      application: [
        'Tính toán được dung lượng lưu trữ của các tệp tin hình ảnh, âm thanh, văn bản.',
      ],
    },
  },
  {
    topicNumber: 1,
    topicName: 'MÁY TÍNH VÀ XÃ HỘI TRI THỨC',
    unitNumber: 2,
    unitName: '2. Biểu diễn dữ liệu trong máy tính',
    grade: 'Lớp 10',
    outcomes: {
      knowledge: [
        'Biết được máy tính chỉ xử lý dữ liệu ở dạng nhị phân (0 và 1).',
        'Nêu được vai trò của bảng mã ASCII và Unicode trong biểu diễn văn bản tiếng Việt.',
      ],
      comprehension: [
        'Hiểu được cách biểu diễn số nguyên, số thực, dữ liệu logic, âm thanh và hình ảnh số.',
      ],
      application: [
        'Chuyển đổi được số nguyên giữa hệ thập phân và hệ nhị phân.',
      ],
    },
  },
  {
    topicNumber: 2,
    topicName: 'MẠNG MÁY TÍNH VÀ INTERNET',
    unitNumber: 1,
    unitName: '1. Mạng máy tính và An toàn không gian mạng',
    grade: 'Lớp 10',
    outcomes: {
      knowledge: [
        'Nêu được khái niệm mạng máy tính, mạng LAN, Internet.',
        'Biết các nguy cơ mất an toàn thông tin khi tham gia Internet (virus, mã độc, lừa đảo).',
      ],
      comprehension: [
        'Giải thích được lợi ích của mạng máy tính trong chia sẻ tài nguyên phần cứng, phần mềm và dữ liệu.',
        'Hiểu các biện pháp phòng vệ: đặt mật khẩu mạnh, cập nhật phần mềm, sao lưu dữ liệu.',
      ],
      application: [
        'Thực hiện được việc chia sẻ thư mục, chia sẻ máy in trong mạng cục bộ an toàn.',
        'Áp dụng quy tắc an toàn khi duyệt web và nhận thư điện tử.',
      ],
    },
  },
  {
    topicNumber: 3,
    topicName: 'GIẢI QUYẾT VẤN ĐỀ VỚI SỰ TRỢ GIÚP CỦA MÁY TÍNH (LẬP TRÌNH PYTHON)',
    unitNumber: 1,
    unitName: '1. Ngôn ngữ lập trình bậc cao và Cú pháp cơ bản',
    grade: 'Lớp 10',
    outcomes: {
      knowledge: [
        'Biết các thành phần cơ bản của ngôn ngữ Python: từ khóa, tên, biến, hằng, kiểu dữ liệu.',
        'Nêu được cú pháp các lệnh vào ra chuẩn: print(), input().',
      ],
      comprehension: [
        'Hiểu cơ chế gán giá trị cho biến và các phép toán số học, so sánh, logic.',
      ],
      application: [
        'Viết được chương trình Python hoàn chỉnh thực hiện các tính toán số học đơn giản.',
      ],
    },
  },
  {
    topicNumber: 3,
    topicName: 'GIẢI QUYẾT VẤN ĐỀ VỚI SỰ TRỢ GIÚP CỦA MÁY TÍNH (LẬP TRÌNH PYTHON)',
    unitNumber: 2,
    unitName: '2. Các cấu trúc điều khiển trong Python (Rẽ nhánh, Lặp, Hàm)',
    grade: 'Lớp 10',
    outcomes: {
      knowledge: [
        'Nhận biết được cú pháp lệnh rẽ nhánh if...else, lệnh lặp for, while, và hàm def.',
      ],
      comprehension: [
        'Mô tả được luồng thực thi của chương trình khi có cấu trúc rẽ nhánh và vòng lặp.',
        'Hiểu phạm vi của biến cục bộ và biến toàn cục trong hàm.',
      ],
      application: [
        'Vận dụng viết chương trình giải quyết các bài toán duyệt số, tính tổng, kiểm tra tính chất số.',
        'Tổ chức chương trình thành các hàm chức năng rõ ràng.',
      ],
    },
  },

  // --- TIN HỌC 12 (Chuẩn theo mẫu TIN12_MATRAN_KTGK1.pdf) ---
  {
    topicNumber: 1,
    topicName: 'MÁY TÍNH VÀ XÃ HỘI TRI THỨC',
    unitNumber: 1,
    unitName: '1. Giới thiệu Trí tuệ nhân tạo',
    grade: 'Lớp 12',
    mcCompetency: 'Nla',
    tfCompetency: 'Nlc',
    outcomes: {
      knowledge: [
        'Giải thích được sơ lược về khái niệm Trí tuệ nhân tạo (AI – Artificial Intelligence).',
        'Nêu được ví dụ minh hoạ cho một số ứng dụng điển hình của AI như điều khiển tự động, chẩn đoán bệnh, nhận dạng chữ viết tay, nhận dạng tiếng nói và khuôn mặt, trợ lí ảo,...',
        'Chỉ ra được một số lĩnh vực của khoa học công nghệ và đời sống đã và đang phát triển mạnh mẽ dựa trên những thành tựu to lớn của AI.',
        'Nêu được ví dụ để thấy một hệ thống AI có tri thức, có khả năng suy luận và khả năng học,...',
        'Nêu được một cảnh báo về sự phát triển của AI trong tương lai.',
      ],
      comprehension: [
        'Phân biệt được AI hẹp (Narrow AI) và AI tổng quát (AGI).',
        'Giải thích được tác động tích cực và các thách thức về đạo đức, bảo mật của AI.',
      ],
      application: [
        'Sử dụng các giải pháp công nghệ thông tin có ứng dụng trí tuệ nhân tạo một cách an toàn.',
      ],
    },
  },
  {
    topicNumber: 2,
    topicName: 'MẠNG MÁY TÍNH VÀ INTERNET',
    unitNumber: 1,
    unitName: '1. Thiết bị và giao thức mạng',
    grade: 'Lớp 12',
    mcCompetency: 'Nla',
    tfCompetency: 'Nlc',
    outcomes: {
      knowledge: [
        'Nêu được chức năng chính của một số thiết bị mạng thông dụng. Ví dụ: Access Point, Switch, Modem.',
        'Mô tả sơ lược được vai trò và chức năng của giao thức mạng nói chung và giao thức TCP/IP nói riêng.',
      ],
      comprehension: [
        'Hiểu được chức năng chính của một số thiết bị mạng thông dụng.',
      ],
      application: [
        'Kết nối được các thiết bị đó với PC.',
      ],
    },
  },
  {
    topicNumber: 2,
    topicName: 'MẠNG MÁY TÍNH VÀ INTERNET',
    unitNumber: 2,
    unitName: '2. Các chức năng mạng của hệ điều hành',
    grade: 'Lớp 12',
    mcCompetency: 'Nla',
    tfCompetency: 'Nlc',
    outcomes: {
      knowledge: [
        'Biết được các chức năng mạng của hệ điều hành.',
      ],
      comprehension: [
        'Hiểu được các chức năng mạng của hệ điều hành.',
      ],
      application: [
        'Sử dụng được các chức năng mạng của hệ điều hành để chia sẻ tài nguyên.',
      ],
    },
  },
  {
    topicNumber: 3,
    topicName: 'ĐẠO ĐỨC, PHÁP LUẬT VÀ VĂN HÓA TRONG MÔI TRƯỜNG SỐ',
    unitNumber: 1,
    unitName: '1. Gìn giữ tính nhân văn trong thế giới ảo',
    grade: 'Lớp 12',
    mcCompetency: 'Nlc',
    tfCompetency: 'Nlc',
    outcomes: {
      knowledge: [
        'Biết được các quy tắc ứng xử văn minh, nhân văn trong môi trường số.',
      ],
      comprehension: [
        'Hiểu được ý nghĩa của việc giữ gìn tính nhân văn khi giao tiếp trên không gian mạng.',
      ],
      application: [
        'Phân tích được ưu và nhược điểm về giao tiếp trong thế giới ảo qua các ví dụ cụ thể.',
        'Phân tích được tính nhân văn trong ứng xử ở một số tình huống tham gia thế giới ảo.',
      ],
    },
  },
  {
    topicNumber: 4,
    topicName: 'GIẢI QUYẾT VẤN ĐỀ VỚI SỰ TRỢ GIÚP CỦA MÁY TÍNH',
    unitNumber: 1,
    unitName: '1. Cấu trúc trang web dưới dạng HTML',
    grade: 'Lớp 12',
    mcCompetency: 'Nlc',
    tfCompetency: 'Nlc',
    outcomes: {
      knowledge: [
        'Biết được cấu trúc của một trang web dưới dạng HTML.',
      ],
      comprehension: [
        'Hiểu và giải thích được cấu trúc của một trang web dưới dạng HTML.',
      ],
      application: [
        'Sử dụng được các thẻ HTML để trình bày trang web: Định dạng văn bản, phông chữ, tạo liên kết, danh sách.',
        'Đưa các tệp dữ liệu đa phương tiện vào trang web (Ví dụ: ảnh, âm thanh, video).',
      ],
    },
  },
  {
    topicNumber: 4,
    topicName: 'GIẢI QUYẾT VẤN ĐỀ VỚI SỰ TRỢ GIÚP CỦA MÁY TÍNH',
    unitNumber: 2,
    unitName: '2. Định dạng văn bản và bố cục trang web với CSS',
    grade: 'Lớp 12',
    mcCompetency: 'Nlc',
    tfCompetency: 'Nlc',
    outcomes: {
      knowledge: [
        'Biết được vai trò của CSS trong việc định dạng trang web tách biệt với nội dung HTML.',
      ],
      comprehension: [
        'Giải thích được mô hình hộp (Box model: content, padding, border, margin) và bộ chọn CSS.',
      ],
      application: [
        'Viết được trang web đơn giản bằng HTML kết hợp CSS.',
      ],
    },
  },
];

/**
 * Suy đoán mức độ nhận thức (Biết, Hiểu, Vận dụng) của câu hỏi
 */
export function detectQuestionLevel(text: string): 'knowledge' | 'comprehension' | 'application' {
  const lower = (text || '').toLowerCase();

  // Dấu hiệu Vận dụng
  if (
    lower.includes('để thực hiện') ||
    lower.includes('hãy cho biết kết quả') ||
    lower.includes('đoạn mã sau') ||
    lower.includes('viết câu lệnh') ||
    lower.includes('thao tác nào') ||
    lower.includes('tính dung lượng') ||
    lower.includes('kết nối') ||
    lower.includes('xử lý tình huống') ||
    lower.includes('khi thực hiện') ||
    lower.includes('chạy chương trình')
  ) {
    return 'application';
  }

  // Dấu hiệu Thông hiểu
  if (
    lower.includes('tại sao') ||
    lower.includes('vì sao') ||
    lower.includes('mối quan hệ') ||
    lower.includes('phát biểu nào sau đây đúng') ||
    lower.includes('nhận định nào đúng') ||
    lower.includes('ý nghĩa') ||
    lower.includes('vai trò') ||
    lower.includes('đặc điểm') ||
    lower.includes('so sánh') ||
    lower.includes('phân biệt') ||
    lower.includes('giải thích') ||
    lower.includes('nguyên nhân') ||
    lower.includes('mục đích')
  ) {
    return 'comprehension';
  }

  // Mặc định: Nhận biết
  return 'knowledge';
}

/**
 * Tự động tạo Ma trận và Bảng đặc tả từ Test
 */
export function generateExamMatrixAndSpecification(
  test: Test,
  customOptions?: {
    schoolName?: string;
    departmentName?: string;
    schoolYear?: string;
    locationAndDate?: string;
    examinerTitle?: string;
    examinerName?: string;
    leadTitle?: string;
    leadName?: string;
  }
): ExamMatrixData {
  const mcQuestions = test.multipleChoiceQuestions || [];
  const tfQuestions = test.trueFalseQuestions || [];
  const essayQuestions = test.essayQuestions || [];

  // Xác định khối lớp từ tiêu đề bài thi hoặc câu hỏi
  let detectedGrade = 'Lớp 11';
  if (/lớp\s*10\b/i.test(test.title) || /tin\s*10\b/i.test(test.title)) {
    detectedGrade = 'Lớp 10';
  } else if (/lớp\s*12\b/i.test(test.title) || /tin\s*12\b/i.test(test.title)) {
    detectedGrade = 'Lớp 12';
  } else if (/lớp\s*11\b/i.test(test.title) || /tin\s*11\b/i.test(test.title)) {
    detectedGrade = 'Lớp 11';
  }

  // Lọc kho đặc tả chuẩn phù hợp khối lớp
  const availableSpecs = CURRICULUM_SPECS_DATABASE.filter(s => s.grade === detectedGrade);
  const fallbackSpecs = availableSpecs.length > 0 ? availableSpecs : CURRICULUM_SPECS_DATABASE.filter(s => s.grade === 'Lớp 11');

  // Bản đồ phân loại câu hỏi vào từng đơn vị kiến thức
  interface UnitBucket {
    spec: UnitCurriculumSpec;
    mcKnowledge: number[];
    mcComprehension: number[];
    mcApplication: number[];

    tfKnowledge: string[];
    tfComprehension: string[];
    tfApplication: string[];

    essayKnowledge: number[];
    essayComprehension: number[];
    essayApplication: number[];
  }

  const buckets = new Map<string, UnitBucket>();

  // Khởi tạo các bucket từ kho chuẩn
  fallbackSpecs.forEach(spec => {
    const key = `${spec.topicName}___${spec.unitName}`;
    buckets.set(key, {
      spec,
      mcKnowledge: [],
      mcComprehension: [],
      mcApplication: [],
      tfKnowledge: [],
      tfComprehension: [],
      tfApplication: [],
      essayKnowledge: [],
      essayComprehension: [],
      essayApplication: [],
    });
  });

  // Helper tìm bucket gần nhất cho câu hỏi
  const findBestBucket = (text: string): UnitBucket => {
    const citation = findTextbookReferenceForQuestion(text, '', detectedGrade);
    const lessonClean = citation.lessonName.toLowerCase();
    const topicClean = citation.topic.toLowerCase();

    let bestBucket: UnitBucket | null = null;
    let maxMatch = -1;

    for (const b of buckets.values()) {
      let score = 0;
      const bTopic = b.spec.topicName.toLowerCase();
      const bUnit = b.spec.unitName.toLowerCase();

      if (topicClean.includes(bTopic) || bTopic.includes(topicClean)) score += 5;
      if (lessonClean.includes(bUnit) || bUnit.includes(lessonClean)) score += 10;

      // So sánh từ khóa trong Yêu cầu cần đạt
      const allOutcomes = [
        ...b.spec.outcomes.knowledge,
        ...b.spec.outcomes.comprehension,
        ...b.spec.outcomes.application,
      ].join(' ').toLowerCase();

      const words = text.toLowerCase().split(/\s+/);
      for (const w of words) {
        if (w.length > 3 && allOutcomes.includes(w)) {
          score += 1;
        }
      }

      if (score > maxMatch) {
        maxMatch = score;
        bestBucket = b;
      }
    }

    return bestBucket || Array.from(buckets.values())[0];
  };

  // 1. Phân bổ câu hỏi Trắc nghiệm nhiều lựa chọn (MC)
  mcQuestions.forEach((q, idx) => {
    const qNum = idx + 1;
    const bucket = findBestBucket(q.question);
    const level = detectQuestionLevel(q.question);

    if (level === 'knowledge') {
      bucket.mcKnowledge.push(qNum);
    } else if (level === 'comprehension') {
      bucket.mcComprehension.push(qNum);
    } else {
      bucket.mcApplication.push(qNum);
    }
  });

  // 2. Phân bổ câu hỏi Đúng - Sai (TF)
  tfQuestions.forEach((q, qIdx) => {
    const qNum = qIdx + 1; // Trong phần II, thường đánh số Câu 1, 2, 3, 4
    const bucket = findBestBucket(q.scenario);

    (q.statements || []).forEach((st, sIdx) => {
      const letter = String.fromCharCode(97 + sIdx); // a, b, c, d
      const label = `${qNum}${letter}`; // ví dụ: 1a, 1b, 2c, 4d
      const level = sIdx === 0 ? 'knowledge' : (sIdx === 1 || sIdx === 2 ? 'comprehension' : 'application');

      if (level === 'knowledge') {
        bucket.tfKnowledge.push(label);
      } else if (level === 'comprehension') {
        bucket.tfComprehension.push(label);
      } else {
        bucket.tfApplication.push(label);
      }
    });
  });

  // 3. Phân bổ câu hỏi Tự luận (Essay)
  essayQuestions.forEach((q, eIdx) => {
    const eNum = eIdx + 1; // Câu 1, 2...
    const bucket = findBestBucket(q.question);
    const level = detectQuestionLevel(q.question);

    if (level === 'knowledge') {
      bucket.essayKnowledge.push(eNum);
    } else if (level === 'comprehension') {
      bucket.essayComprehension.push(eNum);
    } else {
      bucket.essayApplication.push(eNum);
    }
  });

  // Chuyển đổi các bucket có dữ liệu thành danh sách dòng ma trận
  // Nếu có bucket nào trống nhưng thuộc cùng chủ đề với bucket có câu hỏi, vẫn giữ lại để bảng cân đối
  const activeBuckets = Array.from(buckets.values()).filter(b => {
    const count =
      b.mcKnowledge.length + b.mcComprehension.length + b.mcApplication.length +
      b.tfKnowledge.length + b.tfComprehension.length + b.tfApplication.length +
      b.essayKnowledge.length + b.essayComprehension.length + b.essayApplication.length;
    return count > 0;
  });

  // Nếu không có câu hỏi nào (đề trống), dùng 4 đơn vị đầu tiên của lớp
  const finalBuckets = activeBuckets.length > 0 ? activeBuckets : Array.from(buckets.values()).slice(0, 4);

  // Tính tổng số câu toàn bài để quy đổi điểm và %
  const totalMCCount = mcQuestions.length;
  const totalTFStatements = tfQuestions.reduce((acc, q) => acc + (q.statements?.length || 0), 0);
  const totalEssayCount = essayQuestions.length;

  // Trọng số điểm:
  // Nếu đề chuẩn THPT 2018: TN Nhiều LC = 3.0đ (hoặc 4.0đ), Đúng/Sai = 4.0đ (hoặc 3.0đ), Tự luận = 3.0đ
  const mcPointPerItem = totalMCCount > 0 ? (totalTFStatements > 0 ? (totalEssayCount > 0 ? 3.0 / totalMCCount : 4.5 / totalMCCount) : 10.0 / totalMCCount) : 0;
  const tfPointPerStatement = totalTFStatements > 0 ? (totalMCCount > 0 ? (totalEssayCount > 0 ? 4.0 / totalTFStatements : 5.5 / totalTFStatements) : 10.0 / totalTFStatements) : 0;
  const essayPointPerItem = totalEssayCount > 0 ? 3.0 / totalEssayCount : 0;

  let currentTopicNumber = 0;
  let lastTopicName = '';

  const matrixRows: MatrixRowItem[] = finalBuckets.map((b) => {
    if (b.spec.topicName !== lastTopicName) {
      currentTopicNumber++;
      lastTopicName = b.spec.topicName;
    }

    const mcK = b.mcKnowledge.length;
    const mcC = b.mcComprehension.length;
    const mcA = b.mcApplication.length;

    const tfK = b.tfKnowledge.length;
    const tfC = b.tfComprehension.length;
    const tfA = b.tfApplication.length;

    const esK = b.essayKnowledge.length;
    const esC = b.essayComprehension.length;
    const esA = b.essayApplication.length;

    const rowTotalK = mcK + tfK + esK;
    const rowTotalC = mcC + tfC + esC;
    const rowTotalA = mcA + tfA + esA;

    const rowPoints = 
      (mcK + mcC + mcA) * mcPointPerItem +
      (tfK + tfC + tfA) * tfPointPerStatement +
      (esK + esC + esA) * essayPointPerItem;

    const rowPercentage = Math.round(rowPoints * 10); // 2.5đ = 25%

    return {
      tt: currentTopicNumber,
      topicName: b.spec.topicName,
      unitName: b.spec.unitName,
      mcCompetency: b.spec.mcCompetency,
      tfCompetency: b.spec.tfCompetency,
      esCompetency: b.spec.esCompetency,
      outcomes: b.spec.outcomes,
      mc: {
        knowledge: mcK,
        comprehension: mcC,
        application: mcA,
        qIndicesKnowledge: b.mcKnowledge,
        qIndicesComprehension: b.mcComprehension,
        qIndicesApplication: b.mcApplication,
      },
      tf: {
        knowledge: tfK,
        comprehension: tfC,
        application: tfA,
        labelsKnowledge: b.tfKnowledge,
        labelsComprehension: b.tfComprehension,
        labelsApplication: b.tfApplication,
      },
      shortAnswer: {
        knowledge: 0,
        comprehension: 0,
        application: 0,
        qIndicesKnowledge: [],
        qIndicesComprehension: [],
        qIndicesApplication: [],
      },
      essay: {
        knowledge: esK,
        comprehension: esC,
        application: esA,
        qIndicesKnowledge: b.essayKnowledge,
        qIndicesComprehension: b.essayComprehension,
        qIndicesApplication: b.essayApplication,
      },
      totalByLevel: {
        knowledge: rowTotalK,
        comprehension: rowTotalC,
        application: rowTotalA,
      },
      totalPoints: Number(rowPoints.toFixed(1)),
      percentage: rowPercentage,
    };
  });

  // Tính tổng các cột của Ma trận
  const sumMC_K = matrixRows.reduce((sum, r) => sum + r.mc.knowledge, 0);
  const sumMC_C = matrixRows.reduce((sum, r) => sum + r.mc.comprehension, 0);
  const sumMC_A = matrixRows.reduce((sum, r) => sum + r.mc.application, 0);
  const sumMC_Total = sumMC_K + sumMC_C + sumMC_A;
  const sumMC_Points = Number((sumMC_Total * mcPointPerItem).toFixed(1));

  const sumTF_K = matrixRows.reduce((sum, r) => sum + r.tf.knowledge, 0);
  const sumTF_C = matrixRows.reduce((sum, r) => sum + r.tf.comprehension, 0);
  const sumTF_A = matrixRows.reduce((sum, r) => sum + r.tf.application, 0);
  const sumTF_Total = sumTF_K + sumTF_C + sumTF_A;
  const sumTF_Points = Number((sumTF_Total * tfPointPerStatement).toFixed(1));

  const sumES_K = matrixRows.reduce((sum, r) => sum + r.essay.knowledge, 0);
  const sumES_C = matrixRows.reduce((sum, r) => sum + r.essay.comprehension, 0);
  const sumES_A = matrixRows.reduce((sum, r) => sum + r.essay.application, 0);
  const sumES_Total = sumES_K + sumES_C + sumES_A;
  const sumES_Points = Number((sumES_Total * essayPointPerItem).toFixed(1));

  const grandK = sumMC_K + sumTF_K + sumES_K;
  const grandC = sumMC_C + sumTF_C + sumES_C;
  const grandA = sumMC_A + sumTF_A + sumES_A;
  const grandTotal = grandK + grandC + grandA;

  // Điểm theo mức độ
  const pointsK = Number((sumMC_K * mcPointPerItem + sumTF_K * tfPointPerStatement + sumES_K * essayPointPerItem).toFixed(1));
  const pointsC = Number((sumMC_C * mcPointPerItem + sumTF_C * tfPointPerStatement + sumES_C * essayPointPerItem).toFixed(1));
  const pointsA = Number((sumMC_A * mcPointPerItem + sumTF_A * tfPointPerStatement + sumES_A * essayPointPerItem).toFixed(1));
  const pointsTotal = Number((pointsK + pointsC + pointsA).toFixed(1));

  // Tỉ lệ % theo mức độ
  const pctK = pointsTotal > 0 ? Math.round((pointsK / pointsTotal) * 100) : 40;
  const pctC = pointsTotal > 0 ? Math.round((pointsC / pointsTotal) * 100) : 30;
  const pctA = pointsTotal > 0 ? 100 - pctK - pctC : 30;

  // Chuẩn hóa tiêu đề bài thi và kỳ kiểm tra
  let examHeaderTitle = 'MA TRẬN ĐỀ KIỂM TRA GIỮA HỌC KỲ I';
  if (/cuối\s*kỳ\s*1\b|cuối\s*học\s*kỳ\s*i\b/i.test(test.title)) {
    examHeaderTitle = 'MA TRẬN ĐỀ KIỂM TRA CUỐI HỌC KỲ I';
  } else if (/giữa\s*kỳ\s*2\b|giữa\s*học\s*kỳ\s*ii\b/i.test(test.title)) {
    examHeaderTitle = 'MA TRẬN ĐỀ KIỂM TRA GIỮA HỌC KỲ II';
  } else if (/cuối\s*kỳ\s*2\b|cuối\s*học\s*kỳ\s*ii\b/i.test(test.title)) {
    examHeaderTitle = 'MA TRẬN ĐỀ KIỂM TRA CUỐI HỌC KỲ II';
  } else if (/định\s*kỳ|1\s*tiết/i.test(test.title)) {
    examHeaderTitle = 'MA TRẬN ĐỀ KIỂM TRA ĐỊNH KỲ';
  }

  const currentDate = new Date();
  const defaultLocationDate = `Thới Sơn, ngày ${currentDate.getDate()} tháng ${currentDate.getMonth() + 1} năm ${currentDate.getFullYear()}`;

  const rawYear = (customOptions?.schoolYear || '2026 - 2027').trim();
  const formattedSchoolYear = /^NĂM\s*HỌC\s*:/i.test(rawYear)
    ? rawYear.toUpperCase()
    : `NĂM HỌC: ${rawYear}`;

  const rawExaminerName = (customOptions?.examinerName || 'Mai Thanh Vũ')
    .replace(/^(?:Thầy\s+giáo|Cô\s+giáo|Thầy|Cô)\s+/i, '')
    .trim();

  return {
    schoolName: customOptions?.schoolName || 'TRƯỜNG THPT TỊNH BIÊN',
    departmentName: customOptions?.departmentName || 'TỔ: TOÁN-TIN',
    examTitle: examHeaderTitle,
    subjectGrade: `MÔN: TIN HỌC KHỐI ${detectedGrade.replace('Lớp ', '')}`,
    schoolYear: formattedSchoolYear,
    locationAndDate: customOptions?.locationAndDate || defaultLocationDate,
    examinerTitle: customOptions?.examinerTitle || 'GVBM',
    examinerName: rawExaminerName,
    leadTitle: customOptions?.leadTitle || 'TỔ PHÓ CHUYÊN MÔN',
    leadName: customOptions?.leadName || '',
    rows: matrixRows,
    totals: {
      mc: { knowledge: sumMC_K, comprehension: sumMC_C, application: sumMC_A, total: sumMC_Total, points: sumMC_Points },
      tf: { knowledge: sumTF_K, comprehension: sumTF_C, application: sumTF_A, total: sumTF_Total, points: sumTF_Points },
      shortAnswer: { knowledge: 0, comprehension: 0, application: 0, total: 0, points: 0 },
      essay: { knowledge: sumES_K, comprehension: sumES_C, application: sumES_A, total: sumES_Total, points: sumES_Points },
      grandTotalByLevel: { knowledge: grandK, comprehension: grandC, application: grandA, total: grandTotal },
      totalPointsByLevel: { knowledge: pointsK, comprehension: pointsC, application: pointsA, total: pointsTotal },
      percentageByLevel: { knowledge: pctK, comprehension: pctC, application: pctA, total: 100 },
    },
  };
}

/**
 * Tạo nhãn câu hỏi chuẩn mực hiển thị trong Bảng đặc tả (theo mẫu PDF)
 * Ví dụ: 1MC (1) Nla, 3MC (2,3,4) Nla, 1YN (4a) Nld, 4ES (1) Nld
 */
export function formatQuestionSpecLabel(
  type: 'mc' | 'tf' | 'essay',
  indicesOrLabels: (number | string)[],
  level: 'knowledge' | 'comprehension' | 'application',
  overrideCompetency?: 'Nla' | 'Nlb' | 'Nlc' | 'Nld' | 'Nle'
): string {
  if (!indicesOrLabels || indicesOrLabels.length === 0) return '';
  const count = indicesOrLabels.length;

  if (type === 'mc') {
    // 1MC (1) Nla hoặc 3MC (2,3,4) Nla
    const listStr = indicesOrLabels.join(',');
    const suffix = overrideCompetency || (level === 'application' ? 'Nld' : 'Nla');
    return `${count}MC\n(${listStr})\n${suffix}`;
  }

  if (type === 'tf') {
    // 1YN (4a) Nld hoặc 2YN (4b,4c) Nld
    const listStr = indicesOrLabels.join(',');
    const suffix = overrideCompetency || 'Nld';
    return `${count}YN\n(${listStr})\n${suffix}`;
  }

  if (type === 'essay') {
    // 1ES (1) Nld hoặc 2ES (1,2) Nla
    const listStr = indicesOrLabels.join(',');
    const suffix = overrideCompetency || (level === 'application' ? 'Nla' : 'Nld');
    return `${count}ES\n(${listStr})\n${suffix}`;
  }

  return '';
}
