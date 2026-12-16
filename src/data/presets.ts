import type {
  AppState,
  LearningObjective,
  LkpdContent,
  ModulAjarContent,
  MultiSchoolStore,
  QuestionItem,
  SchoolProfile,
  Student,
} from '../types/admin';

export interface SubjectPreset {
  key: string;
  label: string;
  subject: string;
  phase: string;
  gradeLevel: string;
  jpPerWeek: number;
  cpText: string;
  tps: LearningObjective[];
  modulAjarMap: Record<string, ModulAjarContent>;
  lkpdMap: Record<string, LkpdContent>;
  questions: QuestionItem[];
}

export const DEFAULT_SCHOOL_PROFILE: SchoolProfile = {
  institutionLine: 'YAYASAN PENDIDIKAN CAKRAWALA NUSANTARA',
  schoolName: 'SMP NUSANTARA MANDIRI',
  npsn: '20261408',
  accreditation: 'Terakreditasi A',
  address: 'Jl. Pendidikan Raya No. 48, Kec. Sukamaju, Kota Bandung 40123',
  contactLine: 'Telp. (022) 7204812 · Email: tatausaha@smpnusantara.sch.id · www.smpnusantara.sch.id',
  city: 'Bandung',
  signDate: '2026-10-12',
  emblemStyle: 'nusantara',
  leftLogoDataUrl: null,
  rightLogoDataUrl: null,
  showRightLogo: false,
  teacherName: 'Rina Kusumawati, S.Pd., Gr.',
  teacherNip: '19910418 201903 2 011',
  teacherTitle: 'Guru Mata Pelajaran',
  teacherWa: '081234567890',
  teacherSignatureDataUrl: null,
  signatoryMode: 'kepala-sekolah',
  principalName: 'Drs. Hendra Wijaya, M.Pd.',
  principalNip: '19700814 199802 1 003',
  principalTitle: 'Kepala Sekolah',
  principalSignatureDataUrl: null,
  foundationName: 'Yayasan Pendidikan Cakrawala Nusantara',
  foundationHeadName: 'H. Ahmad Fauzan, S.E., M.M.',
  foundationHeadTitle: 'Ketua Yayasan',
  foundationSignatureDataUrl: null,
  useFormalSerifKop: true,
};

