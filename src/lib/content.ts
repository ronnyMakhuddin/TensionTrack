export const ARTICLES = [
  {
    q: "Apa itu hipertensi?",
    a: "Hipertensi (tekanan darah tinggi) adalah kondisi ketika tekanan darah di arteri terus-menerus meningkat, umumnya ≥ 130/80 mmHg menurut pedoman ACC/AHA atau ≥ 140/90 mmHg menurut pedoman Kemenkes. Hipertensi adalah faktor risiko utama penyakit jantung koroner, stroke, gagal jantung, dan gagal ginjal.",
  },
  {
    q: "Mengapa disebut \"silent killer\"?",
    a: "Kebanyakan penderita tidak merasakan gejala apa pun, bahkan saat tensinya sangat tinggi. Sebagian orang merasakan sakit kepala, tengkuk berat, atau mimisan, tetapi gejala ini tidak khas. Satu-satunya cara mengetahuinya adalah dengan mengukur tekanan darah secara rutin.",
  },
  {
    q: "Bagaimana cara mengukur tensi yang benar di rumah?",
    a: "Hindari kopi, rokok, dan olahraga 30 menit sebelum mengukur. Kosongkan kandung kemih, duduk bersandar dengan kaki menapak lantai dan tidak menyilang, lengan disangga setinggi jantung. Istirahat 5 menit, jangan bicara saat mengukur. Ukur 2 kali dengan jeda 1 menit lalu catat rata-ratanya. Idealnya pagi (sebelum minum obat) dan malam.",
  },
  {
    q: "Bagaimana mengatur pola makan?",
    a: "Ikuti pola makan DASH: perbanyak sayur, buah, biji-bijian utuh, kacang-kacangan, ikan, dan susu rendah lemak. Batasi garam maksimal 1 sendok teh per hari (± 2.000 mg natrium). Kurangi makanan olahan dan awetan seperti ikan asin, mi instan, kerupuk, sosis, serta kecap dan saus berlebihan.",
  },
  {
    q: "Makanan apa yang kaya kalium?",
    a: "Kalium membantu tubuh membuang natrium. Sumber yang mudah didapat: pisang, alpukat, pepaya, jeruk, bayam, daun singkong, ubi jalar, kentang (dengan kulit), tomat, kacang hijau, tempe, dan air kelapa. Penderita gangguan ginjal perlu konsultasi dahulu sebelum menambah kalium.",
  },
  {
    q: "Aktivitas fisik seperti apa yang terbaik?",
    a: "Aktivitas aerobik intensitas sedang minimal 150 menit per minggu (mis. jalan cepat 30 menit, 5 hari seminggu), ditambah latihan kekuatan ringan 2 kali seminggu. Mulailah perlahan, lakukan pemanasan dan pendinginan, dan hindari mengangkat beban sangat berat sambil menahan napas.",
  },
  {
    q: "Bagaimana stres dan tidur memengaruhi tensi?",
    a: "Stres memicu hormon yang menaikkan tensi sementara, dan kebiasaan koping yang buruk (merokok, makan berlebihan) memperburuknya. Kurang tidur (< 6 jam) juga dikaitkan dengan tensi lebih tinggi. Latihan napas, meditasi, ibadah, dan tidur 7–9 jam membantu menenangkan sistem saraf.",
  },
  {
    q: "Mengapa obat harus diminum teratur?",
    a: "Obat antihipertensi bekerja menjaga tensi stabil sepanjang hari. Melewatkan dosis bisa membuat tensi melonjak dan meningkatkan risiko serangan jantung dan stroke. Jangan berhenti atau mengubah dosis tanpa berkonsultasi, meskipun tensi sudah normal—justru itu tanda obat bekerja.",
  },
];

export const DANGER_SIGNS = [
  "Tensi > 180/120 mmHg setelah diukur ulang",
  "Nyeri dada atau sesak napas",
  "Wajah mencong, lengan/tungkai lemah sebelah",
  "Bicara pelo atau sulit dipahami",
  "Sakit kepala hebat mendadak, pandangan kabur",
  "Mual-muntah disertai kebingungan",
];

