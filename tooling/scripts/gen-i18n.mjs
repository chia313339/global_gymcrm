#!/usr/bin/env node
/**
 * i18n 單一真相產生器（docs/05-i18n.md）。
 * 每個 leaf 是 8-tuple：[zh-TW, zh-CN, en, vi, th, id, ja, ko]（順序＝LOCALES）。
 * 輸出 packages/i18n/locales/{locale}.json（巢狀 namespace）。
 * 這支腳本體現 i18n-sync skill：翻譯用詞依術語表，改字只改這裡。
 */
import fs from 'node:fs';
import path from 'node:path';

const LOCALES = ['zh-TW', 'zh-CN', 'en', 'vi', 'th', 'id', 'ja', 'ko'];
const OUT = path.resolve(import.meta.dirname, '../../packages/i18n/locales');

// prettier-ignore
const D = {
  common: {
    appName: ['GymCRM', 'GymCRM', 'GymCRM', 'GymCRM', 'GymCRM', 'GymCRM', 'GymCRM', 'GymCRM'],
    save: ['儲存', '保存', 'Save', 'Lưu', 'บันทึก', 'Simpan', '保存', '저장'],
    cancel: ['取消', '取消', 'Cancel', 'Hủy', 'ยกเลิก', 'Batal', 'キャンセル', '취소'],
    confirm: ['確認', '确认', 'Confirm', 'Xác nhận', 'ยืนยัน', 'Konfirmasi', '確認', '확인'],
    edit: ['編輯', '编辑', 'Edit', 'Sửa', 'แก้ไข', 'Ubah', '編集', '수정'],
    delete: ['刪除', '删除', 'Delete', 'Xóa', 'ลบ', 'Hapus', '削除', '삭제'],
    create: ['建立', '创建', 'Create', 'Tạo', 'สร้าง', 'Buat', '作成', '생성'],
    add: ['新增', '新增', 'Add', 'Thêm', 'เพิ่ม', 'Tambah', '追加', '추가'],
    remove: ['移除', '移除', 'Remove', 'Gỡ', 'นำออก', 'Hapus', '削除', '제거'],
    close: ['關閉', '关闭', 'Close', 'Đóng', 'ปิด', 'Tutup', '閉じる', '닫기'],
    back: ['返回', '返回', 'Back', 'Quay lại', 'ย้อนกลับ', 'Kembali', '戻る', '뒤로'],
    next: ['下一步', '下一步', 'Next', 'Tiếp', 'ถัดไป', 'Berikutnya', '次へ', '다음'],
    prev: ['上一步', '上一步', 'Previous', 'Trước', 'ก่อนหน้า', 'Sebelumnya', '前へ', '이전'],
    search: ['搜尋', '搜索', 'Search', 'Tìm kiếm', 'ค้นหา', 'Cari', '検索', '검색'],
    filter: ['篩選', '筛选', 'Filter', 'Lọc', 'กรอง', 'Filter', '絞り込み', '필터'],
    reset: ['重設', '重置', 'Reset', 'Đặt lại', 'รีเซ็ต', 'Atur ulang', 'リセット', '초기화'],
    export: ['匯出', '导出', 'Export', 'Xuất', 'ส่งออก', 'Ekspor', 'エクスポート', '내보내기'],
    import: ['匯入', '导入', 'Import', 'Nhập', 'นำเข้า', 'Impor', 'インポート', '가져오기'],
    view: ['檢視', '查看', 'View', 'Xem', 'ดู', 'Lihat', '表示', '보기'],
    more: ['更多', '更多', 'More', 'Thêm', 'เพิ่มเติม', 'Lainnya', 'もっと見る', '더보기'],
    actions: ['操作', '操作', 'Actions', 'Thao tác', 'การดำเนินการ', 'Tindakan', '操作', '작업'],
    status: ['狀態', '状态', 'Status', 'Trạng thái', 'สถานะ', 'Status', 'ステータス', '상태'],
    all: ['全部', '全部', 'All', 'Tất cả', 'ทั้งหมด', 'Semua', 'すべて', '전체'],
    yes: ['是', '是', 'Yes', 'Có', 'ใช่', 'Ya', 'はい', '예'],
    no: ['否', '否', 'No', 'Không', 'ไม่', 'Tidak', 'いいえ', '아니오'],
    loading: ['載入中…', '加载中…', 'Loading…', 'Đang tải…', 'กำลังโหลด…', 'Memuat…', '読み込み中…', '불러오는 중…'],
    noData: ['沒有資料', '暂无数据', 'No data', 'Không có dữ liệu', 'ไม่มีข้อมูล', 'Tidak ada data', 'データがありません', '데이터 없음'],
    retry: ['重試', '重试', 'Retry', 'Thử lại', 'ลองใหม่', 'Coba lagi', '再試行', '다시 시도'],
    saved: ['已儲存', '已保存', 'Saved', 'Đã lưu', 'บันทึกแล้ว', 'Tersimpan', '保存しました', '저장됨'],
    saveFailed: ['儲存失敗', '保存失败', 'Save failed', 'Lưu thất bại', 'บันทึกไม่สำเร็จ', 'Gagal menyimpan', '保存に失敗', '저장 실패'],
    required: ['必填', '必填', 'Required', 'Bắt buộc', 'จำเป็น', 'Wajib', '必須', '필수'],
    optional: ['選填', '选填', 'Optional', 'Tùy chọn', 'ไม่บังคับ', 'Opsional', '任意', '선택'],
    today: ['今天', '今天', 'Today', 'Hôm nay', 'วันนี้', 'Hari ini', '今日', '오늘'],
    week: ['週', '周', 'Week', 'Tuần', 'สัปดาห์', 'Minggu', '週', '주'],
    month: ['月', '月', 'Month', 'Tháng', 'เดือน', 'Bulan', '月', '월'],
    day: ['日', '日', 'Day', 'Ngày', 'วัน', 'Hari', '日', '일'],
    name: ['姓名', '姓名', 'Name', 'Họ tên', 'ชื่อ', 'Nama', '氏名', '이름'],
    email: ['Email', 'Email', 'Email', 'Email', 'อีเมล', 'Email', 'メール', '이메일'],
    phone: ['電話', '电话', 'Phone', 'Điện thoại', 'โทรศัพท์', 'Telepon', '電話', '전화'],
    gender: ['性別', '性别', 'Gender', 'Giới tính', 'เพศ', 'Jenis kelamin', '性別', '성별'],
    male: ['男', '男', 'Male', 'Nam', 'ชาย', 'Pria', '男性', '남성'],
    female: ['女', '女', 'Female', 'Nữ', 'หญิง', 'Wanita', '女性', '여성'],
    other: ['其他', '其他', 'Other', 'Khác', 'อื่น ๆ', 'Lainnya', 'その他', '기타'],
    birthday: ['生日', '生日', 'Birthday', 'Ngày sinh', 'วันเกิด', 'Tanggal lahir', '生年月日', '생년월일'],
    note: ['備註', '备注', 'Note', 'Ghi chú', 'หมายเหตุ', 'Catatan', '備考', '메모'],
    tags: ['標籤', '标签', 'Tags', 'Thẻ', 'แท็ก', 'Tag', 'タグ', '태그'],
    active: ['啟用', '启用', 'Active', 'Hoạt động', 'ใช้งาน', 'Aktif', '有効', '활성'],
    inactive: ['停用', '停用', 'Inactive', 'Ngừng', 'ปิดใช้งาน', 'Nonaktif', '無効', '비활성'],
    createSuccess: ['建立成功', '创建成功', 'Created', 'Đã tạo', 'สร้างสำเร็จ', 'Berhasil dibuat', '作成しました', '생성 완료'],
    deleteConfirm: ['確定要刪除嗎？', '确定要删除吗？', 'Delete this?', 'Xóa mục này?', 'ลบรายการนี้?', 'Hapus ini?', '削除しますか？', '삭제하시겠습니까?'],
    currency: ['NT${amount}', 'NT${amount}', 'NT${amount}', 'NT${amount}', 'NT${amount}', 'NT${amount}', 'NT${amount}', 'NT${amount}'],
    sessions: ['{count} 堂', '{count} 课时', '{count} sessions', '{count} buổi', '{count} เซสชัน', '{count} sesi', '{count} 回', '{count} 회'],
    remainingSessions: ['剩餘 {count} 堂', '剩余 {count} 课时', '{count} left', 'Còn {count} buổi', 'เหลือ {count} เซสชัน', 'Sisa {count} sesi', '残り {count} 回', '{count} 회 남음'],
  },
  dashboard: {
    greeting: ['早安，{name}！', '早安，{name}！', 'Good morning, {name}!', 'Chào buổi sáng, {name}!', 'สวัสดีตอนเช้า {name}!', 'Selamat pagi, {name}!', 'おはよう、{name}さん！', '좋은 아침이에요, {name}님!'],
    kpiRevenue: ['本月營收', '本月营收', 'Revenue (MTD)', 'Doanh thu tháng', 'รายได้เดือนนี้', 'Pendapatan bulan ini', '今月の売上', '이번 달 매출'],
    kpiNewContracts: ['本月新簽合約', '本月新签合同', 'New contracts (MTD)', 'HĐ mới trong tháng', 'สัญญาใหม่เดือนนี้', 'Kontrak baru bulan ini', '今月の新規契約', '이번 달 신규 계약'],
    kpiCompleted: ['本月完課堂數', '本月完成课时', 'Completed sessions (MTD)', 'Buổi hoàn thành', 'เซสชันที่เสร็จเดือนนี้', 'Sesi selesai bulan ini', '今月の受講完了', '이번 달 완료 수업'],
    kpiReceivables: ['未收帳款', '未收账款', 'Receivables', 'Khoản phải thu', 'ยอดค้างรับ', 'Piutang', '未収金', '미수금'],
    kpiMyStudents: ['我的學生', '我的学员', 'My students', 'Học viên của tôi', 'ผู้เรียนของฉัน', 'Murid saya', '担当生徒', '내 수강생'],
    kpiRating: ['滿意度', '满意度', 'Rating', 'Đánh giá', 'ความพึงพอใจ', 'Rating', '満足度', '만족도'],
    todos: ['待辦事項', '待办事项', 'To-dos', 'Việc cần làm', 'สิ่งที่ต้องทำ', 'Tugas', 'やること', '할 일'],
    todoUnsigned: ['完課未簽到', '完成未签到', 'Unsigned sessions', 'Chưa ký xác nhận', 'ยังไม่เซ็นชื่อ', 'Belum tanda tangan', '未サインの受講', '미서명 수업'],
    todoOverdue: ['逾期應收', '逾期应收', 'Overdue receivables', 'Khoản thu quá hạn', 'ค้างชำระเกินกำหนด', 'Piutang jatuh tempo', '延滞している未収金', '연체 미수금'],
    todoExpiring: ['即將到期合約', '即将到期合同', 'Expiring contracts', 'HĐ sắp hết hạn', 'สัญญาใกล้หมดอายุ', 'Kontrak akan berakhir', '期限が近い契約', '만료 예정 계약'],
    todoLowSessions: ['剩餘堂數不足', '剩余课时不足', 'Low remaining sessions', 'Sắp hết buổi tập', 'เซสชันใกล้หมด', 'Sesi hampir habis', '残り回数わずか', '남은 횟수 부족'],
    todaySchedule: ['今日課表', '今日课表', 'Today’s schedule', 'Lịch hôm nay', 'ตารางวันนี้', 'Jadwal hari ini', '今日のスケジュール', '오늘 일정'],
    revenueTrend: ['營收趨勢', '营收趋势', 'Revenue trend', 'Xu hướng doanh thu', 'แนวโน้มรายได้', 'Tren pendapatan', '売上推移', '매출 추이'],
    branchCompare: ['分店比較', '门店比较', 'Branch comparison', 'So sánh chi nhánh', 'เปรียบเทียบสาขา', 'Perbandingan cabang', '店舗比較', '지점 비교'],
    quickActions: ['快速動作', '快速操作', 'Quick actions', 'Thao tác nhanh', 'ทางลัด', 'Aksi cepat', 'クイック操作', '빠른 작업'],
    allClear: ['目前沒有待辦，做得好！', '目前没有待办，做得好！', 'All clear. Nice work!', 'Không có việc tồn đọng. Tốt lắm!', 'ไม่มีงานค้าง เยี่ยมมาก!', 'Tidak ada tugas. Kerja bagus!', '未処理はありません。お見事！', '할 일이 없어요. 훌륭해요!'],
    noSessionsToday: ['今天沒有排課', '今天没有排课', 'No sessions today', 'Hôm nay không có lịch', 'วันนี้ไม่มีคลาส', 'Tidak ada sesi hari ini', '今日の予約はありません', '오늘 수업이 없습니다'],
  },
  nav: {
    dashboard: ['儀表板', '仪表板', 'Dashboard', 'Bảng điều khiển', 'แดชบอร์ด', 'Dasbor', 'ダッシュボード', '대시보드'],
    booking: ['預約系統', '预约系统', 'Booking', 'Đặt lịch', 'การจอง', 'Reservasi', '予約', '예약'],
    students: ['學生管理', '学员管理', 'Students', 'Học viên', 'ผู้เรียน', 'Murid', '生徒管理', '수강생'],
    contracts: ['合約管理', '合同管理', 'Contracts', 'Hợp đồng', 'สัญญา', 'Kontrak', '契約管理', '계약 관리'],
    training: ['訓練管理', '训练管理', 'Training', 'Tập luyện', 'การฝึก', 'Latihan', 'トレーニング', '운동 관리'],
    branches: ['分店管理', '门店管理', 'Branches', 'Chi nhánh', 'สาขา', 'Cabang', '店舗管理', '지점 관리'],
    staff: ['員工管理', '员工管理', 'Staff', 'Nhân viên', 'พนักงาน', 'Staf', 'スタッフ管理', '직원 관리'],
    finance: ['財務管理', '财务管理', 'Finance', 'Tài chính', 'การเงิน', 'Keuangan', '財務管理', '재무 관리'],
    performance: ['績效管理', '绩效管理', 'Performance', 'Hiệu suất', 'ผลงาน', 'Kinerja', '実績管理', '실적 관리'],
    profile: ['個人檔案', '个人档案', 'My Profile', 'Hồ sơ', 'โปรไฟล์', 'Profil', 'マイプロフィール', '내 프로필'],
    admin: ['管理後台', '管理后台', 'Admin', 'Quản trị', 'ผู้ดูแล', 'Admin', '管理', '관리자'],
    logout: ['登出', '登出', 'Log out', 'Đăng xuất', 'ออกจากระบบ', 'Keluar', 'ログアウト', '로그아웃'],
    home: ['首頁', '首页', 'Home', 'Trang chủ', 'หน้าแรก', 'Beranda', 'ホーム', '홈'],
    coaches: ['我的教練', '我的教练', 'Coaches', 'HLV của tôi', 'เทรนเนอร์', 'Pelatih', 'トレーナー', '트레이너'],
    me: ['我的', '我的', 'Me', 'Của tôi', 'ของฉัน', 'Saya', 'マイpage', '내 정보'],
  },
  auth: {
    loginTitle: ['登入 GymCRM', '登录 GymCRM', 'Sign in to GymCRM', 'Đăng nhập GymCRM', 'เข้าสู่ระบบ GymCRM', 'Masuk ke GymCRM', 'GymCRM にログイン', 'GymCRM 로그인'],
    loginSubtitle: ['健身房營運管理系統', '健身房运营管理系统', 'Gym operations console', 'Hệ thống quản lý phòng gym', 'ระบบจัดการฟิตเนส', 'Sistem manajemen gym', 'ジム運営管理システム', '헬스장 운영 관리 시스템'],
    emailLabel: ['電子郵件', '电子邮件', 'Email', 'Email', 'อีเมล', 'Email', 'メールアドレス', '이메일'],
    passwordLabel: ['密碼', '密码', 'Password', 'Mật khẩu', 'รหัสผ่าน', 'Kata sandi', 'パスワード', '비밀번호'],
    signIn: ['登入', '登录', 'Sign in', 'Đăng nhập', 'เข้าสู่ระบบ', 'Masuk', 'ログイン', '로그인'],
    quickLogin: ['快速登入（Demo）', '快速登录（Demo）', 'Quick login (Demo)', 'Đăng nhập nhanh (Demo)', 'เข้าสู่ระบบด่วน (Demo)', 'Login cepat (Demo)', 'クイックログイン（デモ）', '빠른 로그인 (데모)'],
    invalidCredentials: ['帳號或密碼錯誤', '账号或密码错误', 'Invalid email or password', 'Sai email hoặc mật khẩu', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง', 'Email atau kata sandi salah', 'メールまたはパスワードが違います', '이메일 또는 비밀번호가 올바르지 않습니다'],
    otpTitle: ['登入 GymCRM Hub', '登录 GymCRM Hub', 'Sign in to GymCRM Hub', 'Đăng nhập GymCRM Hub', 'เข้าสู่ GymCRM Hub', 'Masuk ke GymCRM Hub', 'GymCRM Hub にログイン', 'GymCRM Hub 로그인'],
    otpEmailStep: ['輸入你的 Email', '输入你的 Email', 'Enter your email', 'Nhập email của bạn', 'กรอกอีเมลของคุณ', 'Masukkan email Anda', 'メールアドレスを入力', '이메일을 입력하세요'],
    getCode: ['取得驗證碼', '获取验证码', 'Get code', 'Lấy mã', 'รับรหัส', 'Dapatkan kode', 'コードを取得', '코드 받기'],
    otpCodeStep: ['輸入驗證碼', '输入验证码', 'Enter the code', 'Nhập mã', 'กรอกรหัส', 'Masukkan kode', 'コードを入力', '코드를 입력하세요'],
    otpSentTo: ['驗證碼已寄至 {email}', '验证码已发送至 {email}', 'Code sent to {email}', 'Đã gửi mã tới {email}', 'ส่งรหัสไปที่ {email}', 'Kode dikirim ke {email}', '{email} にコードを送信', '{email}로 코드 전송됨'],
    resendIn: ['{sec} 秒後可重新發送', '{sec} 秒后可重新发送', 'Resend in {sec}s', 'Gửi lại sau {sec}s', 'ส่งใหม่ใน {sec} วิ', 'Kirim ulang dalam {sec}d', '{sec}秒後に再送信', '{sec}초 후 재전송'],
    resend: ['重新發送', '重新发送', 'Resend', 'Gửi lại', 'ส่งใหม่', 'Kirim ulang', '再送信', '재전송'],
    demoOtpHint: ['Demo 驗證碼：123456', 'Demo 验证码：123456', 'Demo code: 123456', 'Mã demo: 123456', 'รหัสเดโม: 123456', 'Kode demo: 123456', 'デモコード：123456', '데모 코드: 123456'],
    invalidOtp: ['驗證碼錯誤', '验证码错误', 'Invalid code', 'Mã không đúng', 'รหัสไม่ถูกต้อง', 'Kode salah', 'コードが違います', '코드가 올바르지 않습니다'],
    studentNotFound: ['查無此學生資料，請向你的場館確認 Email', '查无此学员资料，请向你的场馆确认 Email', 'No student found. Please confirm your email with your gym.', 'Không tìm thấy học viên. Vui lòng xác nhận email với phòng gym.', 'ไม่พบผู้เรียน โปรดยืนยันอีเมลกับฟิตเนสของคุณ', 'Murid tidak ditemukan. Konfirmasikan email ke gym Anda.', '生徒が見つかりません。ジムにメールをご確認ください。', '수강생을 찾을 수 없습니다. 헬스장에 이메일을 확인하세요.'],
    loginRequired: ['請先登入', '请先登录', 'Please sign in', 'Vui lòng đăng nhập', 'กรุณาเข้าสู่ระบบ', 'Silakan masuk', 'ログインしてください', '로그인이 필요합니다'],
    roleOwner: ['負責人', '负责人', 'Owner', 'Chủ sở hữu', 'เจ้าของ', 'Pemilik', 'オーナー', '대표'],
    roleManager: ['店長', '店长', 'Manager', 'Quản lý', 'ผู้จัดการ', 'Manajer', '店長', '지점장'],
    roleCoach: ['教練', '教练', 'Coach', 'HLV', 'เทรนเนอร์', 'Pelatih', 'トレーナー', '트레이너'],
    roleDesk: ['櫃檯', '前台', 'Front Desk', 'Lễ tân', 'พนักงานต้อนรับ', 'Resepsionis', '受付', '프런트'],
  },
  students: {
    title: ['學生管理', '学员管理', 'Students', 'Học viên', 'ผู้เรียน', 'Murid', '生徒管理', '수강생 관리'],
    addStudent: ['新增學生', '新增学员', 'Add student', 'Thêm học viên', 'เพิ่มผู้เรียน', 'Tambah murid', '生徒を追加', '수강생 추가'],
    editStudent: ['編輯學生', '编辑学员', 'Edit student', 'Sửa học viên', 'แก้ไขผู้เรียน', 'Ubah murid', '生徒を編集', '수강생 수정'],
    colStudent: ['學生', '学员', 'Student', 'Học viên', 'ผู้เรียน', 'Murid', '生徒', '수강생'],
    colBranch: ['主分店', '主门店', 'Branch', 'Chi nhánh', 'สาขา', 'Cabang', '店舗', '지점'],
    colCoach: ['教練', '教练', 'Coach', 'HLV', 'เทรนเนอร์', 'Pelatih', 'トレーナー', '트레이너'],
    colRemaining: ['剩餘堂數', '剩余课时', 'Remaining', 'Còn lại', 'คงเหลือ', 'Sisa', '残り回数', '남은 횟수'],
    colLastSession: ['最近上課', '最近上课', 'Last session', 'Buổi gần nhất', 'เรียนล่าสุด', 'Sesi terakhir', '最終受講', '최근 수업'],
    colHub: ['HUB 狀態', 'HUB 状态', 'HUB', 'HUB', 'HUB', 'HUB', 'HUB', 'HUB'],
    statusTrial: ['體驗', '体验', 'Trial', 'Học thử', 'ทดลอง', 'Coba', '体験', '체험'],
    statusActive: ['有效', '有效', 'Active', 'Hoạt động', 'ใช้งาน', 'Aktif', '有効', '활성'],
    statusPaused: ['暫停', '暂停', 'Paused', 'Tạm dừng', 'พัก', 'Jeda', '休止', '일시정지'],
    statusChurned: ['流失', '流失', 'Churned', 'Rời bỏ', 'เลิก', 'Berhenti', '退会', '이탈'],
    hubNotInvited: ['未邀請', '未邀请', 'Not invited', 'Chưa mời', 'ยังไม่เชิญ', 'Belum diundang', '未招待', '미초대'],
    hubActivated: ['已開通', '已开通', 'Active', 'Đã kích hoạt', 'เปิดใช้แล้ว', 'Aktif', '有効', '활성화'],
    invite: ['邀請開通', '邀请开通', 'Invite', 'Mời', 'เชิญ', 'Undang', '招待', '초대'],
    churnRisk: ['流失預警', '流失预警', 'Churn risk', 'Nguy cơ rời bỏ', 'เสี่ยงเลิก', 'Risiko berhenti', '退会リスク', '이탈 위험'],
    tabBasic: ['基本資料', '基本资料', 'Basic info', 'Thông tin', 'ข้อมูลพื้นฐาน', 'Info dasar', '基本情報', '기본 정보'],
    tabHealth: ['健康資料', '健康资料', 'Health', 'Sức khỏe', 'สุขภาพ', 'Kesehatan', '健康データ', '건강 정보'],
    tabContracts: ['合約', '合同', 'Contracts', 'Hợp đồng', 'สัญญา', 'Kontrak', '契約', '계약'],
    tabSessions: ['上課紀錄', '上课记录', 'Sessions', 'Buổi tập', 'ประวัติเรียน', 'Sesi', '受講履歴', '수업 기록'],
    tabSignatures: ['簽到紀錄', '签到记录', 'Signatures', 'Chữ ký', 'ลายเซ็น', 'Tanda tangan', '署名記録', '서명 기록'],
    tabNotes: ['備註', '备注', 'Notes', 'Ghi chú', 'บันทึก', 'Catatan', '備考', '메모'],
    goals: ['健身目標', '健身目标', 'Goals', 'Mục tiêu', 'เป้าหมาย', 'Tujuan', '目標', '목표'],
    emergencyContact: ['緊急聯絡人', '紧急联系人', 'Emergency contact', 'Liên hệ khẩn', 'ผู้ติดต่อฉุกเฉิน', 'Kontak darurat', '緊急連絡先', '비상 연락처'],
    addMeasurement: ['新增體測', '新增体测', 'Add measurement', 'Thêm đo lường', 'เพิ่มการวัด', 'Tambah pengukuran', '体組成を追加', '측정 추가'],
    weight: ['體重 (kg)', '体重 (kg)', 'Weight (kg)', 'Cân nặng (kg)', 'น้ำหนัก (kg)', 'Berat (kg)', '体重 (kg)', '체중 (kg)'],
    bodyFat: ['體脂率 (%)', '体脂率 (%)', 'Body fat (%)', 'Mỡ (%)', 'ไขมัน (%)', 'Lemak (%)', '体脂肪 (%)', '체지방 (%)'],
    noContracts: ['還沒有任何合約。建立第一份合約，開始追蹤堂數與收款。', '还没有任何合同。', 'No contracts yet.', 'Chưa có hợp đồng.', 'ยังไม่มีสัญญา', 'Belum ada kontrak.', '契約がまだありません。', '아직 계약이 없습니다.'],
    emptyTitle: ['還沒有學生', '还没有学员', 'No students yet', 'Chưa có học viên', 'ยังไม่มีผู้เรียน', 'Belum ada murid', '生徒がいません', '수강생이 없습니다'],
    emptyDesc: ['建立第一位學生，開始經營你的會員。', '创建第一位学员。', 'Add your first student to get started.', 'Thêm học viên đầu tiên.', 'เพิ่มผู้เรียนคนแรก', 'Tambahkan murid pertama.', '最初の生徒を追加しましょう。', '첫 수강생을 추가하세요.'],
  },
  errors: {
    UNAUTHORIZED: ['請重新登入', '请重新登录', 'Please sign in again', 'Vui lòng đăng nhập lại', 'กรุณาเข้าสู่ระบบอีกครั้ง', 'Silakan masuk lagi', '再度ログインしてください', '다시 로그인하세요'],
    FORBIDDEN: ['你沒有權限執行此操作', '你没有权限执行此操作', 'You do not have permission', 'Bạn không có quyền', 'คุณไม่มีสิทธิ์', 'Anda tidak punya izin', '権限がありません', '권한이 없습니다'],
    NOT_FOUND: ['找不到資料', '找不到数据', 'Not found', 'Không tìm thấy', 'ไม่พบข้อมูล', 'Tidak ditemukan', '見つかりません', '찾을 수 없습니다'],
    VALIDATION_FAILED: ['請檢查輸入內容', '请检查输入内容', 'Please check your input', 'Vui lòng kiểm tra dữ liệu', 'โปรดตรวจสอบข้อมูล', 'Periksa masukan Anda', '入力を確認してください', '입력을 확인하세요'],
    EMAIL_TAKEN: ['此 Email 已被使用', '此 Email 已被使用', 'This email is already in use', 'Email đã được dùng', 'อีเมลนี้ถูกใช้แล้ว', 'Email sudah digunakan', 'このメールは使用済みです', '이미 사용 중인 이메일입니다'],
    CONTRACT_NO_SESSIONS_LEFT: ['剩餘堂數不足，請先續約', '剩余课时不足，请先续约', 'No sessions left. Please renew.', 'Hết buổi tập. Vui lòng gia hạn.', 'เซสชันไม่พอ กรุณาต่อสัญญา', 'Sesi habis. Silakan perpanjang.', '回数が不足しています。更新してください。', '남은 횟수가 없습니다. 재계약하세요.'],
    BOOKING_CONFLICT: ['此時段已有課程衝突', '此时段已有课程冲突', 'Time slot conflict', 'Trùng lịch', 'ช่วงเวลาชนกัน', 'Jadwal bentrok', '時間帯が重複しています', '시간대가 겹칩니다'],
    BOOKING_CANCEL_WINDOW_PASSED: ['已超過可取消時限', '已超过可取消时限', 'Cancellation window passed', 'Đã quá hạn hủy', 'เกินเวลายกเลิก', 'Melewati batas pembatalan', 'キャンセル期限を過ぎています', '취소 가능 시간이 지났습니다'],
    BOOKING_LOCKED: ['此課程狀態無法變更', '此课程状态无法变更', 'This session is locked', 'Buổi này đã khóa', 'เซสชันนี้ถูกล็อก', 'Sesi ini terkunci', 'このセッションは変更できません', '이 수업은 변경할 수 없습니다'],
    FILE_TOO_LARGE: ['檔案過大', '文件过大', 'File too large', 'Tệp quá lớn', 'ไฟล์ใหญ่เกินไป', 'File terlalu besar', 'ファイルが大きすぎます', '파일이 너무 큽니다'],
    FILE_TYPE_INVALID: ['不支援的檔案格式', '不支持的文件格式', 'Unsupported file type', 'Định dạng không hỗ trợ', 'ประเภทไฟล์ไม่รองรับ', 'Tipe file tidak didukung', '対応していない形式です', '지원하지 않는 형식입니다'],
    CSV_INVALID: ['CSV 檔案格式錯誤', 'CSV 文件格式错误', 'Invalid CSV', 'CSV không hợp lệ', 'CSV ไม่ถูกต้อง', 'CSV tidak valid', 'CSV が不正です', '잘못된 CSV입니다'],
    ALREADY_SIGNED: ['此課程已完成簽到', '此课程已完成签到', 'Already signed', 'Đã ký', 'เซ็นชื่อแล้ว', 'Sudah ditandatangani', '既に署名済みです', '이미 서명했습니다'],
    NOT_SIGNABLE: ['此課程尚無法簽到', '此课程尚无法签到', 'Not signable yet', 'Chưa thể ký', 'ยังเซ็นไม่ได้', 'Belum bisa ditandatangani', 'まだ署名できません', '아직 서명할 수 없습니다'],
    SUBSCRIPTION_LIMIT_REACHED: ['已達方案上限，請升級', '已达套餐上限，请升级', 'Plan limit reached. Please upgrade.', 'Đã đạt giới hạn gói. Vui lòng nâng cấp.', 'ถึงขีดจำกัดแพ็กเกจ กรุณาอัปเกรด', 'Batas paket tercapai. Tingkatkan.', 'プラン上限です。アップグレードしてください。', '플랜 한도 도달. 업그레이드하세요.'],
    LAST_BRANCH_MANAGER: ['分店至少需保留一位店長', '门店至少需保留一位店长', 'A branch needs at least one manager', 'Chi nhánh cần ít nhất một quản lý', 'สาขาต้องมีผู้จัดการอย่างน้อยหนึ่งคน', 'Cabang butuh minimal satu manajer', '店舗には店長が最低1人必要です', '지점에는 지점장이 최소 1명 필요합니다'],
    LAST_OWNER: ['系統至少需保留一位負責人', '系统至少需保留一位负责人', 'At least one owner is required', 'Cần ít nhất một chủ sở hữu', 'ต้องมีเจ้าของอย่างน้อยหนึ่งคน', 'Minimal satu pemilik diperlukan', 'オーナーが最低1人必要です', '최소 1명의 대표가 필요합니다'],
    HAS_ACTIVE_CONTRACTS: ['仍有有效合約，無法封存', '仍有有效合同，无法封存', 'Has active contracts', 'Còn hợp đồng hiệu lực', 'ยังมีสัญญาที่ใช้งานอยู่', 'Masih ada kontrak aktif', '有効な契約が残っています', '유효한 계약이 있습니다'],
    SYSTEM_PROTECTED: ['系統項目無法修改', '系统项目无法修改', 'System item is protected', 'Mục hệ thống được bảo vệ', 'รายการระบบถูกป้องกัน', 'Item sistem dilindungi', 'システム項目は変更できません', '시스템 항목은 보호됩니다'],
    INTERNAL_ERROR: ['系統發生錯誤，請稍後再試', '系统发生错误，请稍后再试', 'Something went wrong', 'Đã xảy ra lỗi', 'เกิดข้อผิดพลาด', 'Terjadi kesalahan', 'エラーが発生しました', '오류가 발생했습니다'],
    NOT_IMPLEMENTED: ['功能尚未提供', '功能尚未提供', 'Not available yet', 'Chưa khả dụng', 'ยังไม่พร้อมใช้งาน', 'Belum tersedia', 'まだ利用できません', '아직 사용할 수 없습니다'],
  },
};

// 建構每個 locale 的巢狀物件
function buildLocale(idx) {
  const out = {};
  for (const [ns, keys] of Object.entries(D)) {
    out[ns] = {};
    for (const [key, tuple] of Object.entries(keys)) {
      if (!Array.isArray(tuple) || tuple.length !== LOCALES.length) {
        throw new Error(`鍵 ${ns}.${key} 需要 ${LOCALES.length} 個翻譯，實得 ${tuple?.length}`);
      }
      out[ns][key] = tuple[idx];
    }
  }
  return out;
}

fs.mkdirSync(OUT, { recursive: true });
LOCALES.forEach((locale, i) => {
  const data = buildLocale(i);
  fs.writeFileSync(path.join(OUT, `${locale}.json`), JSON.stringify(data, null, 2) + '\n');
});
console.log(`✓ 產生 ${LOCALES.length} 個 locale 檔於 ${path.relative(process.cwd(), OUT)}`);
