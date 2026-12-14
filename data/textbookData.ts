/**
 * NGUỒN TÀI LIỆU SÁCH GIÁO KHOA CHÍNH THỨC MÔN TIN HỌC THPT (GDPT 2018)
 * 3 SÁCH GIÁO KHOA ĐÍNH KÈM:
 * 1. Sách giáo khoa Tin học 10 (Bộ sách Kết nối tri thức với cuộc sống - NXB Giáo dục Việt Nam)
 * 2. Sách giáo khoa Tin học 11 (Bộ sách Kết nối tri thức với cuộc sống - NXB Giáo dục Việt Nam)
 * 3. Sách giáo khoa Tin học 12 (Bộ sách Kết nối tri thức với cuộc sống - NXB Giáo dục Việt Nam)
 */

import type { MultipleChoiceQuestion } from '../types.ts';
import {
  cleanOptionText,
  cleanTFStatementText,
  detectCorrectOptionLetter,
  groupAwareShuffleQuestions,
  hasRelativeOptionReferences,
  hasRelativeTFStatementReferences,
} from '../utils/examShuffle.ts';

export interface TextbookFileInfo {
  id: string;
  grade: string;
  name: string;
  filename: string;
  publisher: string;
  curriculum: string;
  totalChapters: number;
  totalTopics: number;
  status: 'active' | 'custom';
}

export const ATTACHED_TEXTBOOK_FILES: TextbookFileInfo[] = [
  {
    id: 'sgk-10',
    grade: 'Lớp 10',
    name: 'Sách giáo khoa Tin học 10 (Bộ Kết nối tri thức với cuộc sống)',
    filename: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
    publisher: 'Nhà xuất bản Giáo dục Việt Nam',
    curriculum: 'Chương trình Giáo dục Phổ thông 2018',
    totalChapters: 34,
    totalTopics: 6,
    status: 'active',
  },
  {
    id: 'sgk-11',
    grade: 'Lớp 11',
    name: 'Sách giáo khoa Tin học 11 (Bộ Kết nối tri thức với cuộc sống)',
    filename: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
    publisher: 'Nhà xuất bản Giáo dục Việt Nam',
    curriculum: 'Chương trình Giáo dục Phổ thông 2018',
    totalChapters: 31,
    totalTopics: 7,
    status: 'active',
  },
  {
    id: 'sgk-12',
    grade: 'Lớp 12',
    name: 'Sách giáo khoa Tin học 12 (Bộ Kết nối tri thức với cuộc sống)',
    filename: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
    publisher: 'Nhà xuất bản Giáo dục Việt Nam',
    curriculum: 'Chương trình Giáo dục Phổ thông 2018',
    totalChapters: 28,
    totalTopics: 7,
    status: 'active',
  },
];

export interface LessonKnowledgeReference {
  grade: string;
  topic: string;
  lesson: string;
  textbookFile: string;
  coreConcepts: string[];
  keyFacts: string;
}

