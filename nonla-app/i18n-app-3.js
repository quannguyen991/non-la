/* ═══════════════════════════════════════════════════════════════
   i18n-app-3.js — chuỗi của trợ lý (trolychat.js) và lớp bản đồ ảnh (anhmapui.js).
   Cùng quy ước: khoá là câu tiếng Anh gốc trong T("…"), đủ 9 ngôn ngữ.
   ═══════════════════════════════════════════════════════════════ */

const ROWS = {
  "Ask the Nón Lá helper":   ["Hỏi trợ lý Nón Lá", "Nón Lá 도우미에게 묻기", "询问 Nón Lá 助手", "Nón Lá のヘルパーに聞く", "Спросить помощника Nón Lá", "Demander à l'assistant Nón Lá", "ถามผู้ช่วย Nón Lá", "Tanya pembantu Nón Lá", "Den Nón-Lá-Helfer fragen"],
  "Nón Lá helper":           ["Trợ lý Nón Lá", "Nón Lá 도우미", "Nón Lá 助手", "Nón Lá ヘルパー", "Помощник Nón Lá", "Assistant Nón Lá", "ผู้ช่วย Nón Lá", "Pembantu Nón Lá", "Nón-Lá-Helfer"],
  "Close the helper":        ["Đóng trợ lý", "도우미 닫기", "关闭助手", "ヘルパーを閉じる", "Закрыть помощника", "Fermer l'assistant", "ปิดผู้ช่วย", "Tutup pembantu", "Helfer schließen"],
  "Is 45k for cao lầu normal?": ["Giá 45k cho cao lầu có bình thường không?", "cao lầu 45k가 보통인가요?", "cao lầu 45k 正常吗？", "cao lầu 45k は普通？", "45k за cao lầu — это нормально?", "45k pour du cao lầu, c'est normal ?", "cao lầu 45k ปกติไหม?", "Adakah 45k untuk cao lầu normal?", "Sind 45k für cao lầu normal?"],
  "Send":                    ["Gửi", "보내기", "发送", "送信", "Отправить", "Envoyer", "ส่ง", "Hantar", "Senden"],
  "Try again":               ["Thử lại", "다시 시도", "重试", "もう一度", "Повторить", "Réessayer", "ลองอีกครั้ง", "Cuba lagi", "Erneut versuchen"],
  "Back":                    ["Quay lại", "뒤로", "返回", "戻る", "Назад", "Retour", "กลับ", "Kembali", "Zurück"],
  "Search the map":          ["Tìm trên bản đồ", "지도에서 검색", "在地图上搜索", "地図を検索", "Поиск на карте", "Rechercher sur la carte", "ค้นหาบนแผนที่", "Cari pada peta", "Karte durchsuchen"],
  "Clear search":            ["Xoá tìm kiếm", "검색 지우기", "清除搜索", "検索をクリア", "Очистить поиск", "Effacer la recherche", "ล้างการค้นหา", "Kosongkan carian", "Suche löschen"],
  "Places & sights":         ["Địa điểm & điểm tham quan", "장소 & 명소", "地点与景点", "場所と名所", "Места и достопримечательности", "Lieux et sites", "สถานที่และจุดชมวิว", "Tempat & tarikan", "Orte & Sehenswürdigkeiten"],
  "Search this area":        ["Tìm trong khu vực này", "이 지역에서 검색", "搜索此区域", "このエリアを検索", "Искать в этом районе", "Rechercher dans cette zone", "ค้นหาในพื้นที่นี้", "Cari kawasan ini", "In diesem Gebiet suchen"],
  "Show my location":        ["Hiện vị trí của tôi", "내 위치 보기", "显示我的位置", "現在地を表示", "Показать моё местоположение", "Afficher ma position", "แสดงตำแหน่งของฉัน", "Tunjukkan lokasi saya", "Meinen Standort anzeigen"],
  "Photos in this area":     ["Ảnh trong khu vực này", "이 지역의 사진", "此区域的照片", "このエリアの写真", "Фото в этом районе", "Photos de cette zone", "รูปในพื้นที่นี้", "Foto di kawasan ini", "Fotos in diesem Gebiet"],
  "Show more photos":        ["Xem thêm ảnh", "사진 더 보기", "查看更多照片", "写真をもっと見る", "Показать больше фото", "Voir plus de photos", "ดูรูปเพิ่มเติม", "Tunjukkan lebih banyak foto", "Mehr Fotos anzeigen"],
  "Photos on the map":       ["Ảnh trên bản đồ", "지도의 사진", "地图上的照片", "地図上の写真", "Фото на карте", "Photos sur la carte", "รูปบนแผนที่", "Foto pada peta", "Fotos auf der Karte"],
  "Type of place":           ["Loại địa điểm", "장소 유형", "地点类型", "場所の種類", "Тип места", "Type de lieu", "ประเภทสถานที่", "Jenis tempat", "Ortstyp"],
  "All":                     ["Tất cả", "전체", "全部", "すべて", "Все", "Tous", "ทั้งหมด", "Semua", "Alle"],
  "Illustration · not a photo": ["Minh hoạ · không phải ảnh chụp", "일러스트 · 사진이 아님", "插图 · 非照片", "イラスト · 写真ではありません", "Иллюстрация · не фото", "Illustration · pas une photo", "ภาพประกอบ · ไม่ใช่รูปถ่าย", "Ilustrasi · bukan foto", "Illustration · kein Foto"],
  /* Màn mở đầu và tài khoản (welcome.js) — bản rút gọn. */
  "Welcome back": ["Chào mừng trở lại", "다시 오셨군요", "欢迎回来", "おかえりなさい", "С возвращением", "Bon retour", "ยินดีต้อนรับกลับมา", "Selamat kembali", "Willkommen zurück"],
  "Pick a name. Others see it on your posts.": ["Chọn một cái tên. Người khác sẽ thấy nó trên bài của bạn.", "이름을 고르세요. 다른 사람은 게시물에서 이 이름을 봅니다.", "选一个名字。别人会在你的帖子上看到它。", "名前を決めてください。投稿に表示されます。", "Выберите имя. Его увидят в ваших публикациях.", "Choisissez un nom. Les autres le verront sur vos publications.", "เลือกชื่อ คนอื่นจะเห็นในโพสต์ของคุณ", "Pilih nama. Orang lain akan melihatnya pada siaran anda.", "Wähle einen Namen. Andere sehen ihn bei deinen Beiträgen."],
  "Sign in to sync across your devices.": ["Đăng nhập để đồng bộ trên các thiết bị.", "로그인하면 기기 간에 동기화됩니다.", "登录后可在各设备间同步。", "ログインすると端末間で同期されます。", "Войдите, чтобы синхронизировать данные на всех устройствах.", "Connectez-vous pour synchroniser vos appareils.", "เข้าสู่ระบบเพื่อซิงค์ข้ามอุปกรณ์", "Log masuk untuk menyegerak merentas peranti.", "Melde dich an, um auf allen Geräten zu synchronisieren."],
  "Pick a name. It stays on this phone.": ["Chọn một cái tên. Tên chỉ nằm trên máy này.", "이름을 고르세요. 이 휴대폰에만 저장됩니다.", "选一个名字。它只保存在这部手机上。", "名前を決めてください。この端末にだけ保存されます。", "Выберите имя. Оно останется только на этом телефоне.", "Choisissez un nom. Il reste sur ce téléphone.", "เลือกชื่อ ชื่อจะอยู่ในเครื่องนี้เท่านั้น", "Pilih nama. Ia kekal pada telefon ini.", "Wähle einen Namen. Er bleibt auf diesem Telefon."],
  "Working…": ["Đang xử lý…", "처리 중…", "处理中…", "処理中…", "Обработка…", "En cours…", "กำลังดำเนินการ…", "Sedang diproses…", "Wird verarbeitet…"],
  "I already have an account": ["Tôi đã có tài khoản", "이미 계정이 있어요", "我已有账户", "アカウントを持っています", "У меня уже есть аккаунт", "J'ai déjà un compte", "ฉันมีบัญชีแล้ว", "Saya sudah ada akaun", "Ich habe bereits ein Konto"],
  "Know what locals pay. Works offline.": ["Biết người địa phương trả bao nhiêu. Dùng được khi không có mạng.", "현지인이 내는 가격을 확인하세요. 오프라인에서도 됩니다.", "了解当地人的价格。离线也能用。", "地元の人が払う価格がわかる。オフラインでも使えます。", "Узнайте, сколько платят местные. Работает без сети.", "Sachez ce que paient les locaux. Fonctionne hors ligne.", "รู้ว่าคนท้องถิ่นจ่ายเท่าไร ใช้ได้แม้ออฟไลน์", "Tahu apa yang dibayar penduduk tempatan. Berfungsi luar talian.", "Wisse, was Einheimische zahlen. Funktioniert offline."],
  "Check the price before you order": ["Kiểm tra giá trước khi gọi món", "주문 전에 가격을 확인하세요", "点单前先查价格", "注文する前に値段を確認", "Проверьте цену перед заказом", "Vérifiez le prix avant de commander", "เช็กราคาก่อนสั่ง", "Semak harga sebelum memesan", "Preis vor der Bestellung prüfen"],
  "Point the camera at a menu.": ["Hướng camera vào thực đơn.", "메뉴에 카메라를 대세요.", "把相机对准菜单。", "メニューにカメラを向けてください。", "Наведите камеру на меню.", "Pointez la caméra sur un menu.", "เล็งกล้องไปที่เมนู", "Halakan kamera ke menu.", "Richte die Kamera auf eine Speisekarte."],
  "Maps of five Vietnamese cities.": ["Bản đồ năm thành phố Việt Nam.", "베트남 다섯 도시의 지도.", "越南五座城市的地图。", "ベトナム5都市の地図。", "Карты пяти городов Вьетнама.", "Cartes de cinq villes du Vietnam.", "แผนที่ห้าเมืองในเวียดนาม", "Peta lima bandar Vietnam.", "Karten von fünf vietnamesischen Städten."],
  "Each scan you share helps the next traveller.": ["Mỗi lần quét bạn chia sẻ giúp người đi sau.", "공유하는 스캔 하나하나가 다음 여행자를 돕습니다.", "你分享的每次扫描都会帮助下一位旅客。", "あなたが共有するスキャンは、次の旅行者の助けになります。", "Каждое ваше сканирование помогает следующему путешественнику.", "Chaque scan partagé aide le voyageur suivant.", "ทุกครั้งที่คุณแชร์การสแกนช่วยนักท่องเที่ยวคนถัดไป", "Setiap imbasan yang anda kongsi membantu pengembara seterusnya.", "Jeder Scan, den du teilst, hilft dem nächsten Reisenden."],
  "Travel without guessing": ["Du lịch không đoán mò", "추측 없이 여행하세요", "旅行不靠猜", "推測せずに旅を", "Путешествуйте без догадок", "Voyager sans deviner", "เที่ยวโดยไม่ต้องเดา", "Melancong tanpa meneka", "Reisen ohne Raten"],
  "Find trusted local spots": ["Tìm chỗ địa phương đáng tin", "믿을 만한 현지 맛집 찾기", "找到可靠的本地好去处", "信頼できる地元のスポットを見つける", "Находите проверенные местные места", "Trouvez de bonnes adresses locales", "หาร้านท้องถิ่นที่น่าเชื่อถือ", "Cari tempat tempatan yang boleh dipercayai", "Vertrauenswürdige Orte vor Ort finden"],
  "Prices come from people": ["Giá đến từ chính người dân", "가격은 사람들에게서 나옵니다", "价格来自人们", "価格は人から生まれる", "Цены — от людей", "Les prix viennent des gens", "ราคามาจากผู้คน", "Harga datang daripada orang ramai", "Preise kommen von Menschen"],
  "Get started": ["Bắt đầu", "시작하기", "开始", "はじめる", "Начать", "Commencer", "เริ่มเลย", "Mula", "Loslegen"],
  "Next": ["Tiếp", "다음", "下一步", "次へ", "Далее", "Suivant", "ถัดไป", "Seterusnya", "Weiter"],
  "Sign in": ["Đăng nhập", "로그인", "登录", "サインイン", "Войти", "Se connecter", "เข้าสู่ระบบ", "Log masuk", "Anmelden"],
};

const LANGS = ["vi", "ko", "zh", "ja", "ru", "fr", "th", "ms", "de"];
export const DICH_APP3 = Object.fromEntries(LANGS.map((l, i) => [
  l,
  Object.fromEntries(Object.entries(ROWS).map(([k, v]) => [k, v[i]])),
]));
