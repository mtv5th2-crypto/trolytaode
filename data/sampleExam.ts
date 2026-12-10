import { Test } from '../types';

export const SAMPLE_INFORMATICS_TEST: Test = {
  title: 'ĐỀ KIỂM TRA ĐỊNH KỲ MÔN TIN HỌC LỚP 10 - GDPT 2018',
  duration: 45,
  multipleChoiceQuestions: [
    {
      question: 'Thiết bị nào sau đây đóng vai trò là bộ nhớ trong của máy tính, dùng để lưu trữ tạm thời dữ liệu và chương trình đang được xử lý?',
      options: {
        A: 'Bộ nhớ RAM (Random Access Memory)',
        B: 'Ổ đĩa cứng SSD (Solid State Drive)',
        C: 'Ổ đĩa quang CD/DVD',
        D: 'Thẻ nhớ flash USB',
      },
      answer: 'A',
      correctAnswerText: 'Bộ nhớ RAM (Random Access Memory)',
      explanation: 'Bộ nhớ trong gồm RAM và ROM. RAM lưu trữ dữ liệu và chương trình đang được CPU thực thi, dữ liệu sẽ bị mất đi khi mất nguồn điện.',
      textbookPage: 'Trang 10 - 15, SGK Tin học 10 (Kết nối tri thức)',
    },
    {
      question: 'Trong hệ nhị phân (Binary System), giá trị của số nhị phân 1010₂ khi đổi sang hệ thập phân (cơ số 10) là bao nhiêu?',
      options: {
        A: '10',
        B: '8',
        C: '12',
        D: '14',
      },
      answer: 'A',
      correctAnswerText: '10',
      explanation: '1010₂ = 1×2³ + 0×2² + 1×2¹ + 0×2⁰ = 8 + 0 + 2 + 0 = 10 trong hệ thập phân.',
      textbookPage: 'Trang 21 - 25, SGK Tin học 10 (Kết nối tri thức)',
    },
    {
      question: 'Hành vi nào dưới đây vi phạm nghiêm trọng luật An toàn thông tin và văn hóa ứng xử trên không gian mạng?',
      options: {
        A: 'Tự ý phát tán mật khẩu, dữ liệu cá nhân của người khác lên mạng xã hội khi chưa được phép',
        B: 'Sử dụng phần mềm diệt virus có bản quyền và cập nhật cơ sở dữ liệu định kỳ',
        C: 'Bật xác thực hai bước (2FA) cho tài khoản thư điện tử và mạng xã hội cá nhân',
        D: 'Kiểm tra kỹ đường dẫn liên kết URL trước khi mở các tệp tin đính kèm từ thư lạ',
      },
      answer: 'A',
      correctAnswerText: 'Tự ý phát tán mật khẩu, dữ liệu cá nhân của người khác lên mạng xã hội khi chưa được phép',
      explanation: 'Tự ý chia sẻ, phát tán thông tin riêng tư, mật khẩu của người khác mà không có sự đồng ý là hành vi vi phạm đạo đức và pháp luật về an ninh mạng.',
      textbookPage: 'Trang 46 - 51, SGK Tin học 10 (Kết nối tri thức)',
    },
    {
      question: 'Trong ngôn ngữ lập trình Python, cú pháp nào sau đây là câu lệnh gán giá trị hợp lệ?',
      options: {
        A: 'tong_diem = 8.5',
        B: '8.5 = tong_diem',
        C: 'tong_diem == 8.5',
        D: 'var tong_diem := 8.5',
      },
      answer: 'A',
      correctAnswerText: 'tong_diem = 8.5',
      explanation: 'Trong Python, toán tử gán là dấu bằng (=) duy nhất, với tên biến nằm ở vế trái và biểu thức giá trị nằm ở vế phải.',
      textbookPage: 'Trang 89 - 93, SGK Tin học 10 (Kết nối tri thức)',
    },
    {
      question: 'Trong Python, kết quả xuất ra màn hình của đoạn mã sau là gì?\nx = 15\nif x % 2 == 0:\n    print("Chan")\nelse:\n    print("Le")',
      options: {
        A: 'Le',
        B: 'Chan',
        C: 'Báo lỗi cú pháp SyntaxError',
        D: 'Không in ra gì cả',
      },
      answer: 'A',
      correctAnswerText: 'Le',
      explanation: 'Phép toán 15 % 2 cho kết quả là 1 (khác 0), do đó điều kiện if sai và chương trình thực thi khối else, in ra chuỗi "Le".',
      textbookPage: 'Trang 99 - 104, SGK Tin học 10 (Kết nối tri thức)',
    },
    {
      question: 'Vòng lặp `for i in range(1, 6):` trong Python sẽ thực hiện lặp với các giá trị của biến i lần lượt là:',
      options: {
        A: '1, 2, 3, 4, 5',
        B: '1, 2, 3, 4, 5, 6',
        C: '0, 1, 2, 3, 4, 5',
        D: '2, 3, 4, 5, 6',
      },
      answer: 'A',
      correctAnswerText: '1, 2, 3, 4, 5',
      explanation: 'Hàm range(start, stop) tạo ra dãy số từ start đến stop - 1. Do đó range(1, 6) sinh các giá trị 1, 2, 3, 4, 5 (dừng trước 6).',
      textbookPage: 'Trang 105 - 109, SGK Tin học 10 (Kết nối tri thức)',
    },
    {
      question: 'Cho danh sách trong Python: `colors = ["do", "cam", "vang", "luc"]`. Phần tử `colors[2]` có giá trị là gì?',
      options: {
        A: '"vang"',
        B: '"cam"',
        C: '"luc"',
        D: '"do"',
      },
      answer: 'A',
      correctAnswerText: '"vang"',
      explanation: 'Chỉ số phần tử trong danh sách Python bắt đầu từ 0: colors[0] là "do", colors[1] là "cam", colors[2] là "vang".',
      textbookPage: 'Trang 115 - 119, SGK Tin học 10 (Kết nối tri thức)',
    },
    {
      question: 'Từ khóa nào trong Python được sử dụng để định nghĩa (khai báo) một hàm tự tạo?',
      options: {
        A: 'def',
        B: 'function',
        C: 'func',
        D: 'procedure',
      },
      answer: 'A',
      correctAnswerText: 'def',
      explanation: 'Trong Python, hàm được bắt đầu định nghĩa bằng từ khóa `def`, tiếp theo là tên hàm và cặp dấu ngoặc đơn chứa tham số.',
      textbookPage: 'Trang 134 - 138, SGK Tin học 10 (Kết nối tri thức)',
    },
  ],
  trueFalseQuestions: [
    {
      scenario: 'Một nhóm học sinh lớp 10 xây dựng chương trình Python quản lý điểm thi của lớp và lưu trữ vào danh sách `diem = [8.0, 9.5, 7.0, 6.5, 10.0]`. Dựa vào kiến thức lập trình Python và xử lý dữ liệu số, hãy xác định tính Đúng/Sai của các nhận định dưới đây:',
      statements: [
        {
          statement: 'Hàm len(diem) trả về số lượng phần tử hiện có trong danh sách là 5.',
          answer: true,
          explanation: 'Hàm len() trả về độ dài (số lượng phần tử) của danh sách, ở đây có đúng 5 điểm số.',
          textbookPage: 'Trang 115 - 119, SGK Tin học 10',
        },
        {
          statement: 'Để thêm điểm mới vào cuối danh sách, ta có thể sử dụng câu lệnh `diem.append(8.5)`.',
          answer: true,
          explanation: 'Phương thức .append() thêm một phần tử vào vị trí cuối cùng của danh sách Python.',
          textbookPage: 'Trang 120 - 124, SGK Tin học 10',
        },
        {
          statement: 'Câu lệnh `diem[5] = 9.0` sẽ cập nhật thành công phần tử cuối cùng của danh sách mà không phát sinh lỗi.',
          answer: false,
          explanation: 'Danh sách có 5 phần tử chỉ có chỉ số từ 0 đến 4. Truy cập `diem[5]` sẽ sinh lỗi IndexError: list assignment index out of range.',
          textbookPage: 'Trang 148 - 152, SGK Tin học 10',
        },
        {
          statement: 'Biểu thức `sum(diem) / len(diem)` tính chính xác giá trị điểm trung bình cộng của cả lớp.',
          answer: true,
          explanation: 'Hàm sum() tính tổng tất cả các phần tử số, chia cho số lượng phần tử len() cho kết quả trung bình cộng.',
          textbookPage: 'Trang 115 - 119, SGK Tin học 10',
        },
      ],
      explanation: 'Câu hỏi kiểm tra kiến thức về kiểu dữ liệu danh sách (list) và các hàm tích hợp trong Python.',
      textbookPage: 'Trang 115 - 124, SGK Tin học 10',
    },
    {
      scenario: 'Bạn Minh là trưởng ban truyền thông của Câu lạc bộ Tin học trường THPT. Trong quá trình xây dựng trang tin của câu lạc bộ, Minh dự định lấy ảnh chụp từ một trang báo mạng mà không ghi nguồn, đồng thời nhận được một đường liên kết tải phần mềm chỉnh sửa ảnh đã bẻ khóa (crack) từ người lạ gửi qua mạng xã hội và phát hiện một thành viên trong nhóm bị bình luận xúc phạm trên diễn đàn lớp. Từ tình huống trên, có các nhận định sau:',
      statements: [
        {
          statement: 'Minh có thể tự do sao chép và đăng lại mọi hình ảnh trên báo mạng lên trang tin câu lạc bộ vì dữ liệu trên Internet đều là tài sản công cộng, không cần xin phép hay ghi nguồn.',
          answer: false,
          explanation: 'Tác phẩm, hình ảnh đều được bảo hộ bản quyền. Sử dụng trái phép là vi phạm luật sở hữu trí tuệ.',
          textbookPage: 'Trang 56 - 61, SGK Tin học 10',
        },
        {
          statement: 'Để bảo vệ tài khoản quản trị trang tin của câu lạc bộ, Minh nên đặt mật khẩu mạnh gồm cả chữ hoa, chữ thường, chữ số và ký tự đặc biệt.',
          answer: true,
          explanation: 'Mật khẩu phức tạp làm giảm đáng kể nguy cơ bị tấn công dò quét brute-force hoặc đoán mật khẩu.',
          textbookPage: 'Trang 46 - 51, SGK Tin học 10',
        },
        {
          statement: 'Việc tải và cài đặt phần mềm bẻ khóa (crack) từ đường liên kết lạ nói trên là biện pháp tiết kiệm chi phí an toàn cho máy tính câu lạc bộ.',
          answer: false,
          explanation: 'Phần mềm bẻ khóa thường chứa mã độc, trojan, mã hóa dữ liệu ransomware đe dọa an ninh thiết bị.',
          textbookPage: 'Trang 46 - 51, SGK Tin học 10',
        },
        {
          statement: 'Trước hành vi bình luận xúc phạm, bạo lực mạng nhắm vào thành viên trong nhóm, Minh cần lưu lại bằng chứng và báo cho thầy cô, gia đình hoặc cơ quan chức năng để phối hợp xử lý.',
          answer: true,
          explanation: 'Kịp thời lên tiếng và phối hợp với người lớn/cơ quan chức năng là kỹ năng phòng ngừa rủi ro trên không gian số.',
          textbookPage: 'Trang 46 - 51, SGK Tin học 10',
        },
      ],
      explanation: 'Câu hỏi kiểm tra kiến thức về đạo đức, pháp luật và văn hóa ứng xử trên môi trường số.',
      textbookPage: 'Trang 46 - 61, SGK Tin học 10',
    },
  ],
  essayQuestions: [
    {
      question: 'Em hãy viết một chương trình ngắn bằng ngôn ngữ Python để nhập vào điểm thi 3 môn (Toán, Văn, Tin) của một học sinh, sau đó tính điểm trung bình và đưa ra thông báo: Nếu điểm trung bình từ 8.0 trở lên thì in "Xếp loại Giỏi", ngược lại in "Cần cố gắng hơn".',
      suggestedAnswer: `# Chương trình Python tính điểm trung bình\ntoan = float(input("Nhập điểm Toán: "))\nvan = float(input("Nhập điểm Văn: "))\ntin = float(input("Nhập điểm Tin học: "))\n\ndtb = (toan + van + tin) / 3\nprint(f"Điểm trung bình: {dtb:.2f}")\n\nif dtb >= 8.0:\n    print("Xếp loại Giỏi")\nelse:\n    print("Cần cố gắng hơn")`,
    },
  ],
};