// Bảng ánh xạ kiến thức cốt lõi chuẩn xác 100% từ 3 sách giáo khoa
export const TEXTBOOK_LESSONS_KNOWLEDGE: Record<string, Record<string, Record<string, {
  textbookFile: string;
  coreConcepts: string[];
  keyFacts: string;
}>>> = {
  'Lớp 10': {
    'Chủ đề 1: Máy tính và xã hội tri thức': {
      'Bài 1: Thông tin và xử lí thông tin': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Dữ liệu', 'Thông tin', 'Vật mang tin', 'Xử lí thông tin', 'Đơn vị đo lượng thông tin'],
        keyFacts: `1. Phân biệt Dữ liệu và Thông tin: Dữ liệu là các số liệu, văn bản, hình ảnh, âm thanh thu thập được; Thông tin là ý nghĩa của dữ liệu đem lại nhận thức và hiểu biết cho con người.
2. Vật mang tin: Là phương tiện lưu trữ hoặc truyền đạt dữ liệu (giấy in, ổ đĩa, USB, bảng biểu).
3. Quá trình xử lí thông tin gồm 4 bước cơ bản: Thu nhận thông tin -> Lưu trữ thông tin -> Xử lí thông tin -> Truyền đạt (trao đổi) thông tin.
4. Đơn vị đo lượng thông tin: Đơn vị cơ bản là bit (Binary Digit mang giá trị 0 hoặc 1). 1 Byte = 8 bit; 1 KB = 1024 Byte; 1 MB = 1024 KB; 1 GB = 1024 MB; 1 TB = 1024 GB.`,
      },
      'Bài 2: Vai trò của thiết bị thông minh và tin học đối với xã hội': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Thiết bị thông minh', 'Cách mạng công nghiệp 4.0', 'Xã hội thông tin', 'Kinh tế tri thức', 'Chuyển đổi số'],
        keyFacts: `1. Khái niệm thiết bị thông minh: Là thiết bị điện tử có khả năng xử lí thông tin, tự động hóa, kết nối mạng và hoạt động một cách tự chủ hoặc tương tác linh hoạt với con người (ví dụ điện thoại thông minh, đồng hồ thông minh, máy hút bụi tự động).
2. Vai trò của Tin học: Nền tảng cho cuộc cách mạng công nghiệp lần thứ tư; thúc đẩy chuyển đổi số trong giáo dục, y tế, sản xuất, tài chính; xây dựng xã hội thông tin và nền kinh tế tri thức.`,
      },
      'Bài 3: Một số kiểu dữ liệu và dữ liệu văn bản': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Bảng mã ASCII', 'Bảng mã Unicode', 'Mã hóa văn bản', 'Dữ liệu văn bản'],
        keyFacts: `1. Dữ liệu văn bản trong máy tính được mã hóa dưới dạng dãy các bit nhị phân thông qua các bộ mã tiêu chuẩn.
2. Bộ mã ASCII: Sử dụng 7 bit (biểu diễn 128 kí tự) hoặc ASCII mở rộng 8 bit (256 kí tự) cho chữ cái tiếng Anh, chữ số và kí hiệu điều khiển.
3. Bộ mã Unicode: Tiêu chuẩn quốc tế thống nhất mã hóa ký tự cho hầu hết mọi ngôn ngữ trên thế giới, bao gồm tiếng Việt. Các dạng phổ biến: UTF-8, UTF-16.`,
      },
      'Bài 4: Hệ nhị phân và dữ liệu số nguyên': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Hệ nhị phân', 'Cơ số 2', 'Số nguyên có dấu', 'Mã bù 2'],
        keyFacts: `1. Hệ đếm nhị phân: Chỉ sử dụng hai chữ số 0 và 1, cơ số là 2. Giá trị mỗi vị trí là lũy thừa của 2.
2. Biểu diễn số nguyên trong máy tính: Số nguyên không dấu dùng toàn bộ bit cho độ lớn; số nguyên có dấu thường dùng bit cao nhất (bit dấu, 0 là dương, 1 là âm) và phương pháp mã bù 2 để thực hiện phép trừ thông qua phép cộng.`,
      },
      'Bài 5: Dữ liệu lôgic': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Đại số Boole', 'True/False', 'Phép toán AND', 'Phép toán OR', 'Phép toán NOT', 'Phép toán XOR'],
        keyFacts: `1. Dữ liệu logic chỉ nhận 1 trong 2 giá trị: Đúng (True / 1) hoặc Sai (False / 0).
2. Phép AND (Và): Chỉ cho kết quả True khi TẤT CẢ các mệnh đề thành phần đều True.
3. Phép OR (Hoặc): Cho kết quả True khi có ÍT NHẤT một mệnh đề thành phần True.
4. Phép NOT (Phủ định): Đảo ngược giá trị logic (NOT True = False; NOT False = True).
5. Phép XOR: Cho kết quả True khi hai toán hạng có giá trị logic khác nhau.`,
      },
      'Bài 6: Dữ liệu âm thanh và hình ảnh': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Số hóa âm thanh', 'Số hóa hình ảnh', 'Pixel', 'Độ phân giải', 'Hệ màu RGB'],
        keyFacts: `1. Số hóa âm thanh: Chuyển tín hiệu âm thanh liên tục thành tín hiệu số qua 2 bước: lấy mẫu theo thời gian và lượng tử hóa biên độ.
2. Số hóa hình ảnh: Ảnh số chia thành lưới các điểm ảnh (Pixel). Mỗi điểm ảnh có màu xác định bởi hệ màu RGB (Red - Đỏ, Green - Xanh lục, Blue - Xanh lam).
3. Độ phân giải hình ảnh: Số lượng điểm ảnh theo chiều ngang và chiều dọc. Định dạng nén ảnh: JPEG (có mất mát dữ liệu), PNG (không mất mát dữ liệu).`,
      },
      'Bài 7: Thực hành sử dụng thiết bị số thông dụng': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Thiết bị số di động', 'Cài đặt ứng dụng', 'Kết nối dữ liệu'],
        keyFacts: `1. Sử dụng an toàn các thiết bị số thông dụng: bảo vệ mã khóa màn hình, phân quyền ứng dụng, sao lưu dữ liệu cá nhân lên đám mây.`,
      },
    },
    'Chủ đề 2: Mạng máy tính và Internet': {
      'Bài 8: Mạng máy tính trong cuộc sống hiện đại': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Mạng LAN', 'Mạng WAN', 'Internet', 'Điện toán đám mây (Cloud Computing)', 'IoT'],
        keyFacts: `1. Mạng cục bộ (LAN): Kết nối các thiết bị trong phạm vi hẹp (phòng học, tòa nhà).
2. Mạng diện rộng (WAN): Kết nối các mạng trong phạm vi địa lý lớn (thành phố, quốc gia).
3. Điện toán đám mây (Cloud Computing): Cung cấp dịch vụ tài nguyên máy tính (lưu trữ, phần mềm, máy chủ) qua Internet theo nhu cầu.
4. Internet vạn vật (IoT): Mạng lưới các thiết bị thông minh được gắn cảm biến và kết nối Internet để thu thập và trao đổi dữ liệu tự động.`,
      },
      'Bài 9: An toàn trên không gian mạng': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Mã độc', 'Virus', 'Worm (Sâu máy tính)', 'Trojan Horse', 'Ransomware', 'Lừa đảo Phishing', 'Xác thực 2 yếu tố (2FA)'],
        keyFacts: `1. Phân loại mã độc: Virus lây lan bằng cách gắn vào tệp khác; Worm (Sâu) tự nhân bản lây qua mạng; Trojan giả danh phần mềm hợp pháp; Ransomware mã hóa dữ liệu đòi tiền chuộc.
2. Hình thức tấn công phổ biến: Tấn công lừa đảo (Phishing) qua email, tin nhắn mạo danh ngân hàng hoặc cơ quan chức năng.
3. Biện pháp an toàn: Đặt mật khẩu mạnh (trên 8 kí tự gồm chữ hoa, chữ thường, số và kí hiệu đặc biệt), bật xác thực 2 lớp (2FA), không mở liên kết lạ, cập nhật phần mềm diệt virus.`,
      },
      'Bài 10: Thực hành khai thác tài nguyên trên Internet': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Tìm kiếm thông tin', 'Dịch vụ lưu trữ trực tuyến', 'Đánh giá độ tin cậy'],
        keyFacts: `1. Sử dụng công cụ tìm kiếm hiệu quả và đánh giá độ tin cậy của nguồn tin trên Internet trước khi sử dụng.`,
      },
    },
    'Chủ đề 3: Đạo đức, pháp luật và văn hoá trong môi trường số': {
      'Bài 11: Ứng xử trên môi trường số. Nghĩa vụ tôn trọng bản quyền': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Luật An ninh mạng', 'Quyền tác giả', 'Bản quyền số', 'Giấy phép Creative Commons (CC)'],
        keyFacts: `1. Hành vi vi phạm bản quyền: Sao chép, phát tán, sử dụng phần mềm, hình ảnh, bài viết trái phép mà không có sự cho phép của tác giả.
2. Giấy phép mã nguồn mở và Creative Commons (CC): Cho phép sử dụng tài nguyên công cộng theo các điều kiện cụ thể (ghi nhận tác giả, phi thương mại).
3. Ứng xử văn hóa số: Tôn trọng người khác, không chia sẻ tin giả (fake news), không tham gia bạo lực mạng.`,
      },
    },
    'Chủ đề 4: Ứng dụng tin học': {
      'Bài 12: Phần mềm thiết kế đồ hoạ': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Đồ họa Vector', 'Đồ họa Raster (Bitmap)', 'Phần mềm Inkscape'],
        keyFacts: `1. Đồ họa Raster (Bitmap): Tạo bởi lưới các điểm ảnh pixel, khi phóng to bị vỡ hình, mờ nét.
2. Đồ họa Vector: Tạo bởi các công thức toán học (điểm, đường, hình khối), khi phóng to hay thu nhỏ vẫn giữ nguyên độ sắc nét tuyệt đối.
3. Inkscape là phần mềm mã nguồn mở chuyên thiết kế đồ họa vector chuyên nghiệp.`,
      },
      'Bài 13: Bổ sung các đối tượng đồ hoạ': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Hình khối cơ bản', 'Màu tô (Fill)', 'Màu viền (Stroke)', 'Độ dày nét'],
        keyFacts: `1. Thiết lập màu tô (Fill) và đường viền (Stroke) cho đối tượng đồ họa trong Inkscape.`,
      },
      'Bài 14: Làm việc với đối tượng đường và văn bản': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Đường cong Bezier', 'Điểm nút (Node)', 'Văn bản uốn lượn theo đường'],
        keyFacts: `1. Công cụ Bezier cho phép vẽ các đường gấp khúc và đường cong tự do. Chỉnh sửa đường cong thông qua các điểm nút (Node) và tay nắm điều hướng.`,
      },
      'Bài 15: Hoàn thiện hình ảnh đồ hoạ': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Nhóm đối tượng (Group)', 'Lớp đối tượng (Layer)', 'Xuất định dạng SVG, PNG'],
        keyFacts: `1. Thao tác gom nhóm (Group - Ctrl+G), rã nhóm (Ungroup - Ctrl+Shift+G), xếp thứ tự lớp hiển thị và xuất file ảnh.`,
      },
    },
    'Chủ đề 5: Giải quyết vấn đề với sự trợ giúp của máy tính': {
      'Bài 16: Ngôn ngữ lập trình bậc cao và Python': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Ngôn ngữ bậc cao', 'Thông dịch', 'Python', 'Môi trường IDLE'],
        keyFacts: `1. Ngôn ngữ lập trình bậc cao gần gũi với ngôn ngữ tự nhiên, độc lập với phần cứng máy tính.
2. Python là ngôn ngữ lập trình bậc cao, thông dịch, cú pháp rõ ràng, dễ học.
3. Hai chế độ làm việc trong Python: Chế độ tương tác (Interactive Mode với dấu nhắc >>>) và Chế độ kịch bản (Script Mode lưu tệp .py).`,
      },
      'Bài 17: Biến và lệnh gán': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Biến', 'Lệnh gán', 'Tên biến hợp lệ', 'Quy tắc đặt tên'],
        keyFacts: `1. Biến dùng để lưu trữ giá trị và giá trị của biến có thể thay đổi trong quá trình thực hiện chương trình.
2. Cú pháp lệnh gán: <tên biến> = <giá trị hoặc biểu thức>.
3. Quy tắc đặt tên biến trong Python: Bắt đầu bằng chữ cái hoặc dấu gạch dưới _, không chứa dấu cách, không trùng từ khóa, phân biệt chữ hoa và chữ thường.`,
      },
      'Bài 18: Các lệnh vào ra đơn giản': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Hàm print()', 'Hàm input()', 'Chuyển kiểu int()', 'Chuyển kiểu float()'],
        keyFacts: `1. Lệnh print(): Xuất thông tin ra màn hình.
2. Lệnh input(): Nhận dữ liệu nhập từ bàn phím, dữ liệu nhập vào LUÔN CÓ KIỂU XÂU (string).
3. Muốn nhập số nguyên hoặc số thực phải ép kiểu: int(input()) hoặc float(input()).`,
      },
      'Bài 19: Câu lệnh rẽ nhánh if': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Cấu trúc rẽ nhánh', 'if', 'if - else', 'if - elif - else', 'Thụt lề (Indentation)'],
        keyFacts: `1. Cú pháp if <điều kiện>: khối lệnh (khối lệnh phải thụt lề vào trong).
2. Dạng đủ: if <điều kiện>: khối 1 else: khối 2.
3. Dạng nhiều nhánh: if - elif - else để kiểm tra tuần tự nhiều điều kiện.`,
      },
      'Bài 20: Câu lệnh lặp for': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Vòng lặp for', 'Hàm range()', 'Số lần lặp biết trước'],
        keyFacts: `1. Vòng lặp for dùng khi biết trước số lần lặp.
2. Hàm range(n) tạo dãy số từ 0 đến n-1.
3. Hàm range(start, stop, step) bắt đầu từ start, nhỏ hơn stop, mỗi bước nhảy step đơn vị.`,
      },
      'Bài 21: Câu lệnh lặp while': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Vòng lặp while', 'Số lần lặp chưa biết trước', 'Lặp vô hạn'],
        keyFacts: `1. Vòng lặp while thực hiện khối lệnh chừng nào điều kiện lặp còn đúng (True).
2. Cần có câu lệnh làm thay đổi điều kiện lặp bên trong khối lệnh để tránh vòng lặp vô hạn.`,
      },
      'Bài 22: Kiểu dữ liệu danh sách': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['List trong Python', 'Chỉ số danh sách (Index)', 'Hàm len()', 'Duyệt danh sách'],
        keyFacts: `1. Danh sách (List) trong Python tạo bởi cặp ngoặc vuông [ ], các phần tử cách nhau bởi dấu phẩy.
2. Chỉ số bắt đầu từ 0 (phần tử đầu tiên là a[0], phần tử cuối cùng là a[len(a)-1] hoặc a[-1]).
3. Hàm len(a) trả về số lượng phần tử của danh sách.`,
      },
      'Bài 23: Một số lệnh làm việc với dữ liệu danh sách': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['append()', 'insert()', 'remove()', 'pop()', 'clear()', 'Toán tử in'],
        keyFacts: `1. a.append(x): Thêm phần tử x vào cuối danh sách.
2. a.insert(i, x): Chèn phần tử x vào vị trí chỉ số i.
3. a.remove(x): Xóa phần tử đầu tiên có giá trị bằng x trong danh sách.
4. a.pop(i): Xóa và trả về phần tử tại vị trí chỉ số i.
5. Toán tử in kiểm tra phần tử có nằm trong danh sách hay không (trả về True/False).`,
      },
      'Bài 24: Xâu kí tự': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Xâu kí tự (String)', 'Tính bất biến của xâu', 'Phép ghép xâu +', 'Phép nhân xâu *'],
        keyFacts: `1. Xâu kí tự đặt trong dấu nháy đơn ' ' hoặc nháy kép " ".
2. Xâu trong Python là bất biến (không thể thay đổi từng kí tự qua chỉ số s[i] = 'a').
3. Toán tử + dùng để nối hai xâu; toán tử * dùng để lặp lại xâu nhiều lần.`,
      },
      'Bài 25: Một số lệnh làm việc với xâu kí tự': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['split()', 'join()', 'find()', 'count()'],
        keyFacts: `1. s.split(): Tách xâu thành danh sách các từ dựa trên dấu cách.
2. sep.join(list): Nối các phần tử của danh sách thành một xâu bằng kí tự phân cách sep.
3. s.find(sub): Tìm vị trí xuất hiện đầu tiên của xâu con sub (nếu không thấy trả về -1).
4. s.count(sub): Đếm số lần xuất hiện của xâu con sub trong xâu s.`,
      },
      'Bài 26: Hàm trong Python': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Từ khóa def', 'Hàm do người dùng định nghĩa', 'Lệnh return'],
        keyFacts: `1. Định nghĩa hàm bắt đầu bằng từ khóa def theo sau bởi tên hàm và cặp ngoặc tròn chứa tham số.
2. Khối lệnh của hàm phải được thụt lề thống nhất.
3. Lệnh return dùng để trả về giá trị kết quả của hàm và kết thúc việc thực hiện hàm.`,
      },
      'Bài 27: Tham số của hàm': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Tham số hình thức', 'Đối số thực tế', 'Giá trị mặc định của tham số'],
        keyFacts: `1. Tham số hình thức khai báo trong định nghĩa hàm; đối số thực tế truyền vào khi gọi hàm.`,
      },
      'Bài 28: Phạm vi của biến': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Biến cục bộ (Local)', 'Biến toàn cục (Global)', 'Từ khóa global'],
        keyFacts: `1. Biến khai báo bên trong hàm là biến cục bộ, chỉ có tác dụng trong phạm vi hàm đó.
2. Biến khai báo bên ngoài hàm là biến toàn cục, có thể truy cập ở mọi nơi. Muốn thay đổi biến toàn cục bên trong hàm phải dùng từ khóa global.`,
      },
      'Bài 29: Nhận biết lỗi chương trình': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Lỗi cú pháp (SyntaxError)', 'Lỗi ngoại lệ / khi chạy (Runtime Error)', 'Lỗi ngữ nghĩa / lôgic (Logic Error)'],
        keyFacts: `1. Lỗi cú pháp (SyntaxError): Viết sai cú pháp của ngôn ngữ (quên dấu hai chấm :, viết sai từ khóa), chương trình dừng ngay trước khi chạy.
2. Lỗi ngoại lệ / khi chạy (Runtime Error / Exception): Xảy ra trong quá trình chạy (chia cho 0 ZeroDivisionError, truy cập ngoài chỉ số IndexError, sai kiểu ValueError).
3. Lỗi ngữ nghĩa / lôgic (Logic Error): Chương trình chạy hoàn tất không báo lỗi nhưng kết quả đầu ra bị sai lệch do thuật toán sai.`,
      },
      'Bài 30: Kiểm thử và gỡ lỗi chương trình': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Kiểm thử (Testing)', 'Bộ dữ liệu thử nghiệm (Test case)', 'Gỡ lỗi (Debugging)'],
        keyFacts: `1. Thiết kế các bộ test case bao quát các trường hợp thông thường, biên và đặc biệt để phát hiện lỗi.
2. Phương pháp gỡ lỗi: Chèn lệnh print() để in giá trị biến trung gian hoặc sử dụng công cụ gỡ lỗi Debugger từng bước.`,
      },
      'Bài 31: Thực hành viết chương trình đơn giản': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Xây dựng thuật toán', 'Cài đặt chương trình'],
        keyFacts: `1. Các bước giải bài toán lập trình: Xác định bài toán (Input/Output) -> Thiết kế thuật toán -> Cài đặt mã nguồn -> Kiểm thử.`,
      },
      'Bài 32: Ôn tập lập trình Python': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Tổng hợp biến', 'Điều kiện', 'Vòng lặp', 'List', 'Xâu', 'Hàm'],
        keyFacts: `1. Tổng kết kiến thức nền tảng lập trình có cấu trúc với Python trong chương trình Tin học 10.`,
      },
    },
    'Chủ đề 6: Hướng nghiệp với Tin học': {
      'Bài 33: Nghề thiết kế đồ hoạ máy tính': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Nghề thiết kế đồ họa', 'Kỹ năng cần thiết', 'Cơ hội nghề nghiệp'],
        keyFacts: `1. Đặc điểm nghề thiết kế đồ họa máy tính: Sáng tạo hình ảnh, biểu trưng, ấn phẩm quảng cáo, giao diện người dùng; yêu cầu tư duy thẩm mỹ và sử dụng thành thạo phần mềm đồ họa.`,
      },
      'Bài 34: Nghề phát triển phần mềm': {
        textbookFile: 'SGK_TinHoc_10_KetNoiTriThuc.pdf',
        coreConcepts: ['Lập trình viên', 'Kỹ sư phần mềm', 'Quy trình phát triển phần mềm'],
        keyFacts: `1. Công việc của kỹ sư phần mềm: Phân tích yêu cầu, thiết kế hệ thống, viết mã, kiểm thử và bảo trì phần mềm; đòi hỏi tư duy logic và kỹ năng làm việc nhóm.`,
      },
    },
  },
  'Lớp 11': {
    'Chủ đề 1: Máy tính và xã hội tri thức': {
      'Bài 1: Hệ điều hành': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Hệ điều hành', 'Quản lý tài nguyên', 'Giao diện CLI và GUI', 'HĐH máy tính và di động'],
        keyFacts: `1. Khái niệm: Hệ điều hành (OS) là tập hợp các chương trình điều khiển và phối hợp hoạt động của các thiết bị phần cứng, cung cấp môi trường thực thi ứng dụng và giao diện tương tác cho người dùng.
2. Chức năng chính: Quản lý bộ nhớ, CPU, thiết bị ngoại vi, quản lý tệp tin và bảo mật hệ thống.
3. Giao diện: Giao diện dòng lệnh (CLI) và giao diện đồ họa (GUI).
4. Phổ biến: Máy tính cá nhân (Windows, macOS, Linux); Di động (Android, iOS).`,
      },
      'Bài 2: Thực hành sử dụng hệ điều hành': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Quản lý tệp và thư mục', 'Cài đặt hệ thống', 'Task Manager'],
        keyFacts: `1. Sử dụng công cụ quản lý tệp tin, xem tài nguyên hệ thống (CPU, RAM) và tắt tiến trình bị treo qua Task Manager.`,
      },
      'Bài 3: Phần mềm nguồn mở và phần mềm chạy trên Internet': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Phần mềm thương mại mã đóng', 'Phần mềm nguồn mở (FOSS)', 'Giấy phép GNU GPL', 'SaaS (Phần mềm như một dịch vụ)'],
        keyFacts: `1. Phần mềm thương mại đóng mã nguồn: Khách hàng chỉ có quyền sử dụng, không được xem hay sửa mã nguồn, phải trả phí bản quyền.
2. Phần mềm nguồn mở (FOSS): Mã nguồn được công khai, người dùng tự do sao chép, phân phối, nghiên cứu và sửa đổi theo các giấy phép như GNU GPL, MIT, Apache.
3. Ứng dụng chạy trên Internet (SaaS): Người dùng truy cập phần mềm qua trình duyệt web mà không cần cài đặt trực tiếp trên máy (Google Docs, Canva...).`,
      },
      'Bài 4: Bên trong máy tính': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['CPU (Bộ xử lý trung tâm)', 'ALU', 'CU', 'Thanh ghi Register', 'Bộ nhớ trong RAM/ROM', 'Bộ nhớ ngoài SSD/HDD', 'Bus'],
        keyFacts: `1. CPU gồm 3 thành phần chính: Đơn vị số học và logic (ALU) thực hiện tính toán; Đơn vị điều khiển (CU) điều phối hoạt động; Các thanh ghi (Register) lưu dữ liệu tạm thời với tốc độ cao nhất.
2. Bộ nhớ trong: RAM (Random Access Memory) lưu trữ dữ liệu tạm thời khi máy hoạt động, mất dữ liệu khi mất điện; ROM (Read Only Memory) lưu trữ các chương trình khởi động máy (BIOS/UEFI), dữ liệu không bị mất khi tắt nguồn.
3. Bộ nhớ ngoài: Ổ cứng SSD, HDD, USB, thẻ nhớ dùng lưu trữ dữ liệu lâu dài.
4. Bus hệ thống: Đường truyền dẫn tín hiệu và dữ liệu giữa các linh kiện máy tính.`,
      },
      'Bài 5: Kết nối máy tính với các thiết bị số': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Cổng USB', 'Cổng HDMI', 'Bluetooth', 'Wi-Fi Direct', 'Driver thiết bị'],
        keyFacts: `1. Cổng kết nối có dây: USB truyền dữ liệu, HDMI truyền hình ảnh và âm thanh chất lượng cao, cổng Ethernet RJ45 nối mạng có dây.
2. Kết nối không dây: Bluetooth truyền dữ liệu cự ly ngắn; Wi-Fi kết nối mạng không dây.
3. Driver (trình điều khiển): Phần mềm giúp hệ điều hành nhận diện và giao tiếp chính xác với thiết bị ngoại vi.`,
      },
    },
    'Chủ đề 2: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin': {
      'Bài 6: Lưu trữ và chia sẻ tệp tin trên Internet': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Google Drive', 'OneDrive', 'Phân quyền truy cập', 'Đồng bộ dữ liệu'],
        keyFacts: `1. Lợi ích lưu trữ đám mây: Truy cập mọi lúc mọi nơi từ nhiều thiết bị, tự động đồng bộ và sao lưu an toàn.
2. Các mức phân quyền chia sẻ tệp tin: Người xem (Viewer), Người nhận xét (Commenter), Người chỉnh sửa (Editor).`,
      },
      'Bài 7: Thực hành tìm kiếm thông tin trên Internet': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Toán tử tìm kiếm', 'Dấu ngoặc kép ""', 'site:', 'filetype:', 'Toán tử trừ -'],
        keyFacts: `1. Cụm từ trong ngoặc kép "..." để tìm kiếm chính xác nguyên văn cụm từ.
2. Toán tử site:<tên_miền> giới hạn tìm kiếm trong một website hoặc tên miền cụ thể (ví dụ: site:edu.vn).
3. Toán tử filetype:<định_dạng> tìm đúng loại tệp tin (ví dụ: filetype:pdf).
4. Dấu trừ (-) để loại bỏ các kết quả chứa từ khóa phía sau.`,
      },
      'Bài 8: Thực hành nâng cao sử dụng thư điện tử và mạng xã hội': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Thư điện tử', 'Cc và Bcc', 'Bộ lọc thư rác', 'Bảo mật tài khoản'],
        keyFacts: `1. Phân biệt Cc (Carbon Copy - người nhận công khai thấy danh sách nhau) và Bcc (Blind Carbon Copy - người nhận ẩn danh bảo mật danh tính).`,
      },
    },
    'Chủ đề 3: Đạo đức, pháp luật và văn hoá trong môi trường số': {
      'Bài 9: Giao tiếp an toàn trên Internet': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Bắt nạt qua mạng (Cyberbullying)', 'Lừa đảo trực tuyến', 'Bảo vệ thông tin định danh cá nhân (PII)'],
        keyFacts: `1. Không chia sẻ thông tin nhạy cảm: số CCCD, tài khoản ngân hàng, mật khẩu, vị trí hiện tại.
2. Nhận biết và báo cáo các hành vi xâm hại, bắt nạt hoặc quấy rối trên không gian số.`,
      },
    },
    'Chủ đề 4: Giới thiệu các hệ cơ sở dữ liệu': {
      'Bài 10: Lưu trữ dữ liệu và khai thác thông tin phục vụ quản lí': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Bài toán quản lí', 'Bản ghi dữ liệu', 'Hạn chế của cách lưu trữ truyền thống'],
        keyFacts: `1. Các thao tác quản lý dữ liệu: Tạo lập hồ sơ, cập nhật (thêm, sửa, xóa), tìm kiếm, sắp xếp và lập báo cáo thống kê.
2. Nhược điểm lưu trữ bằng bảng tính thông thường: Dư thừa dữ liệu, không nhất quán, khó kiểm soát chia sẻ nhiều người dùng đồng thời.`,
      },
      'Bài 11: Cơ sở dữ liệu': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Cơ sở dữ liệu (Database)', 'Tính toàn vẹn', 'Tính độc lập dữ liệu', 'Tính không dư thừa'],
        keyFacts: `1. Định nghĩa CSDL: Là tập hợp các dữ liệu có liên quan với nhau, được tổ chức có cấu trúc, lưu trữ trên các thiết bị nhớ của máy tính nhằm đáp ứng nhu cầu khai thác thông tin của nhiều người dùng.
2. Các yêu cầu cơ bản của CSDL: Tính cấu trúc, tính không dư thừa (hoặc dư thừa tối thiểu), tính nhất quán, tính độc lập dữ liệu, tính an toàn và bảo mật.`,
      },
      'Bài 12: Hệ quản trị cơ sở dữ liệu và hệ cơ sở dữ liệu': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Hệ quản trị CSDL (DBMS)', 'DDL', 'DML', 'DCL', 'Hệ CSDL (Database System)'],
        keyFacts: `1. Hệ quản trị CSDL (DBMS): Phần mềm cung cấp môi trường để tạo lập, lưu trữ, cập nhật, khai thác và kiểm soát CSDL (ví dụ MySQL, Oracle, SQL Server, PostgreSQL, MS Access).
2. Các chức năng của DBMS: Cung cấp ngôn ngữ định nghĩa dữ liệu (DDL); Cung cấp ngôn ngữ thao tác dữ liệu (DML); Cung cấp công cụ kiểm soát và điều khiển dữ liệu (DCL).
3. Hệ CSDL gồm: CSDL + Hệ quản trị CSDL + Các phần mềm ứng dụng + Người dùng.`,
      },
      'Bài 13: Cơ sở dữ liệu quan hệ': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Mô hình quan hệ (E.F. Codd)', 'Bảng (Quan hệ)', 'Bản ghi (Hàng / Bộ)', 'Trường (Cột / Thuộc tính)', 'Khóa chính (Primary Key)', 'Khóa ngoại (Foreign Key)'],
        keyFacts: `1. Mô hình CSDL quan hệ do E.F. Codd đề xuất năm 1970, tổ chức dữ liệu dưới dạng các bảng 2 chiều.
2. Bảng (Quan hệ): Mỗi cột là một trường (Thuộc tính) mô tả đặc tính; mỗi hàng là một bản ghi (Bộ) chứa dữ liệu của một đối tượng cụ thể.
3. Khóa chính (Primary Key): Một hoặc tập hợp các thuộc tính xác định duy nhất từng bản ghi trong bảng (không được trùng lặp và không được rỗng).
4. Khóa ngoại (Foreign Key): Thuộc tính của một bảng đóng vai trò là khóa chính ở một bảng khác, tạo mối quan hệ liên kết giữa các bảng.`,
      },
      'Bài 14: SQL - Ngôn ngữ truy vấn có cấu trúc': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['SQL', 'SELECT', 'FROM', 'WHERE', 'ORDER BY', 'INSERT', 'UPDATE', 'DELETE'],
        keyFacts: `1. Cú pháp truy vấn cơ bản: SELECT <danh sách cột> FROM <tên bảng> WHERE <điều kiện lọc> ORDER BY <cột> ASC/DESC;
2. Lệnh INSERT INTO: Thêm bản ghi mới vào bảng.
3. Lệnh UPDATE: Chỉnh sửa giá trị các trường trong bảng có điều kiện WHERE.
4. Lệnh DELETE FROM: Xóa các bản ghi thỏa mãn điều kiện WHERE.`,
      },
      'Bài 15: Bảo mật và an toàn hệ cơ sở dữ liệu': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Phân quyền truy cập', 'Xác thực tài khoản', 'Mã hóa dữ liệu', 'Sao lưu (Backup) và Phục hồi (Restore)'],
        keyFacts: `1. Biện pháp an toàn: Phân quyền tài khoản theo vai trò (đọc, ghi, sửa, quản trị); Mã hóa dữ liệu lưu trữ và đường truyền; Thường xuyên sao lưu định kỳ để phục hồi khi có sự cố.`,
      },
    },
    'Chủ đề 5: Hướng nghiệp với Tin học': {
      'Bài 16: Công việc quản trị cơ sở dữ liệu': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Người quản trị CSDL (DBA)', 'Nhiệm vụ của DBA'],
        keyFacts: `1. Vai trò của DBA: Cài đặt, cấu hình, tối ưu hóa hiệu năng truy vấn, giám sát bảo mật và sao lưu phục hồi hệ cơ sở dữ liệu của tổ chức.`,
      },
    },
    'Chủ đề 6: Thực hành tạo và khai thác cơ sở dữ liệu': {
      'Bài 17: Quản trị cơ sở dữ liệu trên máy tính': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Cài đặt DBMS', 'Khởi chạy dịch vụ'],
        keyFacts: `1. Thực hành kết nối máy chủ CSDL, tạo tài khoản và quản trị phiên làm việc.`,
      },
      'Bài 18: Thực hành xác định cấu trúc bảng và các trường khoá': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Xác định thuộc tính', 'Chọn khóa chính', 'Kiểu dữ liệu trường'],
        keyFacts: `1. Xác định trường khóa chính không trùng lặp và chọn kiểu dữ liệu phù hợp (INT, VARCHAR, DATE, BOOLEAN).`,
      },
      'Bài 19: Thực hành tạo lập cơ sở dữ liệu và các bảng': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['CREATE DATABASE', 'CREATE TABLE'],
        keyFacts: `1. Câu lệnh SQL tạo cơ sở dữ liệu mới và định nghĩa các bảng dữ liệu.`,
      },
      'Bài 20: Thực hành tạo lập các bảng có khoá ngoài': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['FOREIGN KEY', 'REFERENCES', 'Ràng buộc toàn vẹn tham chiếu', 'Liên kết giữa các bảng'],
        keyFacts: `1. Thiết lập khóa ngoại (Foreign Key) liên kết với khóa chính của bảng tham chiếu để bảo đảm tính toàn vẹn tham chiếu.
2. Tạo bảng có khóa ngoài bằng giao diện trong HeidiSQL hoặc câu lệnh SQL (FOREIGN KEY ... REFERENCES ...).`,
      },
      'Bài 21: Thực hành cập nhật và truy xuất dữ liệu các bảng': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Cập nhật dữ liệu (thêm, sửa, xóa bản ghi)', 'Truy xuất dữ liệu đơn giản', 'Lọc và sắp xếp dữ liệu', 'HeidiSQL'],
        keyFacts: `1. Thao tác cập nhật dữ liệu cho một bảng đơn trong HeidiSQL: thêm bản ghi mới (Insert), chỉnh sửa giá trị trường (Update), xóa bản ghi (Delete).
2. Truy xuất dữ liệu trong một bảng: hiển thị toàn bộ bảng, sắp xếp theo thứ tự tăng dần/giảm dần (ORDER BY) và lọc bản ghi theo điều kiện (WHERE).`,
      },
      'Bài 22: Thực hành cập nhật bảng dữ liệu có tham chiếu': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Cập nhật bảng có khóa ngoài', 'Tính toàn vẹn tham chiếu', 'Ngăn chặn lỗi khóa ngoài'],
        keyFacts: `1. Khi thêm hoặc sửa bản ghi ở bảng có khóa ngoài, giá trị trường khóa ngoài PHẢI tồn tại trong bảng được tham chiếu (nếu không hệ quản trị CSDL sẽ báo lỗi vi phạm toàn vẹn tham chiếu).
2. Khi xóa bản ghi ở bảng tham chiếu, cần chú ý các bản ghi đang liên kết ở bảng con để không phá vỡ liên kết dữ liệu.`,
      },
      'Bài 23: Thực hành truy xuất dữ liệu qua liên kết các bảng': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Truy vấn nhiều bảng', 'INNER JOIN', 'Liên kết bảng qua khóa chính - khóa ngoài'],
        keyFacts: `1. Truy xuất thông tin tổng hợp từ hai hay nhiều bảng có quan hệ liên kết thông qua trường khóa chính và khóa ngoài tương ứng.
2. Sử dụng mệnh đề JOIN (INNER JOIN ... ON ...) kết hợp SELECT, WHERE, ORDER BY để lọc và hiển thị các trường cần thiết từ nhiều bảng.`,
      },
      'Bài 24: Thực hành sao lưu dữ liệu': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Sao lưu CSDL (Backup / Export SQL)', 'Phục hồi CSDL (Restore / Import SQL)', 'An toàn dữ liệu'],
        keyFacts: `1. Sao lưu (Backup) cơ sở dữ liệu trong HeidiSQL bằng cách xuất cấu trúc và dữ liệu CSDL ra tệp kịch bản .sql (Export database as SQL).
2. Phục hồi (Restore) cơ sở dữ liệu từ tệp sao lưu .sql khi xảy ra sự cố mất hoặc hỏng dữ liệu.`,
      },
    },
    'Chủ đề 7: Phần mềm chỉnh sửa ảnh và làm video': {
      'Bài 25: Phần mềm chỉnh sửa ảnh': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Phần mềm GIMP', 'Ảnh số', 'Độ phân giải (DPI/PPI)', 'Phóng to, thu nhỏ, cắt, xoay ảnh', 'Xuất ảnh (Export)'],
        keyFacts: `1. GIMP là phần mềm mã nguồn mở miễn phí dùng để chỉnh sửa ảnh số.
2. Các thao tác cơ bản trong GIMP: mở tệp ảnh, thay đổi kích thước ảnh (Scale Image), cắt ảnh (Crop), xoay ảnh (Rotate), lưu tệp dự án (.xcf) và xuất tệp ảnh (.jpg, .png).`,
      },
      'Bài 26: Công cụ tinh chỉnh màu sắc và công cụ chọn': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Color Balance', 'Hue-Saturation', 'Brightness-Contrast', 'Công cụ chọn vùng (Rectangle, Ellipse, Free Select, Fuzzy Select)'],
        keyFacts: `1. Tinh chỉnh màu sắc ảnh trong GIMP: cân bằng màu (Color Balance), chỉnh tông màu và độ bão hòa (Hue-Saturation), chỉnh độ sáng và độ tương phản (Brightness-Contrast).
2. Các công cụ chọn vùng ảnh: chọn hình chữ nhật, hình elip, chọn tự do (Free Select/Lasso), chọn theo vùng màu tương đồng (Fuzzy Select).`,
      },
      'Bài 27: Công cụ vẽ và một số ứng dụng': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Công cụ vẽ (Paintbrush, Pencil, Eraser, Bucket Fill, Gradient)', 'Clone', 'Healing', 'Tẩy xóa chi tiết thừa', 'Lớp ảnh (Layer)'],
        keyFacts: `1. Các công cụ vẽ cơ bản trong GIMP: bút vẽ (Paintbrush), tẩy (Eraser), tô màu vùng (Bucket Fill), tô màu chuyển sắc (Gradient).
2. Ứng dụng công cụ Clone (nhân bản vùng ảnh) và Healing (chữa lỗi ảnh) để xóa khuyết điểm, tẩy chi tiết thừa và phục chế ảnh cũ.
3. Làm việc với lớp ảnh (Layer) để tách nền, ghép ảnh và chỉnh sửa từng thành phần độc lập.`,
      },
      'Bài 28: Tạo ảnh động': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Ảnh động (GIF)', 'Khung hình (Frame)', 'Lớp ảnh làm khung hình', 'Hiệu ứng chuyển động', 'Thời gian trễ khung hình'],
        keyFacts: `1. Ảnh động (định dạng .gif) được tạo thành từ chuỗi các khung hình (Frame) hiển thị nối tiếp nhau theo thời gian.
2. Trong GIMP, mỗi lớp ảnh (Layer) tương ứng với một khung hình; có thể xem trước ảnh động (Filters -> Animation -> Playback) và xuất tệp GIF với tùy chọn lặp lại (Loop forever) và thời gian trễ giữa các khung hình.`,
      },
      'Bài 29: Khám phá phần mềm làm phim': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Phần mềm làm phim (VideoPad)', 'Dự án phim', 'Thanh thời gian (Timeline)', 'Rãnh hình (Video Track)', 'Rãnh tiếng (Audio Track)', 'Tư liệu (Clip)'],
        keyFacts: `1. Giao diện phần mềm làm phim (như VideoPad) gồm các khu vực chính: ngăn chứa tư liệu (ảnh, video, âm thanh), cửa sổ xem trước (Preview) và khu vực biên tập theo trục thời gian (Timeline/Storyboard).
2. Các thao tác cơ bản: tạo dự án phim mới, nhập tư liệu ảnh/video/âm thanh, sắp xếp các phân cảnh trên trục thời gian và lưu dự án.`,
      },
      'Bài 30: Biên tập phim': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Cắt ghép đoạn phim (Split/Trim)', 'Hiệu ứng chuyển cảnh (Transition)', 'Chèn tiêu đề và phụ đề (Text/Subtitle)', 'Chỉnh sửa âm thanh', 'Xuất phim (Export Video)'],
        keyFacts: `1. Các thao tác biên tập phim: cắt bỏ đoạn thừa, tách đoạn video, điều chỉnh thời lượng hiển thị ảnh/clip.
2. Làm sinh động đoạn phim: thêm hiệu ứng chuyển cảnh (Transition), chèn chữ/tiêu đề/phụ đề, lồng nhạc nền hoặc lời bình và cân chỉnh âm lượng.
3. Xuất bản sản phẩm phim hoàn chỉnh sang định dạng video phổ biến (như .mp4).`,
      },
      'Bài 31: Thực hành tạo phim hoạt hình': {
        textbookFile: 'SGK_TinHoc_11_KetNoiTriThuc.pdf',
        coreConcepts: ['Kịch bản phim hoạt hình', 'Chuỗi ảnh tĩnh thành hoạt hình', 'Lồng âm thanh và phụ đề', 'Xuất video hoàn chỉnh'],
        keyFacts: `1. Quy trình tạo phim hoạt hình ngắn: xây dựng kịch bản -> chuẩn bị chuỗi ảnh/nhân vật (có thể tạo bằng GIMP) -> đưa vào phần mềm làm phim theo thứ tự trên trục thời gian -> điều chỉnh thời lượng từng khung hình, chèn hiệu ứng, lời thoại/nhạc nền -> xuất tệp video hoàn chỉnh.`,
      },
    },
  },
  'Lớp 12': {
    'Chủ đề 1: Máy tính và xã hội tri thức': {
      'Bài 1: Làm quen với Trí tuệ nhân tạo': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Khái niệm Trí tuệ nhân tạo (AI)', 'Lịch sử phát triển AI', 'Phép thử Turing', 'AI hẹp (Narrow AI)', 'AI tổng quát (AGI)', 'Học máy (Machine Learning)'],
        keyFacts: `1. Định nghĩa AI: Trí tuệ nhân tạo là khả năng của máy tính có thể thực hiện các nhiệm vụ đòi hỏi trí thông minh của con người như học hỏi, suy luận, nhận thức, giải quyết vấn đề và thích nghi.
2. Lịch sử hình thành:
   - Thuật ngữ "Trí tuệ nhân tạo" (Artificial Intelligence) chính thức ra đời năm 1956 tại hội thảo Dartmouth do nhà khoa học John McCarthy khởi xướng.
   - Năm 1950, Alan Turing đề xuất "Phép thử Turing" (Turing Test) để đánh giá máy tính có hành vi thông minh tương đương con người hay không.
3. Phân loại AI theo mức độ:
   - AI hẹp (Narrow AI / Weak AI): Hệ thống được thiết kế chuyên biệt để hoàn thành một nhiệm vụ cụ thể (như nhận dạng biển số xe, chơi cờ vua, trợ lý giọng nói Siri). Hiện nay hầu hết các ứng dụng AI đều thuộc nhóm này.
   - AI tổng quát (AGI / Strong AI / General AI): Trí tuệ nhân tạo có khả năng tư duy và năng lực trí tuệ toàn diện ngang bằng hoặc vượt con người trong mọi lĩnh vực (đang là mục tiêu nghiên cứu).
4. Các nhánh kỹ thuật chính của AI: Học máy (Machine Learning), Xử lý ngôn ngữ tự nhiên (NLP), Thị giác máy tính (Computer Vision), Hệ chuyên gia (Expert Systems).`,
      },
      'Bài 2: Trí tuệ nhân tạo trong khoa học và đời sống': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Ứng dụng của AI', 'Xe tự hành', 'Trợ lý ảo', 'Chẩn đoán y khoa', 'Vấn đề đạo đức AI', 'Deepfake', 'Bảo vệ quyền riêng tư'],
        keyFacts: `1. Ứng dụng thực tiễn của AI: Y tế (hỗ trợ phân tích ảnh X-quang, MRI phát hiện khối u); Giao thông (xe tự lái nhận diện biển báo và vật cản); Tài chính (phát hiện gian lận giao dịch); Giáo dục (cá nhân hóa lộ trình học).
2. Thách thức và mặt trái của AI:
   - Công nghệ tạo giả tinh vi (Deepfake) bị lợi dụng để giả mạo lừa đảo, phát tán tin tức sai lệch.
   - Vấn đề đạo đức và trách nhiệm pháp lý khi xe tự hành hoặc hệ thống tự động gây tai nạn.
   - Thu thập trái phép dữ liệu cá nhân xâm phạm quyền riêng tư.
   - Nguy cơ định kiến thuật toán và thay thế việc làm của người lao động.`,
      },
    },
    'Chủ đề 2: Mạng máy tính và Internet': {
      'Bài 3: Một số thiết bị mạng thông dụng': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Switch (Bộ chuyển mạch)', 'Router (Bộ định tuyến)', 'Access Point (Điểm truy cập không dây)', 'Modem', 'Cáp xoắn đôi', 'Cáp quang'],
        keyFacts: `1. Switch (Bộ chuyển mạch): Kết nối các thiết bị trong mạng cục bộ LAN, chuyển tiếp dữ liệu dựa trên địa chỉ MAC của từng cổng.
2. Router (Bộ định tuyến): Định tuyến và chuyển tiếp các gói dữ liệu giữa các mạng khác nhau dựa trên địa chỉ IP, kết nối mạng LAN với mạng Internet toàn cầu.
3. Access Point (AP): Cung cấp điểm kết nối không dây (Wi-Fi) cho các thiết bị di động tham gia vào mạng nội bộ.
4. Modem: Điều chế tín hiệu analog từ nhà mạng viễn thông thành tín hiệu digital cho máy tính và ngược lại.
5. Cáp mạng: Cáp xoắn đôi (UTP/STP) dùng đầu bấm RJ45; Cáp quang truyền dữ liệu bằng xung ánh sáng với tốc độ rất cao, băng thông rộng và khoảng cách truyền xa mà không bị nhiễu điện từ.`,
      },
      'Bài 4: Giao thức mạng': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Giao thức mạng (Protocol)', 'Mô hình TCP/IP (4 tầng)', 'Địa chỉ IPv4', 'Địa chỉ IPv6', 'Địa chỉ MAC', 'DNS', 'HTTP/HTTPS'],
        keyFacts: `1. Giao thức mạng là tập hợp các quy tắc chuẩn định dạng và truyền thông tin qua mạng.
2. Bộ giao thức TCP/IP gồm 4 tầng: Tầng ứng dụng (Application), Tầng giao vận (Transport - gồm TCP đảm bảo truyền tin cậy và UDP truyền tốc độ cao), Tầng Internet (IP định tuyến gói tin), Tầng liên kết mạng (Network Interface).
3. Địa chỉ IP:
   - IPv4: Có độ dài 32 bit, chia thành 4 octet (mỗi octet 8 bit cách nhau dấu chấm), ví dụ 192.168.1.1.
   - IPv6: Có độ dài 128 bit, chia thành 8 nhóm số hexa cách nhau dấu hai chấm, giải quyết triệt để tình trạng cạn kiệt địa chỉ IPv4.
4. Địa chỉ MAC: Địa chỉ vật lý duy nhất được gán cố định cho từng card mạng (48 bit).
5. DNS (Domain Name System): Hệ thống phân giải tên miền (ví dụ google.com) thành địa chỉ IP tương ứng để máy tính kết nối.
6. HTTP/HTTPS: Giao thức truyền tải siêu văn bản; HTTPS được bổ sung chứng chỉ mã hóa SSL/TLS an toàn bảo mật.`,
      },
      'Bài 5: Thực hành chia sẻ tài nguyên trên mạng': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Chia sẻ thư mục', 'Chia sẻ máy in', 'Phân quyền trong mạng LAN'],
        keyFacts: `1. Thiết lập quyền Read (chỉ đọc) hoặc Read/Write (đọc và ghi) cho tài nguyên chia sẻ trong mạng cục bộ.`,
      },
    },
    'Chủ đề 3: Đạo đức, pháp luật và văn hoá trong môi trường số': {
      'Bài 6: Giao tiếp và ứng xử trong không gian mạng': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Quy tắc ứng xử trên mạng', 'Văn hóa số', 'Bảo vệ sở hữu trí tuệ', 'Trách nhiệm xã hội'],
        keyFacts: `1. Tuân thủ pháp luật về an ninh mạng; tôn trọng danh dự người khác; kiềm chế lan truyền các nội dung chưa được kiểm chứng.`,
      },
    },
    'Chủ đề 4: Giải quyết vấn đề với sự trợ giúp của máy tính': {
      'Bài 7: HTML và cấu trúc trang web': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['HTML (HyperText Markup Language)', 'Thẻ HTML', '<!DOCTYPE html>', '<html>', '<head>', '<title>', '<body>', '<h1> - <h6>', '<p>'],
        keyFacts: `1. HTML là ngôn ngữ đánh dấu siêu văn bản định nghĩa cấu trúc của trang web.
2. Cấu trúc một tài liệu HTML chuẩn:
   - Khai báo <!DOCTYPE html> xác định phiên bản HTML5.
   - Thẻ gốc <html> chứa toàn bộ mã trang web.
   - Phần đầu <head> chứa thông tin tiêu đề <title>, thẻ meta mô tả, liên kết CSS/JS (không hiển thị trực tiếp trên giao diện nội dung).
   - Phần thân <body> chứa toàn bộ nội dung hiển thị cho người xem.
3. Thẻ tiêu đề <h1> đến <h6> thể hiện mức độ quan trọng giảm dần; thẻ <p> dùng định nghĩa đoạn văn bản.`,
      },
      'Bài 8: Định dạng văn bản': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['<strong>', '<b>', '<em>', '<i>', '<u>', '<br>', '<hr>'],
        keyFacts: `1. Thẻ <strong> nhấn mạnh nội dung quan trọng (hiển thị in đậm); thẻ <b> in đậm thuần túy.
2. Thẻ <em> nhấn mạnh từ ngữ (hiển thị in nghiêng); thẻ <i> in nghiêng thuần túy.
3. Thẻ <u> gạch chân văn bản.
4. Thẻ đơn <br> ngắt dòng (xuống dòng); thẻ đơn <hr> tạo đường kẻ ngang phân cách.`,
      },
      'Bài 9: Tạo danh sách, bảng': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['<ul>', '<ol>', '<li>', '<table>', '<tr>', '<th>', '<td>', 'colspan', 'rowspan'],
        keyFacts: `1. Danh sách không có thứ tự: Cặp thẻ <ul> chứa các mục <li> (hiển thị dấu đầu dòng).
2. Danh sách có thứ tự: Cặp thẻ <ol> chứa các mục <li> (hiển thị số thứ tự 1, 2, 3...).
3. Tạo bảng trong HTML:
   - Thẻ <table> định nghĩa bảng.
   - Thẻ <tr> định nghĩa một hàng (table row).
   - Thẻ <th> định nghĩa ô tiêu đề cột (chữ in đậm, căn giữa).
   - Thẻ <td> định nghĩa ô dữ liệu bình thường.
   - Thuộc tính colspan gộp nhiều cột theo chiều ngang; rowspan gộp nhiều hàng theo chiều dọc.`,
      },
      'Bài 10: Tạo liên kết': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Thẻ liên kết <a>', 'Thuộc tính href', 'Thuộc tính target="_blank"', 'Liên kết tương đối và tuyệt đối'],
        keyFacts: `1. Thẻ <a> tạo siêu liên kết (Hyperlink) chuyển hướng người dùng đến trang khác hoặc tài nguyên khác.
2. Thuộc tính href (Hypertext Reference) chỉ định đích đến URL của liên kết.
3. Thuộc tính target="_blank" mở liên kết trong một tab hoặc cửa sổ mới của trình duyệt.`,
      },
      'Bài 11: Chèn tệp tin đa phương tiện và khung nội tuyến vào trang web': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['<img>', 'src', 'alt', '<audio>', '<video>', '<iframe>'],
        keyFacts: `1. Thẻ đơn <img> chèn hình ảnh: thuộc tính src chỉ đường dẫn ảnh, thuộc tính alt chứa văn bản thay thế khi ảnh không tải được hoặc cho người khiếm thị.
2. Thẻ <audio> chèn âm thanh, <video> chèn video (sử dụng thuộc tính controls để hiện bảng điều khiển phát/dừng).
3. Thẻ <iframe> nhúng một trang web khác hoặc video YouTube vào vị trí khung bên trong trang web hiện tại.`,
      },
      'Bài 12: Tạo biểu mẫu': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['<form>', '<input>', 'type', '<button>', '<select>', '<option>', '<textarea>'],
        keyFacts: `1. Thẻ <form> thu thập dữ liệu người dùng gửi về máy chủ thông qua thuộc tính action và method (GET hoặc POST).
2. Thẻ <input>:
   - type="text": Nhập văn bản một dòng.
   - type="password": Nhập mật khẩu (ký tự bị ẩn dấu sao/chấm đen).
   - type="radio": Nút chọn một trong nhiều phương án (cùng thuộc tính name).
   - type="checkbox": Hộp kiểm chọn nhiều phương án độc lập.
   - type="submit": Nút gửi biểu mẫu.
3. Thẻ <select> kết hợp các thẻ con <option> tạo danh sách thả xuống (dropdown).
4. Thẻ <textarea> cho phép nhập văn bản dài nhiều dòng.`,
      },
      'Bài 13: Khái niệm, vai trò của CSS': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['CSS (Cascading Style Sheets)', 'Tách biệt nội dung và giao diện', 'Cú pháp luật CSS (Selector { Property: Value; })', '3 cách áp dụng CSS'],
        keyFacts: `1. Vai trò của CSS: Ngôn ngữ định kiểu biểu diễn giúp kiểm soát toàn bộ màu sắc, kích thước, bố cục, phông chữ của các phần tử HTML trên trang.
2. Lợi ích: Tách biệt nội dung HTML và thẩm mỹ CSS, tiết kiệm thời gian, dễ bảo trì và đồng bộ giao diện cho toàn bộ website.
3. Ba phương pháp chèn CSS vào trang web:
   - CSS nội dòng (Inline CSS): Viết trực tiếp trong thuộc tính style="..." của thẻ HTML.
   - CSS nội bộ (Internal CSS): Viết bên trong cặp thẻ <style> đặt trong phần <head> của tệp HTML.
   - CSS ngoại bộ (External CSS): Viết trong tệp tin riêng biệt có phần mở rộng .css và liên kết vào trang web bằng thẻ <link rel="stylesheet" href="style.css"> trong phần <head>.`,
      },
      'Bài 14: Định dạng văn bản bằng CSS': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['font-family', 'font-size', 'font-weight', 'color', 'text-align', 'line-height'],
        keyFacts: `1. font-family: Thiết lập danh sách phông chữ cho văn bản (ví dụ Arial, sans-serif).
2. font-size: Kích thước chữ (px, pt, rem, em).
3. font-weight: Độ đậm nhạt của chữ (normal, bold, hoặc giá trị số 400, 700).
4. text-align: Căn lề văn bản (left, right, center, justify).
5. line-height: Khoảng cách giữa các dòng văn bản.`,
      },
      'Bài 15: Tạo màu cho chữ và nền': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Thuộc tính color', 'background-color', 'Mã màu Hex', 'rgb()', 'rgba()'],
        keyFacts: `1. color: Đặt màu sắc cho chữ.
2. background-color: Đặt màu nền cho phần tử.
3. Các cách biểu diễn màu sắc: Tên màu tiếng Anh (red, blue); Mã màu Hexadecimal 6 ký tự dạng #RRGGBB (ví dụ #FF0000 là đỏ); Hàm rgb(r, g, b); Hàm rgba(r, g, b, a) với giá trị a từ 0 (trong suốt hoàn toàn) đến 1 (đặc hoàn toàn).`,
      },
      'Bài 16: Định dạng khung': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Mô hình hộp (Box Model)', 'Content', 'Padding', 'Border', 'Margin', 'box-sizing'],
        keyFacts: `1. Mô hình hộp (Box Model) trong CSS gồm 4 lớp bao bọc nhau từ trong ra ngoài:
   - Content (Nội dung): Chứa chữ, hình ảnh thực tế của phần tử (kích thước xác định qua width, height).
   - Padding (Vùng đệm): Khoảng cách trong suốt giữa nội dung và đường viền (border).
   - Border (Đường viền): Viền bao quanh vùng đệm (định cấu hình qua border-width, border-style, border-color).
   - Margin (Lề ngoài): Khoảng cách trong suốt giữa viền của phần tử với các phần tử xung quanh.`,
      },
      'Bài 17: Các mức ưu tiên của bộ chọn': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Bộ chọn phần tử (Tag selector)', 'Bộ chọn lớp (Class selector - .)', 'Bộ chọn định danh (ID selector - #)', 'Thứ tự ưu tiên', '!important'],
        keyFacts: `1. Bộ chọn phần tử (Tag): Áp dụng cho tất cả thẻ cùng tên (ví dụ: p { color: blue; }).
2. Bộ chọn lớp (Class): Bắt đầu bằng dấu chấm ., áp dụng cho nhiều phần tử có class tương ứng (ví dụ: .highlight { ... }).
3. Bộ chọn định danh (ID): Bắt đầu bằng dấu thăng #, áp dụng duy nhất cho một phần tử có id đó trong trang (ví dụ: #header { ... }).
4. Thứ tự ưu tiên tăng dần: Bộ chọn phần tử < Bộ chọn Class < Bộ chọn ID < Thuộc tính style nội dòng (Inline) < Quy tắc có từ khóa !important.`,
      },
      'Bài 18: Thực hành tổng hợp thiết kế trang web': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Tổ chức bố cục website', 'Phối hợp HTML và CSS'],
        keyFacts: `1. Tổng kết quy trình thiết kế trang web hoàn chỉnh: dựng khung cấu trúc bằng HTML và trang trí thẩm mỹ bằng CSS.`,
      },
    },
    'Chủ đề 5: Hướng nghiệp với Tin học': {
      'Bài 19: Dịch vụ sửa chữa và bảo trì máy tính': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Bảo trì phần cứng', 'Bảo trì phần mềm', 'Kỹ thuật viên IT'],
        keyFacts: `1. Nhiệm vụ bảo trì định kỳ, vệ sinh phần cứng, phát hiện và khắc phục sự cố hệ điều hành và phần mềm.`,
      },
      'Bài 20: Nhóm nghề quản trị thuộc ngành Công nghệ thông tin': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Quản trị mạng (Network Admin)', 'Quản trị hệ thống (System Admin)', 'Quản trị an ninh thông tin'],
        keyFacts: `1. Vai trò thiết lập, vận hành hệ thống mạng máy tính doanh nghiệp và bảo vệ an toàn thông tin cơ quan.`,
      },
      'Bài 21: Hội thảo hướng nghiệp': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Định hướng nghề nghiệp', 'Kỹ năng số trong thời đại mới'],
        keyFacts: `1. Đánh giá sở thích cá nhân, năng lực bản thân và nhu cầu xã hội về nhân lực công nghệ thông tin.`,
      },
    },
    'Chủ đề 6: Máy tính và xã hội tri thức (Thực hành)': {
      'Bài 22: Thực hành kết nối các thiết bị số': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Kết nối máy in', 'Kết nối máy chiếu', 'Thiết lập mạng'],
        keyFacts: `1. Thực hành kết nối an toàn máy tính với các thiết bị ngoại vi thông dụng trong phòng học hoặc văn phòng.`,
      },
    },
    'Chủ đề 7: Ứng dụng tin học (Thực hành)': {
      'Bài 23: Chuẩn bị xây dựng trang web': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Sơ đồ trang web', 'Chuẩn bị tệp tài nguyên'],
        keyFacts: `1. Thiết kế cấu trúc cây thư mục trang web và phân loại hình ảnh, văn bản.`,
      },
      'Bài 24: Xây dựng phần đầu trang web': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Header', 'Logo', 'Tiêu đề trang'],
        keyFacts: `1. Tạo phần đầu trang web (Header) hiển thị biểu trưng và tên thương hiệu.`,
      },
      'Bài 25: Xây dựng phần thân và chân trang web': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Body layout', 'Footer', 'Thông tin liên hệ'],
        keyFacts: `1. Bố cục nội dung chính và chân trang web (Footer) chứa bản quyền và liên hệ.`,
      },
      'Bài 26: Liên kết và thanh điều hướng': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Thanh điều hướng (Navbar)', 'Menu ngang', 'Liên kết nội trang'],
        keyFacts: `1. Sử dụng thẻ <nav>, danh sách <ul> và CSS để tạo menu điều hướng website chuyên nghiệp.`,
      },
      'Bài 27: Biểu mẫu trên trang web': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Form liên hệ', 'Kiểm tra dữ liệu nhập'],
        keyFacts: `1. Xây dựng form thu thập ý kiến đóng góp hoặc đăng ký nhận tin của người dùng.`,
      },
      'Bài 28: Thực hành tổng hợp': {
        textbookFile: 'SGK_TinHoc_12_KetNoiTriThuc.pdf',
        coreConcepts: ['Hoàn thiện website', 'Kiểm thử hiển thị đa màn hình'],
        keyFacts: `1. Tích hợp toàn diện các thành phần trang web và kiểm tra liên kết hoạt động chính xác.`,
      },
    },
  },
};