export const QUIZ = [
  { q: "Tekanan darah normal orang dewasa adalah di bawah…", options: ["140/90 mmHg", "120/80 mmHg", "160/100 mmHg", "130/90 mmHg"], answer: 1, why: "Normal bila sistolik < 120 dan diastolik < 80 mmHg." },
  { q: "Pola makan yang direkomendasikan untuk hipertensi adalah…", options: ["Diet Keto", "Diet DASH", "Diet Paleo", "Puasa air"], answer: 1, why: "DASH = Dietary Approaches to Stop Hypertension: kaya sayur, buah, rendah garam." },
  { q: "Mineral yang membantu menyeimbangkan natrium adalah…", options: ["Kalsium", "Besi", "Kalium", "Seng"], answer: 2, why: "Kalium membantu ginjal membuang natrium sehingga tensi turun." },
  { q: "Batas konsumsi garam per hari kira-kira…", options: ["1 sendok teh", "1 sendok makan", "3 sendok makan", "Tidak ada batas"], answer: 0, why: "Kemenkes menyarankan garam ≤ 1 sendok teh (± 5 gram) per hari." },
  { q: "Jika tensi sudah normal setelah minum obat, sebaiknya…", options: ["Langsung berhenti minum obat", "Tetap minum dan konsultasi ke dokter", "Minum separuh dosis sendiri", "Ganti dengan jamu"], answer: 1, why: "Tensi normal justru menandakan obat bekerja. Perubahan dosis harus lewat dokter." },
];

export type Recipe = { title: string; emoji: string; desc: string; time: string; ingredients: string[]; steps: string[] };

export const RECIPES: Recipe[] = [
  {
    title: "Pepes Ikan Kemangi", emoji: "🐟", time: "45 menit",
    desc: "Ikan kukus berbungkus daun pisang dengan aroma rempah dan kemangi. Sedikit garam, kaya rasa.",
    ingredients: ["2 ekor ikan kembung atau nila", "1 ikat daun kemangi", "Daun pisang untuk membungkus", "Bumbu halus: 5 bawang merah, 3 bawang putih, 2 kemiri, 1 ruas kunyit, sejumput garam", "2 batang serai, memarkan", "4 lembar daun salam", "2 buah tomat, iris"],
    steps: ["Lumuri ikan dengan bumbu halus hingga rata.", "Siapkan daun pisang, beri daun salam, serai, dan sebagian kemangi.", "Letakkan ikan, tambahkan irisan tomat dan sisa kemangi.", "Bungkus rapat, sematkan dengan lidi.", "Kukus 20–30 menit hingga matang.", "Bakar sebentar di teflon agar lebih harum."],
  },
  {
    title: "Gado-Gado Rendah Garam", emoji: "🥗", time: "30 menit",
    desc: "Salad sayur khas Indonesia dengan saus kacang yang lebih sehat. Penuh serat dan kalium.",
    ingredients: ["Sayur rebus: kangkung, tauge, kacang panjang, kentang, tahu, tempe", "Lontong/nasi merah secukupnya", "Telur rebus", "Saus: 150 g kacang tanah sangrai, 2 bawang putih, 1 cabai (opsional), 1 sdm gula merah, sejumput garam, 300 ml air hangat, jeruk limau"],
    steps: ["Haluskan bahan saus kecuali air dan jeruk limau.", "Tambahkan air hangat sedikit demi sedikit hingga kekentalan pas.", "Beri perasan jeruk limau, aduk rata.", "Tata sayur, lontong, dan telur di piring.", "Siram saus kacang. Lewati kerupuk atau pilih yang rendah garam."],
  },
  {
    title: "Capcay Kuah Sederhana", emoji: "🥦", time: "20 menit",
    desc: "Aneka sayur berkuah bening yang cepat dibuat dan bergizi.",
    ingredients: ["1 wortel, iris serong", "5 lembar sawi putih", "1 bonggol brokoli", "100 g dada ayam fillet, iris (ganti bakso olahan)", "2 bawang putih, cincang", "½ bawang bombay, iris", "1 sdm saus tiram rendah natrium", "Merica secukupnya", "200 ml air + 1 sdt maizena"],
    steps: ["Tumis bawang putih dan bombay hingga harum.", "Masukkan ayam dan wortel, masak setengah matang.", "Tambahkan brokoli dan sawi.", "Bumbui saus tiram dan merica (tanpa garam tambahan).", "Kentalkan dengan larutan maizena, angkat."],
  },
  {
    title: "Sayur Bening Bayam & Jagung", emoji: "🌽", time: "15 menit",
    desc: "Sup ringan menyegarkan, kaya kalium dari bayam dan jagung.",
    ingredients: ["1 ikat bayam", "1 jagung manis, potong", "2 bawang merah, iris", "1 ruas temu kunci (opsional)", "1 liter air", "Sedikit gula dan garam"],
    steps: ["Didihkan air.", "Masukkan bawang merah, temu kunci, dan jagung hingga empuk.", "Beri sedikit gula dan garam.", "Masukkan bayam 1–2 menit hingga layu, angkat."],
  },
  {
    title: "Tumis Tempe Kecap Rendah Garam", emoji: "🍲", time: "20 menit",
    desc: "Tempe sumber protein nabati dan kalium, dimasak dengan sedikit kecap.",
    ingredients: ["1 papan tempe, potong dadu", "3 bawang merah, 2 bawang putih, iris", "1 cabai merah, iris", "1 lembar daun salam, 1 ruas lengkuas", "1 sdm kecap manis", "1 tomat, potong", "50 ml air"],
    steps: ["Kukus tempe 10 menit (lebih sehat daripada digoreng).", "Tumis bawang, cabai, salam, dan lengkuas dengan sedikit minyak.", "Masukkan tempe, tomat, kecap, dan air.", "Masak hingga bumbu meresap dan air menyusut."],
  },
  {
    title: "Smoothie Pisang Pepaya", emoji: "🍌", time: "5 menit",
    desc: "Camilan manis alami tinggi kalium, tanpa gula tambahan.",
    ingredients: ["1 buah pisang", "1 potong pepaya", "150 ml susu rendah lemak / yoghurt", "Es batu secukupnya"],
    steps: ["Masukkan semua bahan ke blender.", "Blender hingga halus.", "Sajikan segera."],
  },
];

