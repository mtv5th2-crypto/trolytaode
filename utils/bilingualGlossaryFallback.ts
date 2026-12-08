import { CURRICULUM_DATA } from '../constants.ts';
import { getLessonTextbookReference } from '../data/textbookData.ts';
import type {
  BilingualGenerationOptions,
  BilingualGlossaryTerm,
  BilingualTermCategory,
} from '../types.ts';

interface CuratedGlossaryEntry {
  term: string;
  fullForm?: string;
  category: BilingualTermCategory;
  vietnameseMeaning: string;
  ipaPronunciation: string;
  vietnamesePhonetic: string;
  simpleExampleEn: string;
  simpleExampleVi: string;
  grades: string[];
  tags: string[]; // Vietnamese & English keywords matched against topic, lessonTitle, and textbook facts
}

const CURATED_INFORMATICS_GLOSSARY: CuratedGlossaryEntry[] = [
  // =========================================================================
  // 1. THÔNG TIN, DỮ LIỆU, BIỂU DIỄN THÔNG TIN & MÁY TÍNH (LỚP 10 & 11)
  // =========================================================================
  {
    term: 'CPU',
    fullForm: 'Central Processing Unit',
    category: 'abbreviation',
    vietnameseMeaning: 'Bộ xử lý trung tâm (bộ não thực hiện lệnh của máy tính)',
    ipaPronunciation: '/ˌsiː.piːˈjuː/',
    vietnamesePhonetic: 'xi-pi-diu',
    simpleExampleEn: 'The CPU processes instructions very fast.',
    simpleExampleVi: 'Bộ xử lý trung tâm xử lý các lệnh rất nhanh.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['cpu', 'bộ xử lý', 'phần cứng', 'kiến trúc', 'máy tính', 'hệ điều hành', 'thiết bị', 'chủ đề 1', 'chủ đề a'],
  },
  {
    term: 'RAM',
    fullForm: 'Random Access Memory',
    category: 'abbreviation',
    vietnameseMeaning: 'Bộ nhớ truy cập ngẫu nhiên (lưu dữ liệu tạm thời khi máy chạy)',
    ipaPronunciation: '/ræm/',
    vietnamesePhonetic: 'ram',
    simpleExampleEn: 'Data in RAM is lost when the power turns off.',
    simpleExampleVi: 'Dữ liệu trong RAM bị mất khi tắt nguồn điện.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['ram', 'bộ nhớ', 'phần cứng', 'máy tính', 'thiết bị', 'chủ đề 1', 'chủ đề a'],
  },
  {
    term: 'ROM',
    fullForm: 'Read-Only Memory',
    category: 'abbreviation',
    vietnameseMeaning: 'Bộ nhớ chỉ đọc (lưu chương trình khởi động, không mất khi tắt máy)',
    ipaPronunciation: '/rɒm/',
    vietnamesePhonetic: 'rom',
    simpleExampleEn: 'ROM stores the startup program of the computer.',
    simpleExampleVi: 'ROM lưu trữ chương trình khởi động của máy tính.',
    grades: ['Lớp 10', 'Lớp 11'],
    tags: ['rom', 'bộ nhớ', 'phần cứng', 'máy tính', 'khởi động', 'chủ đề 1', 'chủ đề a'],
  },
  {
    term: 'ALU',
    fullForm: 'Arithmetic Logic Unit',
    category: 'abbreviation',
    vietnameseMeaning: 'Bộ số học và logic (thực hiện phép tính số học và logic trong CPU)',
    ipaPronunciation: '/ˌeɪ.elˈjuː/',
    vietnamesePhonetic: 'ây-eo-diu',
    simpleExampleEn: 'The ALU performs addition and comparison operations.',
    simpleExampleVi: 'Bộ số học và logic thực hiện các phép cộng và so sánh.',
    grades: ['Lớp 11', 'Lớp 10'],
    tags: ['alu', 'cpu', 'số học', 'logic', 'bộ xử lý', 'bên trong máy tính', 'chủ đề 1'],
  },
  {
    term: 'CU',
    fullForm: 'Control Unit',
    category: 'abbreviation',
    vietnameseMeaning: 'Bộ điều khiển (điều phối hoạt động của các bộ phận trong CPU)',
    ipaPronunciation: '/ˌsiːˈjuː/',
    vietnamesePhonetic: 'xi-diu',
    simpleExampleEn: 'The Control Unit directs data flow inside the CPU.',
    simpleExampleVi: 'Bộ điều khiển điều phối luồng dữ liệu bên trong CPU.',
    grades: ['Lớp 11'],
    tags: ['cu', 'bộ điều khiển', 'cpu', 'bên trong máy tính', 'chủ đề 1'],
  },
  {
    term: 'OS',
    fullForm: 'Operating System',
    category: 'abbreviation',
    vietnameseMeaning: 'Hệ điều hành (phần mềm quản lý tài nguyên phần cứng và phần mềm)',
    ipaPronunciation: '/ˌəʊˈes/',
    vietnamesePhonetic: 'âu-ét',
    simpleExampleEn: 'Windows and Linux are popular operating systems.',
    simpleExampleVi: 'Windows và Linux là các hệ điều hành phổ biến.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['hệ điều hành', 'windows', 'linux', 'android', 'ios', 'macos', 'phần mềm', 'chủ đề 1'],
  },
  {
    term: 'GUI',
    fullForm: 'Graphical User Interface',
    category: 'abbreviation',
    vietnameseMeaning: 'Giao diện đồ họa người dùng (tương tác qua cửa sổ, biểu tượng, chuột)',
    ipaPronunciation: '/ˈɡuː.i/',
    vietnamesePhonetic: 'gu-i',
    simpleExampleEn: 'A GUI makes the computer easy to use with icons.',
    simpleExampleVi: 'Giao diện đồ họa giúp máy tính dễ sử dụng nhờ các biểu tượng.',
    grades: ['Lớp 11', 'Lớp 10'],
    tags: ['giao diện', 'hệ điều hành', 'đồ họa', 'phần mềm', 'chủ đề 1'],
  },
  {
    term: 'ASCII',
    fullForm: 'American Standard Code for Information Interchange',
    category: 'abbreviation',
    vietnameseMeaning: 'Bảng mã chuẩn Mỹ để trao đổi thông tin (mã hóa ký tự bằng 7/8 bit)',
    ipaPronunciation: '/ˈæs.ki/',
    vietnamesePhonetic: 'át-xki',
    simpleExampleEn: 'ASCII uses numbers to represent English letters.',
    simpleExampleVi: 'Bảng mã ASCII dùng các con số để biểu diễn chữ cái tiếng Anh.',
    grades: ['Lớp 10'],
    tags: ['ascii', 'mã hóa', 'ký tự', 'văn bản', 'nhị phân', 'biểu diễn', 'thông tin', 'dữ liệu'],
  },
  {
    term: 'UTF-8',
    fullForm: 'Unicode Transformation Format – 8-bit',
    category: 'abbreviation',
    vietnameseMeaning: 'Chuẩn mã hóa ký tự Unicode phổ biến hỗ trợ tiếng Việt và nhiều ngôn ngữ',
    ipaPronunciation: '/ˌjuː.tiː.efˈeɪt/',
    vietnamesePhonetic: 'diu-ti-ép-ây-t',
    simpleExampleEn: 'UTF-8 supports Vietnamese accents on web pages.',
    simpleExampleVi: 'Chuẩn UTF-8 hỗ trợ dấu tiếng Việt trên các trang web.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['unicode', 'utf', 'ký tự', 'văn bản', 'html', 'tiếng việt', 'biểu diễn'],
  },
  {
    term: 'SSD',
    fullForm: 'Solid State Drive',
    category: 'abbreviation',
    vietnameseMeaning: 'Ổ cứng thể rắn (tốc độ đọc ghi nhanh, không dùng đĩa quay cơ học)',
    ipaPronunciation: '/ˌes.esˈdiː/',
    vietnamesePhonetic: 'ét-ét-đi',
    simpleExampleEn: 'An SSD starts the computer much faster than an HDD.',
    simpleExampleVi: 'Ổ cứng SSD khởi động máy tính nhanh hơn nhiều so với ổ HDD.',
    grades: ['Lớp 11', 'Lớp 10'],
    tags: ['ssd', 'hdd', 'ổ cứng', 'lưu trữ', 'bộ nhớ ngoài', 'bên trong máy tính'],
  },
  {
    term: 'HDD',
    fullForm: 'Hard Disk Drive',
    category: 'abbreviation',
    vietnameseMeaning: 'Ổ đĩa cứng từ tính (lưu trữ dung lượng lớn trên đĩa từ quay)',
    ipaPronunciation: '/ˌeɪtʃ.diːˈdiː/',
    vietnamesePhonetic: 'ây-ch đi-đi',
    simpleExampleEn: 'The HDD stores large video files at a low cost.',
    simpleExampleVi: 'Ổ cứng HDD lưu trữ các tệp video dung lượng lớn với chi phí thấp.',
    grades: ['Lớp 11', 'Lớp 10'],
    tags: ['hdd', 'ssd', 'ổ cứng', 'lưu trữ', 'bộ nhớ ngoài', 'bên trong máy tính'],
  },
  {
    term: 'USB',
    fullForm: 'Universal Serial Bus',
    category: 'abbreviation',
    vietnameseMeaning: 'Cổng kết nối tuần tự đa năng (kết nối thiết bị ngoại vi và truyền dữ liệu)',
    ipaPronunciation: '/ˌjuː.esˈbiː/',
    vietnamesePhonetic: 'diu-ét-bi',
    simpleExampleEn: 'Plug the mouse into the USB port.',
    simpleExampleVi: 'Cắm con chuột vào cổng USB.',
    grades: ['Lớp 11', 'Lớp 10'],
    tags: ['usb', 'cổng kết nối', 'thiết bị vào ra', 'ngoại vi', 'kết nối'],
  },
  {
    term: 'HDMI',
    fullForm: 'High-Definition Multimedia Interface',
    category: 'abbreviation',
    vietnameseMeaning: 'Giao diện đa phương tiện độ nét cao (truyền hình ảnh và âm thanh tới màn hình/máy chiếu)',
    ipaPronunciation: '/ˌeɪtʃ.diː.emˈaɪ/',
    vietnamesePhonetic: 'ây-ch đi-em-ai',
    simpleExampleEn: 'Connect the laptop to the projector with an HDMI cable.',
    simpleExampleVi: 'Kết nối máy tính xách tay với máy chiếu bằng cáp HDMI.',
    grades: ['Lớp 11'],
    tags: ['hdmi', 'máy chiếu', 'màn hình', 'kết nối', 'thiết bị số', 'thiết bị vào ra'],
  },
  {
    term: 'Bit',
    category: 'textbook_english',
    vietnameseMeaning: 'Đơn vị nhỏ nhất đo lượng thông tin (nhận giá trị 0 hoặc 1)',
    ipaPronunciation: '/bɪt/',
    vietnamesePhonetic: 'bít',
    simpleExampleEn: 'One bit can represent either 0 or 1.',
    simpleExampleVi: 'Một bit có thể biểu diễn giá trị 0 hoặc 1.',
    grades: ['Lớp 10', 'Lớp 11'],
    tags: ['bit', 'byte', 'nhị phân', 'đo lượng thông tin', 'dữ liệu', 'thông tin', 'mã hóa'],
  },
  {
    term: 'Byte',
    category: 'textbook_english',
    vietnameseMeaning: 'Đơn vị đo dữ liệu gồm 8 bit (biểu diễn được 256 trạng thái khác nhau)',
    ipaPronunciation: '/baɪt/',
    vietnamesePhonetic: 'bai',
    simpleExampleEn: 'One byte equals eight bits.',
    simpleExampleVi: 'Một byte bằng tám bit.',
    grades: ['Lớp 10', 'Lớp 11'],
    tags: ['byte', 'bit', 'kilobyte', 'megabyte', 'gigabyte', 'đo lượng thông tin', 'dữ liệu'],
  },
  {
    term: 'Binary',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Hệ nhị phân (hệ đếm cơ số 2 chỉ gồm chữ số 0 và 1)',
    ipaPronunciation: '/ˈbaɪ.nə.ri/',
    vietnamesePhonetic: 'bai-nơ-ri',
    simpleExampleEn: 'Computers store all numbers in binary form.',
    simpleExampleVi: 'Máy tính lưu trữ mọi con số dưới dạng nhị phân.',
    grades: ['Lớp 10', 'Lớp 11'],
    tags: ['nhị phân', 'hệ đếm', 'bit', 'số nguyên', 'logic', 'biểu diễn'],
  },
  {
    term: 'Information',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Thông tin (những gì đem lại sự hiểu biết cho con người về thế giới xung quanh)',
    ipaPronunciation: '/ˌɪn.fəˈmeɪ.ʃən/',
    vietnamesePhonetic: 'in-phơ-mây-sần',
    simpleExampleEn: 'Data becomes useful information after processing.',
    simpleExampleVi: 'Dữ liệu trở thành thông tin hữu ích sau khi được xử lý.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['thông tin', 'dữ liệu', 'xử lý thông tin', 'tin học', 'chủ đề 1'],
  },
  {
    term: 'Data',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Dữ liệu (thông tin đã được đưa vào máy tính để lưu trữ và xử lý)',
    ipaPronunciation: '/ˈdeɪ.tə/',
    vietnamesePhonetic: 'đây-tơ',
    simpleExampleEn: 'The computer processes raw data quickly.',
    simpleExampleVi: 'Máy tính xử lý dữ liệu thô rất nhanh chóng.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['dữ liệu', 'thông tin', 'cơ sở dữ liệu', 'lưu trữ', 'xử lý'],
  },
  {
    term: 'Hardware',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Phần cứng (các linh kiện, thiết bị vật lý tạo nên máy tính)',
    ipaPronunciation: '/ˈhɑːd.weər/',
    vietnamesePhonetic: 'hát-que',
    simpleExampleEn: 'The keyboard and monitor are computer hardware.',
    simpleExampleVi: 'Bàn phím và màn hình là phần cứng máy tính.',
    grades: ['Lớp 10', 'Lớp 11'],
    tags: ['phần cứng', 'thiết bị', 'máy tính', 'hệ điều hành', 'cpu', 'ram'],
  },
  {
    term: 'Software',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Phần mềm (tập hợp các chương trình điều khiển máy tính thực hiện nhiệm vụ)',
    ipaPronunciation: '/ˈsɒft.weər/',
    vietnamesePhonetic: 'xóp-que',
    simpleExampleEn: 'Students use drawing software to design posters.',
    simpleExampleVi: 'Học sinh dùng phần mềm vẽ để thiết kế áp phích.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['phần mềm', 'ứng dụng', 'nguồn mở', 'hệ điều hành', 'thiết kế'],
  },
  {
    term: 'Open Source',
    category: 'textbook_english',
    vietnameseMeaning: 'Phần mềm nguồn mở (công khai mã nguồn, cho phép tự do sử dụng, sửa đổi và chia sẻ)',
    ipaPronunciation: '/ˌəʊ.pən ˈsɔːs/',
    vietnamesePhonetic: 'âu-pần xót-x',
    simpleExampleEn: 'Linux and Inkscape are popular open source programs.',
    simpleExampleVi: 'Linux và Inkscape là các chương trình nguồn mở phổ biến.',
    grades: ['Lớp 11', 'Lớp 10'],
    tags: ['nguồn mở', 'phần mềm nguồn mở', 'gnu', 'gpl', 'linux', 'giấy phép'],
  },
  {
    term: 'GPL',
    fullForm: 'General Public License',
    category: 'abbreviation',
    vietnameseMeaning: 'Giấy phép Công cộng Chung (giấy phép tiêu biểu cho phần mềm nguồn mở)',
    ipaPronunciation: '/ˌdʒiː.piːˈel/',
    vietnamesePhonetic: 'gi-pi-eo',
    simpleExampleEn: 'Many open source apps are shared under the GPL.',
    simpleExampleVi: 'Nhiều ứng dụng nguồn mở được chia sẻ theo giấy phép GPL.',
    grades: ['Lớp 11'],
    tags: ['gpl', 'gnu', 'nguồn mở', 'giấy phép', 'bản quyền'],
  },
  {
    term: 'Logic Gate',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Cổng logic (mạch điện tử thực hiện các phép toán AND, OR, NOT)',
    ipaPronunciation: '/ˈlɒdʒ.ɪk ɡeɪt/',
    vietnamesePhonetic: 'lo-gíc gết',
    simpleExampleEn: 'An AND logic gate outputs 1 only when both inputs are 1.',
    simpleExampleVi: 'Cổng logic AND cho đầu ra bằng 1 chỉ khi cả hai đầu vào đều bằng 1.',
    grades: ['Lớp 11'],
    tags: ['cổng logic', 'and', 'or', 'not', 'xor', 'nhị phân', 'bên trong máy tính'],
  },
  {
    term: 'Cloud Computing',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Điện toán đám mây (cung cấp tài nguyên lưu trữ và phần mềm qua Internet)',
    ipaPronunciation: '/klaʊd kəmˈpjuː.tɪŋ/',
    vietnamesePhonetic: 'cơ-lao cằm-piu-tinh',
    simpleExampleEn: 'Cloud computing lets us edit documents online anywhere.',
    simpleExampleVi: 'Điện toán đám mây cho phép chúng ta chỉnh sửa tài liệu trực tuyến ở mọi nơi.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['đám mây', 'cloud', 'google drive', 'lưu trữ trực tuyến', 'internet', 'phần mềm chạy trên internet'],
  },
  {
    term: 'Bluetooth',
    category: 'textbook_english',
    vietnameseMeaning: 'Công nghệ kết nối không dây tầm ngắn giữa các thiết bị số',
    ipaPronunciation: '/ˈbluː.tuːθ/',
    vietnamesePhonetic: 'bờ-lu-tút',
    simpleExampleEn: 'Pair the wireless speaker with your phone via Bluetooth.',
    simpleExampleVi: 'Ghép nối loa không dây với điện thoại qua Bluetooth.',
    grades: ['Lớp 11', 'Lớp 10'],
    tags: ['bluetooth', 'không dây', 'kết nối', 'thiết bị số', 'thiết bị thông minh'],
  },

  // =========================================================================
  // 2. MẠNG MÁY TÍNH, INTERNET, GIAO THỨC & AN TOÀN THÔNG TIN (LỚP 10, 11, 12)
  // =========================================================================
  {
    term: 'LAN',
    fullForm: 'Local Area Network',
    category: 'abbreviation',
    vietnameseMeaning: 'Mạng cục bộ (kết nối các máy tính trong phạm vi nhỏ như phòng học, trường học)',
    ipaPronunciation: '/læn/',
    vietnamesePhonetic: 'lan',
    simpleExampleEn: 'All computers in our school lab share one LAN.',
    simpleExampleVi: 'Tất cả máy tính trong phòng thực hành trường em dùng chung một mạng LAN.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['lan', 'mạng cục bộ', 'mạng máy tính', 'internet', 'switch', 'router', 'kết nối mạng'],
  },
  {
    term: 'WAN',
    fullForm: 'Wide Area Network',
    category: 'abbreviation',
    vietnameseMeaning: 'Mạng diện rộng (kết nối nhiều mạng LAN trên phạm vi địa lý rộng lớn)',
    ipaPronunciation: '/wæn/',
    vietnamesePhonetic: 'oan',
    simpleExampleEn: 'The Internet is the largest WAN in the world.',
    simpleExampleVi: 'Internet là mạng diện rộng lớn nhất trên thế giới.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['wan', 'mạng diện rộng', 'mạng máy tính', 'internet', 'router'],
  },
  {
    term: 'IoT',
    fullForm: 'Internet of Things',
    category: 'abbreviation',
    vietnameseMeaning: 'Internet vạn vật (mạng lưới các thiết bị thông minh có cảm biến kết nối Internet)',
    ipaPronunciation: '/ˌaɪ.əʊˈtiː/',
    vietnamesePhonetic: 'ai-âu-ti',
    simpleExampleEn: 'Smart homes use IoT sensors to save electricity.',
    simpleExampleVi: 'Nhà thông minh sử dụng cảm biến IoT để tiết kiệm điện.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['iot', 'vạn vật', 'thiết bị thông minh', 'cảm biến', 'internet', 'mạng máy tính', 'nhà thông minh'],
  },
  {
    term: 'IP',
    fullForm: 'Internet Protocol',
    category: 'abbreviation',
    vietnameseMeaning: 'Giao thức Internet / Địa chỉ định danh thiết bị khi kết nối mạng',
    ipaPronunciation: '/ˌaɪˈpiː/',
    vietnamesePhonetic: 'ai-pi',
    simpleExampleEn: 'Each device on the network needs a unique IP address.',
    simpleExampleVi: 'Mỗi thiết bị trên mạng cần một địa chỉ IP duy nhất.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['ip', 'ipv4', 'ipv6', 'giao thức', 'tcp', 'mạng', 'địa chỉ'],
  },
  {
    term: 'TCP/IP',
    fullForm: 'Transmission Control Protocol / Internet Protocol',
    category: 'abbreviation',
    vietnameseMeaning: 'Bộ giao thức truyền nhận dữ liệu nền tảng của mạng Internet',
    ipaPronunciation: '/ˌtiː.siː.piː aɪˈpiː/',
    vietnamesePhonetic: 'ti-xi-pi ai-pi',
    simpleExampleEn: 'TCP/IP ensures data packets arrive accurately.',
    simpleExampleVi: 'Bộ giao thức TCP/IP đảm bảo các gói dữ liệu đến nơi chính xác.',
    grades: ['Lớp 12'],
    tags: ['tcp', 'ip', 'giao thức mạng', 'gói tin', 'mạng máy tính'],
  },
  {
    term: 'DNS',
    fullForm: 'Domain Name System',
    category: 'abbreviation',
    vietnameseMeaning: 'Hệ thống phân giải tên miền (chuyển đổi tên miền thành địa chỉ IP)',
    ipaPronunciation: '/ˌdiː.enˈes/',
    vietnamesePhonetic: 'đi-en-ét',
    simpleExampleEn: 'DNS translates a website name into an IP address.',
    simpleExampleVi: 'Hệ thống DNS chuyển đổi tên trang web thành địa chỉ IP.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['dns', 'tên miền', 'ip', 'giao thức', 'internet', 'web'],
  },
  {
    term: 'HTTP',
    fullForm: 'HyperText Transfer Protocol',
    category: 'abbreviation',
    vietnameseMeaning: 'Giao thức truyền tải siêu văn bản dùng để tải trang web',
    ipaPronunciation: '/ˌeɪtʃ.tiː.tiːˈpiː/',
    vietnamesePhonetic: 'ây-ch ti-ti-pi',
    simpleExampleEn: 'Web browsers use HTTP or HTTPS to load pages.',
    simpleExampleVi: 'Trình duyệt web dùng giao thức HTTP hoặc HTTPS để tải trang.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['http', 'https', 'giao thức', 'web', 'html', 'siêu văn bản'],
  },
  {
    term: 'HTTPS',
    fullForm: 'HyperText Transfer Protocol Secure',
    category: 'abbreviation',
    vietnameseMeaning: 'Giao thức truyền tải siêu văn bản bảo mật (có mã hóa dữ liệu)',
    ipaPronunciation: '/ˌeɪtʃ.tiː.tiː.piːˈes/',
    vietnamesePhonetic: 'ây-ch ti-ti-pi-ét',
    simpleExampleEn: 'Always check for HTTPS before entering your password.',
    simpleExampleVi: 'Luôn kiểm tra giao thức HTTPS trước khi nhập mật khẩu.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['https', 'bảo mật', 'an toàn', 'mã hóa', 'giao thức', 'internet', 'web'],
  },
  {
    term: 'URL',
    fullForm: 'Uniform Resource Locator',
    category: 'abbreviation',
    vietnameseMeaning: 'Địa chỉ định vị tài nguyên thống nhất (đường dẫn tới trang web)',
    ipaPronunciation: '/ˌjuː.ɑːrˈel/',
    vietnamesePhonetic: 'diu-a-eo',
    simpleExampleEn: 'Type the URL into the browser address bar.',
    simpleExampleVi: 'Nhập địa chỉ URL vào thanh địa chỉ của trình duyệt.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['url', 'đường dẫn', 'siêu liên kết', 'web', 'html', 'tìm kiếm', 'internet'],
  },
  {
    term: 'Wi-Fi',
    fullForm: 'Wireless Fidelity',
    category: 'abbreviation',
    vietnameseMeaning: 'Công nghệ mạng cục bộ không dây kết nối thiết bị qua sóng vô tuyến',
    ipaPronunciation: '/ˈwaɪ.faɪ/',
    vietnamesePhonetic: 'oai-phai',
    simpleExampleEn: 'The Access Point provides Wi-Fi for the classroom.',
    simpleExampleVi: 'Điểm truy cập cung cấp sóng Wi-Fi cho lớp học.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['wifi', 'wi-fi', 'không dây', 'access point', 'router', 'mạng'],
  },
  {
    term: 'NIC',
    fullForm: 'Network Interface Card',
    category: 'abbreviation',
    vietnameseMeaning: 'Thẻ giao diện mạng (card mạng gắn trên máy tính có địa chỉ MAC)',
    ipaPronunciation: '/nɪk/',
    vietnamesePhonetic: 'ních',
    simpleExampleEn: 'Every NIC has a permanent MAC address.',
    simpleExampleVi: 'Mỗi card mạng đều có một địa chỉ MAC cố định.',
    grades: ['Lớp 12'],
    tags: ['nic', 'card mạng', 'mac', 'thiết bị mạng', 'mạng máy tính'],
  },
  {
    term: 'MAC',
    fullForm: 'Media Access Control',
    category: 'abbreviation',
    vietnameseMeaning: 'Địa chỉ vật lý duy nhất của mỗi card mạng trên toàn cầu',
    ipaPronunciation: '/mæk/',
    vietnamesePhonetic: 'mác',
    simpleExampleEn: 'A switch uses MAC addresses to forward frames.',
    simpleExampleVi: 'Bộ chuyển mạch dùng địa chỉ MAC để chuyển tiếp khung dữ liệu.',
    grades: ['Lớp 12'],
    tags: ['mac', 'switch', 'giao thức', 'thiết bị mạng', 'địa chỉ vật lý'],
  },
  {
    term: 'Router',
    category: 'textbook_english',
    vietnameseMeaning: 'Bộ định tuyến (chọn đường đi tối ưu cho gói tin giữa các mạng khác nhau)',
    ipaPronunciation: '/ˈraʊ.tər/',
    vietnamesePhonetic: 'rao-tơ',
    simpleExampleEn: 'The router connects our local network to the Internet.',
    simpleExampleVi: 'Bộ định tuyến kết nối mạng cục bộ của chúng ta với Internet.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['router', 'định tuyến', 'thiết bị mạng', 'mạng máy tính', 'kết nối'],
  },
  {
    term: 'Switch',
    category: 'textbook_english',
    vietnameseMeaning: 'Bộ chuyển mạch (kết nối nhiều máy tính trong mạng LAN và truyền dữ liệu đúng đích)',
    ipaPronunciation: '/swɪtʃ/',
    vietnamesePhonetic: 'xờ-uých',
    simpleExampleEn: 'A switch links twenty computers in a computer room.',
    simpleExampleVi: 'Bộ chuyển mạch liên kết hai mươi máy tính trong phòng tin học.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['switch', 'chuyển mạch', 'thiết bị mạng', 'lan', 'mạng máy tính'],
  },
  {
    term: 'Access Point',
    category: 'textbook_english',
    vietnameseMeaning: 'Điểm truy cập không dây (phát sóng Wi-Fi mở rộng kết nối mạng)',
    ipaPronunciation: '/ˈæk.ses pɔɪnt/',
    vietnamesePhonetic: 'ác-xét poi-t',
    simpleExampleEn: 'Mount the Access Point on the ceiling for strong Wi-Fi.',
    simpleExampleVi: 'Gắn điểm truy cập không dây lên trần nhà để sóng Wi-Fi mạnh hơn.',
    grades: ['Lớp 12'],
    tags: ['access point', 'điểm truy cập', 'wi-fi', 'thiết bị mạng', 'mạng'],
  },
  {
    term: 'Modem',
    fullForm: 'Modulator–Demodulator',
    category: 'abbreviation',
    vietnameseMeaning: 'Bộ điều chế và giải điều chế (chuyển đổi tín hiệu số và tín hiệu tương tự)',
    ipaPronunciation: '/ˈməʊ.dem/',
    vietnamesePhonetic: 'mâu-đem',
    simpleExampleEn: 'A modem converts signals from the Internet service provider.',
    simpleExampleVi: 'Modem chuyển đổi tín hiệu từ nhà cung cấp dịch vụ Internet.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['modem', 'thiết bị mạng', 'internet', 'tín hiệu', 'mạng'],
  },
  {
    term: 'Protocol',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Giao thức mạng (tập hợp các quy tắc chuẩn để các thiết bị trao đổi dữ liệu)',
    ipaPronunciation: '/ˈprəʊ.tə.kɒl/',
    vietnamesePhonetic: 'pờ-râu-tơ-côn',
    simpleExampleEn: 'Devices must follow the same network protocol to communicate.',
    simpleExampleVi: 'Các thiết bị phải tuân theo cùng giao thức mạng để giao tiếp.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['giao thức', 'protocol', 'tcp', 'ip', 'http', 'mạng'],
  },
  {
    term: 'Malware',
    fullForm: 'Malicious Software',
    category: 'abbreviation',
    vietnameseMeaning: 'Phần mềm độc hại (virus, sâu máy tính, Trojan gây hại cho hệ thống)',
    ipaPronunciation: '/ˈmæl.weər/',
    vietnamesePhonetic: 'meo-que',
    simpleExampleEn: 'Do not open unknown attachments to avoid malware.',
    simpleExampleVi: 'Đừng mở tệp đính kèm lạ để tránh phần mềm độc hại.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['độc hại', 'virus', 'trojan', 'worm', 'an toàn', 'mạng', 'bảo mật', 'lừa đảo'],
  },
  {
    term: 'Phishing',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Tấn công giả mạo lừa đảo trực tuyến nhằm đánh cắp mật khẩu, thông tin cá nhân',
    ipaPronunciation: '/ˈfɪʃ.ɪŋ/',
    vietnamesePhonetic: 'phít-xinh',
    simpleExampleEn: 'Phishing emails often ask you to click a fake bank link.',
    simpleExampleVi: 'Email lừa đảo thường yêu cầu bạn nhấn vào liên kết ngân hàng giả.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['lừa đảo', 'giả mạo', 'an toàn', 'không gian mạng', 'đạo đức', 'bảo mật', 'email'],
  },
  {
    term: 'Firewall',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Tường lửa (hệ thống kiểm soát và ngăn chặn truy cập trái phép vào mạng)',
    ipaPronunciation: '/ˈfaɪə.wɔːl/',
    vietnamesePhonetic: 'phai-ơ-uôn',
    simpleExampleEn: 'A firewall blocks unauthorized traffic from the Internet.',
    simpleExampleVi: 'Tường lửa chặn các luồng truy cập trái phép từ Internet.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['tường lửa', 'an toàn', 'bảo mật', 'mạng', 'virus', 'chống tấn công'],
  },
  {
    term: '2FA',
    fullForm: 'Two-Factor Authentication',
    category: 'abbreviation',
    vietnameseMeaning: 'Xác thực hai yếu tố (bảo vệ tài khoản bằng mật khẩu kèm mã OTP/thiết bị thứ hai)',
    ipaPronunciation: '/ˌtuː.efˈeɪ/',
    vietnamesePhonetic: 'tu-ép-ây',
    simpleExampleEn: 'Enable 2FA to protect your email account.',
    simpleExampleVi: 'Hãy bật xác thực hai yếu tố để bảo vệ tài khoản email của bạn.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['xác thực', 'otp', 'mật khẩu', 'an toàn', 'bảo mật', 'lừa đảo', 'mạng xã hội'],
  },
  {
    term: 'OTP',
    fullForm: 'One-Time Password',
    category: 'abbreviation',
    vietnameseMeaning: 'Mật khẩu dùng một lần (mã xác nhận tạm thời gửi qua SMS/ứng dụng)',
    ipaPronunciation: '/ˌəʊ.tiːˈpiː/',
    vietnamesePhonetic: 'âu-ti-pi',
    simpleExampleEn: 'Never share your OTP code with strangers.',
    simpleExampleVi: 'Không bao giờ chia sẻ mã OTP của bạn cho người lạ.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['otp', 'mật khẩu', 'lừa đảo', 'an toàn', 'giao dịch', 'bảo mật'],
  },
  {
    term: 'Copyright',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Bản quyền tác giả (quyền pháp lý bảo vệ tác phẩm số, phần mềm, hình ảnh)',
    ipaPronunciation: '/ˈkɒp.i.raɪt/',
    vietnamesePhonetic: 'cóp-pi-rai',
    simpleExampleEn: 'Respect copyright when using photos from the Internet.',
    simpleExampleVi: 'Hãy tôn trọng bản quyền khi sử dụng ảnh lấy từ Internet.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['bản quyền', 'pháp luật', 'đạo đức', 'văn hóa', 'môi trường số', 'sở hữu trí tuệ'],
  },
  {
    term: 'Netiquette',
    fullForm: 'Network Etiquette',
    category: 'abbreviation',
    vietnameseMeaning: 'Quy tắc ứng xử văn minh trên không gian mạng',
    ipaPronunciation: '/ˈnet.ɪ.ket/',
    vietnamesePhonetic: 'ne-ti-két',
    simpleExampleEn: 'Good netiquette means speaking politely in online chats.',
    simpleExampleVi: 'Ứng xử văn minh trên mạng nghĩa là giao tiếp lịch sự khi trò chuyện trực tuyến.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['ứng xử', 'văn hóa', 'nhân văn', 'đạo đức', 'pháp luật', 'thế giới ảo', 'môi trường số', 'mạng xã hội'],
  },
  {
    term: 'Cyberbullying',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Bắt nạt trên không gian mạng (quấy rối, xúc phạm người khác qua thiết bị số)',
    ipaPronunciation: '/ˈsaɪ.bəˌbʊl.i.ɪŋ/',
    vietnamesePhonetic: 'xai-bơ bu-li-inh',
    simpleExampleEn: 'Report cyberbullying to your teacher or parents immediately.',
    simpleExampleVi: 'Hãy báo ngay hành vi bắt nạt trực tuyến cho thầy cô hoặc phụ huynh.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['bắt nạt', 'đạo đức', 'văn hóa', 'nhân văn', 'thế giới ảo', 'mạng xã hội', 'ứng xử'],
  },
  {
    term: 'Digital Footprint',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Dấu vết số (toàn bộ dữ liệu, bình luận, lịch sử hoạt động để lại trên Internet)',
    ipaPronunciation: '/ˈdɪdʒ.ɪ.təl ˈfʊt.prɪnt/',
    vietnamesePhonetic: 'đi-gi-tồ phút-pờ-rin',
    simpleExampleEn: 'Think carefully before posting because your digital footprint lasts.',
    simpleExampleVi: 'Hãy suy nghĩ kỹ trước khi đăng bài vì dấu vết số tồn tại lâu dài.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['đạo đức', 'nhân văn', 'thế giới ảo', 'mạng xã hội', 'riêng tư', 'thông tin cá nhân'],
  },
  {
    term: 'Encryption',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Mã hóa dữ liệu (chuyển đổi thông tin sang dạng mật mã để ngăn đọc trộm)',
    ipaPronunciation: '/ɪnˈkrɪp.ʃən/',
    vietnamesePhonetic: 'in-cờ-ríp-sần',
    simpleExampleEn: 'Encryption keeps private messages safe during transfer.',
    simpleExampleVi: 'Mã hóa giúp giữ tin nhắn riêng tư an toàn trong quá trình truyền tải.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['mã hóa', 'bảo mật', 'an toàn', 'dữ liệu', 'https'],
  },

  // =========================================================================
  // 3. THIẾT KẾ ĐỒ HỌA INKSCAPE (LỚP 10 - CHỦ ĐỀ 4)
  // =========================================================================
  {
    term: 'SVG',
    fullForm: 'Scalable Vector Graphics',
    category: 'abbreviation',
    vietnameseMeaning: 'Định dạng đồ họa vectơ co giãn (phóng to không bị vỡ nét, chuẩn của Inkscape)',
    ipaPronunciation: '/ˌes.viːˈdʒiː/',
    vietnamesePhonetic: 'ét-vi-gi',
    simpleExampleEn: 'Inkscape saves logo drawings in SVG format by default.',
    simpleExampleVi: 'Inkscape lưu bản vẽ logo dưới định dạng SVG theo mặc định.',
    grades: ['Lớp 10'],
    tags: ['svg', 'inkscape', 'đồ họa', 'vectơ', 'vector', 'thiết kế', 'ảnh'],
  },
  {
    term: 'PNG',
    fullForm: 'Portable Network Graphics',
    category: 'abbreviation',
    vietnameseMeaning: 'Định dạng ảnh bitmap hỗ trợ nền trong suốt, sắc nét',
    ipaPronunciation: '/ˌpiː.enˈdʒiː/',
    vietnamesePhonetic: 'pi-en-gi',
    simpleExampleEn: 'Export your finished poster as a PNG file.',
    simpleExampleVi: 'Xuất tấm áp phích hoàn thiện của bạn thành tệp ảnh PNG.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['png', 'bitmap', 'đồ họa', 'inkscape', 'xuất ảnh', 'hình ảnh'],
  },
  {
    term: 'RGB',
    fullForm: 'Red, Green, Blue',
    category: 'abbreviation',
    vietnameseMeaning: 'Hệ màu cộng Đỏ – Lục – Lam dùng để hiển thị hình ảnh trên màn hình',
    ipaPronunciation: '/ˌɑː.dʒiːˈbiː/',
    vietnamesePhonetic: 'a-gi-bi',
    simpleExampleEn: 'Computer screens mix RGB colors to display images.',
    simpleExampleVi: 'Màn hình máy tính pha trộn các màu RGB để hiển thị hình ảnh.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['rgb', 'màu sắc', 'đồ họa', 'hình ảnh', 'css', 'inkscape', 'biểu diễn ảnh'],
  },
  {
    term: 'DPI',
    fullForm: 'Dots Per Inch',
    category: 'abbreviation',
    vietnameseMeaning: 'Số điểm ảnh trên mỗi inch (độ phân giải khi in ấn hoặc xuất ảnh)',
    ipaPronunciation: '/ˌdiː.piːˈaɪ/',
    vietnamesePhonetic: 'đi-pi-ai',
    simpleExampleEn: 'Use 300 DPI when printing a high-quality banner.',
    simpleExampleVi: 'Hãy chọn độ phân giải 300 DPI khi in băng rôn chất lượng cao.',
    grades: ['Lớp 10'],
    tags: ['dpi', 'độ phân giải', 'đồ họa', 'inkscape', 'ảnh', 'bitmap'],
  },
  {
    term: 'Vector',
    category: 'textbook_english',
    vietnameseMeaning: 'Đồ họa vectơ (tạo bởi phương trình toán học và đường nét, không vỡ khi phóng to)',
    ipaPronunciation: '/ˈvek.tər/',
    vietnamesePhonetic: 'véc-tơ',
    simpleExampleEn: 'Vector graphics stay sharp at any zoom level.',
    simpleExampleVi: 'Đồ họa vectơ luôn giữ được độ sắc nét ở mọi mức phóng to.',
    grades: ['Lớp 10'],
    tags: ['vectơ', 'vector', 'đồ họa', 'inkscape', 'thiết kế', 'logo'],
  },
  {
    term: 'Bitmap',
    category: 'textbook_english',
    vietnameseMeaning: 'Ảnh điểm (ảnh tạo từ lưới các điểm ảnh pixel, có thể mờ khi phóng quá lớn)',
    ipaPronunciation: '/ˈbɪt.mæp/',
    vietnamesePhonetic: 'bít-máp',
    simpleExampleEn: 'Photographs taken by cameras are bitmap images.',
    simpleExampleVi: 'Ảnh chụp từ máy ảnh là ảnh dạng bitmap.',
    grades: ['Lớp 10'],
    tags: ['bitmap', 'pixel', 'điểm ảnh', 'đồ họa', 'biểu diễn ảnh', 'inkscape'],
  },
  {
    term: 'Pixel',
    fullForm: 'Picture Element',
    category: 'abbreviation',
    vietnameseMeaning: 'Điểm ảnh (phần tử nhỏ nhất tạo nên hình ảnh số trên màn hình)',
    ipaPronunciation: '/ˈpɪk.səl/',
    vietnamesePhonetic: 'pích-xồ',
    simpleExampleEn: 'A Full HD screen has over two million pixels.',
    simpleExampleVi: 'Một màn hình Full HD có hơn hai triệu điểm ảnh.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['pixel', 'điểm ảnh', 'ảnh', 'đồ họa', 'bitmap', 'css'],
  },
  {
    term: 'Fill and Stroke',
    category: 'textbook_english',
    vietnameseMeaning: 'Màu tô bên trong (Fill) và màu đường viền (Stroke) của đối tượng đồ họa',
    ipaPronunciation: '/fɪl ænd strəʊk/',
    vietnamesePhonetic: 'phiu en xờ-trốc',
    simpleExampleEn: 'Open Fill and Stroke to change the border color.',
    simpleExampleVi: 'Mở hộp thoại Fill and Stroke để đổi màu đường viền.',
    grades: ['Lớp 10'],
    tags: ['fill', 'stroke', 'tô màu', 'đường viền', 'inkscape', 'đồ họa'],
  },
  {
    term: 'Path',
    category: 'textbook_english',
    vietnameseMeaning: 'Đường cong / đối tượng đường được tạo từ các điểm nút (Node) trong đồ họa vectơ',
    ipaPronunciation: '/pɑːθ/',
    vietnamesePhonetic: 'pát',
    simpleExampleEn: 'Edit the path nodes to shape the curve smoothly.',
    simpleExampleVi: 'Chỉnh sửa các điểm nút của đường path để uốn đường cong mềm mại.',
    grades: ['Lớp 10'],
    tags: ['path', 'node', 'đường cong', 'bezier', 'inkscape', 'đồ họa', 'bút vẽ'],
  },
  {
    term: 'Gradient',
    category: 'textbook_english',
    vietnameseMeaning: 'Chuyển sắc màu mượt mà giữa hai hoặc nhiều màu trong vùng tô',
    ipaPronunciation: '/ˈɡreɪ.di.ənt/',
    vietnamesePhonetic: 'gờ-rây-đi-ần',
    simpleExampleEn: 'Add a blue gradient to make the sky look natural.',
    simpleExampleVi: 'Thêm chuyển sắc xanh dương để bầu trời trông tự nhiên hơn.',
    grades: ['Lớp 10'],
    tags: ['gradient', 'chuyển màu', 'tô màu', 'inkscape', 'đồ họa'],
  },
  {
    term: 'Layer',
    category: 'textbook_english',
    vietnameseMeaning: 'Lớp vẽ (tách riêng từng thành phần hình ảnh để dễ quản lý và chỉnh sửa)',
    ipaPronunciation: '/ˈleɪ.ər/',
    vietnamesePhonetic: 'lây-ơ',
    simpleExampleEn: 'Place the background on the bottom layer.',
    simpleExampleVi: 'Đặt hình nền ở lớp vẽ dưới cùng.',
    grades: ['Lớp 10'],
    tags: ['layer', 'lớp', 'inkscape', 'đồ họa', 'thiết kế'],
  },

  // =========================================================================
  // 4. LẬP TRÌNH PYTHON & THUẬT TOÁN (LỚP 10 - CHỦ ĐỀ 5)
  // =========================================================================
  {
    term: 'IDE',
    fullForm: 'Integrated Development Environment',
    category: 'abbreviation',
    vietnameseMeaning: 'Môi trường phát triển tích hợp (phần mềm soạn thảo, chạy và gỡ lỗi mã nguồn)',
    ipaPronunciation: '/ˌaɪ.diːˈiː/',
    vietnamesePhonetic: 'ai-đi-i',
    simpleExampleEn: 'Students write and test Python code in an IDE.',
    simpleExampleVi: 'Học sinh viết và chạy thử mã Python trong môi trường IDE.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['ide', 'python', 'lập trình', 'môi trường', 'chương trình', 'code'],
  },
  {
    term: 'print()',
    category: 'textbook_english',
    vietnameseMeaning: 'Lệnh in dữ liệu hoặc kết quả ra màn hình trong Python',
    ipaPronunciation: '/prɪnt/',
    vietnamesePhonetic: 'pờ-rin-t',
    simpleExampleEn: 'Use print("Hello") to display text on the screen.',
    simpleExampleVi: 'Dùng lệnh print("Hello") để hiển thị dòng chữ lên màn hình.',
    grades: ['Lớp 10'],
    tags: ['print', 'python', 'vào ra', 'lập trình', 'xuất dữ liệu', 'biến', 'gán'],
  },
  {
    term: 'input()',
    category: 'textbook_english',
    vietnameseMeaning: 'Lệnh nhập dữ liệu kiểu xâu ký tự từ bàn phím trong Python',
    ipaPronunciation: '/ˈɪn.pʊt/',
    vietnamesePhonetic: 'in-pút',
    simpleExampleEn: 'The input() function reads what the user types.',
    simpleExampleVi: 'Hàm input() đọc nội dung mà người dùng nhập từ bàn phím.',
    grades: ['Lớp 10'],
    tags: ['input', 'python', 'nhập dữ liệu', 'vào ra', 'lập trình', 'kiểu dữ liệu'],
  },
  {
    term: 'if / elif / else',
    category: 'textbook_english',
    vietnameseMeaning: 'Từ khóa câu lệnh rẽ nhánh theo điều kiện trong Python',
    ipaPronunciation: '/ɪf / ˈel.ɪf / els/',
    vietnamesePhonetic: 'íp / e-líp / eo-x',
    simpleExampleEn: 'Use if and else to check whether a number is even.',
    simpleExampleVi: 'Dùng if và else để kiểm tra một số có phải là số chẵn hay không.',
    grades: ['Lớp 10'],
    tags: ['if', 'else', 'elif', 'rẽ nhánh', 'điều kiện', 'python', 'lập trình'],
  },
  {
    term: 'for / range()',
    category: 'textbook_english',
    vietnameseMeaning: 'Câu lệnh lặp với số lần biết trước kết hợp hàm tạo dãy số range()',
    ipaPronunciation: '/fɔːr / reɪndʒ/',
    vietnamesePhonetic: 'pho / rên-gi',
    simpleExampleEn: 'A for loop with range(5) repeats five times.',
    simpleExampleVi: 'Vòng lặp for với range(5) lặp lại năm lần.',
    grades: ['Lớp 10'],
    tags: ['for', 'range', 'lặp', 'vòng lặp', 'python', 'lập trình'],
  },
  {
    term: 'while',
    category: 'textbook_english',
    vietnameseMeaning: 'Câu lệnh lặp với số lần chưa biết trước (lặp khi điều kiện còn đúng)',
    ipaPronunciation: '/waɪl/',
    vietnamesePhonetic: 'oai-ồ',
    simpleExampleEn: 'The while loop runs as long as the condition is True.',
    simpleExampleVi: 'Vòng lặp while chạy chừng nào điều kiện còn đúng.',
    grades: ['Lớp 10'],
    tags: ['while', 'lặp', 'vòng lặp', 'điều kiện', 'python', 'lập trình'],
  },
  {
    term: 'list',
    category: 'textbook_english',
    vietnameseMeaning: 'Kiểu dữ liệu danh sách lưu trữ nhiều phần tử có thứ tự trong Python',
    ipaPronunciation: '/lɪst/',
    vietnamesePhonetic: 'lít-x',
    simpleExampleEn: 'Store all student scores inside a Python list.',
    simpleExampleVi: 'Lưu toàn bộ điểm số học sinh bên trong một danh sách Python.',
    grades: ['Lớp 10'],
    tags: ['list', 'danh sách', 'append', 'mảng', 'phần tử', 'python', 'lập trình'],
  },
  {
    term: 'append()',
    category: 'textbook_english',
    vietnameseMeaning: 'Phương thức thêm một phần tử mới vào cuối danh sách (list)',
    ipaPronunciation: '/əˈpend/',
    vietnamesePhonetic: 'ơ-pen-đ',
    simpleExampleEn: 'Call scores.append(10) to add 10 at the end.',
    simpleExampleVi: 'Gọi scores.append(10) để thêm điểm 10 vào cuối danh sách.',
    grades: ['Lớp 10'],
    tags: ['append', 'list', 'danh sách', 'thêm phần tử', 'python'],
  },
  {
    term: 'string (str)',
    category: 'textbook_english',
    vietnameseMeaning: 'Kiểu dữ liệu xâu ký tự (chuỗi văn bản đặt trong dấu nháy)',
    ipaPronunciation: '/strɪŋ/',
    vietnamesePhonetic: 'xờ-trinh',
    simpleExampleEn: 'A student name is stored as a string.',
    simpleExampleVi: 'Họ tên học sinh được lưu trữ dưới dạng xâu ký tự.',
    grades: ['Lớp 10'],
    tags: ['string', 'str', 'xâu ký tự', 'chuỗi', 'len', 'split', 'join', 'python'],
  },
  {
    term: 'def / return',
    category: 'textbook_english',
    vietnameseMeaning: 'Từ khóa định nghĩa hàm (def) và trả về kết quả của hàm (return) trong Python',
    ipaPronunciation: '/def / rɪˈtɜːn/',
    vietnamesePhonetic: 'đép / ri-tơn',
    simpleExampleEn: 'Write def sum_two(a, b): and return a + b.',
    simpleExampleVi: 'Viết def sum_two(a, b): và dùng return a + b để trả về tổng.',
    grades: ['Lớp 10'],
    tags: ['def', 'return', 'hàm', 'chương trình con', 'tham số', 'đối số', 'python'],
  },
  {
    term: 'Variable',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Biến (tên gọi đại diện cho vùng nhớ lưu trữ giá trị có thể thay đổi)',
    ipaPronunciation: '/ˈveə.ri.ə.bəl/',
    vietnamesePhonetic: 've-ri-ơ-bồ',
    simpleExampleEn: 'Choose a clear variable name like total_score.',
    simpleExampleVi: 'Hãy đặt tên biến rõ nghĩa như total_score.',
    grades: ['Lớp 10'],
    tags: ['biến', 'gán', 'phạm vi biến', 'toàn cục', 'cục bộ', 'python', 'lập trình'],
  },
  {
    term: 'Algorithm',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Thuật toán (dãy hữu hạn các bước rõ ràng để giải quyết một bài toán)',
    ipaPronunciation: '/ˈæl.ɡə.rɪ.ðəm/',
    vietnamesePhonetic: 'an-go-ri-đầm',
    simpleExampleEn: 'Design the algorithm before writing Python code.',
    simpleExampleVi: 'Thiết kế thuật toán trước khi viết mã chương trình Python.',
    grades: ['Lớp 10', 'Lớp 11', 'Lớp 12'],
    tags: ['thuật toán', 'lập trình', 'python', 'kiểm thử', 'tìm kiếm', 'sắp xếp'],
  },
  {
    term: 'Function',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Hàm (khối lệnh đặt tên có thể gọi lại nhiều lần để giải quyết nhiệm vụ riêng)',
    ipaPronunciation: '/ˈfʌŋk.ʃən/',
    vietnamesePhonetic: 'phăng-sần',
    simpleExampleEn: 'Breaking code into functions makes programs easier to read.',
    simpleExampleVi: 'Chia chương trình thành các hàm giúp mã nguồn dễ đọc hơn.',
    grades: ['Lớp 10'],
    tags: ['hàm', 'def', 'return', 'tham số', 'python', 'lập trình'],
  },
  {
    term: 'Debug',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Gỡ lỗi chương trình (tìm và sửa các lỗi cú pháp, lỗi chạy hoặc lỗi logic)',
    ipaPronunciation: '/ˌdiːˈbʌɡ/',
    vietnamesePhonetic: 'đi-bấc',
    simpleExampleEn: 'Use test cases to debug your Python program.',
    simpleExampleVi: 'Dùng các bộ dữ liệu kiểm thử để gỡ lỗi chương trình Python.',
    grades: ['Lớp 10'],
    tags: ['lỗi', 'gỡ lỗi', 'kiểm thử', 'ngoại lệ', 'syntaxerror', 'python', 'chương trình'],
  },
  {
    term: 'SyntaxError',
    category: 'textbook_english',
    vietnameseMeaning: 'Lỗi cú pháp (viết sai quy tắc của ngôn ngữ lập trình như thiếu dấu hai chấm)',
    ipaPronunciation: '/ˈsɪn.tæks ˈer.ər/',
    vietnamesePhonetic: 'xin-tác e-rơ',
    simpleExampleEn: 'Forgetting a colon after if causes a SyntaxError.',
    simpleExampleVi: 'Quên dấu hai chấm sau lệnh if sẽ gây ra lỗi SyntaxError.',
    grades: ['Lớp 10'],
    tags: ['lỗi', 'cú pháp', 'ngoại lệ', 'kiểm thử', 'python', 'debug'],
  },

  // =========================================================================
  // 5. CƠ SỞ DỮ LIỆU & SQL (LỚP 11 - CHỦ ĐỀ 4 & 5)
  // =========================================================================
  {
    term: 'DBMS',
    fullForm: 'Database Management System',
    category: 'abbreviation',
    vietnameseMeaning: 'Hệ quản trị cơ sở dữ liệu (phần mềm tạo lập, cập nhật và khai thác CSDL)',
    ipaPronunciation: '/ˌdiː.biː.emˈes/',
    vietnamesePhonetic: 'đi-bi-em-ét',
    simpleExampleEn: 'MySQL is a widely used DBMS for web applications.',
    simpleExampleVi: 'MySQL là một hệ quản trị CSDL được dùng rộng rãi cho ứng dụng web.',
    grades: ['Lớp 11'],
    tags: ['csdl', 'cơ sở dữ liệu', 'hệ quản trị', 'dbms', 'mysql', 'heidisql', 'dữ liệu'],
  },
  {
    term: 'RDBMS',
    fullForm: 'Relational Database Management System',
    category: 'abbreviation',
    vietnameseMeaning: 'Hệ quản trị cơ sở dữ liệu quan hệ (lưu dữ liệu dưới dạng các bảng liên kết nhau)',
    ipaPronunciation: '/ˌɑː.diː.biː.emˈes/',
    vietnamesePhonetic: 'a-đi-bi-em-ét',
    simpleExampleEn: 'An RDBMS organizes data into linked tables.',
    simpleExampleVi: 'Hệ quản trị CSDL quan hệ tổ chức dữ liệu thành các bảng liên kết.',
    grades: ['Lớp 11'],
    tags: ['csdl quan hệ', 'cơ sở dữ liệu', 'bảng', 'khóa chính', 'khóa ngoài', 'sql'],
  },
  {
    term: 'SQL',
    fullForm: 'Structured Query Language',
    category: 'abbreviation',
    vietnameseMeaning: 'Ngôn ngữ truy vấn có cấu trúc dùng để định nghĩa và truy xuất cơ sở dữ liệu',
    ipaPronunciation: '/ˌes.kjuːˈel/',
    vietnamesePhonetic: 'ét-kiu-eo',
    simpleExampleEn: 'We write SQL queries to search student records.',
    simpleExampleVi: 'Chúng ta viết câu lệnh SQL để tìm kiếm hồ sơ học sinh.',
    grades: ['Lớp 11'],
    tags: ['sql', 'truy vấn', 'cơ sở dữ liệu', 'csdl', 'mysql', 'heidisql', 'select'],
  },
  {
    term: 'Primary Key',
    category: 'textbook_english',
    vietnameseMeaning: 'Khóa chính (trường hoặc nhóm trường xác định duy nhất mỗi bản ghi trong bảng)',
    ipaPronunciation: '/ˈpraɪ.mər.i kiː/',
    vietnamesePhonetic: 'pờ-rai-mơ-ri ki',
    simpleExampleEn: 'StudentID is the primary key of the Students table.',
    simpleExampleVi: 'Mã học sinh là khóa chính của bảng Học sinh.',
    grades: ['Lớp 11'],
    tags: ['khóa chính', 'primary key', 'bảng', 'csdl', 'cơ sở dữ liệu', 'quan hệ'],
  },
  {
    term: 'Foreign Key',
    category: 'textbook_english',
    vietnameseMeaning: 'Khóa ngoài (trường liên kết một bảng với khóa chính của bảng khác)',
    ipaPronunciation: '/ˈfɒr.ən kiː/',
    vietnamesePhonetic: 'pho-rần ki',
    simpleExampleEn: 'A foreign key links each song to its musician.',
    simpleExampleVi: 'Khóa ngoài liên kết mỗi bản nhạc với nhạc sĩ sáng tác.',
    grades: ['Lớp 11'],
    tags: ['khóa ngoài', 'foreign key', 'liên kết bảng', 'tham chiếu', 'csdl', 'cơ sở dữ liệu'],
  },
  {
    term: 'SELECT / FROM / WHERE',
    category: 'textbook_english',
    vietnameseMeaning: 'Các từ khóa SQL dùng để chọn cột, chỉ định bảng và lọc điều kiện truy vấn',
    ipaPronunciation: '/sɪˈlekt / frɒm / weər/',
    vietnamesePhonetic: 'xơ-léc / phờ-rom / que',
    simpleExampleEn: 'Use SELECT * FROM Music WHERE id = 1 to query a row.',
    simpleExampleVi: 'Dùng SELECT * FROM Music WHERE id = 1 để truy vấn một dòng dữ liệu.',
    grades: ['Lớp 11'],
    tags: ['select', 'from', 'where', 'sql', 'truy xuất', 'truy vấn', 'csdl', 'heidisql'],
  },
  {
    term: 'INNER JOIN',
    category: 'textbook_english',
    vietnameseMeaning: 'Phép kết nối trong SQL dùng để ghép các bản ghi khớp khóa giữa hai bảng',
    ipaPronunciation: '/ˈɪn.ər dʒɔɪn/',
    vietnamesePhonetic: 'in-nơ gioi',
    simpleExampleEn: 'INNER JOIN combines related rows from two tables.',
    simpleExampleVi: 'Phép INNER JOIN kết hợp các dòng có liên quan từ hai bảng.',
    grades: ['Lớp 11'],
    tags: ['join', 'liên kết', 'truy xuất', 'sql', 'cơ sở dữ liệu', 'nhiều bảng'],
  },
  {
    term: 'Database',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Cơ sở dữ liệu (tập hợp dữ liệu có liên quan, tổ chức khoa học để dễ khai thác)',
    ipaPronunciation: '/ˈdeɪ.tə.beɪs/',
    vietnamesePhonetic: 'đây-tơ-bây-x',
    simpleExampleEn: 'The school stores grades in a central database.',
    simpleExampleVi: 'Nhà trường lưu trữ điểm số trong một cơ sở dữ liệu tập trung.',
    grades: ['Lớp 11', 'Lớp 12'],
    tags: ['cơ sở dữ liệu', 'csdl', 'lưu trữ', 'quản trị', 'dữ liệu', 'bảng'],
  },
  {
    term: 'Table / Record / Field',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Bảng (Table), Bản ghi/Hàng (Record) và Trường/Cột (Field) trong CSDL quan hệ',
    ipaPronunciation: '/ˈteɪ.bəl / ˈrek.ɔːd / fiːld/',
    vietnamesePhonetic: 'tây-bồ / re-cót / phiu-đ',
    simpleExampleEn: 'Each record in the table describes one student.',
    simpleExampleVi: 'Mỗi bản ghi trong bảng mô tả thông tin của một học sinh.',
    grades: ['Lớp 11'],
    tags: ['bảng', 'bản ghi', 'trường', 'thuộc tính', 'csdl', 'cơ sở dữ liệu'],
  },
  {
    term: 'Backup & Restore',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Sao lưu dự phòng và phục hồi dữ liệu khi xảy ra sự cố',
    ipaPronunciation: '/ˈbæk.ʌp ænd rɪˈstɔːr/',
    vietnamesePhonetic: 'bác-ắp en ri-xto',
    simpleExampleEn: 'Regular backup helps restore the database after an error.',
    simpleExampleVi: 'Sao lưu định kỳ giúp phục hồi cơ sở dữ liệu sau khi xảy ra lỗi.',
    grades: ['Lớp 11'],
    tags: ['sao lưu', 'phục hồi', 'bảo mật', 'an toàn', 'csdl', 'cơ sở dữ liệu'],
  },

  // =========================================================================
  // 6. TRÍ TUỆ NHÂN TẠO (LỚP 12 - CHỦ ĐỀ 1)
  // =========================================================================
  {
    term: 'AI',
    fullForm: 'Artificial Intelligence',
    category: 'abbreviation',
    vietnameseMeaning: 'Trí tuệ nhân tạo (khả năng máy tính thực hiện các nhiệm vụ trí tuệ như con người)',
    ipaPronunciation: '/ˌeɪˈaɪ/',
    vietnamesePhonetic: 'ây-ai',
    simpleExampleEn: 'AI helps doctors analyze medical X-ray images.',
    simpleExampleVi: 'Trí tuệ nhân tạo giúp bác sĩ phân tích ảnh chụp X-quang y tế.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['ai', 'trí tuệ nhân tạo', 'học máy', 'chatbot', 'robot', 'tự động hóa'],
  },
  {
    term: 'ML',
    fullForm: 'Machine Learning',
    category: 'abbreviation',
    vietnameseMeaning: 'Học máy (nhánh của AI cho phép máy tính tự học quy luật từ dữ liệu)',
    ipaPronunciation: '/məˈʃiːn ˈlɜː.nɪŋ/',
    vietnamesePhonetic: 'mơ-sin lơ-ninh',
    simpleExampleEn: 'Machine Learning predicts weather from historical data.',
    simpleExampleVi: 'Học máy dự báo thời tiết dựa trên dữ liệu lịch sử.',
    grades: ['Lớp 12'],
    tags: ['ai', 'trí tuệ nhân tạo', 'học máy', 'dữ liệu', 'nhận dạng'],
  },
  {
    term: 'NLP',
    fullForm: 'Natural Language Processing',
    category: 'abbreviation',
    vietnameseMeaning: 'Xử lý ngôn ngữ tự nhiên (giúp máy hiểu, dịch và giao tiếp bằng ngôn ngữ con người)',
    ipaPronunciation: '/ˌen.elˈpiː/',
    vietnamesePhonetic: 'en-eo-pi',
    simpleExampleEn: 'Virtual assistants rely on NLP to understand voice commands.',
    simpleExampleVi: 'Trợ lý ảo dựa vào xử lý ngôn ngữ tự nhiên để hiểu lệnh giọng nói.',
    grades: ['Lớp 12'],
    tags: ['ai', 'trí tuệ nhân tạo', 'ngôn ngữ tự nhiên', 'dịch máy', 'trợ lý ảo', 'chatbot'],
  },
  {
    term: 'LLM',
    fullForm: 'Large Language Model',
    category: 'abbreviation',
    vietnameseMeaning: 'Mô hình ngôn ngữ lớn (mô hình AI tạo sinh văn bản, trả lời câu hỏi tự nhiên)',
    ipaPronunciation: '/ˌel.elˈem/',
    vietnamesePhonetic: 'eo-eo-em',
    simpleExampleEn: 'Modern chatbots are powered by Large Language Models.',
    simpleExampleVi: 'Các chatbot hiện đại vận hành nhờ những mô hình ngôn ngữ lớn.',
    grades: ['Lớp 12'],
    tags: ['ai', 'trí tuệ nhân tạo', 'chatgpt', 'chatbot', 'tạo sinh'],
  },
  {
    term: 'Chatbot',
    category: 'textbook_english',
    vietnameseMeaning: 'Trợ lý trò chuyện tự động sử dụng AI để tương tác với người dùng',
    ipaPronunciation: '/ˈtʃæt.bɒt/',
    vietnamesePhonetic: 'chát-bót',
    simpleExampleEn: 'The school website uses a chatbot to answer questions.',
    simpleExampleVi: 'Trang web nhà trường dùng chatbot để giải đáp câu hỏi.',
    grades: ['Lớp 12'],
    tags: ['chatbot', 'ai', 'trí tuệ nhân tạo', 'trợ lý ảo'],
  },
  {
    term: 'Computer Vision',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Thị giác máy tính (khả năng máy tính nhận dạng khuôn mặt, vật thể trong ảnh/video)',
    ipaPronunciation: '/kəmˈpjuː.tər ˈvɪʒ.ən/',
    vietnamesePhonetic: 'cằm-piu-tơ vi-giần',
    simpleExampleEn: 'Self-driving cars use Computer Vision to detect road signs.',
    simpleExampleVi: 'Xe tự lái sử dụng thị giác máy tính để nhận diện biển báo giao thông.',
    grades: ['Lớp 12'],
    tags: ['ai', 'trí tuệ nhân tạo', 'nhận dạng', 'khuôn mặt', 'ảnh', 'xe tự lái'],
  },
  {
    term: 'Deepfake',
    category: 'textbook_english',
    vietnameseMeaning: 'Công nghệ AI giả mạo khuôn mặt và giọng nói giống như thật (cần cảnh giác lừa đảo)',
    ipaPronunciation: '/ˈdiːp.feɪk/',
    vietnamesePhonetic: 'đíp-phếch',
    simpleExampleEn: 'Always verify video calls to avoid deepfake scams.',
    simpleExampleVi: 'Luôn xác minh cuộc gọi video để tránh bị lừa đảo bằng công nghệ deepfake.',
    grades: ['Lớp 12'],
    tags: ['ai', 'trí tuệ nhân tạo', 'cảnh báo', 'nguy cơ', 'nhân văn', 'lừa đảo', 'thế giới ảo'],
  },

  // =========================================================================
  // 7. THIẾT KẾ TRANG WEB – HTML & CSS (LỚP 12 - CHỦ ĐỀ 4)
  // =========================================================================
  {
    term: 'HTML',
    fullForm: 'HyperText Markup Language',
    category: 'abbreviation',
    vietnameseMeaning: 'Ngôn ngữ đánh dấu siêu văn bản (tạo cấu trúc và nội dung cho trang web)',
    ipaPronunciation: '/ˌeɪtʃ.tiː.emˈel/',
    vietnamesePhonetic: 'ây-ch ti-em-eo',
    simpleExampleEn: 'Every web page starts with an HTML document.',
    simpleExampleVi: 'Mỗi trang web đều bắt đầu từ một tài liệu HTML.',
    grades: ['Lớp 12'],
    tags: ['html', 'web', 'trang web', 'thẻ', 'siêu văn bản', 'biểu mẫu', 'bảng', 'liên kết'],
  },
  {
    term: 'CSS',
    fullForm: 'Cascading Style Sheets',
    category: 'abbreviation',
    vietnameseMeaning: 'Bảng định kiểu xếp tầng (quy định màu sắc, phông chữ, bố cục cho trang web)',
    ipaPronunciation: '/ˌsiː.esˈes/',
    vietnamesePhonetic: 'xi-ét-ét',
    simpleExampleEn: 'CSS controls the colors and layout of a website.',
    simpleExampleVi: 'CSS điều khiển màu sắc và bố cục của một trang web.',
    grades: ['Lớp 12'],
    tags: ['css', 'định kiểu', 'màu sắc', 'phông chữ', 'bố cục', 'web', 'trang web', 'bộ chọn'],
  },
  {
    term: '<h1>, <p>, <div>',
    category: 'textbook_english',
    vietnameseMeaning: 'Các thẻ HTML cơ bản tạo tiêu đề chính, đoạn văn bản và khối chứa nội dung',
    ipaPronunciation: '/eɪtʃ wʌn / piː / dɪv/',
    vietnamesePhonetic: 'ây-ch oăn / pi / đíp',
    simpleExampleEn: 'Put the main title inside the <h1> tag.',
    simpleExampleVi: 'Đặt tiêu đề chính của trang web bên trong thẻ <h1>.',
    grades: ['Lớp 12'],
    tags: ['html', 'định dạng văn bản', 'tiêu đề', 'đoạn văn', 'cấu trúc', 'trang web'],
  },
  {
    term: '<a href="...">',
    category: 'textbook_english',
    vietnameseMeaning: 'Thẻ siêu liên kết (anchor) kèm thuộc tính href trỏ đến địa chỉ trang đích',
    ipaPronunciation: '/eɪtʃ ref/',
    vietnamesePhonetic: 'ây-ch rép',
    simpleExampleEn: 'The <a> tag with href creates a clickable link.',
    simpleExampleVi: 'Thẻ <a> kết hợp thuộc tính href tạo ra một liên kết có thể nhấp vào.',
    grades: ['Lớp 12'],
    tags: ['html', 'liên kết', 'siêu liên kết', 'href', 'url', 'trang web'],
  },
  {
    term: '<table>, <tr>, <td>',
    category: 'textbook_english',
    vietnameseMeaning: 'Bộ thẻ HTML tạo bảng (table), hàng bảng (table row) và ô dữ liệu (table data)',
    ipaPronunciation: '/ˈteɪ.bəl / tiː ɑːr / tiː diː/',
    vietnamesePhonetic: 'tây-bồ / ti-a / ti-đi',
    simpleExampleEn: 'Use <table> and <tr> to organize the class schedule.',
    simpleExampleVi: 'Dùng thẻ <table> và <tr> để trình bày thời khóa biểu lớp học.',
    grades: ['Lớp 12'],
    tags: ['html', 'bảng', 'danh sách', 'table', 'trang web'],
  },
  {
    term: '<img>, <audio>, <video>',
    category: 'textbook_english',
    vietnameseMeaning: 'Các thẻ HTML chèn hình ảnh, tệp âm thanh và video đa phương tiện vào trang web',
    ipaPronunciation: '/ˈɪm.ɪdʒ / ˈɔː.di.əʊ / ˈvɪd.i.əʊ/',
    vietnamesePhonetic: 'im-mít / o-đi-âu / vi-đi-âu',
    simpleExampleEn: 'Add the src attribute to the <img> tag to show a photo.',
    simpleExampleVi: 'Thêm thuộc tính src vào thẻ <img> để hiển thị một bức ảnh.',
    grades: ['Lớp 12'],
    tags: ['html', 'đa phương tiện', 'hình ảnh', 'âm thanh', 'video', 'iframe', 'trang web'],
  },
  {
    term: '<form>, <input>',
    category: 'textbook_english',
    vietnameseMeaning: 'Thẻ tạo biểu mẫu nhập liệu và các ô điều khiển (text, radio, checkbox, submit)',
    ipaPronunciation: '/fɔːm / ˈɪn.pʊt/',
    vietnamesePhonetic: 'phom / in-pút',
    simpleExampleEn: 'A login page uses <form> and <input> elements.',
    simpleExampleVi: 'Trang đăng nhập sử dụng các phần tử <form> và <input>.',
    grades: ['Lớp 12'],
    tags: ['html', 'biểu mẫu', 'form', 'input', 'nhập liệu', 'trang web'],
  },
  {
    term: 'Attribute',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Thuộc tính của thẻ HTML (cung cấp thông tin bổ sung như src, alt, id, class)',
    ipaPronunciation: '/ˈæt.rɪ.bjuːt/',
    vietnamesePhonetic: 'át-tri-biu-t',
    simpleExampleEn: 'The alt attribute describes an image if it fails to load.',
    simpleExampleVi: 'Thuộc tính alt mô tả hình ảnh khi ảnh không tải được.',
    grades: ['Lớp 12'],
    tags: ['html', 'thuộc tính', 'thẻ', 'phần tử', 'trang web'],
  },
  {
    term: 'Selector',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Bộ chọn CSS (xác định phần tử HTML nào sẽ được áp dụng quy tắc định dạng)',
    ipaPronunciation: '/sɪˈlek.tər/',
    vietnamesePhonetic: 'xơ-léc-tơ',
    simpleExampleEn: 'A class selector starts with a dot in CSS.',
    simpleExampleVi: 'Bộ chọn lớp bắt đầu bằng dấu chấm trong CSS.',
    grades: ['Lớp 12'],
    tags: ['css', 'bộ chọn', 'class', 'id', 'định kiểu', 'phần tử giả'],
  },
  {
    term: 'Box Model',
    category: 'textbook_english',
    vietnameseMeaning: 'Mô hình hộp CSS gồm nội dung (content), vùng đệm (padding), viền (border) và lề ngoài (margin)',
    ipaPronunciation: '/bɒks ˈmɒd.əl/',
    vietnamesePhonetic: 'bóc-x mo-đồ',
    simpleExampleEn: 'Padding adds space inside the border in the CSS Box Model.',
    simpleExampleVi: 'Thuộc tính padding tạo khoảng trống bên trong đường viền theo mô hình hộp CSS.',
    grades: ['Lớp 12'],
    tags: ['css', 'mô hình hộp', 'margin', 'padding', 'border', 'bố cục', 'khối'],
  },
  {
    term: 'Margin & Padding',
    category: 'textbook_english',
    vietnameseMeaning: 'Khoảng cách lề ngoài (margin) và khoảng đệm bên trong (padding) của phần tử web',
    ipaPronunciation: '/ˈmɑː.dʒɪn ænd ˈpæd.ɪŋ/',
    vietnamesePhonetic: 'ma-gin en pát-đinh',
    simpleExampleEn: 'Increase the margin to separate two cards cleanly.',
    simpleExampleVi: 'Tăng lề ngoài margin để tách biệt hai thẻ nội dung gọn gàng.',
    grades: ['Lớp 12'],
    tags: ['css', 'margin', 'padding', 'mô hình hộp', 'bố cục', 'định dạng'],
  },
  {
    term: 'Hyperlink',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Siêu liên kết (liên kết chuyển nhanh tới trang web, tệp tin hoặc vị trí khác)',
    ipaPronunciation: '/ˈhaɪ.pə.lɪŋk/',
    vietnamesePhonetic: 'hai-pơ-linh',
    simpleExampleEn: 'Click the hyperlink to open the reference page.',
    simpleExampleVi: 'Nhấn vào siêu liên kết để mở trang tài liệu tham khảo.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['liên kết', 'siêu liên kết', 'html', 'web', 'url'],
  },

  // =========================================================================
  // 8. HƯỚNG NGHIỆP VỚI TIN HỌC (LỚP 10 & 12)
  // =========================================================================
  {
    term: 'IT',
    fullForm: 'Information Technology',
    category: 'abbreviation',
    vietnameseMeaning: 'Công nghệ thông tin (lĩnh vực ứng dụng máy tính và mạng để xử lý thông tin)',
    ipaPronunciation: '/ˌaɪˈtiː/',
    vietnamesePhonetic: 'ai-ti',
    simpleExampleEn: 'Careers in IT offer many creative opportunities.',
    simpleExampleVi: 'Các nghề trong ngành Công nghệ thông tin mang lại nhiều cơ hội sáng tạo.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['hướng nghiệp', 'nghề nghiệp', 'công nghệ thông tin', 'cntt', 'nhóm nghề'],
  },
  {
    term: 'UI / UX',
    fullForm: 'User Interface / User Experience',
    category: 'abbreviation',
    vietnameseMeaning: 'Thiết kế giao diện người dùng (UI) và trải nghiệm người dùng (UX)',
    ipaPronunciation: '/ˌjuːˈaɪ / ˌjuːˈeks/',
    vietnamesePhonetic: 'diu-ai / diu-ếch',
    simpleExampleEn: 'Good UI/UX design makes mobile apps easy to enjoy.',
    simpleExampleVi: 'Thiết kế UI/UX tốt giúp ứng dụng di động dễ dùng và thu hút.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['hướng nghiệp', 'nghề', 'thiết kế', 'đồ họa', 'phần mềm', 'web'],
  },
  {
    term: 'System Administrator',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Quản trị viên hệ thống (cài đặt, vận hành, bảo trì máy chủ và hệ thống CNTT)',
    ipaPronunciation: '/ˈsɪs.təm ədˈmɪn.ɪ.streɪ.tər/',
    vietnamesePhonetic: 'xít-tầm ợt-mi-ni-xtrây-tơ',
    simpleExampleEn: 'A system administrator keeps school servers running smoothly.',
    simpleExampleVi: 'Quản trị viên hệ thống giúp các máy chủ của trường vận hành ổn định.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['hướng nghiệp', 'quản trị', 'dịch vụ', 'bảo trì', 'hệ thống', 'nghề'],
  },
  {
    term: 'Software Engineer',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Kỹ sư phần mềm (phân tích, thiết kế, lập trình và kiểm thử sản phẩm phần mềm)',
    ipaPronunciation: '/ˈsɒft.weər ˌen.dʒɪˈnɪər/',
    vietnamesePhonetic: 'xóp-que en-gi-nia',
    simpleExampleEn: 'A software engineer designs and tests new applications.',
    simpleExampleVi: 'Kỹ sư phần mềm thiết kế và kiểm thử các ứng dụng mới.',
    grades: ['Lớp 10', 'Lớp 12'],
    tags: ['hướng nghiệp', 'lập trình', 'phần mềm', 'nghề nghiệp', 'tin học'],
  },
  {
    term: 'Cybersecurity Specialist',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Chuyên gia an toàn thông tin (bảo vệ hệ thống mạng và dữ liệu trước tấn công mạng)',
    ipaPronunciation: '/ˌsaɪ.bə.sɪˈkjʊə.rə.ti ˈspeʃ.əl.ɪst/',
    vietnamesePhonetic: 'xai-bơ xi-kiu-rơ-ti xpe-sồ-lít',
    simpleExampleEn: 'A cybersecurity specialist protects company data from hackers.',
    simpleExampleVi: 'Chuyên gia an toàn thông tin bảo vệ dữ liệu doanh nghiệp khỏi tin tặc.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['hướng nghiệp', 'bảo mật', 'an toàn thông tin', 'quản trị', 'nghề'],
  },
  {
    term: 'Data Analyst',
    category: 'key_vocabulary',
    vietnameseMeaning: 'Chuyên viên phân tích dữ liệu (khai thác dữ liệu hỗ trợ ra quyết định)',
    ipaPronunciation: '/ˈdeɪ.tə ˈæn.ə.lɪst/',
    vietnamesePhonetic: 'đây-tơ an-nơ-lít',
    simpleExampleEn: 'A data analyst turns sales numbers into clear charts.',
    simpleExampleVi: 'Chuyên viên phân tích dữ liệu biến số liệu bán hàng thành biểu đồ trực quan.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['hướng nghiệp', 'dữ liệu', 'nghề nghiệp', 'ứng dụng tin học'],
  },
  {
    term: 'IT Support',
    category: 'textbook_english',
    vietnameseMeaning: 'Nhân viên hỗ trợ kỹ thuật CNTT (sửa chữa, cài đặt và xử lý sự cố máy tính)',
    ipaPronunciation: '/ˌaɪˈtiː səˈpɔːt/',
    vietnamesePhonetic: 'ai-ti xơ-pót',
    simpleExampleEn: 'Call IT Support when the classroom printer stops working.',
    simpleExampleVi: 'Gọi nhân viên hỗ trợ kỹ thuật khi máy in của lớp gặp sự cố.',
    grades: ['Lớp 12', 'Lớp 10'],
    tags: ['hướng nghiệp', 'sửa chữa', 'bảo trì', 'dịch vụ', 'nghề'],
  },
];