// ======================================================================
// BẢNG TRA CỨU SỐ TRANG CHÍNH XÁC CỦA TỪNG BÀI HỌC TRONG 3 BỘ SGK TIN HỌC (GDPT 2018)
// ======================================================================
export const LESSON_PAGE_RANGES: Record<string, Record<string, string>> = {
  'Lớp 10': {
    'Bài 1: Thông tin và xử lí thông tin': 'Trang 5 - 9',
    'Bài 2: Vai trò của thiết bị thông minh và tin học đối với xã hội': 'Trang 10 - 15',
    'Bài 3: Một số kiểu dữ liệu và dữ liệu văn bản': 'Trang 16 - 20',
    'Bài 4: Hệ nhị phân và dữ liệu số nguyên': 'Trang 21 - 25',
    'Bài 5: Dữ liệu lôgic': 'Trang 26 - 29',
    'Bài 6: Dữ liệu âm thanh và hình ảnh': 'Trang 30 - 35',
    'Bài 7: Thực hành sử dụng thiết bị số thông dụng': 'Trang 36 - 39',
    'Bài 8: Mạng máy tính trong cuộc sống hiện đại': 'Trang 40 - 45',
    'Bài 9: An toàn trên không gian mạng': 'Trang 46 - 51',
    'Bài 10: Thực hành khai thác tài nguyên trên Internet': 'Trang 52 - 55',
    'Bài 11: Ứng xử trên môi trường số. Nghĩa vụ tôn trọng bản quyền': 'Trang 56 - 61',
    'Bài 12: Phần mềm thiết kế đồ hoạ': 'Trang 62 - 67',
    'Bài 13: Bổ sung các đối tượng đồ hoạ': 'Trang 68 - 72',
    'Bài 14: Làm việc với đối tượng đường và văn bản': 'Trang 73 - 77',
    'Bài 15: Hoàn thiện hình ảnh đồ hoạ': 'Trang 78 - 83',
    'Bài 16: Ngôn ngữ lập trình bậc cao và Python': 'Trang 84 - 88',
    'Bài 17: Biến và lệnh gán': 'Trang 89 - 93',
    'Bài 18: Các lệnh vào ra đơn giản': 'Trang 94 - 98',
    'Bài 19: Câu lệnh rẽ nhánh if': 'Trang 99 - 104',
    'Bài 20: Câu lệnh lặp for': 'Trang 105 - 109',
    'Bài 21: Câu lệnh lặp while': 'Trang 110 - 114',
    'Bài 22: Kiểu dữ liệu danh sách': 'Trang 115 - 119',
    'Bài 23: Một số lệnh làm việc với dữ liệu danh sách': 'Trang 120 - 124',
    'Bài 24: Xâu kí tự': 'Trang 125 - 128',
    'Bài 25: Một số lệnh làm việc với xâu kí tự': 'Trang 129 - 133',
    'Bài 26: Hàm trong Python': 'Trang 134 - 138',
    'Bài 27: Tham số của hàm': 'Trang 139 - 143',
    'Bài 28: Phạm vi của biến': 'Trang 144 - 147',
    'Bài 29: Nhận biết lỗi chương trình': 'Trang 148 - 152',
    'Bài 30: Kiểm thử và gỡ lỗi chương trình': 'Trang 153 - 157',
    'Bài 31: Thực hành viết chương trình đơn giản': 'Trang 158 - 161',
    'Bài 32: Ôn tập lập trình Python': 'Trang 162 - 165',
    'Bài 33: Nghề thiết kế đồ hoạ máy tính': 'Trang 166 - 170',
    'Bài 34: Nghề phát triển phần mềm': 'Trang 171 - 175',
  },
  'Lớp 11': {
    'Bài 1: Hệ điều hành': 'Trang 5 - 11',
    'Bài 2: Thực hành sử dụng hệ điều hành': 'Trang 12 - 16',
    'Bài 3: Phần mềm nguồn mở và phần mềm chạy trên Internet': 'Trang 17 - 22',
    'Bài 4: Bên trong máy tính': 'Trang 23 - 29',
    'Bài 5: Kết nối máy tính với các thiết bị số': 'Trang 30 - 35',
    'Bài 6: Lưu trữ và chia sẻ tệp tin trên Internet': 'Trang 36 - 41',
    'Bài 7: Thực hành tìm kiếm thông tin trên Internet': 'Trang 42 - 46',
    'Bài 8: Thực hành nâng cao sử dụng thư điện tử và mạng xã hội': 'Trang 47 - 52',
    'Bài 9: Giao tiếp an toàn trên Internet': 'Trang 53 - 57',
    'Bài 10: Lưu trữ dữ liệu và khai thác thông tin phục vụ quản lí': 'Trang 58 - 63',
    'Bài 11: Cơ sở dữ liệu': 'Trang 64 - 69',
    'Bài 12: Hệ quản trị cơ sở dữ liệu và hệ cơ sở dữ liệu': 'Trang 70 - 75',
    'Bài 13: Cơ sở dữ liệu quan hệ': 'Trang 76 - 81',
    'Bài 14: SQL - Ngôn ngữ truy vấn có cấu trúc': 'Trang 82 - 88',
    'Bài 15: Bảo mật và an toàn hệ cơ sở dữ liệu': 'Trang 89 - 94',
    'Bài 16: Công việc quản trị cơ sở dữ liệu': 'Trang 95 - 99',
    'Bài 17: Quản trị cơ sở dữ liệu trên máy tính': 'Trang 100 - 105',
    'Bài 18: Thực hành xác định cấu trúc bảng và các trường khoá': 'Trang 106 - 111',
    'Bài 19: Thực hành tạo lập cơ sở dữ liệu và các bảng': 'Trang 112 - 117',
    'Bài 20: Thực hành tạo lập các bảng có khoá ngoài': 'Trang 118 - 121',
    'Bài 21: Thực hành cập nhật và truy xuất dữ liệu các bảng': 'Trang 122 - 125',
    'Bài 22: Thực hành cập nhật bảng dữ liệu có tham chiếu': 'Trang 126 - 129',
    'Bài 23: Thực hành truy xuất dữ liệu qua liên kết các bảng': 'Trang 130 - 133',
    'Bài 24: Thực hành sao lưu dữ liệu': 'Trang 134 - 136',
    'Bài 25: Phần mềm chỉnh sửa ảnh': 'Trang 137 - 141',
    'Bài 26: Công cụ tinh chỉnh màu sắc và công cụ chọn': 'Trang 142 - 146',
    'Bài 27: Công cụ vẽ và một số ứng dụng': 'Trang 147 - 151',
    'Bài 28: Tạo ảnh động': 'Trang 152 - 155',
    'Bài 29: Khám phá phần mềm làm phim': 'Trang 156 - 160',
    'Bài 30: Biên tập phim': 'Trang 161 - 165',
    'Bài 31: Thực hành tạo phim hoạt hình': 'Trang 166 - 170',
  },
  'Lớp 12': {
    'Bài 1: Làm quen với Trí tuệ nhân tạo': 'Trang 5 - 10',
    'Bài 2: Trí tuệ nhân tạo trong khoa học và đời sống': 'Trang 11 - 16',
    'Bài 3: Một số thiết bị mạng thông dụng': 'Trang 17 - 23',
    'Bài 4: Giao thức mạng': 'Trang 24 - 30',
    'Bài 5: Thực hành chia sẻ tài nguyên trên mạng': 'Trang 31 - 35',
    'Bài 6: Giao tiếp và ứng xử trong không gian mạng': 'Trang 36 - 41',
    'Bài 7: HTML và cấu trúc trang web': 'Trang 42 - 47',
    'Bài 8: Định dạng văn bản': 'Trang 48 - 52',
    'Bài 9: Tạo danh sách, bảng': 'Trang 53 - 58',
    'Bài 10: Tạo liên kết': 'Trang 59 - 63',
    'Bài 11: Chèn tệp tin đa phương tiện và khung nội tuyến vào trang web': 'Trang 64 - 69',
    'Bài 12: Tạo biểu mẫu': 'Trang 70 - 75',
    'Bài 13: Khái niệm, vai trò của CSS': 'Trang 76 - 81',
    'Bài 14: Định dạng văn bản bằng CSS': 'Trang 82 - 87',
    'Bài 15: Tạo màu cho chữ và nền': 'Trang 88 - 93',
    'Bài 16: Định dạng khung': 'Trang 94 - 99',
    'Bài 17: Các mức ưu tiên của bộ chọn': 'Trang 100 - 105',
    'Bài 18: Thực hành tổng hợp thiết kế trang web': 'Trang 106 - 110',
    'Bài 19: Dịch vụ sửa chữa và bảo trì máy tính': 'Trang 111 - 116',
    'Bài 20: Nhóm nghề quản trị thuộc ngành Công nghệ thông tin': 'Trang 117 - 122',
    'Bài 21: Hội thảo hướng nghiệp': 'Trang 123 - 127',
    'Bài 22: Thực hành kết nối các thiết bị số': 'Trang 128 - 132',
    'Bài 23: Chuẩn bị xây dựng trang web': 'Trang 133 - 138',
    'Bài 24: Xây dựng phần đầu trang web': 'Trang 139 - 143',
    'Bài 25: Xây dựng phần thân và chân trang web': 'Trang 144 - 148',
    'Bài 26: Liên kết và thanh điều hướng': 'Trang 149 - 153',
    'Bài 27: Biểu mẫu trên trang web': 'Trang 154 - 158',
    'Bài 28: Thực hành tổng hợp': 'Trang 159 - 165',
  },
};

