/** 內建動作庫（45 個常用動作，8 語系；docs/07-crm/06、術語表 docs/05 §4） */
interface SeedExercise {
    key: string;
    category: 'strength' | 'cardio' | 'stretch' | 'functional';
    muscles: string[];
    equipment: string;
    names: [string, string, string, string, string, string, string, string]; // zh-TW, zh-CN, en, vi, th, id, ja, ko
}

export const SYSTEM_EXERCISES: SeedExercise[] = [
    // 腿
    { key: 'back-squat', category: 'strength', muscles: ['legs'], equipment: 'barbell', names: ['槓鈴深蹲', '杠铃深蹲', 'Back Squat', 'Squat với tạ đòn', 'สควอทบาร์เบล', 'Back Squat', 'バーベルスクワット', '바벨 스쿼트'] },
    { key: 'front-squat', category: 'strength', muscles: ['legs'], equipment: 'barbell', names: ['前蹲舉', '前蹲', 'Front Squat', 'Front Squat', 'ฟรอนต์สควอท', 'Front Squat', 'フロントスクワット', '프론트 스쿼트'] },
    { key: 'goblet-squat', category: 'strength', muscles: ['legs'], equipment: 'dumbbell', names: ['高腳杯深蹲', '高脚杯深蹲', 'Goblet Squat', 'Goblet Squat', 'โกเบล็ตสควอท', 'Goblet Squat', 'ゴブレットスクワット', '고블릿 스쿼트'] },
    { key: 'leg-press', category: 'strength', muscles: ['legs'], equipment: 'machine', names: ['腿推機', '腿举机', 'Leg Press', 'Đạp đùi máy', 'เลกเพรส', 'Leg Press', 'レッグプレス', '레그 프레스'] },
    { key: 'lunge', category: 'strength', muscles: ['legs'], equipment: 'dumbbell', names: ['弓步蹲', '弓步蹲', 'Lunge', 'Chùng chân', 'ลันจ์', 'Lunge', 'ランジ', '런지'] },
    { key: 'rdl', category: 'strength', muscles: ['legs', 'back'], equipment: 'barbell', names: ['羅馬尼亞硬舉', '罗马尼亚硬拉', 'Romanian Deadlift', 'Romanian Deadlift', 'โรมาเนียนเดดลิฟต์', 'Romanian Deadlift', 'ルーマニアンデッドリフト', '루마니안 데드리프트'] },
    { key: 'leg-curl', category: 'strength', muscles: ['legs'], equipment: 'machine', names: ['腿後勾機', '腿弯举机', 'Leg Curl', 'Cuốn đùi sau máy', 'เลกเคิร์ล', 'Leg Curl', 'レッグカール', '레그 컬'] },
    { key: 'leg-extension', category: 'strength', muscles: ['legs'], equipment: 'machine', names: ['腿伸展機', '腿屈伸机', 'Leg Extension', 'Duỗi đùi máy', 'เลกเอ็กซ์เทนชัน', 'Leg Extension', 'レッグエクステンション', '레그 익스텐션'] },
    { key: 'hip-thrust', category: 'strength', muscles: ['legs', 'core'], equipment: 'barbell', names: ['臀推', '臀推', 'Hip Thrust', 'Hip Thrust', 'ฮิปทรัสต์', 'Hip Thrust', 'ヒップスラスト', '힙 쓰러스트'] },
    { key: 'calf-raise', category: 'strength', muscles: ['legs'], equipment: 'machine', names: ['提踵', '提踵', 'Calf Raise', 'Nhón bắp chân', 'ยกน่อง', 'Calf Raise', 'カーフレイズ', '카프 레이즈'] },
    // 硬舉/背
    { key: 'deadlift', category: 'strength', muscles: ['back', 'legs'], equipment: 'barbell', names: ['傳統硬舉', '传统硬拉', 'Deadlift', 'Deadlift', 'เดดลิฟต์', 'Deadlift', 'デッドリフト', '데드리프트'] },
    { key: 'lat-pulldown', category: 'strength', muscles: ['back'], equipment: 'machine', names: ['滑輪下拉', '高位下拉', 'Lat Pulldown', 'Kéo xô máy', 'แลตพูลดาวน์', 'Lat Pulldown', 'ラットプルダウン', '랫 풀다운'] },
    { key: 'pull-up', category: 'strength', muscles: ['back'], equipment: 'bodyweight', names: ['引體向上', '引体向上', 'Pull-up', 'Kéo xà', 'ดึงข้อ', 'Pull-up', '懸垂（チンニング）', '턱걸이'] },
    { key: 'barbell-row', category: 'strength', muscles: ['back'], equipment: 'barbell', names: ['槓鈴划船', '杠铃划船', 'Barbell Row', 'Chèo tạ đòn', 'บาร์เบลโรว์', 'Barbell Row', 'バーベルロウ', '바벨 로우'] },
    { key: 'seated-row', category: 'strength', muscles: ['back'], equipment: 'machine', names: ['坐姿划船', '坐姿划船', 'Seated Row', 'Chèo máy ngồi', 'ซีทเต็ดโรว์', 'Seated Row', 'シーテッドロウ', '시티드 로우'] },
    { key: 'one-arm-db-row', category: 'strength', muscles: ['back'], equipment: 'dumbbell', names: ['單臂啞鈴划船', '单臂哑铃划船', 'One-arm DB Row', 'Chèo tạ đơn một tay', 'ดัมเบลโรว์ข้างเดียว', 'One-arm DB Row', 'ワンハンドロウ', '원암 덤벨 로우'] },
    { key: 'back-extension', category: 'strength', muscles: ['back', 'core'], equipment: 'bodyweight', names: ['背部伸展', '背部伸展', 'Back Extension', 'Duỗi lưng', 'แบ็คเอ็กซ์เทนชัน', 'Back Extension', 'バックエクステンション', '백 익스텐션'] },
    // 胸
    { key: 'bench-press', category: 'strength', muscles: ['chest'], equipment: 'barbell', names: ['槓鈴臥推', '杠铃卧推', 'Bench Press', 'Đẩy ngực tạ đòn', 'เบนช์เพรส', 'Bench Press', 'ベンチプレス', '벤치 프레스'] },
    { key: 'incline-db-press', category: 'strength', muscles: ['chest'], equipment: 'dumbbell', names: ['上斜啞鈴臥推', '上斜哑铃卧推', 'Incline DB Press', 'Đẩy ngực trên tạ đơn', 'อินไคลน์ดัมเบลเพรส', 'Incline DB Press', 'インクラインダンベルプレス', '인클라인 덤벨 프레스'] },
    { key: 'chest-fly', category: 'strength', muscles: ['chest'], equipment: 'machine', names: ['蝴蝶機夾胸', '蝴蝶机夹胸', 'Chest Fly', 'Ép ngực máy', 'เชสต์ฟลาย', 'Chest Fly', 'チェストフライ', '체스트 플라이'] },
    { key: 'push-up', category: 'strength', muscles: ['chest', 'core'], equipment: 'bodyweight', names: ['伏地挺身', '俯卧撑', 'Push-up', 'Hít đất', 'วิดพื้น', 'Push-up', '腕立て伏せ', '푸시업'] },
    { key: 'cable-crossover', category: 'strength', muscles: ['chest'], equipment: 'machine', names: ['繩索夾胸', '绳索夹胸', 'Cable Crossover', 'Ép ngực cáp', 'เคเบิลครอสโอเวอร์', 'Cable Crossover', 'ケーブルクロスオーバー', '케이블 크로스오버'] },
    // 肩
    { key: 'ohp', category: 'strength', muscles: ['shoulders'], equipment: 'barbell', names: ['站姿肩推', '站姿推举', 'Overhead Press', 'Đẩy vai đứng', 'โอเวอร์เฮดเพรส', 'Overhead Press', 'オーバーヘッドプレス', '오버헤드 프레스'] },
    { key: 'db-shoulder-press', category: 'strength', muscles: ['shoulders'], equipment: 'dumbbell', names: ['啞鈴肩推', '哑铃肩推', 'DB Shoulder Press', 'Đẩy vai tạ đơn', 'ดัมเบลโชลเดอร์เพรส', 'DB Shoulder Press', 'ダンベルショルダープレス', '덤벨 숄더 프레스'] },
    { key: 'lateral-raise', category: 'strength', muscles: ['shoulders'], equipment: 'dumbbell', names: ['側平舉', '侧平举', 'Lateral Raise', 'Nâng tạ sang ngang', 'แลเทอรัลเรส', 'Lateral Raise', 'サイドレイズ', '레터럴 레이즈'] },
    { key: 'face-pull', category: 'strength', muscles: ['shoulders', 'back'], equipment: 'machine', names: ['臉拉', '面拉', 'Face Pull', 'Face Pull', 'เฟซพูล', 'Face Pull', 'フェイスプル', '페이스 풀'] },
    { key: 'rear-delt-fly', category: 'strength', muscles: ['shoulders'], equipment: 'dumbbell', names: ['俯身飛鳥', '俯身飞鸟', 'Rear Delt Fly', 'Bay vai sau', 'เรียร์เดลต์ฟลาย', 'Rear Delt Fly', 'リアデルトフライ', '리어 델트 플라이'] },
    // 手臂
    { key: 'bicep-curl', category: 'strength', muscles: ['arms'], equipment: 'dumbbell', names: ['二頭彎舉', '二头弯举', 'Bicep Curl', 'Cuốn tạ tay trước', 'ไบเซปเคิร์ล', 'Bicep Curl', 'バイセップカール', '이두 컬'] },
    { key: 'hammer-curl', category: 'strength', muscles: ['arms'], equipment: 'dumbbell', names: ['錘式彎舉', '锤式弯举', 'Hammer Curl', 'Cuốn búa', 'แฮมเมอร์เคิร์ล', 'Hammer Curl', 'ハンマーカール', '해머 컬'] },
    { key: 'tricep-pushdown', category: 'strength', muscles: ['arms'], equipment: 'machine', names: ['三頭下壓', '三头下压', 'Tricep Pushdown', 'Đẩy cáp tay sau', 'ไตรเซปพุชดาวน์', 'Tricep Pushdown', 'トライセッププッシュダウン', '삼두 푸시다운'] },
    { key: 'overhead-tricep-ext', category: 'strength', muscles: ['arms'], equipment: 'dumbbell', names: ['過頭三頭伸展', '过头臂屈伸', 'Overhead Tricep Extension', 'Duỗi tay sau qua đầu', 'ไตรเซปเหนือศีรษะ', 'Overhead Tricep Extension', 'オーバーヘッドエクステンション', '오버헤드 익스텐션'] },
    { key: 'dips', category: 'strength', muscles: ['arms', 'chest'], equipment: 'bodyweight', names: ['雙槓撐體', '双杠臂屈伸', 'Dips', 'Chống song song', 'ดิปส์', 'Dips', 'ディップス', '딥스'] },
    // 核心
    { key: 'plank', category: 'strength', muscles: ['core'], equipment: 'bodyweight', names: ['棒式', '平板支撑', 'Plank', 'Plank', 'แพลงก์', 'Plank', 'プランク', '플랭크'] },
    { key: 'side-plank', category: 'strength', muscles: ['core'], equipment: 'bodyweight', names: ['側棒式', '侧平板', 'Side Plank', 'Plank nghiêng', 'ไซด์แพลงก์', 'Side Plank', 'サイドプランク', '사이드 플랭크'] },
    { key: 'crunch', category: 'strength', muscles: ['core'], equipment: 'bodyweight', names: ['捲腹', '卷腹', 'Crunch', 'Gập bụng', 'ครันช์', 'Crunch', 'クランチ', '크런치'] },
    { key: 'hanging-leg-raise', category: 'strength', muscles: ['core'], equipment: 'bodyweight', names: ['懸吊抬腿', '悬垂举腿', 'Hanging Leg Raise', 'Treo người nâng chân', 'แฮงกิ้งเลกเรส', 'Hanging Leg Raise', 'ハンギングレッグレイズ', '행잉 레그 레이즈'] },
    { key: 'russian-twist', category: 'strength', muscles: ['core'], equipment: 'bodyweight', names: ['俄羅斯轉體', '俄罗斯转体', 'Russian Twist', 'Xoay người kiểu Nga', 'รัสเซียนทวิสต์', 'Russian Twist', 'ロシアンツイスト', '러시안 트위스트'] },
    { key: 'dead-bug', category: 'strength', muscles: ['core'], equipment: 'bodyweight', names: ['死蟲式', '死虫式', 'Dead Bug', 'Dead Bug', 'เดดบั๊ก', 'Dead Bug', 'デッドバグ', '데드 버그'] },
    // 全身/功能性
    { key: 'kb-swing', category: 'functional', muscles: ['full_body'], equipment: 'kettlebell', names: ['壺鈴擺盪', '壶铃摆荡', 'Kettlebell Swing', 'Đánh tạ ấm', 'เคตเทิลเบลสวิง', 'Kettlebell Swing', 'ケトルベルスイング', '케틀벨 스윙'] },
    { key: 'burpee', category: 'functional', muscles: ['full_body'], equipment: 'bodyweight', names: ['波比跳', '波比跳', 'Burpee', 'Burpee', 'เบอร์พี', 'Burpee', 'バーピー', '버피'] },
    { key: 'battle-rope', category: 'functional', muscles: ['full_body'], equipment: 'band', names: ['戰繩', '战绳', 'Battle Rope', 'Dây thừng tập', 'แบทเทิลโรป', 'Battle Rope', 'バトルロープ', '배틀 로프'] },
    { key: 'box-jump', category: 'functional', muscles: ['legs'], equipment: 'bodyweight', names: ['跳箱', '跳箱', 'Box Jump', 'Nhảy bục', 'บ็อกซ์จัมป์', 'Box Jump', 'ボックスジャンプ', '박스 점프'] },
    // 有氧
    { key: 'treadmill', category: 'cardio', muscles: ['full_body'], equipment: 'cardio_machine', names: ['跑步機', '跑步机', 'Treadmill', 'Máy chạy bộ', 'ลู่วิ่ง', 'Treadmill', 'トレッドミル', '트레드밀'] },
    { key: 'rowing-machine', category: 'cardio', muscles: ['full_body'], equipment: 'cardio_machine', names: ['划船機', '划船机', 'Rowing Machine', 'Máy chèo thuyền', 'เครื่องกรรเชียง', 'Rowing Machine', 'ローイングマシン', '로잉 머신'] },
    { key: 'spin-bike', category: 'cardio', muscles: ['legs'], equipment: 'cardio_machine', names: ['飛輪', '动感单车', 'Spin Bike', 'Xe đạp tập', 'จักรยานปั่น', 'Spin Bike', 'スピンバイク', '스핀 바이크'] },
    { key: 'stair-climber', category: 'cardio', muscles: ['legs'], equipment: 'cardio_machine', names: ['爬梯機', '爬梯机', 'Stair Climber', 'Máy leo cầu thang', 'เครื่องปีนบันได', 'Stair Climber', 'ステアクライマー', '스테어 클라이머'] },
    // 伸展
    { key: 'foam-rolling', category: 'stretch', muscles: ['full_body'], equipment: 'band', names: ['滾筒放鬆', '泡沫轴放松', 'Foam Rolling', 'Lăn foam', 'โฟมโรลลิง', 'Foam Rolling', 'フォームローリング', '폼롤러 이완'] },
    { key: 'hip-stretch', category: 'stretch', muscles: ['legs'], equipment: 'bodyweight', names: ['髖部伸展', '髋部拉伸', 'Hip Stretch', 'Giãn hông', 'ยืดสะโพก', 'Hip Stretch', '股関節ストレッチ', '고관절 스트레칭'] },
] as const;

const LOCALE_ORDER = ['zh-TW', 'zh-CN', 'en', 'vi', 'th', 'id', 'ja', 'ko'] as const;

export function exerciseNameI18n(names: SeedExercise['names']): Record<string, string> {
    return Object.fromEntries(LOCALE_ORDER.map((locale, i) => [locale, names[i]]));
}