export const SUBJECT_PRESETS: SubjectPreset[] = [
  {
    key: 'matematika-7',
    label: 'Matematika · Kelas VII (Fase D)',
    subject: 'Matematika',
    phase: 'Fase D',
    gradeLevel: 'VII',
    jpPerWeek: 5,
    cpText:
      'Pada akhir Fase D, peserta didik dapat membaca, menulis, dan membandingkan bilangan bulat, bilangan rasional dan irasional, bilangan desimal, serta menerapkan operasi aritmetika pada bilangan real untuk menyelesaikan masalah kontekstual. Peserta didik juga mampu menggunakan konsep rasio, proporsi, serta menyatakan situasi ke dalam bentuk aljabar sederhana secara logis dan sistematis.',
    tps: [
      {
        id: 'tp-7-1',
        code: '7.1',
        title: 'Operasi bilangan bulat',
        description:
          'Peserta didik mampu membandingkan dan menyelesaikan operasi hitung penjumlahan, pengurangan, perkalian, dan pembagian bilangan bulat dalam masalah kontekstual.',
        topic: 'Bilangan Bulat & Garis Bilangan',
        jp: 12,
        semester: 1,
        profilPelajar: 'Bernalar Kritis, Mandiri',
        assessmentMethod: 'Tes tertulis, observasi pemecahan masalah, LKPD',
        learningActivities:
          'Eksplorasi suhu & ketinggian menggunakan garis bilangan, diskusi kelompok sifat komutatif/asosiatif, latihan soal kontekstual.',
        resources: 'Buku Siswa Matematika Kelas VII Kemendikbudristek, Kartu Bilangan, LKPD',
        promesWeeks: [1, 2, 3],
      },
      {
        id: 'tp-7-2',
        code: '7.2',
        title: 'Pecahan dan desimal',
        description:
          'Peserta didik mampu mengonversi serta menyelesaikan operasi bilangan rasional dalam bentuk pecahan biasa, campuran, desimal, dan persen.',
        topic: 'Bilangan Rasional, Pecahan & Desimal',
        jp: 10,
        semester: 1,
        profilPelajar: 'Bernalar Kritis, Gotong Royong',
        assessmentMethod: 'Kuis formatif, penugasan terstruktur, rubrik diskusi',
        learningActivities:
          'Pemodelan pembagian resep/ukuran dengan blok pecahan, konversi pecahan ke desimal, latihan soal cerita sehari-hari.',
        resources: 'Buku Matematika Fase D, Papan Pecahan, Lembar Latihan',
        promesWeeks: [4, 5, 6, 7],
      },
      {
        id: 'tp-7-3',
        code: '7.3',
        title: 'Rasio dan proporsi',
        description:
          'Peserta didik mampu menentukan rasio senilai, skala peta, serta menyelesaikan masalah perbandingan senilai dan berbalik nilai.',
        topic: 'Rasio, Skala & Perbandingan',
        jp: 8,
        semester: 1,
        profilPelajar: 'Kreatif, Bernalar Kritis',
        assessmentMethod: 'Proyek mini skala denah kelas, tes sumatif',
        learningActivities:
          'Pengukuran langsung panjang/lebar ruang kelas, pembuatan denah berskala, analisis perbandingan kecepatan dan waktu tempuh.',
        resources: 'Meteran, Peta Wilayah, Buku Paket, LKPD Rasio',
        promesWeeks: [9, 10, 11],
      },
      {
        id: 'tp-7-4',
        code: '7.4',
        title: 'Bentuk aljabar',
        description:
          'Peserta didik mampu mengidentifikasi unsur aljabar (variabel, koefisien, konstanta) dan menyederhanakan operasi penjumlahan, pengurangan, serta perkalian bentuk aljabar.',
        topic: 'Unsur & Operasi Bentuk Aljabar',
        jp: 14,
        semester: 1,
        profilPelajar: 'Bernalar Kritis, Mandiri',
        assessmentMethod: 'Tes sumatif bab, lembar kerja terbimbing',
        learningActivities:
          'Pemodelan pola korek api menjadi ekspresi aljabar, pengelompokan suku sejenis, penyederhanaan ekspresi bertahap.',
        resources: 'Buku Matematika Kelas VII, Media Pola Geometris, Bank Soal',
        promesWeeks: [12, 13, 14, 15, 16],
      },
      {
        id: 'tp-7-5',
        code: '7.5',
        title: 'Persamaan linear satu variabel',
        description:
          'Peserta didik mampu menyusun dan menyelesaikan persamaan serta pertidaksamaan linear satu variabel untuk memodelkan persoalan sehari-hari.',
        topic: 'PLSV dan PtLSV',
        jp: 12,
        semester: 2,
        profilPelajar: 'Bernalar Kritis, Mandiri',
        assessmentMethod: 'Tes tertulis, observasi presentasi',
        learningActivities: 'Simulasi timbangan aljabar, pemecahan masalah belanja dan umur.',
        resources: 'Buku Siswa Matematika VII Semester 2, LKPD',
        promesWeeks: [1, 2, 3, 4],
      },
      {
        id: 'tp-7-6',
        code: '7.6',
        title: 'Garis, sudut, dan kesebangunan',
        description:
          'Peserta didik mampu menentukan hubungan antar sudut pada garis sejajar yang dipotong garis transversal serta menerapkan sifat kesebangunan segitiga.',
        topic: 'Geometri Datar & Sudut',
        jp: 14,
        semester: 2,
        profilPelajar: 'Kreatif, Gotong Royong',
        assessmentMethod: 'Praktik pengukuran busur, tes sumatif',
        learningActivities: 'Pengukuran sudut pada struktur bangunan sekolah, pembuktian kesebangunan.',
        resources: 'Busur Derajat, Penggaris, Buku Paket',
        promesWeeks: [5, 6, 7, 8, 9],
      },
    ],
    modulAjarMap: {
      'tp-7-1': {
        tpId: 'tp-7-1',
        kompetensiAwal: 'Peserta didik telah memahami bilangan cacah dan operasi dasar penjumlahan serta pengurangan.',
        saranaPrasarana: 'Papan tulis, garis bilangan magnetik, proyektor, LKPD tercetak, kartu bilangan positif-negatif.',
        modelPembelajaran: 'Problem Based Learning (PBL) dengan diskusi kelompok kecil',
        pertanyaanPemantik:
          'Mengapa suhu di puncak gunung bisa ditulis -4°C, dan bagaimana selisihnya dengan suhu kota 26°C?',
        pendahuluan:
          '1. Guru membuka pembelajaran dengan salam, doa, dan pemeriksaan presensi.\n2. Apersepsi mengenai termometer dan posisi kapal selam di bawah permukaan laut.\n3. Menyampaikan tujuan pembelajaran dan manfaat menguasai operasi bilangan bulat.',
        kegiatanInti:
          '1. Orientasi Masalah: Peserta didik mengamati tabel perbedaan suhu 5 kota di dunia.\n2. Organisasi Belajar: Siswa dibagi dalam kelompok 4 orang dan menerima LKPD 7.1.\n3. Penyelidikan: Siswa memodelkan operasi penjumlahan & pengurangan bilangan negatif dengan garis bilangan.\n4. Penyajian Hasil: Perwakilan 2 kelompok mempresentasikan strategi penyelesaian.\n5. Penguatan: Guru meluruskan konsep tanda negatif bertemu pengurangan serta sifat operasi perkalian.',
        penutup:
          '1. Guru bersama peserta didik menyimpulkan aturan tanda operasi bilangan bulat.\n2. Pelaksanaan kuis cepat 3 butir soal sebagai asesmen formatif.\n3. Refleksi singkat dan penyampaian rencana materi pertemuan berikutnya.',
        asesmenDiagnostik: 'Tanya jawab lisan tentang perbandingan bilangan cacah dan pembacaan suhu ruangan.',
        asesmenFormatif: 'Observasi keaktifan diskusi kelompok, pengerjaan LKPD 7.1, dan kuis singkat 3 soal.',
        pengayaanRemedial:
          'Pengayaan: Soal olimpiade dasar operasi campuran bilangan bulat.\nRemedial: Bimbingan tutor sebaya menggunakan media kartu positif-negatif.',
        refleksiGuru: 'Memastikan seluruh peserta didik memahami perubahan arah pada garis bilangan saat mengurangkan bilangan negatif.',
      },
      'tp-7-2': {
        tpId: 'tp-7-2',
        kompetensiAwal: 'Peserta didik memahami konsep pecahan senilai dan nilai tempat desimal dari jenjang SD.',
        saranaPrasarana: 'Blok pecahan, gelas ukur transparan, papan tulis, LKPD 7.2.',
        modelPembelajaran: 'Discovery Learning berbasis konteks kehidupan sehari-hari',
        pertanyaanPemantik:
          'Jika resep kue memerlukan 3/4 kg tepung dan kita ingin membuat 2,5 kali lipat, berapa tepung yang dibutuhkan?',
        pendahuluan:
          '1. Salam pembuka, doa, pengecekan kehadiran, dan ice breaking singkat.\n2. Mengaitkan pecahan dengan potongan pizza, diskon belanja, dan takaran bahan.\n3. Menyampaikan alur kegiatan serta kriteria ketercapaian belajar.',
        kegiatanInti:
          '1. Stimulasi: Siswa membandingkan penulisan 1/2, 0,5, dan 50% pada label kemasan.\n2. Identifikasi Masalah: Siswa merumuskan langkah menyamakan penyebut dan memposisikan koma desimal.\n3. Pengumpulan Data: Kelompok menyelesaikan studi kasus pembagian anggaran kas kelas pada LKPD 7.2.\n4. Pembuktian & Presentasi: Diskusi kelas membandingkan cara pecahan biasa vs desimal.',
        penutup:
          '1. Penyimpulan strategi cepat memilih bentuk pecahan atau desimal saat berhitung.\n2. Pemberian latihan mandiri 5 soal dan umpan balik.\n3. Doa penutup.',
        asesmenDiagnostik: 'Soal pemanasan mengubah 3/5 dan 1/4 ke bentuk desimal.',
        asesmenFormatif: 'Penilaian unjuk kerja LKPD 7.2 dan rubrik ketepatan perhitungan.',
        pengayaanRemedial:
          'Pengayaan: Operasi campuran pecahan bertingkat dan persen bertingkat.\nRemedial: Latihan terstruktur penyamaan penyebut dengan KPK.',
        refleksiGuru: 'Perlu penekanan khusus pada pembagian pecahan dengan mengubah ke perkalian kebalikan.',
      },
      'tp-7-3': {
        tpId: 'tp-7-3',
        kompetensiAwal: 'Peserta didik mampu menyederhanakan pecahan dan menyelesaikan operasi perkalian/pembagian.',
        saranaPrasarana: 'Peta Indonesia, penggaris, meteran gulung, LKPD 7.3.',
        modelPembelajaran: 'Project Based Learning (PjBL) Mini',
        pertanyaanPemantik:
          'Bagaimana arsitek menggambar gedung setinggi 30 meter ke dalam selembar kertas gambar A4?',
        pendahuluan:
          '1. Pembukaan, doa, dan presensi siswa.\n2. Menampilkan contoh peta dengan skala 1 : 500.000.\n3. Menyampaikan tujuan pembelajaran rasio dan proporsi.',
        kegiatanInti:
          '1. Mengukur panjang dan lebar ruang kelas secara berkelompok.\n2. Menentukan skala ideal agar denah muat di kertas LKPD.\n3. Membedakan kasus perbandingan senilai (harga barang) dan berbalik nilai (jumlah pekerja vs waktu selesai).\n4. Presentasi denah kelas dan verifikasi ketepatan skala antar kelompok.',
        penutup:
          '1. Refleksi perbedaan pola senilai dan berbalik nilai.\n2. Tugas refleksi pengukuran skala peta provinsi.\n3. Penutupan.',
        asesmenDiagnostik: 'Menyederhanakan perbandingan 12 : 18 dan 25 : 100.',
        asesmenFormatif: 'Rubrik ketepatan denah skala dan latihan perbandingan kontekstual.',
        pengayaanRemedial:
          'Pengayaan: Masalah perbandingan tiga besaran.\nRemedial: Latihan tabel rasio senilai langkah demi langkah.',
        refleksiGuru: 'Siswa antusias saat mengukur langsung ruang kelas; tekankan konversi meter ke sentimeter.',
      },
      'tp-7-4': {
        tpId: 'tp-7-4',
        kompetensiAwal: 'Peserta didik menguasai operasi bilangan bulat dan sifat distributif perkalian.',
        saranaPrasarana: 'Stik es krim/batang korek api, kartu suku aljabar, papan tulis, LKPD 7.4.',
        modelPembelajaran: 'Inquiry Learning terstruktur',
        pertanyaanPemantik:
          'Jika x menyatakan harga 1 buku tulis, bagaimana cara menuliskan total harga 3 buku tulis dan 2 pulpen?',
        pendahuluan:
          '1. Salam, doa, dan pengecekan kesiapan belajar.\n2. Apersepsi penggunaan simbol huruf untuk menyatakan besaran yang belum diketahui.\n3. Menyampaikan target kompetensi bab Bentuk Aljabar.',
        kegiatanInti:
          '1. Eksplorasi pola persegi dari stik es krim untuk menemukan rumus umum 3n + 1.\n2. Mengidentifikasi variabel, koefisien, konstanta, dan suku sejenis.\n3. Latihan mengelompokkan suku sejenis dan menyederhanakan operasi penjumlahan/pengurangan aljabar.\n4. Menerapkan sifat distributif pada perkalian suku satu dengan suku dua.',
        penutup:
          '1. Merangkum kesalahan umum dalam penjumlahan suku tidak sejenis.\n2. Kuis akhir 4 butir soal.\n3. Refleksi dan penutupan.',
        asesmenDiagnostik: 'Cek pemahaman sifat distributif bilangan bulat seperti 3 × (4 + 5).',
        asesmenFormatif: 'Penilaian hasil LKPD 7.4 dan kuis penyederhanaan bentuk aljabar.',
        pengayaanRemedial:
          'Pengayaan: Pemfaktoran sederhana dan soal cerita keliling bangun datar dalam variabel.\nRemedial: Latihan membedakan suku sejenis menggunakan kartu warna.',
        refleksiGuru: 'Pastikan siswa tidak menjumlahkan 2x + 3 menjadi 5x.',
      },
    },
    lkpdMap: {
      'tp-7-1': {
        tpId: 'tp-7-1',
        judul: 'LKPD 7.1 — Menjelajah Operasi Bilangan Bulat dalam Kehidupan Nyata',
        petunjukKerja:
          '1. Tuliskan identitas kelompok pada kolom yang tersedia.\n2. Bacalah permasalahan kontekstual dengan cermat.\n3. Diskusikan langkah penyelesaian bersama teman kelompok sebelum menuliskan jawaban akhir.',
        stimulasi:
          'Sebuah ruang pendingin makanan mula-mula bersuhu 18°C. Setelah mesin dinyalakan, suhu turun 4°C setiap 10 menit. Berapakah suhu ruang pendingin setelah 1 jam?',
        aktivitasKelompok: [
          'Lengkapi tabel penurunan suhu ruang pendingin tiap kelipatan 10 menit hingga menit ke-60.',
          'Gambarkan perpindahan suhu tersebut pada garis bilangan dengan titik awal 18.',
          'Bandingkan hasil jika suhu awal adalah 12°C dengan laju penurunan yang sama.',
        ],
        soalLatihan: [
          'Hitunglah hasil dari: (-15) + 28 - (-12) = ...',
          'Seekor penyelam berada pada kedalaman 14 meter di bawah permukaan laut, lalu naik 6 meter. Nyatakan posisi akhir penyelam dalam bilangan bulat!',
          'Dalam kompetisi matematika, jawaban benar diberi skor +4, salah -2, tidak dijawab -1. Jika Raka menjawab 18 benar, 5 salah, dan 2 kosong, berapakah total skornya?',
        ],
        kesimpulanSiswa:
          'Tuliskan aturan penting yang kalian temukan saat mengurangkan dan mengalikan bilangan negatif:',
      },
      'tp-7-2': {
        tpId: 'tp-7-2',
        judul: 'LKPD 7.2 — Konversi & Operasi Pecahan dalam Masalah Sehari-hari',
        petunjukKerja:
          '1. Kerjakan secara berkelompok maksimal 4 siswa.\n2. Tunjukkan proses perhitungan secara runtut.\n3. Periksa kembali satuan pada setiap jawaban akhir.',
        stimulasi:
          'Ibu membeli 2 1/2 kg beras, 1,75 kg gula pasir, dan 3/4 kg tepung terigu. Berapa kilogram total seluruh belanjaan Ibu?',
        aktivitasKelompok: [
          'Ubahlah seluruh berat belanjaan ke dalam bentuk pecahan biasa, lalu jumlahkan.',
          'Ubahlah seluruh berat belanjaan ke dalam bentuk desimal, lalu jumlahkan kembali.',
          'Bandingkan kedua cara tersebut: cara mana yang lebih efisien menurut kelompok kalian? Jelaskan.',
        ],
        soalLatihan: [
          'Sederhanakan hasil dari 3/4 + 2/5 - 1/2 = ...',
          'Sebuah pita sepanjang 4,5 meter dipotong menjadi beberapa bagian sama panjang masing-masing 0,75 meter. Berapa banyak potongan pita yang diperoleh?',
          'Harga sebuah tas Rp180.000 mendapat diskon 15%. Berapa rupiah yang harus dibayar?',
        ],
        kesimpulanSiswa:
          'Bagaimana strategi kelompok kalian saat menghadapi operasi campuran pecahan dan desimal?',
      },
      'tp-7-3': {
        tpId: 'tp-7-3',
        judul: 'LKPD 7.3 — Rasio, Skala Denah, dan Perbandingan',
        petunjukKerja:
          '1. Gunakan penggaris dan meteran dengan teliti.\n2. Pastikan satuan panjang telah disamakan ke sentimeter sebelum menghitung skala.',
        stimulasi:
          'Jarak dua kota pada peta berskala 1 : 250.000 adalah 6 cm. Berapa kilometer jarak sebenarnya kedua kota tersebut?',
        aktivitasKelompok: [
          'Ukurlah panjang dan lebar papan tulis kelas dalam sentimeter.',
          'Gambarlah sketsa papan tulis tersebut pada lembar kerja menggunakan skala 1 : 20.',
          'Identifikasi mana yang termasuk perbandingan senilai dan berbalik nilai dari 3 kasus yang diberikan guru.',
        ],
        soalLatihan: [
          'Jika 4 liter bensin cukup untuk menempuh jarak 128 km, berapa liter bensin yang dibutuhkan untuk jarak 224 km?',
          'Suatu proyek selesai dalam 18 hari oleh 10 pekerja. Jika proyek harus selesai dalam 12 hari, berapa pekerja yang dibutuhkan?',
        ],
        kesimpulanSiswa:
          'Tuliskan perbedaan utama antara perbandingan senilai dan perbandingan berbalik nilai:',
      },
      'tp-7-4': {
        tpId: 'tp-7-4',
        judul: 'LKPD 7.4 — Memodelkan Masalah dengan Bentuk Aljabar',
        petunjukKerja:
          '1. Amati pola gambar secara teliti.\n2. Identifikasi variabel, koefisien, dan konstanta sebelum menyederhanakan bentuk aljabar.',
        stimulasi:
          'Andi membeli 4 kotak pensil dan 3 pensil satuan. Jika setiap kotak berisi x pensil, tuliskan ekspresi aljabar total pensil Andi!',
        aktivitasKelompok: [
          'Tentukan variabel, koefisien, dan konstanta dari bentuk aljabar 5a - 3b + 12.',
          'Kelompokkan suku sejenis dan sederhanakan: (6x + 4y - 2) + (3x - 7y + 9).',
          'Jabarkan perkalian menggunakan sifat distributif: 4(2p - 3q + 5).',
        ],
        soalLatihan: [
          'Sederhanakan: 8m - 5n + 3m + 9n - 4 = ...',
          'Sebuah persegi panjang memiliki panjang (3x + 2) cm dan lebar (x + 5) cm. Tentukan kelilingnya dalam variabel x!',
        ],
        kesimpulanSiswa: 'Syarat dua suku aljabar dapat dijumlahkan atau dikurangkan adalah:',
      },
    },
    questions: [
      {
        id: 'q-1',
        tpId: 'tp-7-1',
        tpCode: '7.1',
        category: 'harian',
        type: 'PG',
        cognitiveLevel: 'C2',
        indicator: 'Menentukan hasil operasi campuran penjumlahan dan pengurangan bilangan bulat',
        stem: 'Hasil dari (-18) + 25 - (-7) adalah ...',
        options: ['A. 0', 'B. 14', 'C. -14', 'D. 36'],
        answerKey: 'B',
        explanation: '(-18) + 25 = 7, lalu 7 - (-7) = 7 + 7 = 14.',
        weight: 20,
      },
      {
        id: 'q-2',
        tpId: 'tp-7-1',
        tpCode: '7.1',
        category: 'harian',
        type: 'Uraian',
        cognitiveLevel: 'C3',
        indicator: 'Menyelesaikan masalah kontekstual skor ujian menggunakan operasi bilangan bulat',
        stem: 'Dalam lomba cerdas cermat, jawaban benar bernilai +4, salah -2, dan tidak dijawab -1. Dari 25 soal, Bunga menjawab 19 benar dan 4 salah. Hitunglah total skor Bunga!',
        answerKey: '66',
        explanation: 'Tidak dijawab = 25 - 19 - 4 = 2. Skor = (19×4) + (4×-2) + (2×-1) = 76 - 8 - 2 = 66.',
        weight: 30,
      },
      {
        id: 'q-3',
        tpId: 'tp-7-2',
        tpCode: '7.2',
        category: 'harian',
        type: 'PG',
        cognitiveLevel: 'C3',
        indicator: 'Menghitung hasil operasi penjumlahan dan pengurangan pecahan berbeda penyebut',
        stem: 'Hasil dari 3/4 + 2/3 - 1/2 adalah ...',
        options: ['A. 5/12', 'B. 7/12', 'C. 11/12', 'D. 13/12'],
        answerKey: 'C',
        explanation: 'Samakan penyebut 12: 9/12 + 8/12 - 6/12 = 11/12.',
        weight: 20,
      },
      {
        id: 'q-4',
        tpId: 'tp-7-1',
        tpCode: '7.1',
        category: 'sumatif',
        type: 'PG',
        cognitiveLevel: 'C3',
        indicator: 'Menyelesaikan perubahan suhu menggunakan operasi bilangan bulat',
        stem: 'Suhu di dalam freezer adalah -6°C. Saat listrik padam, suhu naik 2°C setiap 15 menit. Setelah 1 jam, suhu di dalam freezer menjadi ...',
        options: ['A. -2°C', 'B. 0°C', 'C. 2°C', 'D. 4°C'],
        answerKey: 'C',
        explanation: '1 jam = 4 kali 15 menit. Kenaikan = 4 × 2 = 8°C. Suhu akhir = -6 + 8 = 2°C.',
        weight: 20,
      },
      {
        id: 'q-5',
        tpId: 'tp-7-2',
        tpCode: '7.2',
        category: 'sumatif',
        type: 'PG',
        cognitiveLevel: 'C3',
        indicator: 'Menyelesaikan masalah pembagian bilangan desimal dalam konteks pengukuran',
        stem: 'Seutas tali sepanjang 6,4 meter akan dipotong menjadi beberapa bagian masing-masing sepanjang 0,8 meter. Banyak potongan tali yang terbentuk adalah ...',
        options: ['A. 6 potong', 'B. 8 potong', 'C. 10 potong', 'D. 12 potong'],
        answerKey: 'B',
        explanation: '6,4 : 0,8 = 64 : 8 = 8 potong.',
        weight: 20,
      },
      {
        id: 'q-6',
        tpId: 'tp-7-3',
        tpCode: '7.3',
        category: 'sumatif',
        type: 'Uraian',
        cognitiveLevel: 'C4',
        indicator: 'Menganalisis masalah perbandingan berbalik nilai pada waktu penyelesaian pekerjaan',
        stem: 'Pembangunan taman sekolah direncanakan selesai dalam 24 hari oleh 12 pekerja. Jika pihak sekolah ingin pekerjaan selesai dalam 16 hari, berapa tambahan pekerja yang diperlukan?',
        answerKey: '6 pekerja tambahan',
        explanation: 'Total pekerja dibutuhkan = (24 × 12) / 16 = 18 pekerja. Tambahan = 18 - 12 = 6 pekerja.',
        weight: 30,
      },
      {
        id: 'q-7',
        tpId: 'tp-7-4',
        tpCode: '7.4',
        category: 'sumatif',
        type: 'Uraian',
        cognitiveLevel: 'C3',
        indicator: 'Menyederhanakan operasi pengurangan dua bentuk aljabar',
        stem: 'Tentukan hasil pengurangan (5x - 3y + 7) oleh (2x + 4y - 5)!',
        answerKey: '3x - 7y + 12',
        explanation: '(5x - 2x) + (-3y - 4y) + (7 - (-5)) = 3x - 7y + 12.',
        weight: 30,
      },
      {
        id: 'q-8',
        tpId: 'tp-7-1',
        tpCode: '7.1',
        category: 'sts',
        type: 'PG',
        cognitiveLevel: 'C2',
        indicator: 'Mengurutkan bilangan bulat positif dan negatif dari yang terkecil',
        stem: 'Urutan bilangan bulat berikut dari yang terkecil ke terbesar yang benar adalah ...',
        options: [
          'A. -12, -5, 0, 3, 9',
          'B. -5, -12, 0, 3, 9',
          'C. 0, -5, -12, 3, 9',
          'D. 9, 3, 0, -5, -12',
        ],
        answerKey: 'A',
        explanation: 'Semakin ke kiri pada garis bilangan, nilainya semakin kecil: -12 < -5 < 0 < 3 < 9.',
        weight: 25,
      },
      {
        id: 'q-9',
        tpId: 'tp-7-2',
        tpCode: '7.2',
        category: 'sts',
        type: 'PG',
        cognitiveLevel: 'C3',
        indicator: 'Menghitung harga setelah potongan diskon persen',
        stem: 'Sebuah buku referensi berharga Rp120.000 mendapat diskon 20%. Harga yang harus dibayar setelah diskon adalah ...',
        options: ['A. Rp84.000', 'B. Rp96.000', 'C. Rp100.000', 'D. Rp108.000'],
        answerKey: 'B',
        explanation: 'Diskon = 20% × 120.000 = 24.000. Harga bayar = 120.000 - 24.000 = Rp96.000.',
        weight: 25,
      },
      {
        id: 'q-10',
        tpId: 'tp-7-3',
        tpCode: '7.3',
        category: 'sas',
        type: 'PG',
        cognitiveLevel: 'C3',
        indicator: 'Menentukan jarak sebenarnya berdasarkan skala peta',
        stem: 'Jarak Kota A dan Kota B pada peta berskala 1 : 400.000 adalah 7,5 cm. Jarak sebenarnya kedua kota tersebut adalah ...',
        options: ['A. 25 km', 'B. 30 km', 'C. 35 km', 'D. 40 km'],
        answerKey: 'B',
        explanation: 'Jarak sebenarnya = 7,5 × 400.000 cm = 3.000.000 cm = 30 km.',
        weight: 25,
      },
      {
        id: 'q-11',
        tpId: 'tp-7-4',
        tpCode: '7.4',
        category: 'sas',
        type: 'Uraian',
        cognitiveLevel: 'C4',
        indicator: 'Memodelkan keliling bangun datar dalam bentuk aljabar dan mencari nilainya',
        stem: 'Sebuah kebun berbentuk persegi panjang memiliki panjang (4x + 3) m dan lebar (2x - 1) m. Tentukan bentuk aljabar keliling kebun tersebut, lalu hitung kelilingnya jika x = 5!',
        answerKey: 'Keliling = 12x + 4; untuk x = 5 keliling = 64 meter',
        explanation: 'K = 2((4x + 3) + (2x - 1)) = 2(6x + 2) = 12x + 4. Jika x = 5, K = 12(5) + 4 = 64 m.',
        weight: 25,
      },
    ],
  },
  {
    key: 'ipa-7',
    label: 'Ilmu Pengetahuan Alam (IPA) · Kelas VII (Fase D)',
    subject: 'Ilmu Pengetahuan Alam (IPA)',
    phase: 'Fase D',
    gradeLevel: 'VII',
    jpPerWeek: 5,
    cpText:
      'Peserta didik mampu melakukan pengukuran terhadap aspek fisis yang ditemui serta memanfaatkan ragam gerak dan gaya, memahami hubungan konsep kalor dan suhu, serta mengidentifikasi klasifikasi makhluk hidup dan interaksi ekosistem secara ilmiah.',
    tps: [
      {
        id: 'tp-ipa-1',
        code: '7.1',
        title: 'Hakikat ilmu sains dan pengukuran',
        description:
          'Peserta didik mampu merancang percobaan sederhana dan melakukan pengukuran besaran pokok menggunakan alat ukur baku dengan tepat.',
        topic: 'Metode Ilmiah & Pengukuran',
        jp: 12,
        semester: 1,
        profilPelajar: 'Bernalar Kritis, Mandiri',
        assessmentMethod: 'Praktik pengukuran jangka sorong & neraca, tes tertulis',
        learningActivities: 'Praktikum mengukur panjang, massa, volume benda tidak beraturan di laboratorium.',
        resources: 'Buku IPA Kelas VII, Mistar, Jangka Sorong, Gelas Ukur',
        promesWeeks: [1, 2, 3, 4],
      },
      {
        id: 'tp-ipa-2',
        code: '7.2',
        title: 'Zat dan perubahannya',
        description:
          'Peserta didik mampu membedakan wujud zat, perubahan fisika dan kimia, serta menghitung massa jenis benda.',
        topic: 'Wujud Zat, Massa Jenis & Perubahan Zat',
        jp: 12,
        semester: 1,
        profilPelajar: 'Gotong Royong, Bernalar Kritis',
        assessmentMethod: 'Laporan praktikum, kuis formatif',
        learningActivities: 'Eksperimen pencairan lilin, pembakaran kertas, dan pengukuran massa jenis kubus logam.',
        resources: 'Lab IPA, Buku Siswa, LKPD Perubahan Zat',
        promesWeeks: [5, 6, 7, 8],
      },
      {
        id: 'tp-ipa-3',
        code: '7.3',
        title: 'Suhu, kalor, dan pemuaian',
        description:
          'Peserta didik mampu mengonversi skala termometer, menjelaskan perpindahan kalor, serta menganalisis fenomena pemuaian dalam kehidupan.',
        topic: 'Suhu, Kalor & Pemuaian',
        jp: 10,
        semester: 1,
        profilPelajar: 'Bernalar Kritis, Kreatif',
        assessmentMethod: 'Tes sumatif, observasi diskusi',
        learningActivities: 'Pengukuran suhu air hangat-dingin, demonstrasi konduksi/konveksi/radiasi.',
        resources: 'Termometer, Pembakar Spiritus, Buku Paket IPA',
        promesWeeks: [9, 10, 11, 12],
      },
      {
        id: 'tp-ipa-4',
        code: '7.4',
        title: 'Gerak dan gaya',
        description:
          'Peserta didik mampu menghitung kelajuan benda dan menerapkan Hukum Newton pada peristiwa gerak sehari-hari.',
        topic: 'Gerak Lurus & Hukum Newton',
        jp: 10,
        semester: 1,
        profilPelajar: 'Mandiri, Bernalar Kritis',
        assessmentMethod: 'Tes tertulis, proyek mini kereta dorong',
        learningActivities: 'Pengukuran waktu tempuh mobil mainan, analisis gaya gesek dan resultan gaya.',
        resources: 'Stopwatch, Dinamometer, LKPD Gerak & Gaya',
        promesWeeks: [13, 14, 15, 16],
      },
    ],
    modulAjarMap: {
      'tp-ipa-1': {
        tpId: 'tp-ipa-1',
        kompetensiAwal: 'Peserta didik mengenal satuan panjang (cm, m) dan satuan massa (gram, kg).',
        saranaPrasarana: 'Laboratorium IPA, penggaris, neraca lengan, gelas ukur, LKPD.',
        modelPembelajaran: 'Inquiry Lab Learning',
        pertanyaanPemantik: 'Mengapa hasil pengukuran panjang meja dengan jengkal tangan setiap orang berbeda?',
        pendahuluan: 'Salam, doa, presensi, dan demonstrasi pengukuran meja dengan jengkal vs mistar.',
        kegiatanInti:
          '1. Siswa mengamati besaran pokok dan satuan SI.\n2. Praktikum kelompok mengukur 4 benda dengan mistar, neraca, dan gelas ukur.\n3. Pencatatan hasil pengukuran lengkap dengan ketidakpastian dan konversi satuan.\n4. Presentasi kelompok dan verifikasi pembacaan skala.',
        penutup: 'Kesimpulan pentingnya satuan baku internasional, refleksi praktikum, dan penutupan.',
        asesmenDiagnostik: 'Kuis lisan mengenal nama alat ukur panjang dan waktu.',
        asesmenFormatif: 'Rubrik keterampilan praktikum dan ketepatan konversi satuan pada LKPD.',
        pengayaanRemedial: 'Pengayaan: Pembacaan mikrometer sekrup.\nRemedial: Latihan membaca skala mistar & neraca.',
        refleksiGuru: 'Tekankan posisi mata tegak lurus skala untuk menghindari kesalahan paralaks.',
      },
    },
    lkpdMap: {
      'tp-ipa-1': {
        tpId: 'tp-ipa-1',
        judul: 'LKPD IPA 7.1 — Praktikum Pengukuran Besaran Pokok',
        petunjukKerja: '1. Gunakan alat ukur laboratorium secara hati-hati.\n2. Catat angka dan satuannya dengan lengkap.',
        stimulasi: 'Bagaimana cara menentukan volume sebutir batu yang bentuknya tidak beraturan?',
        aktivitasKelompok: [
          'Ukur panjang, lebar, dan tinggi balok kayu menggunakan mistar.',
          'Timbang massa batu kecil menggunakan neraca.',
          'Ukur volume batu dengan metode celup pada gelas ukur berisi 50 mL air.',
        ],
        soalLatihan: [
          'Konversikan 2,5 km menjadi meter dan 450 gram menjadi kilogram!',
          'Sebutkan 5 besaran pokok beserta satuan SI dan alat ukurnya!',
        ],
        kesimpulanSiswa: 'Pengukuran yang akurat memerlukan satuan baku karena:',
      },
    },
    questions: [
      {
        id: 'q-ipa-1',
        tpId: 'tp-ipa-1',
        tpCode: '7.1',
        category: 'sumatif',
        type: 'PG',
        cognitiveLevel: 'C2',
        indicator: 'Mengidentifikasi pasangan besaran pokok dan satuan SI yang tepat',
        stem: 'Pasangan besaran pokok dan satuan Sistem Internasional (SI) yang benar adalah ...',
        options: ['A. Massa — gram', 'B. Panjang — sentimeter', 'C. Waktu — sekon', 'D. Suhu — celcius'],
        answerKey: 'C',
        explanation: 'Dalam SI, satuan waktu adalah sekon, massa kilogram, panjang meter, dan suhu kelvin.',
        weight: 25,
      },
      {
        id: 'q-ipa-2',
        tpId: 'tp-ipa-2',
        tpCode: '7.2',
        category: 'sts',
        type: 'Uraian',
        cognitiveLevel: 'C3',
        indicator: 'Menghitung massa jenis suatu benda padat',
        stem: 'Sebuah balok logam bermassa 400 gram memiliki volume 50 cm³. Hitunglah massa jenis logam tersebut!',
        answerKey: '8 g/cm³',
        explanation: 'ρ = m / V = 400 g / 50 cm³ = 8 g/cm³.',
        weight: 25,
      },
      {
        id: 'q-ipa-3',
        tpId: 'tp-ipa-3',
        tpCode: '7.3',
        category: 'sas',
        type: 'PG',
        cognitiveLevel: 'C3',
        indicator: 'Mengonversi suhu dari skala Celcius ke skala Fahrenheit',
        stem: 'Suhu air hangat terukur 40°C. Jika dinyatakan dalam skala Fahrenheit, suhunya adalah ...',
        options: ['A. 72°F', 'B. 96°F', 'C. 104°F', 'D. 112°F'],
        answerKey: 'C',
        explanation: 'F = (9/5 × 40) + 32 = 72 + 32 = 104°F.',
        weight: 25,
      },
    ],
  },
  {
    key: 'bindo-7',
    label: 'Bahasa Indonesia · Kelas VII (Fase D)',
    subject: 'Bahasa Indonesia',
    phase: 'Fase D',
    gradeLevel: 'VII',
    jpPerWeek: 6,
    cpText:
      'Peserta didik memiliki kemampuan berbahasa untuk berkomunikasi dan bernalar sesuai tujuan, konteks sosial, dan akademis. Peserta didik mampu memahami, mengolah, dan menyajikan informasi dari teks deskripsi, teks naratif fantasi, teks prosedur, serta teks berita secara runtut dan santun.',
    tps: [
      {
        id: 'tp-bi-1',
        code: '7.1',
        title: 'Memahami dan menulis teks deskripsi',
        description:
          'Peserta didik mampu menganalisis struktur, kebahasaan, dan menyusun teks deskripsi objek wisata/lingkungan sekolah dengan diksi konkret.',
        topic: 'Teks Deskripsi',
        jp: 14,
        semester: 1,
        profilPelajar: 'Kreatif, Berkebinekaan Global',
        assessmentMethod: 'Produk tulisan teks deskripsi, rubrik penyuntingan',
        learningActivities: 'Observasi taman sekolah, identifikasi kalimat perincian & majas, penulisan teks deskripsi.',
        resources: 'Buku Bahasa Indonesia VII, KBBI Daring, LKPD Deskripsi',
        promesWeeks: [1, 2, 3, 4],
      },
      {
        id: 'tp-bi-2',
        code: '7.2',
        title: 'Teks cerita fantasi & puisi rakyat',
        description:
          'Peserta didik mampu mengidentifikasi unsur intrinsik cerita fantasi serta mencipta cerita imajinatif yang padu.',
        topic: 'Cerita Fantasi & Puisi Rakyat',
        jp: 12,
        semester: 1,
        profilPelajar: 'Kreatif, Mandiri',
        assessmentMethod: 'Analisis unsur cerita, proyek cerpen fantasi',
        learningActivities: 'Membaca cerita fantasi Nusantara, memetakan alur & tokoh, menulis draf cerita.',
        resources: 'Antologi Cerita Fantasi, Buku Paket',
        promesWeeks: [5, 6, 7, 8],
      },
      {
        id: 'tp-bi-3',
        code: '7.3',
        title: 'Menyajikan teks prosedur',
        description:
          'Peserta didik mampu menyusun teks prosedur lisan dan tulis dengan kalimat perintah, keterangan cara, dan urutan logis.',
        topic: 'Teks Prosedur',
        jp: 12,
        semester: 1,
        profilPelajar: 'Mandiri, Gotong Royong',
        assessmentMethod: 'Unjuk kerja demonstrasi, teks prosedur bergambar',
        learningActivities: 'Menganalisis resep sehat & panduan kerajinan, menulis teks prosedur poster.',
        resources: 'Infografis Prosedur, Buku Siswa, LKPD',
        promesWeeks: [9, 10, 11, 12],
      },
      {
        id: 'tp-bi-4',
        code: '7.4',
        title: 'Menelaah dan menulis teks berita',
        description:
          'Peserta didik mampu menemukan unsur ADIKSIMBA dalam berita serta menyusun laporan berita sekolah yang objektif.',
        topic: 'Teks Berita & Literasi Informasi',
        jp: 12,
        semester: 1,
        profilPelajar: 'Bernalar Kritis, Mandiri',
        assessmentMethod: 'Tes sumatif, laporan liputan kegiatan sekolah',
        learningActivities: 'Membedakan fakta dan opini, wawancara singkat warga sekolah, menulis berita.',
        resources: 'Surat Kabar Pelajar, Buku Paket Bahasa Indonesia VII',
        promesWeeks: [13, 14, 15, 16],
      },
    ],
    modulAjarMap: {
      'tp-bi-1': {
        tpId: 'tp-bi-1',
        kompetensiAwal: 'Peserta didik mampu menulis paragraf sederhana dengan tanda baca dasar.',
        saranaPrasarana: 'Foto destinasi Nusantara, papan tulis, KBBI, LKPD.',
        modelPembelajaran: 'Genre Based Approach (Pemodelan & Konstruksi Mandiri)',
        pertanyaanPemantik: 'Bagaimana membuat pembaca seolah ikut melihat dan merasakan suasana tempat yang kita ceritakan?',
        pendahuluan: 'Salam, doa, presensi, dan pembacaan 1 paragraf deskripsi wisata yang menggugah pancaindra.',
        kegiatanInti:
          '1. Menelaah struktur identifikasi dan deskripsi bagian.\n2. Menandai kalimat perincian dan kata konkret.\n3. Mengamati sudut favorit sekolah dan menyusun kerangka karangan.\n4. Menulis dan saling menyunting ejaan EYD V.',
        penutup: 'Pembacaan 2 karya terbaik, refleksi manfaat diksi indrawi, penutup.',
        asesmenDiagnostik: 'Membedakan kalimat umum dan kalimat perincian.',
        asesmenFormatif: 'Rubrik struktur teks, kelengkapan perincian pancaindra, dan ketepatan EYD.',
        pengayaanRemedial: 'Pengayaan: Menyusun deskripsi wisata daerah dalam bentuk brosur.\nRemedial: Melengkapi paragraf rumpang.',
        refleksiGuru: 'Dorong siswa memilih kata sifat yang spesifik, bukan hanya kata "bagus" atau "indah".',
      },
    },
    lkpdMap: {
      'tp-bi-1': {
        tpId: 'tp-bi-1',
        judul: 'LKPD 7.1 — Melukis Suasana Lewat Teks Deskripsi',
        petunjukKerja: '1. Bacalah teks model dengan saksama.\n2. Gunakan ejaan EYD V yang benar.',
        stimulasi: 'Bayangkan kamu sedang memandu wisatawan mengenal perpustakaan sekolah kita.',
        aktivitasKelompok: [
          'Temukan 3 kalimat yang melibatkan indra penglihatan dan 2 kalimat indra pendengaran.',
          'Ubah kalimat umum "Taman sekolah sangat indah" menjadi 3 kalimat perincian.',
        ],
        soalLatihan: [
          'Tuliskan paragraf identifikasi dan deskripsi bagian tentang ruang kelasmu (minimal 2 paragraf)!',
        ],
        kesimpulanSiswa: 'Ciri utama teks deskripsi yang kuat adalah:',
      },
    },
    questions: [
      {
        id: 'q-bi-1',
        tpId: 'tp-bi-1',
        tpCode: '7.1',
        category: 'sumatif',
        type: 'PG',
        cognitiveLevel: 'C2',
        indicator: 'Mengidentifikasi bagian struktur teks deskripsi',
        stem: 'Bagian teks deskripsi yang berisi pengenalan nama objek, lokasi, dan gambaran umum disebut ...',
        options: ['A. Orientasi', 'B. Identifikasi', 'C. Deskripsi bagian', 'D. Simpulan'],
        answerKey: 'B',
        explanation: 'Identifikasi memuat pengenalan objek dan gambaran umum sebelum masuk ke deskripsi bagian.',
        weight: 25,
      },
      {
        id: 'q-bi-2',
        tpId: 'tp-bi-3',
        tpCode: '7.3',
        category: 'sts',
        type: 'Uraian',
        cognitiveLevel: 'C3',
        indicator: 'Menyusun langkah teks prosedur menggunakan kalimat imperatif',
        stem: 'Tuliskan 4 langkah teks prosedur cara mencuci tangan yang benar menggunakan kalimat perintah yang efektif!',
        answerKey: '1. Basahi tangan dengan air mengalir. 2. Tuangkan sabun secukupnya dan gosok telapak serta sela jari. 3. Bilas hingga bersih. 4. Keringkan dengan tisu atau handuk bersih.',
        explanation: 'Menggunakan kata kerja imperatif (basahi, tuangkan, bilas, keringkan) dan urutan kronologis.',
        weight: 25,
      },
      {
        id: 'q-bi-3',
        tpId: 'tp-bi-4',
        tpCode: '7.4',
        category: 'sas',
        type: 'PG',
        cognitiveLevel: 'C2',
        indicator: 'Menentukan unsur berita ADIKSIMBA',
        stem: 'Unsur berita yang menjelaskan alasan atau latar belakang terjadinya suatu peristiwa adalah ...',
        options: ['A. Di mana', 'B. Kapan', 'C. Mengapa', 'D. Siapa'],
        answerKey: 'C',
        explanation: 'Unsur "Mengapa" menjawab sebab atau latar belakang terjadinya peristiwa.',
        weight: 25,
      },
    ],
  },
];