export interface TextbookCitation {
  grade: string;
  topic: string;
  lessonName: string;
  pageRange: string;
  textbookFile: string;
  textbookTitle: string;
  fullCitation: string;
}

/**
 * Lấy tài liệu sách giáo khoa và kiến thức trọng tâm cho khối lớp, chủ đề, bài học cụ thể
 */
export function getLessonTextbookReference(grade: string, topic: string, chapter: string): {
  textbookFile: string;
  textbookTitle: string;
  lessonName: string;
  pageRange: string;
  coreConcepts: string[];
  keyFacts: string;
  fullCitation: string;
} {
  const defaultFile = grade === 'Lớp 10' 
    ? 'SGK_TinHoc_10_KetNoiTriThuc.pdf'
    : grade === 'Lớp 11'
    ? 'SGK_TinHoc_11_KetNoiTriThuc.pdf'
    : 'SGK_TinHoc_12_KetNoiTriThuc.pdf';

  const defaultTitle = grade === 'Lớp 10'
    ? 'Sách giáo khoa Tin học 10 (Bộ Kết nối tri thức với cuộc sống - GDPT 2018)'
    : grade === 'Lớp 11'
    ? 'Sách giáo khoa Tin học 11 (Bộ Kết nối tri thức với cuộc sống - GDPT 2018)'
    : 'Sách giáo khoa Tin học 12 (Bộ Kết nối tri thức với cuộc sống - GDPT 2018)';

  const pageRange = LESSON_PAGE_RANGES[grade]?.[chapter] || 'Trang 5 - 25';
  let lessonData = TEXTBOOK_LESSONS_KNOWLEDGE[grade]?.[topic]?.[chapter];
  let matchedLessonName = chapter;

  // Nếu tên chủ đề/bài học hơi lệch chính tả (dấu/chữ hoa), thử tìm đúng bài trong cùng khối trước khi fallback cả chủ đề
  if (!lessonData && chapter && !/tất cả/i.test(chapter)) {
    const gradeTopics = TEXTBOOK_LESSONS_KNOWLEDGE[grade] || {};
    const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
    const targetNorm = norm(chapter);
    const numMatch = chapter.match(/Bài\s+(\d+)/i);
    const targetNum = numMatch ? Number(numMatch[1]) : -1;
    for (const lessons of Object.values(gradeTopics)) {
      for (const [lKey, lVal] of Object.entries(lessons)) {
        const lNumMatch = lKey.match(/Bài\s+(\d+)/i);
        const lNum = lNumMatch ? Number(lNumMatch[1]) : -2;
        if (norm(lKey) === targetNorm || (targetNum > 0 && lNum === targetNum)) {
          lessonData = lVal;
          matchedLessonName = lKey;
          break;
        }
      }
      if (lessonData) break;
    }
  }

  if (lessonData) {
    const resolvedPage = LESSON_PAGE_RANGES[grade]?.[matchedLessonName] || pageRange;
    return {
      textbookFile: lessonData.textbookFile,
      textbookTitle: defaultTitle,
      lessonName: matchedLessonName,
      pageRange: resolvedPage,
      coreConcepts: lessonData.coreConcepts,
      keyFacts: lessonData.keyFacts,
      fullCitation: `${resolvedPage}, ${defaultTitle} (${matchedLessonName})`,
    };
  }

  // Trường hợp chọn 'Tất cả các bài trong chủ đề' hoặc bài chưa có cấu hình riêng
  const topicData = TEXTBOOK_LESSONS_KNOWLEDGE[grade]?.[topic];
  if (topicData) {
    const allLessons = Object.keys(topicData);
    const combinedFacts = allLessons.map(l => `[${l}]:\n${topicData[l].keyFacts}`).join('\n\n');
    const combinedConcepts = Array.from(new Set(allLessons.flatMap(l => topicData[l].coreConcepts)));
    const firstLesson = allLessons[0] || chapter;
    const resolvedPageRange = LESSON_PAGE_RANGES[grade]?.[firstLesson] || 'Trang 5 - 30';

    return {
      textbookFile: defaultFile,
      textbookTitle: defaultTitle,
      lessonName: chapter,
      pageRange: resolvedPageRange,
      coreConcepts: combinedConcepts,
      keyFacts: combinedFacts,
      fullCitation: `${resolvedPageRange}, ${defaultTitle}`,
    };
  }

  return {
    textbookFile: defaultFile,
    textbookTitle: defaultTitle,
    lessonName: chapter,
    pageRange,
    coreConcepts: ['Kiến thức môn Tin học GDPT 2018'],
    keyFacts: `Kiến thức môn Tin học theo đúng khối ${grade}, chủ đề "${topic}", bài học "${chapter}" trong Sách giáo khoa Tin học ${grade} bộ Kết nối tri thức với cuộc sống.`,
    fullCitation: `${pageRange}, ${defaultTitle}`,
  };
}

