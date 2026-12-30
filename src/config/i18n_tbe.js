// Supplemental UI translations for TBE active keys across 20 languages.
// Merged into newI18n() in src/config/i18n.jsx so every active key resolves cleanly
// without bloating the legacy options dictionary.

export const TBE_I18N_EXTRA = {
  // === Subtitle Menus & Toasts ===
  enable_plugin: {
    zh: "启用插件", zh_TW: "啟用外掛", en: "Enable Plugin", ja: "プラグインを有効化", ko: "플러그인 활성화",
    fr: "Activer l'extension", de: "Erweiterung aktivieren", es: "Activar extensión", pt: "Ativar extensão",
    it: "Attiva estensione", ru: "Включить расширение", vi: "Bật tiện ích",
    th: "เปิดใช้งานส่วนขยาย", id: "Aktifkan Ekstensi", tr: "Eklentiyi Etkinleştir", ar: "تفعيل الإضافة",
    hi: "एक्सटेंशन चालू करें", nl: "Extensie inschakelen", pl: "Włącz rozszerzenie", uk: "Увімкнути розширення",
  },
  enable_plugin_active: {
    th: "เปิดใช้งานคำบรรยายสองภาษาแล้ว", id: "Subtitle dwibahasa aktif", tr: "Çift altyazı etkin", ar: "الترجمة المزدوجة نشطة",
    hi: "द्विभाषी उपशीर्षक सक्रिय", nl: "Tweetalige ondertiteling actief", pl: "Dwujęzyczne napisy aktywne", uk: "Двомовні субтитри активні",
  },
  enable_plugin_disabled: {
    th: "ปิดอยู่ · แสดงคำบรรยายต้นฉบับของ YouTube", id: "Nonaktif · Menampilkan subtitle asli YouTube", tr: "Kapalı · Yerel YouTube altyazıları gösteriliyor", ar: "متوقف · عرض ترجمة YouTube الأصلية",
    hi: "बंद · मूल YouTube उपशीर्षक दिखाए जा रहे हैं", nl: "Uit · Oorspronkelijke YouTube-ondertiteling", pl: "Wył. · Oryginalne napisy YouTube", uk: "Вимк. · Оригінальні субтитри YouTube",
  },
  is_bilingual_view: {
    fr: "Sous-titres bilingues", de: "Zweisprachige Untertitel", es: "Subtítulos bilingües", pt: "Legendas bilíngues",
    it: "Sottotitoli bilingui", ru: "Двуязычные субтитры", vi: "Phụ đề song ngữ",
    th: "คำบรรยายสองภาษา", id: "Subtitle Dwibahasa", tr: "Çift Altyazı", ar: "ترجمة مزدوجة",
    hi: "द्विभाषी उपशीर्षक", nl: "Tweetalige ondertiteling", pl: "Napisy dwujęzyczne", uk: "Двомовні субтитри",
  },
  show_subtitle_list: {
    fr: "Afficher la liste des sous-titres", de: "Untertitelliste anzeigen", es: "Mostrar lista de subtítulos", pt: "Mostrar lista de legendas",
    it: "Mostra elenco sottotitoli", ru: "Показать список субтитров", vi: "Hiện danh sách phụ đề",
    th: "แสดงรายการคำบรรยาย", id: "Tampilkan Daftar Subtitle", tr: "Altyazı Listesini Göster", ar: "إظهار قائمة الترجمة",
    hi: "उपशीर्षक सूची दिखाएँ", nl: "Ondertitellijst tonen", pl: "Pokaż listę napisów", uk: "Показати список субтитрів",
  },
  subtitle_size_label: {
    th: "ขนาด", id: "Ukuran", tr: "Boyut", ar: "الحجم",
    hi: "आकार", nl: "Grootte", pl: "Rozmiar", uk: "Розмір",
  },
  plugin_enabled_toast: {
    pt: "Legendas bilíngues TBE ativadas", it: "Sottotitoli bilingui TBE attivati", ru: "Двуязычные субтитры TBE включены", vi: "Đã bật phụ đề song ngữ TBE",
    th: "เปิดคำบรรยายสองภาษา TBE แล้ว", id: "Subtitle dwibahasa TBE aktif", tr: "TBE çift altyazı etkinleştirildi", ar: "تم تفعيل الترجمة المزدوجة من TBE",
    hi: "TBE द्विभाषी उपशीर्षक चालू", nl: "TBE tweetalige ondertiteling aan", pl: "Włączono napisy dwujęzyczne TBE", uk: "Увімкнено двомовні субтитри TBE",
  },
  plugin_disabled_toast: {
    pt: "TBE desativado · Legendas nativas restauradas", it: "TBE disattivato · Sottotitoli nativi ripristinati", ru: "TBE выключен · Включены субтитры YouTube", vi: "TBE đã tắt · Đã khôi phục phụ đề gốc",
    th: "ปิด TBE · กู้คืนคำบรรยาย YouTube เดิมแล้ว", id: "TBE mati · Subtitle asli YouTube dipulihkan", tr: "TBE kapalı · Yerel YouTube altyazıları geri yüklendi", ar: "تم إيقاف TBE · تمت استعادة ترجمة YouTube الأصلية",
    hi: "TBE बंद · मूल YouTube उपशीर्षक बहाल", nl: "TBE uit · Native YouTube-ondertiteling hersteld", pl: "TBE wył. · Przywrócono napisy YouTube", uk: "TBE вимк. · Відновлено субтитри YouTube",
  },

  // === Word Lookup Tooltip & AI Explain ===
  added_to_vocab: {
    pt: "Adicionado ao vocabulário", it: "Aggiunto al vocabolario", ru: "Добавлено в словарь", vi: "Đã thêm vào sổ từ",
    th: "เพิ่มลงคลังคำศัพท์แล้ว", id: "Ditambahkan ke kosakata", tr: "Kelime listesine eklendi", ar: "تمت الإضافة إلى المفردات",
    hi: "शब्दावली में जोड़ा गया", nl: "Toegevoegd aan woordenlijst", pl: "Dodano do słownictwa", uk: "Додано до словника",
  },
  in_context_label: {
    pt: "Neste vídeo", it: "In questo video", ru: "В этом видео", vi: "Trong video này",
    th: "ในวิดีโอนี้", id: "Dalam video ini", tr: "Bu videoda", ar: "في هذا الفيديو",
    hi: "इस वीडियो में", nl: "In deze video", pl: "W tym filmie", uk: "У цьому відео",
  },
  example_sentences: {
    fr: "Exemples", de: "Beispiele", es: "Ejemplos", pt: "Exemplos",
    it: "Esempi", ru: "Примеры", vi: "Ví dụ",
    th: "ตัวอย่างประโยค", id: "Contoh kalimat", tr: "Örnekler", ar: "أمثلة",
    hi: "उदाहरण", nl: "Voorbeelden", pl: "Przykłady", uk: "Приклади",
  },
  dict_no_result: {
    fr: "Aucune définition trouvée", de: "Keine Definition gefunden", es: "No se encontró definición", pt: "Nenhuma definição encontrada",
    it: "Nessuna definizione trovata", ru: "Определение не найдено", vi: "Không tìm thấy nghĩa",
    th: "ไม่พบคำแปล", id: "Definisi tidak ditemukan", tr: "Tanım bulunamadı", ar: "لم يتم العثور على تعريف",
    hi: "कोई परिभाषा नहीं मिली", nl: "Geen definitie gevonden", pl: "Nie znaleziono definicji", uk: "Визначення не знайдено",
  },
  dict_failed: {
    fr: "Échec du chargement du dictionnaire", de: "Wörterbuch konnte nicht geladen werden", es: "Error al cargar el diccionario", pt: "Falha ao carregar dicionário",
    it: "Errore nel caricamento del dizionario", ru: "Не удалось загрузить словарь", vi: "Không thể tải từ điển",
    th: "โหลดพจนานุกรมไม่สำเร็จ", id: "Gagal memuat kamus", tr: "Sözlük yüklenemedi", ar: "فشل تحميل القاموس",
    hi: "शब्दकोश लोड करने में विफल", nl: "Woordenboek laden mislukt", pl: "Nie udało się wczytać słownika", uk: "Не вдалося завантажити словник",
  },
  looking_up: {
    fr: "Recherche…", de: "Suche…", es: "Buscando…", pt: "Buscando…",
    it: "Ricerca…", ru: "Поиск…", vi: "Đang tra…",
    th: "กำลังค้นหา…", id: "Mencari…", tr: "Aranıyor…", ar: "جاري البحث…",
    hi: "खोज रहा है…", nl: "Zoeken…", pl: "Szukam…", uk: "Пошук…",
  },
  ai_explain_btn: {
    pt: "✨ Explicação IA", it: "✨ Spiegazione IA", ru: "✨ ИИ-объяснение", vi: "✨ Giải thích AI",
    th: "✨ อธิบายบริบทด้วย AI", id: "✨ Penjelasan AI", tr: "✨ AI Bağlam Açıklaması", ar: "✨ شرح السياق بالذكاء الاصطناعي",
    hi: "✨ AI संदर्भ व्याख्या", nl: "✨ AI-uitleg", pl: "✨ Wyjaśnienie AI", uk: "✨ Пояснення ШІ",
  },
  ai_explain_loading: {
    fr: "Analyse en contexte…", de: "Analysiere im Kontext…", es: "Analizando en contexto…", pt: "Analisando no contexto…",
    it: "Analisi nel contesto…", ru: "Анализ в контексте…", vi: "Đang phân tích ngữ cảnh…",
    th: "กำลังวิเคราะห์บริบท…", id: "Menganalisis konteks…", tr: "Bağlam analiz ediliyor…", ar: "جاري تحليل السياق…",
    hi: "संदर्भ का विश्लेषण हो रहा है…", nl: "Context analyseren…", pl: "Analizowanie kontekstu…", uk: "Аналіз контексту…",
  },
  ai_explain_need_key: {
    fr: "Ajoutez une clé API Gemini ou OpenAI dans les paramètres pour activer l'explication IA",
    de: "Fügen Sie in den Einstellungen einen Gemini- oder OpenAI-API-Schlüssel hinzu",
    es: "Añade una clave API de Gemini u OpenAI en los ajustes para activar la explicación IA",
    pt: "Adicione uma chave API Gemini ou OpenAI nas configurações para ativar a explicação IA",
    it: "Aggiungi una chiave API Gemini o OpenAI nelle impostazioni per attivare l'IA",
    ru: "Добавьте API-ключ Gemini или OpenAI в настройках для ИИ-объяснений",
    vi: "Thêm khóa API Gemini hoặc OpenAI trong cài đặt để bật giải thích AI",
    th: "เพิ่มคีย์ Gemini หรือ OpenAI ในการตั้งค่าเพื่อเปิดใช้การอธิบายด้วย AI",
    id: "Tambahkan kunci API Gemini atau OpenAI di pengaturan untuk penjelasan AI",
    tr: "AI açıklamasını açmak için ayarlara Gemini veya OpenAI API anahtarı ekleyin",
    ar: "أضف مفتاح Gemini أو OpenAI في الإعدادات لتفعيل شرح الذكاء الاصطناعي",
    hi: "AI व्याख्या के लिए सेटिंग्स में Gemini या OpenAI API कुंजी जोड़ें",
    nl: "Voeg een Gemini- of OpenAI-API-sleutel toe in de instellingen",
    pl: "Dodaj klucz API Gemini lub OpenAI w ustawieniach, aby włączyć wyjaśnienia AI",
    uk: "Додайте API-ключ Gemini або OpenAI у налаштуваннях для пояснень ШІ",
  },
  ai_explain_collocations: {
    fr: "Collocations", de: "Wortverbindungen", es: "Colocaciones", pt: "Colocações",
    it: "Collocazioni", ru: "Словосочетания", vi: "Cụm từ thông dụng",
    th: "คำที่ใช้คู่กัน", id: "Kolokasi", tr: "Eşdizimler", ar: "المتلازمات اللفظية",
    hi: "प्रचलित शब्द-युग्म", nl: "Collocaties", pl: "Kolokacje", uk: "Словосполучення",
  },

  // === Sidebar Tabs & Toolbar ===
  subtitles_tab: {
    fr: "Sous-titres", de: "Untertitel", es: "Subtítulos", pt: "Legendas",
    it: "Sottotitoli", ru: "Субтитры", vi: "Phụ đề",
    th: "คำบรรยาย", id: "Subtitle", tr: "Altyazı", ar: "الترجمة",
    hi: "उपशीर्षक", nl: "Ondertitels", pl: "Napisy", uk: "Субтитри",
  },
  vocabulary_tab: {
    fr: "Vocabulaire", de: "Vokabeln", es: "Vocabulario", pt: "Vocabulário",
    it: "Vocabolario", ru: "Словарь", vi: "Từ vựng",
    th: "คำศัพท์", id: "Kosakata", tr: "Kelimeler", ar: "المفردات",
    hi: "शब्दावली", nl: "Woordenlijst", pl: "Słownictwo", uk: "Словник",
  },
  sync_words: {
    fr: "Synchroniser", de: "Synchronisieren", es: "Sincronizar", pt: "Sincronizar",
    it: "Sincronizza", ru: "Синхронизировать", vi: "Đồng bộ từ",
    th: "ซิงค์คำศัพท์", id: "Sinkronkan", tr: "Eşitle", ar: "مزامنة الكلمات",
    hi: "शब्द सिंक करें", nl: "Synchroniseren", pl: "Synchronizuj", uk: "Синхронізувати",
  },
  export_btn: {
    fr: "Exporter", de: "Exportieren", es: "Exportar", pt: "Exportar",
    it: "Esporta", ru: "Экспорт", vi: "Xuất",
    th: "ส่งออก", id: "Ekspor", tr: "Dışa Aktar", ar: "تصدير",
    hi: "निर्यात", nl: "Exporteren", pl: "Eksportuj", uk: "Експорт",
  },
  import_btn: {
    fr: "Importer", de: "Importieren", es: "Importar", pt: "Importar",
    it: "Importa", ru: "Импорт", vi: "Nhập",
    th: "นำเข้า", id: "Impor", tr: "İçe Aktar", ar: "استيراد",
    hi: "आयात", nl: "Importeren", pl: "Importuj", uk: "Імпорт",
  },
  sidebar_tagline: {
    fr: "Lire en profondeur", de: "Intensiv lesen", es: "Leer a fondo", pt: "Ler em profundidade",
    it: "Leggi in profondità", ru: "Глубокое чтение", vi: "Đọc sâu",
    th: "อ่านอย่างลึกซึ้ง", id: "Baca mendalam", tr: "Derinlemesine oku", ar: "اقرأ بعمق",
    hi: "गहराई से पढ़ें", nl: "Verdiepend lezen", pl: "Czytaj głęboko", uk: "Глибоке читання",
  },
  word_garden_title: {
    fr: "Votre carnet de mots est vide", de: "Ihre Wortliste ist noch leer", es: "Tu libreta de palabras está vacía", pt: "Seu caderno de palavras está vazio",
    it: "Il tuo taccuino è vuoto", ru: "Словарь пока пуст", vi: "Sổ từ vựng đang trống",
    th: "คลังคำศัพท์ยังว่างอยู่", id: "Daftar kosakata masih kosong", tr: "Kelime listeniz henüz boş", ar: "دفتر المفردات فارغ",
    hi: "आपकी शब्दावली खाली है", nl: "Je woordenlijst is nog leeg", pl: "Twoja lista słów jest pusta", uk: "Словник поки порожній",
  },
  word_garden_desc: {
    fr: "Survolez un mot dans les sous-titres pour l'enregistrer ici.", de: "Bewegen Sie den Mauszeiger über ein Wort, um es zu speichern.",
    es: "Pasa el cursor sobre cualquier palabra para guardarla aquí.", pt: "Passe o mouse sobre qualquer palavra para salvá-la aqui.",
    it: "Passa il mouse su una parola per salvarla qui.", ru: "Наведите курсор на слово в субтитрах, чтобы сохранить его.",
    vi: "Di chuột lên bất kỳ từ nào trong phụ đề để lưu lại.",
    th: "เลื่อนเมาส์ไปที่คำใดก็ได้ในคำบรรยายเพื่อบันทึกไว้ที่นี่", id: "Arahkan kursor ke kata di subtitle untuk menyimpannya.",
    tr: "Kaydetmek için altyazıdaki herhangi bir kelimenin üzerine gelin.", ar: "مرر المؤشر على أي كلمة في الترجمة لحفظها هنا.",
    hi: "सहेजने के लिए उपशीर्षक के किसी भी शब्द पर होवर करें।", nl: "Beweeg over een woord in de ondertiteling om het op te slaan.",
    pl: "Najedź na dowolne słowo w napisach, aby je zapisać.", uk: "Наведіть курсор на слово в субтитрах, щоб зберегти його.",
  },
  clear_vocab_confirm: {
    fr: "Effacer tout le vocabulaire enregistré pour cette vidéo ?", de: "Alle gespeicherten Vokabeln für dieses Video löschen?",
    es: "¿Borrar todo el vocabulario guardado de este video?", pt: "Limpar todo o vocabulário salvo deste vídeo?",
    it: "Cancellare tutto il vocabolario salvato per questo video?", ru: "Очистить весь сохранённый словарь для этого видео?",
    vi: "Xóa toàn bộ từ vựng đã lưu cho video này?",
    th: "ล้างคำศัพท์ทั้งหมดที่บันทึกไว้สำหรับวิดีโอนี้หรือไม่?", id: "Hapus semua kosakata tersimpan untuk video ini?",
    tr: "Bu video için kaydedilen tüm kelimeler silinsin mi?", ar: "هل تريد مسح جميع المفردات المحفوظة لهذا الفيديو؟",
    hi: "इस वीडियो के लिए सहेजी गई सभी शब्दावली हटाएँ?", nl: "Alle opgeslagen woorden voor deze video wissen?",
    pl: "Wyczyścić całe słownictwo zapisane dla tego filmu?", uk: "Очистити весь збережений словник для цього відео?",
  },

  // === Popup Core Keys for 8 New Languages ===
  popup_subtitle: {
    th: "ผู้ช่วยอ่านสองภาษาสำหรับ YouTube", id: "Asisten Baca Dwibahasa untuk YouTube", tr: "YouTube için Çift Dilli Okuma Asistanı", ar: "مساعد القراءة المزدوجة ليوتيوب",
    hi: "YouTube के लिए द्विभाषी पठन सहायक", nl: "Tweetalige leesassistent voor YouTube", pl: "Dwujęzyczny asystent czytania dla YouTube", uk: "Двомовний помічник для читання на YouTube",
  },
  tab_translate: {
    th: "การแปล", id: "Terjemahan", tr: "Çeviri", ar: "الترجمة",
    hi: "अनुवाद", nl: "Vertaling", pl: "Tłumaczenie", uk: "Переклад",
  },
  tab_sync: {
    th: "ซิงค์", id: "Sinkronisasi", tr: "Eşitleme", ar: "المزامنة",
    hi: "सिंक", nl: "Sync", pl: "Synchronizacja", uk: "Синхронізація",
  },
  tab_about: {
    th: "เกี่ยวกับ", id: "Tentang", tr: "Hakkında", ar: "حول",
    hi: "परिचय", nl: "Over", pl: "O nas", uk: "Про нас",
  },
  target_lang: {
    th: "ภาษาเป้าหมาย", id: "Bahasa Target", tr: "Hedef Dil", ar: "اللغة المستهدفة",
    hi: "लक्ष्य भाषा", nl: "Doeltaal", pl: "Język docelowy", uk: "Цільова мова",
  },
  translate_service: {
    th: "บริการแปลภาษา", id: "Layanan Terjemahan", tr: "Çeviri Hizmeti", ar: "خدمة الترجمة",
    hi: "अनुवाद सेवा", nl: "Vertaalservice", pl: "Usługa tłumaczenia", uk: "Служба перекладу",
  },
  save_and_refresh: {
    th: "บันทึกและรีเฟรช", id: "Simpan & Muat Ulang", tr: "Kaydet ve Yenile", ar: "حفظ وتحديث",
    hi: "सहेजें और रीफ़्रेश करें", nl: "Opslaan & Vernieuwen", pl: "Zapisz i odśwież", uk: "Зберегти й оновити",
  },
  service_ready: {
    th: "พร้อมใช้งาน", id: "Siap", tr: "Hazır", ar: "جاهز",
    hi: "तैयार", nl: "Gereed", pl: "Gotowe", uk: "Готово",
  },
  saved: {
    th: "บันทึกแล้ว", id: "Tersimpan", tr: "Kaydedildi", ar: "تم الحفظ",
    hi: "सहेजा गया", nl: "Opgeslagen", pl: "Zapisano", uk: "Збережено",
  },
  tip_builtin_engines: {
    de: "💡 Integrierte kostenlose Google- & Volcengine-Engines mit automatischem Fallback.",
    es: "💡 Motores gratuitos Google y Volcengine integrados con respaldo automático.",
    pt: "💡 Motores gratuitos Google e Volcengine integrados com fallback automático.",
    it: "💡 Motori gratuiti Google e Volcengine integrati con fallback automatico.",
    ru: "💡 Встроенные бесплатные движки Google и Volcengine с автопереключением.",
    vi: "💡 Tích hợp sẵn Google & Volcengine miễn phí với tự động chuyển dự phòng.",
    th: "💡 มี Google และ Volcengine ฟรีในตัว พร้อมสลับสำรองอัตโนมัติ",
    id: "💡 Mesin gratis Google & Volcengine bawaan dengan cadangan otomatis.",
    tr: "💡 Otomatik yedeklemeli dahili ücretsiz Google & Volcengine motorları.",
    ar: "💡 محركات Google و Volcengine مجانية مدمجة مع تبديل تلقائي.",
    hi: "💡 ऑटो-फ़ॉलबैक के साथ बिल्ट-इन मुफ्त Google और Volcengine इंजन।",
    nl: "💡 Ingebouwde gratis Google & Volcengine-engines met automatische fallback.",
    pl: "💡 Wbudowane darmowe silniki Google i Volcengine z automatycznym przełączaniem.",
    uk: "💡 Вбудовані безкоштовні рушії Google і Volcengine з автоперемиканням.",
  },
};