export function createSeedStudents(rombel: string, tps: LearningObjective[], prefix = '2607'): Student[] {
  const names: Array<{ name: string; gender: 'L' | 'P'; baseScores: number[]; sts: number; sas: number; wa: string }> = [
    { name: 'Andi Pratama', gender: 'L', baseScores: [86, 84, 90, 88], sts: 87, sas: 89, wa: '081211001001' },
    { name: 'Bunga Lestari', gender: 'P', baseScores: [78, 80, 70, 74], sts: 74, sas: 75, wa: '081211001002' },
    { name: 'Candra Wibowo', gender: 'L', baseScores: [92, 90, 94, 95], sts: 92, sas: 94, wa: '081211001003' },
    { name: 'Dewi Anggraini', gender: 'P', baseScores: [81, 85, 84, 82], sts: 83, sas: 85, wa: '081211001004' },
    { name: 'Eko Saputra', gender: 'L', baseScores: [88, 87, 85, 86], sts: 86, sas: 88, wa: '081211001005' },
    { name: 'Farah Nabila', gender: 'P', baseScores: [94, 91, 89, 93], sts: 91, sas: 92, wa: '081211001006' },
    { name: 'Gilang Ramadhan', gender: 'L', baseScores: [74, 72, 76, 70], sts: 72, sas: 74, wa: '081211001007' },
    { name: 'Hana Permata', gender: 'P', baseScores: [85, 88, 87, 89], sts: 86, sas: 88, wa: '081211001008' },
  ];

  return names.map((item, idx) => {
    const tpScores: Record<string, number> = {};
    tps.forEach((tp, tpIdx) => {
      if (tp.semester === 1) {
        tpScores[tp.id] = item.baseScores[tpIdx % item.baseScores.length];
      }
    });
    const nis = `${prefix}${String(idx + 1).padStart(3, '0')}`;
    const nisn = `009${nis.replace(/\D/g, '').padStart(7, '0').slice(-7)}`;
    return {
      id: `stu-${prefix}-${rombel.replace(/\s+/g, '-').toLowerCase()}-${idx + 1}`,
      nis,
      nisn,
      name: item.name,
      gender: item.gender,
      rombel,
      qrCode: `QR-${nis}`,
      parentWa: item.wa,
      tpScores,
      stsScore: item.sts,
      sasScore: item.sas,
    };
  });
}