/**
 * Tự động tìm kiếm và định vị chính xác bài học và số trang trong SGK Tin học cho một câu hỏi
 * Dựa trên nội dung câu hỏi, các phương án, và từ khóa chuyên môn Tin học
 */
export function findTextbookReferenceForQuestion(
  questionText: string,
  optionsOrStatementsText?: string,
  gradeHint?: string
): TextbookCitation {
  const combinedText = `${questionText || ''} ${optionsOrStatementsText || ''}`.toLowerCase();

  let bestGrade = gradeHint || 'Lớp 12';
  let bestTopic = '';
  let bestLesson = '';
  let bestPageRange = 'Trang 5 - 15';
  let bestScore = -1;

  // Trọng số các từ khóa nhận diện đặc trưng theo từng khối lớp
  const gradeBoost: Record<string, number> = {
    'Lớp 10': /\b(python|idle|range\(|def |input\(|print\(|len\(|append|list|xâu|đồ hoạ|inkscape|vector|bitmap|nhị phân|bù 2|ascii|unicode|vật mang tin)\b/i.test(combinedText) ? 15 : 0,
    'Lớp 11': /\b(cơ sở dữ liệu|csdl|dbms|bảng|khóa chính|primary key|foreign key|khóa ngoại|sql|select|insert|update|delete|hệ điều hành|ram|rom|alu|cu|thanh ghi|bus|gimp)\b/i.test(combinedText) ? 15 : 0,
    'Lớp 12': /\b(html|css|tag|thẻ|h1|head|body|table|tr|td|href|iframe|box model|selector|padding|margin|border|switch|router|access point|tcp\/ip|ipv4|ipv6|trí tuệ nhân tạo|ai|turing|deepfake|narrow ai|agi)\b/i.test(combinedText) ? 15 : 0,
  };

  for (const [grade, topics] of Object.entries(TEXTBOOK_LESSONS_KNOWLEDGE)) {
    const isPreferredGrade = gradeHint ? grade === gradeHint : true;
    const gBoost = (gradeBoost[grade] || 0) + (isPreferredGrade && gradeHint ? 8 : 0);

    for (const [topic, lessons] of Object.entries(topics)) {
      for (const [lessonName, lessonInfo] of Object.entries(lessons)) {
        let score = gBoost;

        // So khớp từ khóa trong tên bài học
        const cleanLesson = lessonName.toLowerCase().replace(/bài \d+:\s*/, '');
        const lessonWords = cleanLesson.split(/[\s,]+/);
        for (const w of lessonWords) {
          if (w.length > 2 && combinedText.includes(w)) {
            score += 4;
          }
        }

        // So khớp các khái niệm cốt lõi (coreConcepts)
        for (const concept of lessonInfo.coreConcepts) {
          const cLower = concept.toLowerCase();
          if (combinedText.includes(cLower)) {
            score += 10;
          } else {
            const cWords = cLower.split(/[\s()]+/);
            for (const cw of cWords) {
              if (cw.length > 3 && combinedText.includes(cw)) {
                score += 3;
              }
            }
          }
        }

        // So khớp từ khóa kiến thức trọng tâm (keyFacts)
        const keyFactSnippets = lessonInfo.keyFacts.toLowerCase().split('\n');
        for (const line of keyFactSnippets) {
          const words = line.split(/[\s:;.,()]+/).filter(w => w.length > 4);
          let lineMatches = 0;
          for (const w of words) {
            if (combinedText.includes(w)) {
              lineMatches++;
            }
          }
          if (lineMatches >= 2) {
            score += lineMatches * 2;
          }
        }

        if (score > bestScore) {
          bestScore = score;
          bestGrade = grade;
          bestTopic = topic;
          bestLesson = lessonName;
          bestPageRange = LESSON_PAGE_RANGES[grade]?.[lessonName] || 'Trang 5 - 20';
        }
      }
    }
  }

  // Fallback an toàn nếu không tìm thấy khớp cao
  if (!bestLesson) {
    if (gradeHint && LESSON_PAGE_RANGES[gradeHint]) {
      const firstLesson = Object.keys(LESSON_PAGE_RANGES[gradeHint])[0];
      bestGrade = gradeHint;
      bestLesson = firstLesson;
      bestPageRange = LESSON_PAGE_RANGES[gradeHint][firstLesson];
    } else {
      bestGrade = 'Lớp 12';
      bestLesson = 'Bài 1: Làm quen với Trí tuệ nhân tạo';
      bestPageRange = 'Trang 5 - 10';
    }
  }

  const defaultTitle = bestGrade === 'Lớp 10'
    ? 'Sách giáo khoa Tin học 10 (Bộ sách Kết nối tri thức với cuộc sống)'
    : bestGrade === 'Lớp 11'
    ? 'Sách giáo khoa Tin học 11 (Bộ sách Kết nối tri thức với cuộc sống)'
    : 'Sách giáo khoa Tin học 12 (Bộ sách Kết nối tri thức với cuộc sống)';

  const defaultFile = bestGrade === 'Lớp 10'
    ? 'SGK_TinHoc_10_KetNoiTriThuc.pdf'
    : bestGrade === 'Lớp 11'
    ? 'SGK_TinHoc_11_KetNoiTriThuc.pdf'
    : 'SGK_TinHoc_12_KetNoiTriThuc.pdf';

  return {
    grade: bestGrade,
    topic: bestTopic,
    lessonName: bestLesson,
    pageRange: bestPageRange,
    textbookFile: defaultFile,
    textbookTitle: defaultTitle,
    fullCitation: `${bestPageRange}, ${defaultTitle} (${bestLesson})`,
  };
}

/**
 * YÊU CẦU 3: Kiểm tra độ chênh lệch độ dài kí tự giữa 4 phương án A, B, C, D
 * Đảm bảo 4 phương án không bị chênh lệch quá nhiều.
 */
export function checkOptionsLengthBalance(options: { A: string; B: string; C: string; D: string }): {
  isBalanced: boolean;
  minLen: number;
  maxLen: number;
  ratio: number;
} {
  const lens = [
    (options.A || '').trim().length,
    (options.B || '').trim().length,
    (options.C || '').trim().length,
    (options.D || '').trim().length,
  ];
  const minLen = Math.min(...lens);
  const maxLen = Math.max(...lens);
  const ratio = minLen > 0 ? maxLen / minLen : 999;

  return {
    isBalanced: ratio <= 1.5 || (maxLen - minLen <= 25),
    minLen,
    maxLen,
    ratio,
  };
}

/**
 * YÊU CẦU 4: XÁO TRỘN ĐÁP ÁN HOÀN TOÀN NGẪU NHIÊN VÀ ĐỒNG NHẤT 100%
 * - Tự động làm sạch các tiền tố chữ cái thừa ("A. ", "B. ", "C) ") trong thân phương án để tránh hiển thị sai lệch
 * - Xác định chính xác phương án đúng gốc (kể cả khi AI trả về 'A.', 'Đáp án B', hoặc trùng khớp text)
 * - Đảm bảo nếu câu hỏi có phương án phụ thuộc vị trí ("Cả A và B", "Tất cả các phương án trên") thì giữ nguyên trật tự để không sai logic
 * - Sau khi xáo trộn, chữ cái đáp án đúng (answer) được cập nhật đồng nhất tuyệt đối với phương án đúng
 */
export function randomizeQuestionOptions(q: MultipleChoiceQuestion): MultipleChoiceQuestion {
  if (!q.options) {
    return q;
  }

  const origOptionImages = q.optionImages || {};
  const hasAnyOptionImg = Boolean(origOptionImages.A || origOptionImages.B || origOptionImages.C || origOptionImages.D);
  const hasAllTexts = Boolean(q.options.A && q.options.B && q.options.C && q.options.D);
  if (!hasAllTexts && !hasAnyOptionImg) {
    return q;
  }

  // 1. Xác định chuẩn xác chữ cái đáp án đúng ban đầu
  // ƯU TIÊN KIỂM TRA q.options GỐC TRƯỚC (vì có thể chứa thẻ đánh dấu [ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU: ...] từ file Word/PDF)
  const originalCorrectLetter = detectCorrectOptionLetter(q.answer, q.options, q.correctAnswerText);

  // 2. Làm sạch nội dung 4 phương án (loại bỏ các chữ cái nhầm lẫn như "A. ", "B. " và nhãn đánh dấu)
  const cleanA = cleanOptionText(q.options.A || '');
  const cleanB = cleanOptionText(q.options.B || '');
  const cleanC = cleanOptionText(q.options.C || '');
  const cleanD = cleanOptionText(q.options.D || '');

  const cleanOptions = {
    A: cleanA,
    B: cleanB,
    C: cleanC,
    D: cleanD,
  };

  // Xác định chính xác văn bản nội dung của phương án đúng
  const correctText = cleanOptions[originalCorrectLetter]
    || (q.correctAnswerText ? cleanOptionText(q.correctAnswerText) : '')
    || cleanOptionText(q.options[originalCorrectLetter] || '');

  // 3. Kiểm tra xem câu hỏi có chứa phương án phụ thuộc vị trí không (ví dụ "Cả A và B đều đúng", "Tất cả các đáp án trên")
  if (hasRelativeOptionReferences(cleanOptions)) {
    return {
      ...q,
      question: sanitizeMultipleChoiceStem(q.question),
      options: cleanOptions,
      optionImages: hasAnyOptionImg ? { ...origOptionImages } : q.optionImages,
      answer: originalCorrectLetter,
      correctAnswerText: correctText,
      explanation: q.explanation,
    };
  }

  // 4. Chuẩn bị danh sách 4 phương án kèm hình ảnh (nếu có) và cờ đánh dấu phương án đúng gốc
  const items = [
    { text: cleanA, image: origOptionImages.A, isCorrect: originalCorrectLetter === 'A' },
    { text: cleanB, image: origOptionImages.B, isCorrect: originalCorrectLetter === 'B' },
    { text: cleanC, image: origOptionImages.C, isCorrect: originalCorrectLetter === 'C' },
    { text: cleanD, image: origOptionImages.D, isCorrect: originalCorrectLetter === 'D' },
  ];

  // 5. Thuật toán Fisher-Yates xáo trộn ngẫu nhiên hoàn toàn
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }

  const validLetters = ['A', 'B', 'C', 'D'] as const;
  const newOptions = {
    A: items[0].text,
    B: items[1].text,
    C: items[2].text,
    D: items[3].text,
  };

  const newOptionImages: { A?: string; B?: string; C?: string; D?: string } = {
    A: items[0].image,
    B: items[1].image,
    C: items[2].image,
    D: items[3].image,
  };

  // 6. Cập nhật chữ cái đáp án đúng mới theo đúng vị trí của phương án đúng sau khi tráo
  const correctIndex = items.findIndex(item => item.isCorrect);
  const resolvedCorrectIdx = correctIndex >= 0 ? correctIndex : 0;
  const newAnswerLetter = validLetters[resolvedCorrectIdx];

  return {
    ...q,
    question: sanitizeMultipleChoiceStem(q.question),
    options: newOptions,
    optionImages: hasAnyOptionImg ? newOptionImages : q.optionImages,
    answer: newAnswerLetter,
    correctAnswerText: items[resolvedCorrectIdx].text || correctText,
    explanation: q.explanation,
  };
}

/**
 * Chuẩn hóa phần dẫn câu hỏi trắc nghiệm theo quy tắc sư phạm Bộ GD&ĐT:
 * Đảm bảo cuối câu hỏi trắc nghiệm KHÔNG kết thúc bằng "là gì", "thế nào", "như thế nào", hoặc "là"
 * (kể cả khi kèm dấu ?, :, ., …).
 */
export function sanitizeMultipleChoiceStem(question: string): string {
  if (!question || typeof question !== 'string') return question;
  const trimmed = question.trim();
  if (!trimmed) return trimmed;

  // Nếu câu hỏi có nhiều dòng (VD: chứa đoạn mã Python/C++/HTML/CSS ở giữa),
  // chỉ chuẩn hóa dòng văn bản cuối cùng và giữ nguyên toàn bộ các dòng mã phía trên.
  const lineSplit = trimmed.split(/\r?\n/);
  if (lineSplit.length > 1) {
    const lastIdx = lineSplit.length - 1;
    const lastLine = lineSplit[lastIdx];
    const sanitizedLast = sanitizeSingleLineStem(lastLine);
    if (sanitizedLast === lastLine) return trimmed;
    const prefix = lineSplit.slice(0, lastIdx).join('\n');
    return `${prefix}\n${sanitizedLast}`;
  }

  return sanitizeSingleLineStem(trimmed);
}

function sanitizeSingleLineStem(trimmed: string): string {
  if (!trimmed) return trimmed;

  // Không sửa các dòng kết thúc bằng mã nguồn (thẻ HTML, dấu ;, dấu }, dấu :)
  if (/(?:[>};]|```)$/.test(trimmed)) return trimmed;

  // Bỏ dấu câu ở cuối để kiểm tra từ kết thúc
  const stripped = trimmed.replace(/[?:.…\s]+$/u, '').trim();
  if (!stripped) return trimmed;

  const lowerFirstIfNotAcronym = (s: string): string => {
    const clean = s.trim();
    if (!clean) return clean;
    // Giữ nguyên chữ viết hoa nếu là từ viết tắt (CPU, RAM, HTML, TCP/IP, AI, DNA...) hoặc ký hiệu toán học ($)
    if (/^(\$|[A-ZĐ]{2,})/.test(clean)) return clean;
    return clean.charAt(0).toLowerCase() + clean.slice(1);
  };

  // 1. Kết thúc bằng "là gì" / "là cái gì"
  const laGiMatch = stripped.match(/^(.*?)(?:\s+là\s+(?:cái\s+)?gì)$/iu);
  if (laGiMatch && laGiMatch[1].trim()) {
    const core = laGiMatch[1].trim().replace(/[,;:\s]+$/u, '');
    if (/^(khái niệm|định nghĩa|ý nghĩa|vai trò|mục đích|chức năng|đặc điểm|ưu điểm|nhược điểm|bản chất|tác dụng|nguyên lí|nguyên lý)/iu.test(core)) {
      return `Phương án nào sau đây nêu đúng ${lowerFirstIfNotAcronym(core)}?`;
    }
    return `Phát biểu nào sau đây nêu đúng về ${lowerFirstIfNotAcronym(core)}?`;
  }

  // 2. Kết thúc bằng "như thế nào" hoặc "thế nào"
  const theNaoMatch = stripped.match(/^(.*?)(?:\s+(?:như\s+)?thế\s+nào)$/iu);
  if (theNaoMatch && theNaoMatch[1].trim()) {
    const core = theNaoMatch[1].trim().replace(/[,;:\s]+$/u, '');
    return `Phát biểu nào sau đây mô tả đúng về việc ${lowerFirstIfNotAcronym(core)}?`;
  }

  // 3. Kết thúc bằng chữ "là" đứng độc lập ở cuối câu dẫn (VD: "... là:", "... là?", "... là")
  const laEndMatch = stripped.match(/^(.*?)(?:\s+là)$/iu);
  if (laEndMatch && laEndMatch[1].trim()) {
    const core = laEndMatch[1].trim().replace(/[,;:\s]+$/u, '');
    // Nếu phần trước đã có đại từ nghi vấn ("nào sau đây", "nào dưới đây", "nào") thì chỉ bỏ chữ "là" ở cuối
    if (/\bnào\s+(?:sau|dưới)\s+đây\b/iu.test(core) || /\bnào\b/iu.test(core)) {
      return `${core}?`;
    }
    // Nếu có mệnh đề mở đầu "Trong ..., ..." thì giữ mệnh đề mở đầu cho tự nhiên
    const leadingClause = core.match(/^(Trong\s+[^,]+,\s*)(.+)$/iu);
    if (leadingClause && leadingClause[2].trim()) {
      return `${leadingClause[1]}phương án nào nêu đúng ${lowerFirstIfNotAcronym(leadingClause[2])}?`;
    }
    return `Phương án nào sau đây nêu đúng ${lowerFirstIfNotAcronym(core)}?`;
  }

  return trimmed;
}

/**
 * Xử lý ngẫu nhiên hóa toàn bộ câu hỏi trong đề thi và chuẩn hóa phần dẫn câu hỏi trắc nghiệm
 */
export function randomizeTestAnswers(mcQuestions: MultipleChoiceQuestion[]): MultipleChoiceQuestion[] {
  if (!mcQuestions || !Array.isArray(mcQuestions)) return [];
  return mcQuestions.map(q => randomizeQuestionOptions(q));
}

/**
 * Trộn toàn bộ đề thi (bao gồm đảo thứ tự câu hỏi và đảo các phương án A, B, C, D)
 * Đảm bảo đáp án và lời giải thích luôn đồng nhất 100% với từng câu hỏi
 */
export function shuffleFullExamQuestionsAndOptions(testData: import('../types.ts').Test): import('../types.ts').Test {
  if (!testData) return testData;

  // 1. Trộn câu hỏi trắc nghiệm (bảo toàn nhóm bài đọc/điền khuyết nếu có)
  const indexedMC = (testData.multipleChoiceQuestions || []).map((q, idx) => ({
    originalIndex: typeof q.originalIndex === 'number' ? q.originalIndex : idx,
    originalQuestion: q,
  }));
  const shuffledMC = groupAwareShuffleQuestions(indexedMC, Math.random, true);
  // Xáo trộn phương án cho từng câu
  const newMC = shuffledMC.map(item => randomizeQuestionOptions(item.originalQuestion));

  // 2. Trộn câu hỏi Đúng/Sai và trộn các ý trả lời a, b, c, d (nếu không phụ thuộc vị trí)
  const newTF = [...(testData.trueFalseQuestions || [])];
  for (let i = newTF.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newTF[i], newTF[j]] = [newTF[j], newTF[i]];
  }
  const shuffledTFWithStatements = newTF.map(q => {
    const cleanedStatements = (q.statements || []).map(s => ({
      ...s,
      statement: cleanTFStatementText(s.statement),
    }));
    if (hasRelativeTFStatementReferences(cleanedStatements)) {
      return { ...q, statements: cleanedStatements };
    }
    const shuffledStmts = [...cleanedStatements];
    for (let i = shuffledStmts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledStmts[i], shuffledStmts[j]] = [shuffledStmts[j], shuffledStmts[i]];
    }
    return {
      ...q,
      statements: shuffledStmts,
    };
  });

  return {
    ...testData,
    multipleChoiceQuestions: newMC,
    trueFalseQuestions: shuffledTFWithStatements,
  };
}
