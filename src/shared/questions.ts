import type { GrammarQuestion } from './types';

export const GRAMMAR_QUESTIONS: GrammarQuestion[] = [
  {
    id: 1,
    topic: 'Peluluhan Fonem meN-',
    question:
      'Manakah di antara kalimat berikut yang menerapkan kaidah peluluhan fonem pada kata berimbuhan meN- secara tepat?',
    options: [
      'Tim peneliti sedang mengkaji dampak perubahan iklim terhadap ekosistem pesisir.',
      'Pihak sekolah mentargetkan kelulusan seratus persen pada ujian tahun ini.',
      'Pemerintah terus mensosialisasikan kebijakan baru kepada seluruh lapisan masyarakat.',
      'Warga sekitar berusaha mengkoordinir bantuan logistik untuk korban bencana banjir.',
    ],
    correctIndex: 0,
    explanation:
      'Kata dasar "kaji" mendapat imbuhan meN- menjadi "mengkaji" (khusus untuk pembedaan makna dengan mengaji), sedangkan "target", "sosialisasi", dan "koordinasi" seharusnya luluh menjadi menargetkan, menyosialisasikan, dan mengoordinasikan.',
  },
  {
    id: 2,
    topic: 'Kalimat Efektif',
    question:
      'Kalimat manakah yang memiliki struktur efektif dan bebas dari kesalahan pleonasme maupun kontaminasi?',
    options: [
      'Dalam rapat koordinasi tersebut membahas rencana pembangunan infrastruktur desa tertinggal.',
      'Rapat koordinasi tersebut membahas rencana pembangunan infrastruktur desa tertinggal.',
      'Para hadirin sekalian dimohon untuk segera memasuki ruang sidang utama.',
      'Bagi peserta yang terlambat datang harap melapor kepada panitia penyelenggara.',
    ],
    correctIndex: 1,
    explanation:
      'Pilihan A salah karena memakai preposisi "dalam" di awal subjek; pilihan C pleonasme "para hadirin sekalian"; pilihan D memakai kata "bagi" sebelum subjek.',
  },
  {
    id: 3,
    topic: 'Fungsi Sintaksis',
    question:
      'Dalam kalimat "Ayah membelikan adik sepeda baru kemarin sore", fungsi sintaksis dari frasa "sepeda baru" adalah sebagai...',
    options: ['Subjek', 'Objek', 'Pelengkap', 'Keterangan'],
    correctIndex: 2,
    explanation:
      'Ayah = Subjek, membelikan = Predikat (verba bitransitif), adik = Objek, sepeda baru = Pelengkap, kemarin sore = Keterangan.',
  },
  {
    id: 4,
    topic: 'EYD V: Gabungan Kata',
    question:
      'Manakah penulisan gabungan kata dan imbuhan yang sesuai dengan kaidah Ejaan Bahasa Indonesia yang Disempurnakan (EYD V)?',
    options: [
      'penghancur leburan',
      'penghancurleburan',
      'peng-hancurleburan',
      'penghancur-leburan',
    ],
    correctIndex: 1,
    explanation:
      'Gabungan kata yang mendapat awalan dan akhiran sekaligus harus ditulis serangkai: "penghancurleburan".',
  },
  {
    id: 5,
    topic: 'Penggunaan Tanda Koma',
    question: 'Penggunaan tanda koma (,) yang tepat terdapat pada kalimat...',
    options: [
      'Mereka tetap berangkat ke kampus, meskipun hujan turun dengan sangat deras.',
      'Meskipun hujan turun dengan sangat deras, mereka tetap berangkat ke kampus.',
      'Dia tidak jadi membeli buku itu karena, uang sakunya tertinggal di rumah.',
      'Ibu membeli sayur, buah dan ikan di pasar tradisional pagi tadi.',
    ],
    correctIndex: 1,
    explanation:
      'Tanda koma digunakan untuk memisahkan anak kalimat yang mendahului induk kalimat ("Meskipun..., mereka..."). Jika induk mendahului anak kalimat atau sebelum "karena", tanda koma tidak dipakai.',
  },
  {
    id: 6,
    topic: 'Makna Imbuhan ke-...-an',
    question:
      'Kalimat manakah yang mengandung kata berimbuhan ke-...-an dengan makna "menderita atau mengalami hal yang disebut pada kata dasar"?',
    options: [
      'Rumah mewah di ujung jalan itu kemasukan pencuri tadi malam.',
      'Baju seragam yang dikenakannya terlihat kebesaran di bagian bahu.',
      'Kejujuran merupakan modal utama dalam membangun kepercayaan orang lain.',
      'Kantor kelurahan itu terletak tepat di sebelah selatan lapangan desa.',
    ],
    correctIndex: 0,
    explanation:
      '"Kemasukan" bermakna mengalami kejadian dimasuki pencuri; "kebesaran" bermakna terlalu besar; "kejujuran" bermakna hal/sifat jujur; "kelurahan" bermakna tempat/wilayah.',
  },
  {
    id: 7,
    topic: 'Kalimat Majemuk Bertingkat',
    question:
      'Manakah di antara kalimat berikut yang merupakan kalimat majemuk bertingkat dengan hubungan penyebaban?',
    options: [
      'Ayah membaca koran di teras rumah, sedangkan ibu menyiapkan sarapan di dapur.',
      'Jembatan penghubung antardesa itu ambruk akibat diterjang banjir bandang semalam.',
      'Siswa yang mengenakan seragam pramuka itu adalah ketua OSIS yang baru.',
      'Kami akan segera berangkat ke stasiun apabila hujan sudah mulai reda.',
    ],
    correctIndex: 1,
    explanation:
      'Kalimat B menggunakan konjungsi penyebaban "akibat". Pilihan A adalah majemuk setara perlawanan, C perluasan subjek, dan D hubungan syarat.',
  },
  {
    id: 8,
    topic: 'Pola Frasa Nominal (D-M)',
    question:
      'Dalam frasa nominal "rumah sakit jiwa", pola hubungan antarkata yang membentuk frasa tersebut adalah...',
    options: [
      'Menerangkan - Diterangkan (M-D)',
      'Diterangkan - Menerangkan (D-M)',
      'Diterangkan - Menerangkan - Diterangkan (D-M-D)',
      'Menerangkan - Diterangkan - Menerangkan (M-D-M)',
    ],
    correctIndex: 1,
    explanation:
      'Inti frasa adalah "rumah" (Diterangkan / D), diikuti keterangan "sakit jiwa" (Menerangkan / M), sehingga berpola D-M.',
  },
  {
    id: 9,
    topic: 'Kata Depan (Preposisi)',
    question:
      'Manakah penggunaan kata depan (preposisi) yang paling tepat secara gramatikal?',
    options: [
      'Buku catatan itu tertinggal di atas meja belajar.',
      'Seluruh peserta lomba berkumpul dilapangan upacara sejak pukul tujuh pagi.',
      'Surat undangan tersebut ditujukan kepada Yth. Bapak Kepala Dinas Pendidikan.',
      'Pada zaman dahulu kala, kerajaan itu dipimpin oleh seorang raja yang bijaksana.',
    ],
    correctIndex: 0,
    explanation:
      'Penulisan "di atas" dipisah karena menunjukkan tempat. Pilihan B seharusnya "di lapangan" dipisah; pilihan C pemborosan "kepada Yth."; pilihan D pemborosan "pada zaman dahulu kala".',
  },
  {
    id: 10,
    topic: 'Reduplikasi Berubah Bunyi',
    question:
      'Bentuk reduplikasi (kata ulang) yang mengalami perubahan fonem terdapat pada kalimat...',
    options: [
      'Suara hiruk-pikuk kendaraan bermotor terdengar sejak pagi buta.',
      'Anak-anak bermain layang-layang dengan riang gembira di lapangan.',
      'Kedua sahabat itu saling berpandang-pandangan sebelum akhirnya tertawa.',
      'Pepohonan di sepanjang jalan protokol tampak rindang dan asri.',
    ],
    correctIndex: 0,
    explanation:
      '"Hiruk-pikuk" adalah kata ulang berubah bunyi (salin suara). "Anak-anak" ulang murni, "berpandang-pandangan" berimbuhan, dan "pepohonan" dwipurwa.',
  },
  {
    id: 11,
    topic: 'Konjungsi Antarkalimat',
    question:
      'Kalimat manakah yang menggunakan konjungsi antarkalimat dengan tepat?',
    options: [
      'Harga bahan bakar minyak mengalami kenaikan. Oleh karena itu, tarif angkutan umum ikut disesuaikan.',
      'Dia sudah belajar dengan sangat giat. Namun demikian ia tetap merasa gugup saat ujian.',
      'Kami tidak setuju dengan usulan tersebut. Sehingga kami mengajukan opsi lain dalam rapat.',
      'Cuaca hari ini sangat cerah. Padahal kemarin hujan turun sepanjang hari.',
    ],
    correctIndex: 0,
    explanation:
      '"Oleh karena itu" adalah konjungsi antarkalimat yang tepat dan diikuti tanda koma. "Namun demikian" seharusnya diikuti koma; "sehingga" dan "padahal" adalah konjungsi intrakalimat.',
  },
  {
    id: 12,
    topic: 'Kata Baku KBBI',
    question:
      'Manakah di antara daftar berikut yang seluruh katanya merupakan bentuk baku sesuai Kamus Besar Bahasa Indonesia (KBBI)?',
    options: [
      'apotik, atlit, nasehat, resiko',
      'apotek, atlet, nasihat, risiko',
      'apotek, atlit, nasihat, resiko',
      'apotik, atlet, nasehat, risiko',
    ],
    correctIndex: 1,
    explanation:
      'Bentuk baku sesuai KBBI adalah apotek (bukan apotik), atlet (bukan atlit), nasihat (bukan nasehat), dan risiko (bukan resiko).',
  },
  {
    id: 13,
    topic: 'Struktur Kalimat Pasif',
    question:
      'Dalam kalimat "Pekerjaan rumah itu sudah saya selesaikan tadi malam", pola struktur kalimat pasif tersebut adalah...',
    options: [
      'Subjek - Predikat - Objek - Keterangan',
      'Objek - Predikat - Subjek - Keterangan',
      'Subjek - Predikat - Keterangan',
      'Keterangan - Subjek - Predikat',
    ],
    correctIndex: 2,
    explanation:
      '"Pekerjaan rumah itu" = Subjek, "sudah saya selesaikan" = Predikat (pasif persona pertama), "tadi malam" = Keterangan.',
  },
  {
    id: 14,
    topic: 'Ambiguitas Sintaktis',
    question:
      'Kalimat manakah yang mengandung ambiguitas sintaktis akibat penempatan frasa atau tanda baca yang kurang tepat?',
    options: [
      'Adik sedang membaca buku cerita bergambar di ruang tamu.',
      'Istri lurah yang baru itu sangat ramah kepada semua warga.',
      'Para petani memanen padi di sawah dengan menggunakan sabit.',
      'Dokter memeriksa kondisi kesehatan pasien dengan sangat teliti.',
    ],
    correctIndex: 1,
    explanation:
      'Frasa "Istri lurah yang baru" menimbulkan makna ganda: apakah istrinya yang baru, atau lurahnya yang baru menjabat.',
  },
  {
    id: 15,
    topic: 'EYD V: Huruf Kapital',
    question:
      'Penggunaan huruf kapital yang sesuai dengan kaidah EYD V terdapat pada kalimat...',
    options: [
      'Peringatan Hari Pendidikan Nasional selalu dilaksanakan setiap tanggal 2 Mei.',
      'Bibi membeli oleh-oleh khas daerah berupa Jeruk Bali dan Pisang Ambon.',
      'Rombongan wisatawan asing itu baru saja menyeberangi selat Sunda dengan kapal feri.',
      'Kakak sedang mempelajari sejarah perang dunia II dari buku ensiklopedia.',
    ],
    correctIndex: 0,
    explanation:
      'Nama hari besar nasional ("Hari Pendidikan Nasional") ditulis dengan huruf kapital. Nama jenis ("jeruk bali", "pisang ambon") tidak kapital; nama geografi ("Selat Sunda") dan peristiwa sejarah ("Perang Dunia II") harus kapital.',
  },
];