export function createInitialAppState(
  presetKey = 'matematika-7',
  schoolId = 'smp-nusantara-mandiri',
  profilePatch?: Partial<SchoolProfile>
): AppState {
  const preset = SUBJECT_PRESETS.find((p) => p.key === presetKey) ?? SUBJECT_PRESETS[0];
  const initialRombel = `${preset.gradeLevel} A`;
  const nisPrefix = schoolId === 'smp-nusantara-mandiri' ? '2607' : '2610';
  const students = createSeedStudents(initialRombel, preset.tps, nisPrefix);

  const buildAtt = (absentIdx: number, status: 'S' | 'I' | 'A') => {
    const rec: Record<string, 'H' | 'S' | 'I' | 'A'> = {};
    students.forEach((s, idx) => {
      rec[s.id] = idx === absentIdx ? status : 'H';
    });
    return rec;
  };

  return {
    schoolId,
    profile: { ...DEFAULT_SCHOOL_PROFILE, ...profilePatch },
    classMeta: {
      subject: preset.subject,
      phase: preset.phase,
      gradeLevel: preset.gradeLevel,
      activeRombel: initialRombel,
      rombels: [initialRombel],
      semester: 'Ganjil',
      academicYear: '2026/2027',
      kktp: 75,
      effectiveWeeks: 16,
      jpPerWeek: preset.jpPerWeek,
    },
    cpText: preset.cpText,
    tps: preset.tps.map((t) => ({ ...t, promesWeeks: [...t.promesWeeks] })),
    modulAjarMap: { ...preset.modulAjarMap },
    lkpdMap: { ...preset.lkpdMap },
    questions: preset.questions.map((q) => ({ ...q, options: q.options ? [...q.options] : undefined })),
    students,
    attendance: [
      { date: '2026-07-20', rombel: initialRombel, records: buildAtt(6, 'S') },
      { date: '2026-08-14', rombel: initialRombel, records: buildAtt(-1, 'S') },
      {
        date: '2026-09-18',
        rombel: initialRombel,
        records: { ...buildAtt(6, 'A'), ...(students[1] ? { [students[1].id]: 'I' as const } : {}) },
      },
      { date: '2026-10-08', rombel: initialRombel, records: buildAtt(1, 'S') },
      { date: '2026-10-12', rombel: initialRombel, records: buildAtt(-1, 'S') },
    ],
    journals: [
      {
        id: 'jrn-1',
        date: '2026-10-08',
        rombel: initialRombel,
        period: 'Jam ke 1–2',
        tpCode: preset.tps[0]?.code ?? '7.1',
        material: preset.tps[0]?.title ?? 'Materi 1',
        activity: 'Eksplorasi konsep inti, diskusi kelompok LKPD, dan presentasi perwakilan kelas.',
        attendanceNote: '1 siswa sakit (Bunga Lestari), 7 siswa hadir aktif.',
        reflection: 'Sebagian besar siswa cepat memahami contoh kontekstual; perlu latihan tambahan soal cerita.',
      },
      {
        id: 'jrn-2',
        date: '2026-10-12',
        rombel: initialRombel,
        period: 'Jam ke 3–4',
        tpCode: preset.tps[1]?.code ?? '7.2',
        material: preset.tps[1]?.title ?? 'Materi 2',
        activity: 'Diskusi kelompok, latihan soal 1–5, dan kuis evaluasi pemahaman.',
        attendanceNote: '1 siswa izin (Gilang Ramadhan), 7 siswa hadir.',
        reflection: 'Diskusi berlangsung kondusif; ketepatan pengerjaan latihan mencapai 88%.',
      },
    ],
    cbtExams: [
      {
        id: `cbt-${schoolId}-1`,
        title: `Asesmen Sumatif ${preset.subject} Bab 1–2`,
        subject: preset.subject,
        rombel: initialRombel,
        token: schoolId === 'smp-nusantara-mandiri' ? 'MTK7A26' : 'IPA7A26',
        durationMinutes: 45,
        status: 'active',
        questionIds: preset.questions.slice(0, 5).map((q) => q.id),
        createdAt: '2026-10-10',
      },
    ],
    cbtSubmissions: [
      {
        id: `cbtsub-${schoolId}-1`,
        examId: `cbt-${schoolId}-1`,
        studentId: students[2]?.id ?? 'stu-3',
        studentName: students[2]?.name ?? 'Candra Wibowo',
        rombel: initialRombel,
        answers: {},
        score: 90,
        correctCount: 4,
        totalQuestions: 5,
        submittedAt: '2026-10-11 09:42',
      },
    ],
    homeworks: [
      {
        id: `hw-${schoolId}-1`,
        title: `PR Latihan ${preset.tps[0]?.title ?? 'Bab 1'}`,
        subject: preset.subject,
        rombel: initialRombel,
        description:
          'Kerjakan 3 soal kontekstual pada buku siswa halaman 24, tuliskan langkah penyelesaian secara runtut lalu kumpulkan di portal ini.',
        dueDate: '2026-10-19',
        status: 'open',
        createdAt: '2026-10-12',
      },
      {
        id: `hw-${schoolId}-2`,
        title: `Ringkasan Materi ${preset.tps[1]?.title ?? 'Bab 2'}`,
        subject: preset.subject,
        rombel: initialRombel,
        description:
          'Buat ringkasan rumus/konsep utama beserta 2 contoh soal dari kehidupan sehari-hari.',
        dueDate: '2026-10-24',
        status: 'open',
        createdAt: '2026-10-12',
      },
    ],
    homeworkSubmissions: [
      {
        id: `hwsub-${schoolId}-1`,
        homeworkId: `hw-${schoolId}-1`,
        studentId: students[2]?.id ?? 'stu-3',
        studentName: students[2]?.name ?? 'Candra Wibowo',
        rombel: initialRombel,
        answerText:
          '1. (-15) + 28 - (-12) = 25.\n2. Posisi akhir penyelam = -14 + 6 = -8 meter di bawah permukaan laut.\n3. Skor total = (18×4) + (5×-2) + (2×-1) = 60.',
        grade: 94,
        teacherFeedback: 'Langkah penyelesaian sangat runtut dan tepat.',
        status: 'graded',
        submittedAt: '2026-10-12 15:20',
      },
    ],
    messages: [
      {
        id: `msg-${schoolId}-1`,
        schoolId,
        studentId: students[1]?.id ?? 'stu-2',
        studentNisn: students[1]?.nisn ?? '0092607002',
        studentName: students[1]?.name ?? 'Bunga Lestari',
        rombel: initialRombel,
        category: 'Sakit',
        subject: 'Izin tidak masuk karena demam',
        body: 'Selamat pagi Ibu/Bapak Wali Kelas, saya mohon izin tidak dapat mengikuti pelajaran hari ini karena sedang demam dan beristirahat di rumah. Surat dokter menyusul besok.',
        waliKelasName: profilePatch?.teacherName ?? DEFAULT_SCHOOL_PROFILE.teacherName,
        waliKelasWa: profilePatch?.teacherWa ?? DEFAULT_SCHOOL_PROFILE.teacherWa,
        sentAt: '2026-10-08 06:45',
        status: 'dibalas',
        waliReply: 'Baik Bunga, semoga lekas sembuh. Materi hari ini nanti bisa dipelajari di Portal Siswa ya.',
        repliedAt: '2026-10-08 07:02',
      },
    ],
    selectedPresetKey: preset.key,
  };
}

