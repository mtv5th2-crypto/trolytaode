/**
 * Kho nội dung ôn tập bổ trợ bám sát Yêu cầu cần đạt (YCCĐ) SGK Tin học 10, 11, 12
 * (Bộ sách Kết nối tri thức với cuộc sống - GDPT 2018):
 *  - practicalSteps: Các bước thao tác thực hành cụ thể cho những bài có thực hành.
 *  - commandsAndExamples: Ý nghĩa các câu lệnh (Python, SQL, HTML, CSS) / công thức tính toán
 *    kèm ví dụ minh hoạ dễ hiểu cho học sinh.
 */

export interface LessonReviewEnrichment {
  practicalSteps?: string;
  commandsAndExamples?: string;
}

export const REVIEW_CONTENT_ENRICHMENT: Record<string, Record<number, LessonReviewEnrichment>> = {
  'Lớp 10': {
    1: {
      commandsAndExamples: `• Công thức quy đổi đơn vị đo lượng thông tin:
  - 1 Byte (B) = 8 bit
  - 1 KB = 1024 Byte; 1 MB = 1024 KB; 1 GB = 1024 MB; 1 TB = 1024 GB.
• Ví dụ minh hoạ:
  - Một thẻ nhớ 4 GB có thể chứa tối đa bao nhiêu tệp ảnh dung lượng 2 MB?
  - Giải: Đổi 4 GB = 4 × 1024 MB = 4096 MB. Số tệp ảnh lưu được = 4096 / 2 = 2048 ảnh.`,
    },
    3: {
      commandsAndExamples: `• Quy tắc mã hoá văn bản:
  - Bảng mã ASCII (7 bit / 8 bit): mỗi kí tự tiếng Anh, chữ số, dấu câu chiếm 1 Byte (8 bit). VD: 'A' = 65 (01000001), 'a' = 97 (01100001), '0' = 48 (00110000).
  - Bảng mã Unicode (UTF-8, UTF-16): hỗ trợ tiếng Việt có dấu và đa ngôn ngữ.
• Ví dụ minh hoạ:
  - Biết mã ASCII của kí tự 'A' là 65 (01000001₂), tìm mã của kí tự 'C':
  - Giải: 'C' đứng sau 'A' 2 vị trí → mã thập phân là 65 + 2 = 67 → nhị phân 8 bit là 01000011₂.
  - Chuỗi "TIN10" gồm 5 kí tự ASCII chiếm dung lượng 5 × 1 Byte = 5 Byte = 40 bit.`,
    },
    4: {
      commandsAndExamples: `• Công thức chuyển đổi giữa hệ thập phân (cơ số 10) và hệ nhị phân (cơ số 2):
  1. Đổi Nhị phân → Thập phân: Nhân từng chữ số với 2 lũy thừa vị trí (từ phải sang trái, bắt đầu từ 2⁰) rồi cộng lại.
  2. Đổi Thập phân → Nhị phân: Chia liên tiếp số đó cho 2, lấy số dư viết ngược từ dưới lên trên.
  3. Phép cộng nhị phân cơ bản: 0 + 0 = 0; 0 + 1 = 1; 1 + 0 = 1; 1 + 1 = 10 (viết 0 nhớ 1).
• Ví dụ minh hoạ:
  - VD1 (Đổi 13₁₀ sang nhị phân): 13:2 = 6 dư 1; 6:2 = 3 dư 0; 3:2 = 1 dư 1; 1:2 = 0 dư 1 → viết ngược: 1101₂.
  - VD2 (Đổi 1011₂ sang thập phân): 1×2³ + 0×2² + 1×2¹ + 1×2⁰ = 8 + 0 + 2 + 1 = 11₁₀.
  - VD3 (Cộng nhị phân): 101₂ + 11₂ = 1000₂ (tương ứng 5 + 3 = 8).`,
    },
    5: {
      commandsAndExamples: `• Ý nghĩa các phép toán lôgic (với 1 = Đúng/True, 0 = Sai/False):
  - AND (Và / ∧): Kết quả bằng 1 khi và chỉ khi CẢ HAI toán hạng đều bằng 1 (1 AND 1 = 1; các trường hợp còn lại = 0).
  - OR (Hoặc / ∨): Kết quả bằng 1 khi có ÍT NHẤT MỘT toán hạng bằng 1 (0 OR 0 = 0; các trường hợp còn lại = 1).
  - NOT (Phủ định / ¬): Đảo ngược giá trị (NOT 1 = 0; NOT 0 = 1).
  - XOR: Kết quả bằng 1 khi hai toán hạng KHÁC NHAU (1 XOR 0 = 1; 1 XOR 1 = 0).
• Ví dụ minh hoạ:
  - Cho A = Đúng (1), B = Sai (0). Tính giá trị biểu thức: (A AND B) OR (NOT B).
  - Giải: A AND B = 1 AND 0 = 0; NOT B = NOT 0 = 1 → 0 OR 1 = 1 (Đúng).`,
    },
    6: {
      commandsAndExamples: `• Công thức tính dung lượng tệp ảnh không nén (Bitmap):
  - Dung lượng (bit) = Chiều rộng (pixel) × Chiều cao (pixel) × Độ sâu màu (bit/pixel).
  - Ảnh đen trắng 2 màu dùng 1 bit/pixel; ảnh xám 256 mức dùng 8 bit/pixel; ảnh màu RGB chuẩn dùng 24 bit/pixel (3 Byte/pixel).
• Ví dụ minh hoạ:
  - Tính dung lượng của ảnh màu RGB (24 bit = 3 Byte/pixel) có kích thước 800 × 600 pixel:
  - Giải: Dung lượng = 800 × 600 × 3 Byte = 1.440.000 Byte ≈ 1406 KB ≈ 1,37 MB.`,
    },
    7: {
      practicalSteps: `Bước 1: Kết nối thiết bị số (điện thoại thông minh/máy tính bảng) với máy tính qua cáp USB (chọn chế độ Truyền tệp/File Transfer) hoặc qua Bluetooth.
Bước 2: Mở File Explorer (trên máy tính) để sao chép ảnh, tài liệu giữa hai thiết bị.
Bước 3: Thiết lập bảo mật cơ bản cho thiết bị: bật khóa màn hình (PIN/vân tay), kiểm tra và tắt quyền truy cập không cần thiết của ứng dụng.
Bước 4: Cài đặt đồng bộ/sao lưu dữ liệu quan trọng lên dịch vụ lưu trữ đám mây (Google Drive/iCloud).`,
    },
    10: {
      practicalSteps: `Bước 1: Mở trình duyệt web và truy cập công cụ tìm kiếm (Google) hoặc kho học liệu số.
Bước 2: Nhập từ khoá kết hợp toán tử lọc thông tin: đặt cụm từ chính xác trong dấu ngoặc kép ("..."), lọc theo loại tệp (filetype:pdf) hoặc lọc theo trang web (site:edu.vn).
Bước 3: Khai thác công cụ dịch thuật (Google Translate) để tra cứu tài liệu ngoại ngữ (nhập văn bản hoặc tải tệp tài liệu).
Bước 4: Truy cập và tải/lưu học liệu có trích dẫn nguồn rõ ràng, kiểm tra độ tin cậy của trang web.`,
    },
    12: {
      practicalSteps: `Bước 1: Khởi động Inkscape, tạo tệp mới (File → New) và thiết lập kích thước trang vẽ (File → Document Properties).
Bước 2: Chọn công cụ vẽ hình cơ bản ở thanh bên trái: Hình chữ nhật (R), Hình elip/tròn (E), Hình đa giác/ngôi sao (*). Giữ phím Ctrl khi kéo chuột để vẽ hình vuông/tròn đều.
Bước 3: Tô màu nền (Fill) bằng cách nhấp màu trên bảng màu phía dưới; tô màu viền (Stroke) bằng cách giữ Shift + nhấp màu; mở hộp thoại Fill and Stroke (Ctrl + Shift + F) để chỉnh độ dày nét viền.
Bước 4: Dùng công cụ Select (S) chọn nhiều đối tượng, thực hiện nhóm (Ctrl + G) hoặc bỏ nhóm (Ctrl + Shift + G) và lưu tệp định dạng .svg (Ctrl + S).`,
    },
    13: {
      practicalSteps: `Bước 1: Vẽ các đối tượng hình khối cơ bản cần thiết và dùng công cụ Select (S) để chọn, nhân bản đối tượng (Ctrl + D) hoặc lật ngang (H) / lật dọc (V).
Bước 2: Căn chỉnh vị trí các đối tượng bằng bảng Align and Distribute (Ctrl + Shift + A).
Bước 3: Chọn đồng thời 2 đối tượng chồng nhau, vào bảng chọn Path để thực hiện các phép ghép hình:
  - Union (Ctrl + +): Hợp hai hình thành một.
  - Difference (Ctrl + -): Lấy hình dưới trừ đi phần giao với hình trên.
  - Intersection (Ctrl + *): Lấy phần giao chung của hai hình.
  - Exclusion (Ctrl + ^): Lấy phần không giao nhau; Division (Ctrl + /): Cắt hình dưới theo đường viền hình trên.
Bước 4: Sắp xếp thứ tự lớp trên/dưới bằng phím Page Up / Page Down hoặc Home / End.`,
    },
    14: {
      practicalSteps: `Bước 1: Vẽ đường tự do hoặc đường cong bằng công cụ Pen/Bezier (B): nhấp chuột tạo đoạn thẳng, nhấp-kéo chuột tạo đường cong, nhấn Enter để kết thúc.
Bước 2: Chọn công cụ Edit paths by nodes (N) để chỉnh sửa điểm neo (node trơn, node góc) và kéo các tay điều khiển để uốn đường cong theo ý muốn.
Bước 3: Tạo văn bản bằng công cụ Text (T), gõ nội dung và chọn phông chữ, cỡ chữ trên thanh điều khiển.
Bước 4: Đặt chữ uốn theo đường cong: chọn đồng thời đối tượng văn bản và đối tượng đường → vào bảng chọn Text → chọn Put on Path (muốn hủy chọn Text → Remove from Path).`,
    },
    15: {
      practicalSteps: `Bước 1: Kiểm tra bố cục tổng thể, căn lề, màu sắc chuyển sắc (Gradient - phím G) và thứ tự chồng lớp giữa các chi tiết thiết kế.
Bước 2: Nhóm toàn bộ sản phẩm hoàn chỉnh (Ctrl + A → Ctrl + G) và đặt vừa khung trang vẽ.
Bước 3: Lưu bản gốc vector để chỉnh sửa sau: File → Save As → chọn định dạng .svg.
Bước 4: Xuất sản phẩm ra tệp ảnh sử dụng thực tế: File → Export (Ctrl + Shift + E) → chọn vùng xuất (Page / Selection), đặt độ phân giải DPI (96–300 dpi), chọn định dạng PNG và nhấn Export.`,
    },
    16: {
      practicalSteps: `Bước 1: Mở môi trường lập trình Python (IDLE / Thonny / VS Code).
Bước 2: Thử nghiệm lệnh đơn ở chế độ gõ lệnh trực tiếp (Interactive Shell có dấu nhắc >>>).
Bước 3: Chuyển sang chế độ soạn thảo chương trình: chọn File → New File, viết mã nguồn và lưu tệp với phần mở rộng .py (Ctrl + S).
Bước 4: Nhấn phím F5 (hoặc Run → Run Module) để chạy chương trình và quan sát kết quả ở cửa sổ Shell.`,
      commandsAndExamples: `• Ý nghĩa các lệnh đầu tiên trong Python:
  - print(...): In văn bản hoặc giá trị biểu thức ra màn hình.
  - # nội dung: Dòng chú thích (Python bỏ qua khi chạy).
• Ví dụ minh hoạ:
  # Chương trình chào mừng và tính phép toán đơn giản
  print("Xin chào Tin học 10!")
  print("Tổng 15 + 25 =", 15 + 25)
  → Kết quả:
  Xin chào Tin học 10!
  Tổng 15 + 25 = 40`,
    },
    17: {
      commandsAndExamples: `• Ý nghĩa lệnh gán và các phép toán số học trong Python:
  - <tên_biến> = <giá_trị>: Gán giá trị cho biến (tên biến chỉ gồm chữ cái, chữ số, dấu _; không bắt đầu bằng số và không trùng từ khoá).
  - Phép toán: + (cộng), - (trừ), * (nhân), / (chia thực), // (chia lấy phần nguyên), % (chia lấy phần dư), ** (lũy thừa).
• Ví dụ minh hoạ:
  a = 17
  b = 5
  print("Chia thực:", a / b)        # Kết quả: 3.4
  print("Chia nguyên:", a // b)     # Kết quả: 3
  print("Chia lấy dư:", a % b)      # Kết quả: 2
  print("Lũy thừa 2^3:", 2 ** 3)    # Kết quả: 8`,
    },
    18: {
      commandsAndExamples: `• Ý nghĩa các lệnh vào/ra và chuyển đổi kiểu dữ liệu:
  - input("Lời nhắc"): Nhập dữ liệu từ bàn phím, LUÔN trả về kiểu xâu kí tự (str).
  - int(x) / float(x) / str(x): Chuyển x sang số nguyên / số thực / xâu kí tự.
  - type(x): Kiểm tra kiểu dữ liệu của biến x.
  - print(a, b, sep=" ", end="\\n"): In nhiều giá trị ra màn hình.
• Ví dụ minh hoạ (Nhập chiều dài, chiều rộng và tính diện tích hình chữ nhật):
  dai = float(input("Nhập chiều dài: "))
  rong = float(input("Nhập chiều rộng: "))
  dien_tich = dai * rong
  print("Diện tích hình chữ nhật là:", dien_tich)
  → Nếu nhập dai = 5, rong = 3.5 → In ra: Diện tích hình chữ nhật là: 17.5`,
    },
    19: {
      commandsAndExamples: `• Ý nghĩa cấu trúc rẽ nhánh và toán tử so sánh/lôgic:
  - if <điều_kiện>: Thực hiện khối lệnh thụt lề nếu điều kiện đúng (True).
  - else: Thực hiện khi điều kiện if sai (False).
  - elif <điều_kiện_2>: Kiểm tra thêm điều kiện tiếp theo khi các điều kiện trước sai.
  - Toán tử so sánh: == (bằng), != (khác), >, >=, <, <=; Toán tử lôgic: and, or, not.
• Ví dụ minh hoạ (Kiểm tra xếp loại theo điểm trung bình):
  diem = float(input("Nhập điểm TB: "))
  if diem >= 8.0:
      print("Xếp loại: Tốt")
  elif diem >= 6.5:
      print("Xếp loại: Khá")
  else:
      print("Xếp loại: Đạt / Cần cố gắng")
  → Nếu nhập 7.5 → In ra: Xếp loại: Khá`,
    },
    20: {
      commandsAndExamples: `• Ý nghĩa câu lệnh lặp với số lần biết trước (for):
  - for i in range(n): Lặp với biến i chạy từ 0 đến n - 1.
  - for i in range(start, stop, step): i chạy từ start đến nhỏ hơn stop với bước nhảy step.
• Ví dụ minh hoạ (Tính tổng các số chẵn từ 2 đến 10):
  S = 0
  for i in range(2, 11, 2):
      S = S + i
  print("Tổng số chẵn từ 2 đến 10 là:", S)
  → Giải thích: i lần lượt nhận 2, 4, 6, 8, 10 → S = 2 + 4 + 6 + 8 + 10 = 30.`,
    },
    21: {
      commandsAndExamples: `• Ý nghĩa câu lệnh lặp với số lần chưa biết trước (while):
  - while <điều_kiện>: Lặp lại khối lệnh chừng nào <điều_kiện> còn Đúng (True). Phải có lệnh cập nhật biến để điều kiện dần trở thành Sai (tránh lặp vô hạn).
• Ví dụ minh hoạ (Tìm số tự nhiên n nhỏ nhất sao cho tổng 1 + 2 + ... + n > 20):
  S = 0
  n = 0
  while S <= 20:
      n = n + 1
      S = S + n
  print("n nhỏ nhất =", n, "với tổng S =", S)
  → Giải thích: 1+2+3+4+5+6 = 21 > 20 → In ra: n nhỏ nhất = 6 với tổng S = 21.`,
    },
    22: {
      commandsAndExamples: `• Ý nghĩa các thao tác cơ bản với kiểu danh sách (list):
  - A = [gt0, gt1, ...]: Khởi tạo danh sách; chỉ số phần tử bắt đầu từ 0 (A[0], A[1], ...).
  - len(A): Trả về số lượng phần tử của danh sách A.
  - A[i] = x: Thay đổi giá trị phần tử tại chỉ số i.
  - for x in A: Duyệt lần lượt từng phần tử x trong danh sách A.
• Ví dụ minh hoạ (Tính tổng và điểm trung bình của danh sách điểm):
  diem = [8.0, 7.5, 9.0, 7.5]
  tong = 0
  for d in diem:
      tong = tong + d
  print("Số môn:", len(diem), "| Điểm TB:", tong / len(diem))
  → Kết quả: Số môn: 4 | Điểm TB: 8.0`,
    },
    23: {
      commandsAndExamples: `• Ý nghĩa các phương thức & lệnh làm việc với danh sách:
  - A.append(x): Thêm phần tử x vào CUỐI danh sách.
  - A.insert(k, x): Chèn phần tử x vào vị trí chỉ số k.
  - A.remove(x): Xoá phần tử đầu tiên có giá trị bằng x.
  - del A[k] hoặc A.pop(k): Xoá phần tử tại chỉ số k.
  - A.clear(): Xoá toàn bộ phần tử thành danh sách rỗng [].
  - x in A: Kiểm tra x có nằm trong danh sách A hay không (trả về True/False).
• Ví dụ minh hoạ:
  ds = ["An", "Bình", "Chi"]
  ds.append("Dũng")       # ["An", "Bình", "Chi", "Dũng"]
  ds.insert(1, "Hà")      # ["An", "Hà", "Bình", "Chi", "Dũng"]
  ds.remove("Bình")       # ["An", "Hà", "Chi", "Dũng"]
  print("Chi" in ds, len(ds))  # Kết quả: True 4`,
    },
    24: {
      commandsAndExamples: `• Ý nghĩa các thao tác cơ bản với xâu kí tự (str):
  - s[i]: Truy cập kí tự ở vị trí chỉ số i (tính từ 0). Xâu là kiểu bất biến (không sửa trực tiếp s[i] = ...).
  - len(s): Trả về độ dài (số kí tự, tính cả dấu cách) của xâu s.
  - s1 + s2: Nối hai xâu; s * k: Lặp xâu s k lần.
  - x in s: Kiểm tra xâu con x có xuất hiện trong xâu s hay không.
• Ví dụ minh hoạ (Đếm số kí tự chữ số trong xâu):
  s = "Tin10A2"
  dem = 0
  for ch in s:
      if "0" <= ch <= "9":
          dem = dem + 1
  print("Độ dài:", len(s), "| Số chữ số:", dem)
  → Kết quả: Độ dài: 7 | Số chữ số: 3`,
    },
    25: {
      commandsAndExamples: `• Ý nghĩa một số lệnh xử lí xâu kí tự thường dùng:
  - s.find(sub): Trả về vị trí xuất hiện đầu tiên của xâu con sub trong s (trả về -1 nếu không thấy).
  - s.split(sep): Tách xâu s thành danh sách các từ theo dấu phân cách sep (mặc định là dấu cách).
  - sep.join(list): Ghép danh sách các xâu thành một xâu duy nhất, ngăn cách bởi sep.
  - s.replace(cu, moi): Thay thế xâu con cu bằng moi.
• Ví dụ minh hoạ:
  ho_ten = "Nguyễn Minh Anh"
  cac_tu = ho_ten.split()             # ["Nguyễn", "Minh", "Anh"]
  print("Tên:", cac_tu[-1])           # Kết quả: Tên: Anh
  print("Vị trí 'Minh':", ho_ten.find("Minh"))  # Kết quả: 7
  print("-".join(cac_tu))             # Kết quả: Nguyễn-Minh-Anh`,
    },
    26: {
      commandsAndExamples: `• Ý nghĩa cú pháp định nghĩa và gọi hàm trong Python:
  - def ten_ham(tham_so): Định nghĩa hàm mới giúp tái sử dụng mã nguồn.
  - return <giá_trị>: Trả kết quả về cho nơi gọi hàm và kết thúc hàm. Nếu không có return, hàm trả về None.
• Ví dụ minh hoạ (Viết hàm tính chu vi hình chữ nhật và gọi sử dụng):
  def chu_vi_hcn(a, b):
      return 2 * (a + b)

  kq = chu_vi_hcn(6, 4)
  print("Chu vi =", kq)
  → Kết quả: Chu vi = 20`,
    },
    27: {
      commandsAndExamples: `• Phân biệt Tham số và Đối số khi gọi hàm:
  - Tham số (parameter): Biến khai báo trong ngoặc của dòng def ten_ham(x, y):.
  - Đối số (argument): Giá trị cụ thể truyền vào khi gọi hàm ten_ham(5, 10). Số lượng và thứ tự đối số phải tương ứng với tham số.
• Ví dụ minh hoạ (Hàm kiểm tra số chia hết cho k):
  def chia_het(n, k):      # n, k là tham số
      return n % k == 0

  print(chia_het(15, 3))   # 15, 3 là đối số → True
  print(chia_het(15, 4))   # 15, 4 là đối số → False`,
    },
    28: {
      commandsAndExamples: `• Ý nghĩa phạm vi của biến và từ khoá global:
  - Biến cục bộ (local): Khai báo bên trong hàm, chỉ dùng được trong hàm đó.
  - Biến toàn cục (global): Khai báo ngoài hàm, dùng được ở mọi nơi; muốn THAY ĐỔI giá trị biến toàn cục bên trong hàm phải khai báo global <tên_biến>.
• Ví dụ minh hoạ:
  tong = 10            # Biến toàn cục
  def tang_them(x):
      global tong      # Cho phép sửa biến toàn cục tong
      tong = tong + x
  tang_them(5)
  print(tong)          # Kết quả: 15`,
    },
    29: {
      commandsAndExamples: `• Ý nghĩa các nhóm lỗi chương trình thường gặp trong Python:
  1. Lỗi cú pháp (SyntaxError): Viết sai quy tắc ngôn ngữ (thiếu dấu :, thiếu ngoặc, thụt lề sai). Chương trình không thể chạy.
  2. Lỗi ngoại lệ khi chạy (Runtime Error):
     - ZeroDivisionError: Chia cho 0 (VD: 5 / 0).
     - NameError: Dùng biến chưa được gán giá trị.
     - TypeError: Thực hiện phép toán trên hai kiểu không tương thích (VD: "10" + 5).
     - ValueError: Ép kiểu dữ liệu không hợp lệ (VD: int("abc")).
     - IndexError: Truy cập chỉ số vượt quá độ dài danh sách/xâu.
  3. Lỗi ngữ nghĩa (Logic Error): Chương trình chạy không báo lỗi nhưng cho kết quả sai (VD: viết chu_vi = a + b * 2 thay vì (a + b) * 2).`,
    },
    30: {
      practicalSteps: `Bước 1: Đọc kỹ yêu cầu bài toán và chuẩn bị nhiều bộ dữ liệu kiểm thử (test-case): trường hợp bình thường, trường hợp biên (0, số âm, danh sách rỗng).
Bước 2: Chạy chương trình với từng bộ test và đối chiếu kết quả thực tế với kết quả mong đợi.
Bước 3: Nếu phát hiện lỗi, chèn câu lệnh print() in giá trị biến trung gian hoặc đặt điểm dừng (Breakpoint) và chạy từng bước (Step Over) để khoanh vùng dòng gây lỗi.
Bước 4: Sửa lỗi và chạy lại toàn bộ các bộ test để xác nhận chương trình đúng hoàn toàn.`,
      commandsAndExamples: `• Ví dụ minh hoạ gỡ lỗi ngữ nghĩa:
  # Code lỗi: tính trung bình cộng 2 số a, b
  a, b = 6, 8
  tb = a + b / 2      # Sai: ra 10.0 vì chia thực hiện trước cộng!
  # Sửa đúng:
  tb = (a + b) / 2    # Đúng: ra 7.0`,
    },
    31: {
      practicalSteps: `Bước 1: Phân tích bài toán: xác định rõ Đầu vào (Input), Đầu ra (Output) và công thức/thuật toán xử lí.
Bước 2: Tạo tệp chương trình Python mới (.py), viết hàm xử lí chính và phần nhập/xuất dữ liệu.
Bước 3: Chạy chương trình với ít nhất 3 bộ test khác nhau để kiểm tra tính đúng đắn.
Bước 4: Cải tiến chú thích, định dạng kết quả rõ ràng và lưu hoàn chỉnh.`,
      commandsAndExamples: `• Ví dụ minh hoạ (Đếm số học sinh đạt điểm >= 8.0 trong danh sách):
  def dem_gioi(ds_diem):
      dem = 0
      for d in ds_diem:
          if d >= 8.0:
              dem += 1
      return dem

  ds = [7.5, 8.5, 9.0, 6.5, 8.0]
  print("Số học sinh đạt từ 8.0 trở lên:", dem_gioi(ds))  # Kết quả: 3`,
    },
    32: {
      commandsAndExamples: `• Bảng tóm tắt lệnh Python cốt lõi cần nhớ:
  - Vào/ra: x = int(input()), print(x)
  - Rẽ nhánh: if <đk>: ... elif <đk2>: ... else: ...
  - Lặp: for i in range(a, b, c): ... | while <đk>: ...
  - Danh sách & Xâu: len(), append(), remove(), split(), join(), find()
  - Hàm: def ten_ham(tham_so): ... return kq
• Ví dụ tổng hợp (Tính tổng các số lẻ trong danh sách nhập từ bàn phím):
  ds = [int(x) for x in input("Nhập dãy số cách nhau dấu cách: ").split()]
  tong_le = 0
  for so in ds:
      if so % 2 != 0:
          tong_le += so
  print("Tổng các số lẻ =", tong_le)
  → Nếu nhập "2 5 4 7 3" → In ra: Tổng các số lẻ = 15`,
    },
  },

  'Lớp 11': {
    2: {
      practicalSteps: `Bước 1: Mở trình quản lí tệp (File Explorer trên Windows hoặc ứng dụng Tệp trên điện thoại).
Bước 2: Tạo cấu trúc thư mục học tập theo môn học (New Folder), đổi tên (F2/Rename), sao chép (Ctrl + C / Ctrl + V) và di chuyển tệp (Ctrl + X / Ctrl + V).
Bước 3: Sử dụng thanh tìm kiếm để lọc tệp theo tên hoặc phần mở rộng (VD: *.docx, *.pdf).
Bước 4: Kiểm tra dung lượng ổ đĩa, dọn rác (Disk Cleanup / Recycle Bin) và xem cấu hình hệ thống trong Settings → System.`,
    },
    4: {
      commandsAndExamples: `• Bảng chân trị cổng lôgic & Phép cộng nhị phân 1 bit (mạch cộng nửa Half-Adder):
  - Cổng AND (x ∧ y): 1 khi x=1 và y=1.
  - Cổng OR (x ∨ y): 1 khi ít nhất một đầu vào = 1.
  - Cổng NOT (¬x): đảo 0 ↔ 1.
  - Cổng XOR (x ⊕ y): 1 khi x ≠ y.
  - Phép cộng 2 bit x + y: Tổng S = x XOR y; Số nhớ C = x AND y.
• Ví dụ minh hoạ:
  - Tính đầu ra mạch cộng khi x = 1, y = 1:
  - Giải: Tổng S = 1 XOR 1 = 0; Số nhớ C = 1 AND 1 = 1 → Kết quả cộng là 10₂ (= 2₁₀).`,
    },
    5: {
      practicalSteps: `Bước 1: Xác định đúng chuẩn cổng kết nối (USB, HDMI, VGA, giắc âm thanh 3.5mm) hoặc chuẩn không dây (Bluetooth, Wi-Fi).
Bước 2: Kết nối vật lí thiết bị ngoại vi (máy in, màn hình ngoài, loa) vào đúng cổng trên máy tính hoặc bật chế độ ghép đôi (Pairing) với Bluetooth.
Bước 3: Vào Settings → Bluetooth & devices (hoặc Printers & scanners) để thêm thiết bị và cài đặt trình điều khiển (Driver) nếu cần.
Bước 4: Chọn chế độ hiển thị màn hình ngoài (Windows + P: Duplicate / Extend) hoặc in thử trang kiểm tra (Print Test Page).`,
    },
    6: {
      practicalSteps: `Bước 1: Đăng nhập dịch vụ lưu trữ đám mây (Google Drive / OneDrive).
Bước 2: Tạo thư mục mới (+ Mới → Thư mục mới) và tải tệp/thư mục từ máy tính lên (+ Mới → Tải tệp lên).
Bước 3: Nhấp chuột phải vào tệp/thư mục → chọn Chia sẻ (Share) → nhập email người nhận hoặc bật chia sẻ qua đường liên kết.
Bước 4: Chọn đúng quyền truy cập phù hợp: Người xem (Viewer), Người nhận xét (Commenter) hoặc Người chỉnh sửa (Editor) → nhấn Xong.`,
    },
    7: {
      practicalSteps: `Bước 1: Xác định rõ từ khoá cốt lõi của vấn đề cần tìm.
Bước 2: Sử dụng toán tử tìm kiếm nâng cao trên Google để thu hẹp kết quả:
  - "..." : tìm cụm từ chính xác (VD: "cơ sở dữ liệu quan hệ").
  - filetype:pdf : chỉ tìm tệp PDF.
  - site:gov.vn hoặc site:edu.vn : chỉ tìm trong tên miền tin cậy.
  - Dấu trừ (-từ) : loại trừ kết quả chứa từ không mong muốn.
Bước 3: Thực hành tìm kiếm bằng giọng nói (biểu tượng micro) và tìm kiếm bằng hình ảnh (Google Lens).
Bước 4: Đánh giá độ tin cậy của kết quả (nguồn tác giả, thời gian đăng tải, đối chiếu chéo).`,
    },
    8: {
      practicalSteps: `Bước 1: Trong Gmail, tạo nhãn phân loại thư (Nhãn → Tạo nhãn mới) và thiết lập bộ lọc tự động gắn nhãn cho thư đến theo địa chỉ người gửi hoặc tiêu đề.
Bước 2: Soạn email đúng chuẩn: phân biệt To (người nhận chính), CC (đồng gửi công khai), BCC (đồng gửi ẩn danh), đính kèm tệp và đặt tiêu đề rõ ràng.
Bước 3: Trên mạng xã hội, vào Cài đặt quyền riêng tư → giới hạn đối tượng xem bài viết (Bạn bè / Chỉ mình tôi), bật phê duyệt gắn thẻ và kiểm soát người nhắn tin.
Bước 4: Thực hành chặn/báo cáo tài khoản giả mạo hoặc thư rác (Spam/Phishing).`,
    },
    13: {
      commandsAndExamples: `• Cấu trúc & Ví dụ minh hoạ Cơ sở dữ liệu quan hệ (Quản lí âm nhạc - SGK Tin 11):
  - Bảng nhacsi(idNhacsi [PK], tenNhacsi)
  - Bảng bannhac(idBannhac [PK], tenBannhac, idNhacsi [FK])
  - Trong đó:
    + Khoá chính (Primary Key - PK): idNhacsi xác định duy nhất mỗi nhạc sĩ (không trùng lặp, không rỗng NULL).
    + Khoá ngoài (Foreign Key - FK): idNhacsi trong bảng bannhac tham chiếu tới idNhacsi trong bảng nhacsi để liên kết mỗi bản nhạc với đúng tác giả của nó.`,
    },
    14: {
      commandsAndExamples: `• Ý nghĩa các nhóm câu lệnh SQL cốt lõi:
  1. DDL (Định nghĩa dữ liệu):
     - CREATE DATABASE <tên_csdl>; → Tạo cơ sở dữ liệu mới.
     - CREATE TABLE <tên_bảng> (...); → Tạo bảng với tên cột, kiểu dữ liệu, PRIMARY KEY, FOREIGN KEY.
  2. DML (Cập nhật dữ liệu):
     - INSERT INTO <bảng> VALUES (...); → Thêm bản ghi mới.
     - UPDATE <bảng> SET <cột>=<giá_trị> WHERE <đk>; → Sửa dữ liệu thỏa điều kiện.
     - DELETE FROM <bảng> WHERE <đk>; → Xoá bản ghi thỏa điều kiện.
  3. DQL (Truy vấn dữ liệu):
     - SELECT <cột> FROM <bảng> WHERE <đk> ORDER BY <cột> ASC|DESC; → Lấy dữ liệu, lọc theo điều kiện và sắp xếp.
     - INNER JOIN ... ON ... → Nối dữ liệu từ nhiều bảng liên kết.
• Ví dụ minh hoạ:
  SELECT tenBannhac FROM bannhac WHERE idNhacsi = 1 ORDER BY tenBannhac ASC;
  → Ý nghĩa: Lấy tên tất cả bản nhạc của nhạc sĩ có mã 1, sắp xếp theo thứ tự tăng dần A → Z.`,
    },
    17: {
      practicalSteps: `Bước 1: Khởi động dịch vụ máy chủ CSDL (MySQL / MariaDB) trên máy tính.
Bước 2: Mở phần mềm HeidiSQL, nhấn Mới (New) để tạo phiên kết nối mới.
Bước 3: Nhập thông tin kết nối: Tên máy chủ/IP (127.0.0.1), Người dùng (root), Mật khẩu, Cổng (3306).
Bước 4: Nhấn Mở (Open) để đăng nhập vào giao diện quản trị CSDL và kiểm tra danh sách các CSDL hiện có ở khung bên trái.`,
    },
    18: {
      practicalSteps: `Bước 1: Đọc bài toán quản lí, liệt kê các đối tượng cần lưu trữ thành từng bảng (VD: nhacsi, casi, bannhac, banthuam).
Bước 2: Xác định các thuộc tính (cột) cho mỗi bảng và chọn kiểu dữ liệu phù hợp (INT cho mã số nguyên, VARCHAR(n) cho chuỗi kí tự, DATE cho ngày tháng).
Bước 3: Chọn trường làm Khoá chính (PRIMARY KEY - đảm bảo duy nhất, thường dùng mã ID tự tăng AUTO_INCREMENT) và các khoá cấm trùng lặp (UNIQUE).
Bước 4: Xác định các Khoá ngoài (FOREIGN KEY) biểu diễn mối liên kết giữa các bảng.`,
    },
    19: {
      practicalSteps: `Bước 1: Trên HeidiSQL, nhấp chuột phải vào vùng danh sách CSDL → Tạo mới → Cơ sở dữ liệu → đặt tên (VD: music) và chọn bảng mã utf8mb4_unicode_ci.
Bước 2: Nhấp chuột phải vào CSDL vừa tạo → Tạo mới → Bảng → đặt tên bảng (VD: nhacsi).
Bước 3: Nhấn Thêm để khai báo từng cột (tên cột, kiểu dữ liệu INT/VARCHAR, không cho phép NULL, đánh dấu AUTO_INCREMENT nếu cần).
Bước 4: Nhấp chuột phải vào cột mã → Tạo mới chỉ mục → PRIMARY để đặt làm khoá chính → nhấn Lưu (Ctrl + S).`,
      commandsAndExamples: `• Câu lệnh SQL tương đương & Ví dụ minh hoạ:
  CREATE DATABASE music;
  CREATE TABLE nhacsi (
      idNhacsi INT AUTO_INCREMENT PRIMARY KEY,
      tenNhacsi VARCHAR(255) NOT NULL
  );
  → Ý nghĩa: Tạo bảng nhacsi gồm mã nhạc sĩ tự động tăng làm khoá chính và tên nhạc sĩ không được để trống.`,
    },
    20: {
      practicalSteps: `Bước 1: Tạo bảng con (VD: bannhac) với đầy đủ các cột, trong đó có cột khoá ngoài (idNhacsi) CÙNG KIỂU DỮ LIỆU với khoá chính của bảng cha (nhacsi).
Bước 2: Mở thẻ Khoá ngoài (Foreign keys) của bảng con trên HeidiSQL → nhấn Thêm.
Bước 3: Chọn Cột (idNhacsi), Bảng tham chiếu (nhacsi), Cột tham chiếu (idNhacsi).
Bước 4: Nhấn Lưu để kích hoạt ràng buộc toàn vẹn tham chiếu giữa hai bảng.`,
      commandsAndExamples: `• Câu lệnh SQL tạo bảng có khoá ngoài & Ví dụ:
  CREATE TABLE bannhac (
      idBannhac INT AUTO_INCREMENT PRIMARY KEY,
      tenBannhac VARCHAR(255) NOT NULL,
      idNhacsi INT,
      FOREIGN KEY (idNhacsi) REFERENCES nhacsi(idNhacsi)
  );
  → Ý nghĩa: Mọi giá trị idNhacsi nhập vào bảng bannhac bắt buộc phải đã tồn tại trong bảng nhacsi.`,
    },
    21: {
      practicalSteps: `Bước 1: Chọn bảng cần nhập liệu trên HeidiSQL → chuyển sang thẻ Dữ liệu (Data).
Bước 2: Nhấn phím Insert (hoặc nút dấu + xanh) để thêm dòng mới, nhập giá trị vào các ô rồi nhấn Enter để lưu.
Bước 3: Muốn sửa, nhấp đúp trực tiếp vào ô cần sửa; muốn xoá, chọn dòng và nhấn phím Delete (hoặc nút dấu - đỏ).
Bước 4: Mở thẻ Truy vấn (Query), gõ câu lệnh SELECT để lọc/sắp xếp dữ liệu và nhấn F9 để thực thi.`,
      commandsAndExamples: `• Ý nghĩa câu lệnh cập nhật & truy vấn + Ví dụ:
  INSERT INTO nhacsi(tenNhacsi) VALUES ('Văn Cao'), ('Đỗ Nhuận');
  UPDATE nhacsi SET tenNhacsi = 'Phạm Tuyên' WHERE idNhacsi = 2;
  DELETE FROM nhacsi WHERE idNhacsi = 3;
  SELECT * FROM nhacsi ORDER BY tenNhacsi ASC;
  → Lưu ý: Luôn ghi mệnh đề WHERE khi dùng UPDATE hoặc DELETE để tránh sửa/xoá toàn bộ bảng!`,
    },
    22: {
      practicalSteps: `Bước 1: Luôn nhập dữ liệu cho BẢNG CHA trước (VD: nhập danh sách nhạc sĩ vào bảng nhacsi và ca sĩ vào bảng casi).
Bước 2: Sau đó mới nhập dữ liệu cho BẢNG CON có khoá ngoài (VD: bảng bannhac, banthuam); chọn đúng giá trị mã khoá ngoài có sẵn từ danh sách thả xuống trên HeidiSQL.
Bước 3: Khi muốn xoá một bản ghi ở bảng cha, kiểm tra và xoá (hoặc cập nhật) các bản ghi liên quan ở bảng con trước để không vi phạm ràng buộc khoá ngoài.`,
      commandsAndExamples: `• Ví dụ minh hoạ ràng buộc tham chiếu:
  -- Hợp lệ (giả sử idNhacsi = 1 đã tồn tại trong bảng nhacsi):
  INSERT INTO bannhac(tenBannhac, idNhacsi) VALUES ('Tiến quân ca', 1);
  -- Bị từ chối (báo lỗi Foreign Key) nếu idNhacsi = 999 chưa có trong bảng nhacsi!`,
    },
    23: {
      practicalSteps: `Bước 1: Xác định các bảng cần lấy thông tin và cặp cột liên kết (Khoá chính bảng cha = Khoá ngoài bảng con).
Bước 2: Mở thẻ Truy vấn (Query) trên HeidiSQL.
Bước 3: Viết câu lệnh SELECT kết hợp INNER JOIN ... ON ... (thêm WHERE nếu có điều kiện lọc và ORDER BY nếu cần sắp xếp).
Bước 4: Nhấn F9 chạy truy vấn và kiểm tra bảng kết quả trả về.`,
      commandsAndExamples: `• Ý nghĩa lệnh INNER JOIN & Ví dụ minh hoạ:
  SELECT bannhac.tenBannhac, nhacsi.tenNhacsi
  FROM bannhac
  INNER JOIN nhacsi ON bannhac.idNhacsi = nhacsi.idNhacsi
  WHERE nhacsi.tenNhacsi = 'Văn Cao'
  ORDER BY bannhac.tenBannhac ASC;
  → Ý nghĩa: Kết nối bảng bannhac với bảng nhacsi theo mã idNhacsi để hiển thị tên bản nhạc kèm tên tác giả 'Văn Cao'.`,
    },
    24: {
      practicalSteps: `Bước 1 (Sao lưu - Backup): Trên HeidiSQL, chọn Các công cụ (Tools) → Xuất cơ sở dữ liệu dưới dạng SQL (Export database as SQL).
Bước 2: Tích chọn CSDL và các bảng cần sao lưu, chọn tùy chọn tạo bảng (Create) và chèn dữ liệu (Insert), chọn tệp .sql đích → nhấn Xuất (Export).
Bước 3 (Phục hồi - Restore): Chọn Tập tin (File) → Chạy tệp SQL (Run SQL file) → chọn tệp .sql đã sao lưu.
Bước 4: Nhấn Mở để thực thi toàn bộ kịch bản SQL và làm mới (F5) kiểm tra dữ liệu đã được khôi phục đầy đủ.`,
    },
    25: {
      practicalSteps: `Bước 1: Mở tệp ảnh cần chỉnh sửa trên GIMP (File → Open).
Bước 2: Cắt ảnh: chọn công cụ Crop (Shift + C), kéo khung vùng giữ lại → nhấn Enter.
Bước 3: Xoay/lật ảnh: dùng công cụ Rotate (Shift + R) hoặc Flip (Shift + F); thay đổi kích thước ảnh: Image → Scale Image (nhập Width/Height mới).
Bước 4: Lưu bản thiết kế nhiều lớp: File → Save (.xcf); xuất ảnh thành phẩm: File → Export As → đặt đuôi .jpg hoặc .png.`,
    },
    26: {
      practicalSteps: `Bước 1: Tinh chỉnh ánh sáng & màu sắc: vào menu Colors → chọn Brightness-Contrast (độ sáng/tương phản), Color Balance (cân bằng màu) hoặc Hue-Saturation (sắc độ/độ bão hoà).
Bước 2: Chọn vùng cần xử lí riêng bằng công cụ chọn: Rectangle Select (R), Ellipse Select (E), Free Select (F) hoặc Fuzzy Select (U - chọn theo vùng màu đồng nhất).
Bước 3: Thực hiện thao tác chỉnh màu, làm mờ hoặc sao chép chỉ tác động bên trong vùng chọn.
Bước 4: Hủy vùng chọn sau khi xong (Select → None hoặc Ctrl + Shift + A).`,
    },
    27: {
      practicalSteps: `Bước 1: Quản lí lớp ảnh (Layers): tạo lớp mới, ẩn/hiện biểu tượng con mắt, chỉnh độ mờ đục (Opacity) và sắp xếp thứ tự lớp trên/dưới.
Bước 2: Dùng công cụ Paintbrush (P) để vẽ, Eraser (Shift + E) để tẩy chi tiết thừa, Bucket Fill (Shift + B) để đổ màu.
Bước 3: Khôi phục/tẩy khuyết điểm ảnh bằng công cụ Clone (C) hoặc Healing (H): giữ Ctrl + nhấp chọn vùng mẫu đẹp → nhấp/kéo lên vùng lỗi cần che phủ.
Bước 4: Chèn chữ bằng công cụ Text (T) và xuất ảnh hoàn thiện (.png/.jpg).`,
    },
    28: {
      practicalSteps: `Bước 1: Tạo ảnh mới hoặc mở ảnh nền trong GIMP, đặt mỗi khung hình chuyển động nằm trên một lớp (Layer) riêng theo thứ tự từ dưới lên trên.
Bước 2: Đặt tên lớp kèm thời gian hiển thị mỗi khung hình, ví dụ: Khung1 (500ms), Khung2 (500ms).
Bước 3: Xem thử chuyển động: Filters → Animation → Playback → nhấn Play.
Bước 4: Xuất tệp ảnh động: File → Export As → đặt tên có đuôi .gif → tích chọn "As animation" và "Loop forever" → nhấn Export.`,
    },
    29: {
      practicalSteps: `Bước 1: Mở phần mềm làm phim (VideoPad / OpenShot), tạo dự án mới (New Project).
Bước 2: Nhập tư liệu nguồn (ảnh, video clip, tệp nhạc/lời thoại) vào thư viện dự án (Add Files / Import Files).
Bước 3: Kéo thả lần lượt các ảnh và đoạn video xuống thanh thời gian (Timeline - Video Track) và kéo âm thanh xuống Audio Track.
Bước 4: Nhấn Play ở cửa sổ xem trước (Preview) để kiểm tra trình tự các cảnh.`,
    },
    30: {
      practicalSteps: `Bước 1: Cắt bỏ đoạn thừa: di chuyển thanh trượt thời gian đến vị trí cần cắt → nhấn Split (biểu tượng chiếc kéo) → chọn đoạn thừa và nhấn Delete.
Bước 2: Chèn hiệu ứng chuyển cảnh: chọn thẻ Transitions, kéo hiệu ứng (Fade, Cross Dissolve...) thả vào điểm nối giữa hai clip và chỉnh thời lượng chuyển cảnh.
Bước 3: Chèn tiêu đề/phụ đề: chọn Add Text / Title, nhập nội dung, căn chỉnh vị trí, phông chữ và đặt trên Track phía trên video.
Bước 4: Cân chỉnh âm lượng nhạc nền (Audio Volume / Fade In / Fade Out) để không át lời thuyết minh.`,
    },
    31: {
      practicalSteps: `Bước 1: Lập kịch bản ngắn (chủ đề, nhân vật, lời thoại, phân cảnh) và chuẩn bị bộ ảnh/video tư liệu đã chỉnh sửa.
Bước 2: Đưa các phân cảnh lên Timeline theo đúng mạch truyện, thiết lập thời lượng hiển thị phù hợp cho từng ảnh/cảnh.
Bước 3: Thêm hiệu ứng chuyển động (Zoom/Pan), chuyển cảnh, phụ đề tiêu đề đầu–cuối phim và lồng ghép âm thanh/lời thoại.
Bước 4: Xuất thành phẩm: chọn Export Video → chọn định dạng .mp4 (độ phân giải 720p/1080p) và kiểm tra phát thử video hoàn chỉnh.`,
    },
  },

  'Lớp 12': {
    3: {
      commandsAndExamples: `• Phân biệt nhanh chức năng các thiết bị mạng thông dụng:
  - Hub: Phát tín hiệu đến TẤT CẢ các cổng (dễ gây xung đột dữ liệu).
  - Switch (Bộ chuyển mạch): Chuyển gói tin ĐÚNG cổng đích dựa trên địa chỉ MAC (hiệu quả cao trong mạng LAN).
  - Access Point (WAP): Điểm truy cập không dây phát sóng Wi-Fi nối thiết bị di động vào LAN.
  - Router (Bộ định tuyến): Kết nối các mạng khác nhau, tìm đường đi tối ưu cho gói tin dựa trên địa chỉ IP.
  - Modem: Điều chế và giải điều chế tín hiệu để kết nối mạng nội bộ với nhà cung cấp Internet (ISP).
• Ví dụ minh hoạ:
  - Trong phòng Tin học 30 máy tính có dây nối ra Internet: các máy nối vào Switch để tạo mạng LAN; Switch nối vào Router Wi-Fi (tích hợp AP & Modem) để cấp mạng Internet cho cả máy bàn và điện thoại.`,
    },
    4: {
      commandsAndExamples: `• Ý nghĩa các giao thức mạng cốt lõi (bộ giao thức TCP/IP):
  - IP (Internet Protocol): Định danh thiết bị bằng địa chỉ IP và định tuyến gói tin qua mạng. Địa chỉ IPv4 gồm 32 bit chia làm 4 byte (mỗi số từ 0 đến 255), VD: 192.168.1.10.
  - TCP (Transmission Control Protocol): Chia dữ liệu thành gói tin, đánh số thứ tự, kiểm tra lỗi và yêu cầu gửi lại nếu thất lạc để đảm bảo truyền tin tin cậy.
  - DNS (Domain Name System): Phân giải tên miền dễ nhớ (VD: thpt.edu.vn) sang địa chỉ IP tương ứng.
  - HTTP / HTTPS: Truyền tải trang web (HTTPS có mã hoá bảo mật SSL/TLS).
• Ví dụ minh hoạ:
  - Địa chỉ 192.168.1.256 có phải IPv4 hợp lệ không? → KHÔNG, vì mỗi cụm số của IPv4 chỉ nằm trong đoạn [0..255], mà 256 > 255.`,
    },
    5: {
      practicalSteps: `Bước 1: Đảm bảo các máy tính kết nối cùng mạng LAN/Wi-Fi. Vào Control Panel → Network and Sharing Center → Change advanced sharing settings → bật "Turn on network discovery" và "Turn on file and printer sharing".
Bước 2 (Chia sẻ thư mục): Nhấp chuột phải vào thư mục → Properties → thẻ Sharing → Advanced Sharing → tích "Share this folder" → nhấn Permissions để cấp quyền Read (chỉ đọc) hoặc Change/Full Control (đọc và ghi).
Bước 3 (Chia sẻ máy in): Vào Settings → Printers & scanners → chọn máy in → Printer properties → thẻ Sharing → tích "Share this printer".
Bước 4 (Truy cập từ máy khác): Mở File Explorer → mục Network (hoặc gõ \\\\Tên_máy_hoặc_IP) để mở thư mục và kết nối máy in dùng chung.`,
    },
    7: {
      practicalSteps: `Bước 1: Mở trình soạn thảo mã nguồn (Notepad++ / VS Code / Sublime Text).
Bước 2: Tạo tệp mới, gõ cấu trúc khung chuẩn HTML5 và lưu tệp với phần mở rộng .html (VD: index.html, chọn mã hoá UTF-8).
Bước 3: Nhấp đúp tệp .html để mở kiểm tra kết quả hiển thị trên trình duyệt web (Chrome/Edge).`,
      commandsAndExamples: `• Ý nghĩa các thẻ cấu trúc trang web HTML:
  - <!DOCTYPE html>: Khai báo tài liệu sử dụng chuẩn HTML5.
  - <html>...</html>: Thẻ gốc bao toàn bộ nội dung trang web.
  - <head>...</head>: Chứa thông tin đầu trang (không hiển thị trực tiếp): <meta charset="utf-8"> (hiển thị tiếng Việt), <title> (tiêu đề tab trình duyệt).
  - <body>...</body>: Chứa toàn bộ nội dung hiển thị trên trang web.
• Ví dụ minh hoạ:
  <!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8">
      <title>Trang chủ Tin học 12</title>
    </head>
    <body>
      <h1>Chào mừng đến với trang web đầu tiên!</h1>
    </body>
  </html>`,
    },
    8: {
      commandsAndExamples: `• Ý nghĩa các thẻ định dạng văn bản trong HTML:
  - <h1> đến <h6>: Tiêu đề các cấp (h1 lớn nhất, h6 nhỏ nhất).
  - <p>...</p>: Đoạn văn bản; <br>: Xuống dòng; <hr>: Đường kẻ ngang.
  - <strong> hoặc <b>: In đậm; <em> hoặc <i>: In nghiêng; <mark>: Tô sáng.
  - <sup>: Chỉ số trên (VD: m²); <sub>: Chỉ số dưới (VD: H₂O).
• Ví dụ minh hoạ:
  <h2>Công thức hóa học và toán học</h2>
  <p>Nước có công thức là <strong>H<sub>2</sub>O</strong>.<br>
  Diện tích hình vuông cạnh <em>a</em> là a<sup>2</sup>.</p>
  → Hiển thị: tiêu đề cấp 2, "H₂O" in đậm có số 2 ở dưới, xuống dòng và "a²" có số 2 ở trên.`,
    },
    9: {
      commandsAndExamples: `• Ý nghĩa các thẻ tạo danh sách và bảng trong HTML:
  - Danh sách không thứ tự: <ul>...</ul> (các mục bên trong dùng <li>...</li>).
  - Danh sách có thứ tự: <ol type="1|a|A|i|I">...</ol> chứa các thẻ <li>.
  - Bảng: <table> (tạo bảng), <caption> (tiêu đề bảng), <tr> (hàng), <th> (ô tiêu đề in đậm), <td> (ô dữ liệu).
  - Gộp ô: colspan="n" (gộp n cột trên cùng hàng), rowspan="n" (gộp n hàng trên cùng cột).
• Ví dụ minh hoạ:
  <table border="1">
    <tr><th>STT</th><th>Họ tên</th><th>Điểm</th></tr>
    <tr><td>1</td><td>Nguyễn An</td><td>9.5</td></tr>
  </table>`,
    },
    10: {
      commandsAndExamples: `• Ý nghĩa thẻ tạo siêu liên kết (Hyperlink):
  - <a href="địa_chỉ" target="_blank">Nội dung hiển thị</a>
  - href: Đường dẫn đích. Gồm đường dẫn tuyệt đối (https://...) và đường dẫn tương đối (bai1.html, images/anh.jpg).
  - target="_blank": Mở trang đích trong tab mới.
  - Liên kết nội bộ trong trang: đặt id="muc1" tại đích và trỏ bằng <a href="#muc1">...</a>.
• Ví dụ minh hoạ:
  <a href="https://moet.gov.vn" target="_blank">Cổng thông tin Bộ GD&ĐT</a>
  <a href="gioithieu.html">Xem trang Giới thiệu</a>
  <a href="#lienhe">Đi tới mục Liên hệ cuối trang</a>`,
    },
    11: {
      commandsAndExamples: `• Ý nghĩa các thẻ chèn đa phương tiện và khung nội tuyến:
  - <img src="đường_dẫn" alt="mô_tả" width="..." height="...">: Chèn hình ảnh (thẻ đơn, alt hiện khi ảnh lỗi).
  - <audio src="nhac.mp3" controls></audio>: Chèn âm thanh có thanh điều khiển phát/dừng.
  - <video src="clip.mp4" width="480" controls></video>: Chèn video có thanh điều khiển.
  - <iframe src="đường_dẫn" width="..." height="..."></iframe>: Nhúng một trang web hoặc bản đồ/video khác vào trang hiện tại.
• Ví dụ minh hoạ:
  <img src="images/truong.jpg" alt="Ảnh trường THPT" width="400">
  <video src="gioithieu.mp4" width="480" controls></video>`,
    },
    12: {
      commandsAndExamples: `• Ý nghĩa các thẻ tạo biểu mẫu (Form) thu thập dữ liệu người dùng:
  - <form action="url" method="POST|GET">...</form>: Khung chứa biểu mẫu.
  - <label for="id">Nhãn</label>: Nhãn mô tả ô nhập liệu.
  - <input type="...">: Ô nhập với các kiểu phổ biến: text (chữ), password (mật khẩu), radio (chọn 1 trong nhiều, dùng chung name), checkbox (chọn nhiều), submit (nút gửi).
  - <select><option>...</option></select>: Danh sách thả xuống; <textarea>: Ô nhập văn bản nhiều dòng.
• Ví dụ minh hoạ (Biểu mẫu đăng kí CLB Tin học):
  <form>
    <label>Họ tên:</label> <input type="text" name="hoten"><br>
    <label>Giới tính:</label>
    <input type="radio" name="gt" value="Nam"> Nam
    <input type="radio" name="gt" value="Nữ"> Nữ<br>
    <input type="submit" value="Đăng kí">
  </form>`,
    },
    13: {
      commandsAndExamples: `• Cấu trúc mẫu định dạng CSS & 3 cách áp dụng vào HTML:
  - Cú pháp chuẩn: bo_chon { thuoc_tinh_1: gia_tri_1; thuoc_tinh_2: gia_tri_2; }
  - Cách 1 (Inline - nội tuyến): Ghi trực tiếp thuộc tính style="..." trong thẻ HTML.
  - Cách 2 (Internal - trong trang): Đặt các quy tắc CSS bên trong cặp thẻ <style>...</style> ở phần <head>.
  - Cách 3 (External - tệp ngoài, khuyên dùng): Viết ở tệp style.css riêng và liên kết bằng <link rel="stylesheet" href="style.css"> trong <head>.
• Ví dụ minh hoạ:
  /* Trong tệp style.css */
  h1 { color: blue; text-align: center; }
  p  { font-size: 16px; }`,
    },
    14: {
      commandsAndExamples: `• Ý nghĩa các thuộc tính CSS định dạng văn bản:
  - font-family: Chọn phông chữ (VD: Arial, "Times New Roman", sans-serif).
  - font-size: Cỡ chữ (px, pt, em, %).
  - font-weight: Độ đậm (normal, bold, 700); font-style: Kiểu chữ (normal, italic).
  - text-align: Căn lề (left, right, center, justify).
  - text-decoration: Trang trí chữ (none, underline, line-through).
  - line-height: Chiều cao dòng; text-indent: Thụt lề dòng đầu đoạn.
• Ví dụ minh hoạ:
  p {
    font-family: Arial, sans-serif;
    font-size: 16px;
    line-height: 1.5;
    text-align: justify;
    text-indent: 24px;
  }`,
    },
    15: {
      commandsAndExamples: `• Ý nghĩa thuộc tính màu sắc & bộ chọn lớp/định danh trong CSS:
  - color: Màu chữ; background-color: Màu nền.
  - Các cách chỉ định màu: Tên màu (red, blue), Mã HEX (#FF0000), Hàm rgb(255, 0, 0).
  - Bộ chọn lớp (.ten_lop): Áp dụng cho nhiều phần tử có class="ten_lop".
  - Bộ chọn định danh (#ten_id): Áp dụng cho duy nhất 1 phần tử có id="ten_id".
• Ví dụ minh hoạ:
  #tieude { color: #1D4ED8; background-color: #EFF6FF; }
  .noibat { color: rgb(220, 38, 38); font-weight: bold; }
  <!-- Trong HTML -->
  <h1 id="tieude">Thông báo</h1>
  <p class="noibat">Hạn nộp bài: thứ Sáu</p>`,
    },
    16: {
      commandsAndExamples: `• Ý nghĩa mô hình hộp (Box Model) và thuộc tính khung CSS:
  - Một phần tử hộp gồm 4 lớp từ trong ra ngoài: Content (nội dung) → Padding (vùng đệm trong) → Border (đường viền) → Margin (lề ngoài).
  - width, height: Chiều rộng, chiều cao khung.
  - border: <độ_dày> <kiểu_nét> <màu> (VD: 2px solid navy).
  - display: block (chiếm cả hàng), inline (trên cùng dòng), inline-block (cùng dòng nhưng chỉnh được width/height).
• Ví dụ minh hoạ:
  .hop-thong-tin {
    width: 320px;
    padding: 12px;
    border: 2px solid #2563EB;
    margin: 16px auto;
    background-color: #F8FAFC;
  }`,
    },
    17: {
      commandsAndExamples: `• Quy tắc mức ưu tiên (Specificity) & Bộ chọn tổ hợp / lớp giả trong CSS:
  - Thứ tự ưu tiên từ CAO đến THẤP:
    1. Khai báo có !important
    2. CSS nội tuyến (style="...")
    3. Bộ chọn định danh (#id)
    4. Bộ chọn lớp (.class), thuộc tính ([type="text"]), lớp giả (:hover, :visited, :first-child)
    5. Bộ chọn thẻ tên phần tử (p, h1, div)
    * Nếu cùng mức ưu tiên, quy tắc viết SAU sẽ ghi đè quy tắc viết TRƯỚC.
• Ví dụ minh hoạ:
  p { color: black; }          /* Ưu tiên thấp (thẻ) */
  .do { color: red; }          /* Ưu tiên trung bình (class) */
  #xanh { color: green; }      /* Ưu tiên cao nhất (id) */
  <!-- Với <p id="xanh" class="do">Tin học 12</p> → Chữ có màu XANH (green)! -->
  a:hover { color: orange; }   /* Đổi màu cam khi di chuột qua liên kết */`,
    },
    18: {
      practicalSteps: `Bước 1: Lập phác thảo bố cục trang web gồm 4 vùng chính: Đầu trang (Header), Thanh điều hướng (Nav), Nội dung chính (Main/Section) và Chân trang (Footer).
Bước 2: Tạo thư mục dự án gồm tệp index.html, tệp style.css và thư mục images chứa ảnh minh hoạ.
Bước 3: Viết mã HTML đầy đủ các thành phần (tiêu đề, đoạn văn, danh sách/bảng, ảnh, liên kết, biểu mẫu) và gắn tệp style.css bằng thẻ <link>.
Bước 4: Viết mã CSS định dạng màu sắc, phông chữ, Box Model, hiệu ứng :hover và mở trên trình duyệt kiểm tra, tinh chỉnh bố cục.`,
      commandsAndExamples: `• Ví dụ minh hoạ khung kết hợp HTML + CSS:
  <!-- index.html -->
  <link rel="stylesheet" href="style.css">
  <header class="banner"><h1>CLB Tin Học THPT</h1></header>
  <nav class="menu"><a href="#gt">Giới thiệu</a> | <a href="#dk">Đăng kí</a></nav>
  <!-- style.css -->
  .banner { background-color: #1E3A8A; color: white; padding: 16px; text-align: center; }
  .menu a:hover { color: #DC2626; text-decoration: underline; }`,
    },
    22: {
      practicalSteps: `Bước 1: Xác định phương thức kết nối phù hợp (cáp HDMI/USB, Wi-Fi Direct, Bluetooth) giữa máy tính với Ti-vi thông minh, máy chiếu hoặc thiết bị di động.
Bước 2 (Kết nối có dây): Cắm cáp HDMI từ máy tính vào TV/máy chiếu, chọn đúng nguồn vào (Input/Source → HDMI) trên TV, nhấn Windows + P trên máy tính chọn Duplicate (trình chiếu song song) hoặc Extend (mở rộng).
Bước 3 (Kết nối Bluetooth): Bật Bluetooth trên cả hai thiết bị → trên máy tính vào Settings → Bluetooth & devices → Add device → chọn thiết bị đích và xác nhận mã ghép đôi (Pair).
Bước 4: Kiểm tra truyền tệp hoặc trình chiếu hình ảnh/âm thanh ổn định.`,
    },
    23: {
      practicalSteps: `Bước 1: Xác định chủ đề, mục đích và đối tượng người đọc của trang web (VD: Báo tường điện tử / Trang giới thiệu CLB).
Bước 2: Vẽ sơ đồ cấu trúc trang web (Trang chủ và các trang con liên kết) và phác thảo bố cục từng trang.
Bước 3: Thu thập và sắp xếp tư liệu (văn bản, hình ảnh, video có nguồn rõ ràng) vào một thư mục riêng.
Bước 4: Mở phần mềm tạo trang web (Google Sites / Mobirise), tạo dự án mới và chọn giao diện (Theme) chủ đạo phù hợp.`,
    },
    24: {
      practicalSteps: `Bước 1: Chọn vùng Đầu trang (Header) trên giao diện phần mềm tạo trang web.
Bước 2: Tải lên biểu trưng (Logo) của trường/CLB và nhập tên trang web.
Bước 3: Chọn ảnh nền (Banner) sắc nét, cân đối độ tương phản giữa nền và chữ tiêu đề.
Bước 4: Thiết lập phông chữ, màu sắc chủ đạo và kiểu hiển thị đầu trang (Bìa / Biểu ngữ lớn / Biểu ngữ nhỏ).`,
    },
    25: {
      practicalSteps: `Bước 1: Trong phần Thân trang (Body), chọn các mẫu bố cục (Layout) phù hợp (1 cột, 2 cột, lưới ảnh) để trình bày nội dung.
Bước 2: Chèn lần lượt các khối văn bản, hình ảnh, video, tài liệu hoặc bản đồ và căn chỉnh kích thước hài hoà.
Bước 3: Cuộn xuống cuối trang, nhấn Thêm chân trang (Add Footer).
Bước 4: Nhập thông tin bản quyền, tên nhóm/tác giả, địa chỉ liên hệ và đường dẫn mạng xã hội (nếu có).`,
    },
    26: {
      practicalSteps: `Bước 1: Mở mục Trang (Pages) → nhấn dấu + để tạo các trang con (VD: Trang chủ, Hoạt động, Thư viện ảnh, Liên hệ).
Bước 2: Kéo thả sắp xếp thứ tự hoặc tạo menu phân cấp trên Thanh điều hướng (Navigation bar — đặt ở trên cùng hoặc bên trái).
Bước 3: Bôi đen chữ/nút bấm cần gắn liên kết → nhấn biểu tượng Liên kết (Insert Link) → chọn trang con trong dự án hoặc dán URL trang ngoài.
Bước 4: Bật chế độ Xem trước (Preview) để bấm thử tất cả các liên kết trên thanh điều hướng.`,
    },
    27: {
      practicalSteps: `Bước 1: Tạo biểu mẫu thu thập thông tin/ý kiến người dùng (bằng công cụ Form tích hợp hoặc Google Forms gồm các trường Họ tên, Email, Câu hỏi trắc nghiệm, Ý kiến góp ý).
Bước 2: Trên trang Liên hệ/Đăng kí của phần mềm tạo web, chọn Chèn (Insert) → Biểu mẫu (Forms) hoặc nhúng mã iframe.
Bước 3: Căn chỉnh chiều rộng, vị trí biểu mẫu cho dễ nhìn trên cả máy tính và điện thoại.
Bước 4: Chạy Xem trước, điền thử dữ liệu và nhấn Gửi để kiểm tra phản hồi được ghi nhận đúng.`,
    },
    28: {
      practicalSteps: `Bước 1: Rà soát toàn bộ chính tả, bố cục, hình ảnh, liên kết và biểu mẫu trên tất cả các trang con.
Bước 2: Bật chế độ Xem trước (Preview) lần lượt ở 3 kích thước màn hình: Máy tính, Máy tính bảng và Điện thoại di động để đảm bảo không vỡ giao diện.
Bước 3: Nhấn Xuất bản (Publish), đặt địa chỉ đường dẫn web (URL) ngắn gọn, dễ nhớ và chọn quyền truy cập công khai.
Bước 4: Mở liên kết trang web đã xuất bản trên trình duyệt hoặc thiết bị khác để nghiệm thu sản phẩm.`,
    },
  },
};

export function getLessonReviewEnrichment(
  grade: string,
  lessonNumber: number
): LessonReviewEnrichment {
  if (!grade || !lessonNumber) return {};
  return REVIEW_CONTENT_ENRICHMENT[grade]?.[lessonNumber] || {};
}