export const EXERCISES = [
  { title: "Jalan cepat", emoji: "🚶", level: "Pemula", dur: "30 menit · 5x/minggu", desc: "Cara termudah menurunkan tensi. Jaga kecepatan sehingga masih bisa bicara namun sedikit terengah.", tips: ["Pemanasan 5 menit jalan santai", "Ayunkan lengan, langkah mantap", "Pendinginan 5 menit"], q: "jalan cepat untuk hipertensi" },
  { title: "Senam hipertensi / lansia", emoji: "🤸", level: "Pemula", dur: "20–30 menit · 3x/minggu", desc: "Gerakan ritmis intensitas ringan–sedang yang aman, banyak dipakai di Posbindu & Prolanis.", tips: ["Ikuti video dengan tempo pelan", "Hindari gerakan kepala di bawah jantung", "Minum air secukupnya"], q: "senam hipertensi prolanis" },
  { title: "Bersepeda santai", emoji: "🚴", level: "Menengah", dur: "20–40 menit · 3–4x/minggu", desc: "Aerobik berdampak rendah untuk jantung dan sendi. Bisa memakai sepeda statis.", tips: ["Atur sadel setinggi pinggul", "Mulai dengan resistensi ringan", "Tingkatkan durasi bertahap"], q: "bersepeda untuk menurunkan tekanan darah" },
  { title: "Yoga & peregangan", emoji: "🧘", level: "Pemula", dur: "15–20 menit · tiap hari", desc: "Mengurangi stres dan meningkatkan kelenturan. Fokus pada pose yang menenangkan.", tips: ["Child's pose, cat-cow, legs-up-the-wall", "Napas perlahan lewat hidung", "Hindari pose terbalik bila tensi tinggi"], q: "yoga untuk hipertensi pemula" },
  { title: "Isometric handgrip", emoji: "✊", level: "Menengah", dur: "4×2 menit · 3x/minggu", desc: "Latihan genggam statis yang terbukti menurunkan tensi. Gunakan bola karet/handgrip ringan.", tips: ["Genggam ±30% kekuatan maksimal", "Jangan menahan napas", "Istirahat 1–3 menit antarset"], q: "isometric handgrip exercise blood pressure" },
];

export const SOUNDS = [
  { title: "Hutan yang menenangkan", emoji: "🌲", src: "https://cdn.pixabay.com/audio/2022/10/18/audio_b2a7516e34.mp3" },
  { title: "Aliran sungai", emoji: "🏞️", src: "https://cdn.pixabay.com/audio/2022/08/17/audio_34b0f31908.mp3" },
  { title: "Ombak laut", emoji: "🌊", src: "https://cdn.pixabay.com/audio/2024/05/27/audio_1679720d20.mp3" },
];