export function createInitialMultiSchoolStore(): MultiSchoolStore {
  const school = createInitialAppState('matematika-7', 'smp-nusantara-mandiri');

  return {
    activeSchoolId: school.schoolId,
    activeRole: 'super_admin',
    activeStudentId: school.students[0]?.id ?? '',
    schools: [school],
    accounts: [
      {
        id: 'acc-core-admin',
        name: 'Admin Inti Sekolah',
        email: 'mimpioriza@gmail.com',
        role: 'super_admin',
        schoolId: school.schoolId,
        status: 'aktif',
      },
      {
        id: 'acc-kepsek',
        name: school.profile.principalName,
        email: 'kepsek@sekolah.sch.id',
        role: 'kepala_sekolah',
        schoolId: school.schoolId,
        status: 'aktif',
      },
      {
        id: 'acc-guru',
        name: school.profile.teacherName,
        email: 'guru@sekolah.sch.id',
        role: 'guru',
        schoolId: school.schoolId,
        rombel: school.classMeta.activeRombel,
        status: 'aktif',
      },
      {
        id: 'acc-siswa-1',
        name: school.students[0]?.name ?? 'Andi Pratama',
        email: 'andi.siswa@sekolah.sch.id',
        role: 'siswa',
        schoolId: school.schoolId,
        rombel: school.students[0]?.rombel ?? 'VII A',
        nisn: school.students[0]?.nisn ?? '0092607001',
        studentId: school.students[0]?.id,
        status: 'aktif',
      },
    ],
  };
}