function normalizeForMatch(input: string): string {
  return String(input || '')
    .toLowerCase()
    .normalize('NFC');
}

/**
 * Deterministic, textbook-grounded Bilingual Informatics Glossary builder.
 * Guarantees accurate 4-column results even when live Gemini models return 503 UNAVAILABLE or 429 quota errors.
 */
export function buildLocalBilingualGlossary(
  options: Required<Pick<BilingualGenerationOptions, 'grade' | 'topic' | 'lessonTitle'>> & {
    includeAbbreviations: boolean;
    includeTextbookEnglish: boolean;
    includeKeyVocabulary: boolean;
  }
): { terms: BilingualGlossaryTerm[]; textbookPages: string } {
  const {
    grade,
    topic,
    lessonTitle,
    includeAbbreviations,
    includeTextbookEnglish,
    includeKeyVocabulary,
  } = options;

  const allowedCategories = new Set<BilingualTermCategory>();
  if (includeAbbreviations) allowedCategories.add('abbreviation');
  if (includeTextbookEnglish) allowedCategories.add('textbook_english');
  if (includeKeyVocabulary) allowedCategories.add('key_vocabulary');

  const topicLessons = CURRICULUM_DATA[grade]?.[topic] || [];
  const isWholeTopic = lessonTitle === 'Tất cả các bài trong chủ đề';
  const concreteLessons = isWholeTopic
    ? topicLessons.filter((l) => l !== 'Tất cả các bài trong chủ đề')
    : [lessonTitle];

  const pageSet = new Set<string>();
  const combinedTexts: string[] = [grade, topic, lessonTitle];

  for (const lTitle of concreteLessons.slice(0, 10)) {
    combinedTexts.push(lTitle);
    const ref = getLessonTextbookReference(grade, topic, lTitle);
    if (ref) {
      if (ref.pageRange) pageSet.add(ref.pageRange);
      if (ref.coreConcepts) combinedTexts.push(String(ref.coreConcepts));
      if (ref.keyFacts) combinedTexts.push(String(ref.keyFacts));
    }
  }

  const textbookPages =
    pageSet.size > 0
      ? Array.from(pageSet).slice(0, 3).join(', ')
      : `SGK Tin học ${grade} (KNTT)`;

  const corpus = normalizeForMatch(combinedTexts.join(' \n '));
  const titleAndTopic = normalizeForMatch(`${topic} ${lessonTitle}`);

  const scored = CURATED_INFORMATICS_GLOSSARY.filter((entry) =>
    allowedCategories.has(entry.category)
  ).map((entry) => {
    let score = 0;
    const termLower = entry.term.toLowerCase();
    const coreTermToken = termLower.replace(/[^a-z0-9/]+/g, ' ').trim();

    // Direct appearance of the English term inside lesson text or title
    if (coreTermToken.length >= 2) {
      const escaped = coreTermToken.split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wordRegex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
      if (wordRegex.test(titleAndTopic)) score += 35;
      else if (wordRegex.test(corpus)) score += 24;
    }

    // Tag matches against title/topic and textbook facts
    for (const tag of entry.tags) {
      const t = normalizeForMatch(tag);
      if (titleAndTopic.includes(t)) {
        score += 14;
      } else if (corpus.includes(t)) {
        score += 7;
      }
    }

    // Grade relevance boost
    if (entry.grades.includes(grade)) {
      score += 5;
    }

    return { entry, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const catOrder: Record<BilingualTermCategory, number> = {
      abbreviation: 0,
      textbook_english: 1,
      key_vocabulary: 2,
    };
    return catOrder[a.entry.category] - catOrder[b.entry.category];
  });

  const targetCount = isWholeTopic ? 20 : 16;

  // Ensure balanced representation across all selected categories
  const chosen: CuratedGlossaryEntry[] = [];
  const chosenTerms = new Set<string>();

  const pushIfNew = (entry: CuratedGlossaryEntry) => {
    const key = entry.term.toLowerCase();
    if (chosenTerms.has(key)) return false;
    chosenTerms.add(key);
    chosen.push(entry);
    return true;
  };

  // First pass: guarantee top relevant items from each requested category
  const minPerCat = Math.max(3, Math.floor(targetCount / Math.max(allowedCategories.size, 1)) - 1);
  for (const cat of ['abbreviation', 'textbook_english', 'key_vocabulary'] as const) {
    if (!allowedCategories.has(cat)) continue;
    let added = 0;
    for (const item of scored) {
      if (item.entry.category !== cat) continue;
      if (item.score <= 5 && added >= 2) break;
      if (pushIfNew(item.entry)) {
        added += 1;
        if (added >= minPerCat) break;
      }
    }
  }

  // Second pass: fill remaining slots by highest relevance score
  for (const item of scored) {
    if (chosen.length >= targetCount) break;
    pushIfNew(item.entry);
  }

  // Sort final output cleanly: abbreviation -> textbook_english -> key_vocabulary
  const orderWeight: Record<BilingualTermCategory, number> = {
    abbreviation: 0,
    textbook_english: 1,
    key_vocabulary: 2,
  };
  chosen.sort((a, b) => orderWeight[a.category] - orderWeight[b.category]);

  const terms: BilingualGlossaryTerm[] = chosen.map((item, idx) => ({
    id: `term_${Date.now()}_${idx + 1}`,
    term: item.term,
    fullForm: item.fullForm,
    category: item.category,
    vietnameseMeaning: item.vietnameseMeaning,
    ipaPronunciation: item.ipaPronunciation,
    vietnamesePhonetic: item.vietnamesePhonetic,
    simpleExampleEn: item.simpleExampleEn,
    simpleExampleVi: item.simpleExampleVi,
  }));

  return { terms, textbookPages };
}
