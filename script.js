/**
 * SengketaKu – script.js
 * Semua logika frontend: chatbot AI, wizard diagnosis, peta tahapan,
 * pembuat draf somasi, daftar periksa bukti, dan FAQ.
 *
 * Fungsi utama:
 *  - cariJawaban(teks)         → pencocokan kata kunci chatbot
 *  - tampilkanPesan(teks, role) → render bubble chat
 *  - hitungRekomendasiTahap()  → rekomendasi dari wizard
 *  - panggilAgenAI()           → titik sambungan ke API Langflow (kosong)
 */

'use strict';

/* ================================================================
   1. BASIS PENGETAHUAN CHATBOT (≥ 20 entri)
   Setiap entri: { keywords, jawaban, dasarHukum, langkahBerikutnya }
   ================================================================ */
const basisPengetahuan = [
  {
    keywords: ['somasi', 'surat somasi', 'teguran', 'peringatan'],
    jawaban: 'Somasi adalah surat teguran atau peringatan resmi kepada pihak yang melanggar kewajiban hukum. Somasi dikirim sebelum mengambil langkah hukum lebih lanjut dan memberi kesempatan penyelesaian damai.',
    dasarHukum: ['KUHPerdata Pasal 1238 (Ingebrekestelling)', 'KUHPerdata Pasal 1243'],
    langkahBerikutnya: 'Siapkan surat somasi berisi identitas pihak, uraian pelanggaran, tuntutan, dan batas waktu. Gunakan fitur Pembuat Draf Somasi di halaman ini.'
  },
  {
    keywords: ['mediasi', 'mediator', 'penengah', 'damai'],
    jawaban: 'Mediasi adalah proses penyelesaian sengketa dengan bantuan mediator (pihak ketiga netral). Mediasi bersifat sukarela, rahasia, dan lebih cepat dari persidangan. Jika berhasil, kesepakatan dituangkan dalam Akta Perdamaian.',
    dasarHukum: ['PERMA No. 1 Tahun 2016 tentang Prosedur Mediasi di Pengadilan', 'UU No. 30 Tahun 1999 Pasal 1 Ayat 10'],
    langkahBerikutnya: 'Ajukan permohonan mediasi kepada lembaga mediasi (BPSK, BANI, atau mediator pengadilan). Siapkan resume sengketa dan tawaran perdamaian.'
  },
  {
    keywords: ['negosiasi', 'musyawarah', 'mufakat', 'perundingan'],
    jawaban: 'Negosiasi adalah cara penyelesaian sengketa langsung antara kedua pihak tanpa perantara. Ini adalah jalur tercepat dan termurah. Dokumentasikan setiap kesepakatan secara tertulis.',
    dasarHukum: ['KUHPerdata Pasal 1320 (syarat sahnya perjanjian)', 'KUHPerdata Pasal 1338 (asas kebebasan berkontrak)'],
    langkahBerikutnya: 'Siapkan posisi tawar yang realistis. Jika negosiasi gagal, pertimbangkan mediasi atau konsiliasi.'
  },
  {
    keywords: ['gugatan', 'pengadilan', 'litigasi', 'hakim', 'PN'],
    jawaban: 'Gugatan perdata diajukan ke Pengadilan Negeri (PN) di domisili tergugat. Gugatan wajib memuat identitas para pihak, posita (fakta), dan petitum (tuntutan). Proses persidangan umumnya memakan waktu 6–24 bulan.',
    dasarHukum: ['HIR Pasal 118–245 (Hukum Acara Perdata)', 'KUHPerdata Pasal 1365 (perbuatan melawan hukum)'],
    langkahBerikutnya: 'Daftarkan gugatan ke kepaniteraan PN setempat. Siapkan surat kuasa jika menggunakan advokat, berkas gugatan, dan biaya panjar perkara.'
  },
  {
    keywords: ['arbitrase', 'bani', 'arbiter'],
    jawaban: 'Arbitrase adalah penyelesaian sengketa di luar pengadilan oleh arbiter yang dipilih para pihak. Putusan arbitrase bersifat final dan mengikat. BANI (Badan Arbitrase Nasional Indonesia) adalah lembaga arbitrase terkemuka di Indonesia.',
    dasarHukum: ['UU No. 30 Tahun 1999 tentang Arbitrase dan Alternatif Penyelesaian Sengketa', 'UU No. 30 Tahun 1999 Pasal 60 (putusan final dan mengikat)'],
    langkahBerikutnya: 'Periksa apakah kontrak Anda memuat klausul arbitrase. Jika ya, ajukan permohonan ke BANI atau lembaga arbitrase yang disepakati.'
  },
  {
    keywords: ['utang', 'hutang', 'piutang', 'pinjaman', 'debitur', 'kreditur'],
    jawaban: 'Sengketa utang piutang terjadi saat debitur gagal melunasi hutang sesuai perjanjian. Langkah awal adalah mengirim somasi. Jika tidak direspons, jalur pengadilan atau PKPU (Penundaan Kewajiban Pembayaran Utang) dapat ditempuh.',
    dasarHukum: ['KUHPerdata Pasal 1754–1773 (pinjam pakai dan pinjam meminjam)', 'UU No. 37 Tahun 2004 tentang Kepailitan dan PKPU', 'KUHPerdata Pasal 1238'],
    langkahBerikutnya: 'Kirim somasi tertulis ke debitur. Jika tidak direspons dalam 14 hari, pertimbangkan gugatan ke Pengadilan Negeri atau permohonan PKPU.'
  },
  {
    keywords: ['wanprestasi', 'ingkar janji', 'pelanggaran kontrak', 'cidera janji'],
    jawaban: 'Wanprestasi adalah tidak dipenuhinya kewajiban oleh salah satu pihak dalam perjanjian. Bentuknya: tidak melaksanakan sama sekali, terlambat, atau melaksanakan tapi tidak sempurna. Pihak yang dirugikan berhak menuntut ganti rugi.',
    dasarHukum: ['KUHPerdata Pasal 1234–1252 (tentang perikatan)', 'KUHPerdata Pasal 1239', 'KUHPerdata Pasal 1243 (ganti rugi akibat wanprestasi)'],
    langkahBerikutnya: 'Buktikan adanya perjanjian yang sah, kewajiban yang dilanggar, dan kerugian yang ditimbulkan. Kirim somasi terlebih dahulu sebelum menggugat.'
  },
  {
    keywords: ['sewa', 'menyewa', 'kontrak sewa', 'deposit', 'uang muka sewa', 'penyewa', 'pemilik'],
    jawaban: 'Sengketa sewa-menyewa sering terjadi terkait pemutusan sewa sepihak, deposit tidak dikembalikan, atau kondisi properti. Perjanjian sewa yang jelas secara tertulis adalah kunci perlindungan kedua pihak.',
    dasarHukum: ['KUHPerdata Pasal 1548–1600 (sewa-menyewa)', 'KUHPerdata Pasal 1565 (kewajiban penyewa)', 'KUHPerdata Pasal 1576 (sewa tidak hapus dengan penjualan)'],
    langkahBerikutnya: 'Periksa isi perjanjian sewa. Kirim somasi kepada pihak yang wanprestasi. Jika deposit tidak dikembalikan, ajukan gugatan ke Pengadilan Negeri.'
  },
  {
    keywords: ['tanah', 'sertifikat', 'kepemilikan tanah', 'batas tanah', 'sengketa tanah', 'shm', 'hgb'],
    jawaban: 'Sengketa tanah mencakup tumpang tindih kepemilikan, batas tanah, atau jual beli bermasalah. Penyelesaiannya dapat melalui mediasi di BPN, Pengadilan Negeri, atau PTUN (untuk sengketa sertifikat).',
    dasarHukum: ['UU No. 5 Tahun 1960 tentang Pokok-Pokok Agraria (UUPA)', 'PP No. 24 Tahun 1997 tentang Pendaftaran Tanah', 'Permen ATR/BPN No. 21 Tahun 2020 tentang Penanganan Sengketa Tanah'],
    langkahBerikutnya: 'Kumpulkan dokumen kepemilikan (SHM, AJB, SPPT). Laporkan ke Kantor Pertanahan (BPN) setempat. Pertimbangkan mediasi di BPN sebelum ke pengadilan.'
  },
  {
    keywords: ['phk', 'pecat', 'pesangon', 'tenaga kerja', 'buruh', 'karyawan', 'upah', 'gaji tidak dibayar'],
    jawaban: 'Sengketa ketenagakerjaan meliputi PHK tidak sah, upah tidak dibayar, dan hak pesangon. Penyelesaian dimulai dari bipartit (antara pekerja dan pengusaha), kemudian ke Dinas Tenaga Kerja (tripartit), dan terakhir ke Pengadilan Hubungan Industrial (PHI).',
    dasarHukum: ['UU No. 2 Tahun 2004 tentang PPHI (Penyelesaian Perselisihan Hubungan Industrial)', 'UU No. 13 Tahun 2003 tentang Ketenagakerjaan Pasal 150–172 (PHK)', 'PP No. 35 Tahun 2021 tentang PKWT, Alih Daya, dan PHK'],
    langkahBerikutnya: 'Ajukan perundingan bipartit terlebih dahulu. Jika gagal, laporkan ke Dinas Tenaga Kerja untuk mediasi/konsiliasi. Jika masih gagal, gugat ke Pengadilan Hubungan Industrial (PHI).'
  },
  {
    keywords: ['konsumen', 'barang cacat', 'penipuan', 'bpsk', 'perlindungan konsumen', 'kadaluarsa'],
    jawaban: 'Konsumen yang dirugikan oleh pelaku usaha dapat mengajukan pengaduan ke BPSK (Badan Penyelesaian Sengketa Konsumen) atau Lembaga Perlindungan Konsumen Swadaya Masyarakat (LPKSM). BPSK menyelesaikan sengketa secara cepat dan murah.',
    dasarHukum: ['UU No. 8 Tahun 1999 tentang Perlindungan Konsumen Pasal 19 (tanggung jawab pelaku usaha)', 'UU No. 8 Tahun 1999 Pasal 45 (penyelesaian sengketa)', 'Kepmenperindag No. 350/MPP/Kep/12/2001 tentang BPSK'],
    langkahBerikutnya: 'Kumpulkan bukti pembelian dan kerusakan. Ajukan pengaduan ke BPSK di kabupaten/kota Anda. Proses penyelesaian BPSK gratis dan maksimal 21 hari kerja.'
  },
  {
    keywords: ['advokat', 'pengacara', 'lawyer', 'konsultan hukum'],
    jawaban: 'Advokat adalah profesi hukum yang berwenang memberikan bantuan hukum dan mewakili klien di pengadilan. Untuk kasus yang sudah masuk ke tahap litigasi atau melibatkan nilai besar, sangat disarankan menggunakan jasa advokat.',
    dasarHukum: ['UU No. 18 Tahun 2003 tentang Advokat Pasal 1 (pengertian advokat)', 'UU No. 18 Tahun 2003 Pasal 14–17 (hak dan kewajiban advokat)'],
    langkahBerikutnya: 'Cari advokat terdaftar di PERADI (peradi.or.id) atau KAI (kai.or.id). Minta konsultasi awal untuk menilai kekuatan kasus Anda.'
  },
  {
    keywords: ['biaya pengadilan', 'biaya gugatan', 'biaya perkara', 'panjar biaya'],
    jawaban: 'Biaya perkara perdata terdiri dari panjar biaya pendaftaran, biaya pemanggilan, biaya materai, dan biaya penyampaian putusan. Nilainya bervariasi antara Rp 500.000 – Rp 5.000.000 tergantung nilai gugatan dan jarak lokasi para pihak.',
    dasarHukum: ['PP No. 53 Tahun 2008 tentang Jenis dan Tarif PNBP Mahkamah Agung', 'Surat Edaran MA No. 4 Tahun 2008 tentang Pemungutan Biaya Perkara'],
    langkahBerikutnya: 'Tanyakan estimasi biaya ke kepaniteraan Pengadilan Negeri setempat sebelum mendaftar. Pihak tidak mampu dapat mengajukan perkara secara Prodeo (gratis).'
  },
  {
    keywords: ['berapa lama', 'waktu', 'durasi', 'proses', 'berapa waktu'],
    jawaban: 'Estimasi waktu penyelesaian sengketa: Somasi (7–14 hari), Negosiasi (1–4 minggu), Mediasi (30–60 hari), Arbitrase (3–6 bulan), Litigasi pengadilan negeri (6–24 bulan), Banding (6–12 bulan), Kasasi (12–24 bulan).',
    dasarHukum: ['PERMA No. 1 Tahun 2016 Pasal 24 (waktu mediasi 30 hari)', 'UU No. 30 Tahun 1999 Pasal 48 (arbitrase diselesaikan ≤ 180 hari)'],
    langkahBerikutnya: 'Pilih jalur yang sesuai dengan urgensi dan nilai sengketa Anda. Mediasi dan arbitrase umumnya lebih cepat dari litigasi.'
  },
  {
    keywords: ['bukti', 'alat bukti', 'dokumen', 'barang bukti'],
    jawaban: 'Alat bukti yang sah dalam perkara perdata meliputi: (1) tulisan/dokumen, (2) saksi, (3) persangkaan, (4) pengakuan, dan (5) sumpah. Dokumen digital seperti email, chat, dan screenshot juga dapat dijadikan bukti elektronik.',
    dasarHukum: ['HIR Pasal 164 (alat bukti perdata)', 'UU No. 11 Tahun 2008 tentang ITE Pasal 5 (bukti elektronik)', 'KUHPerdata Pasal 1865 (beban pembuktian)'],
    langkahBerikutnya: 'Kumpulkan dan simpan semua bukti dengan baik. Gunakan Daftar Periksa Bukti di halaman ini untuk memastikan kelengkapan dokumen Anda.'
  },
  {
    keywords: ['akta perdamaian', 'kesepakatan damai', 'perdamaian'],
    jawaban: 'Akta Perdamaian adalah perjanjian damai yang dikukuhkan oleh hakim pengadilan. Statusnya setara dengan putusan pengadilan yang berkekuatan hukum tetap dan dapat langsung dieksekusi jika salah pihak ingkar.',
    dasarHukum: ['HIR Pasal 130 (perdamaian dalam sidang)', 'KUHPerdata Pasal 1851–1864 (tentang perdamaian)', 'PERMA No. 1 Tahun 2016 Pasal 27 (akta perdamaian)'],
    langkahBerikutnya: 'Jika kedua pihak setuju, minta hakim atau mediator membantu menyusun akta perdamaian yang ditetapkan oleh pengadilan.'
  },
  {
    keywords: ['eksekusi', 'paksa bayar', 'tidak mau bayar', 'menjalankan putusan'],
    jawaban: 'Eksekusi adalah pelaksanaan paksa putusan pengadilan oleh juru sita. Jika pihak yang kalah tidak mematuhi putusan, pemenang perkara dapat mengajukan permohonan eksekusi ke Ketua Pengadilan Negeri.',
    dasarHukum: ['HIR Pasal 195–208 (eksekusi putusan)', 'HIR Pasal 197 (sita eksekusi)', 'HIR Pasal 207 (eksekusi terhadap barang tidak bergerak)'],
    langkahBerikutnya: 'Ajukan permohonan eksekusi ke Ketua PN dengan melampirkan salinan putusan yang telah berkekuatan hukum tetap (inkracht).'
  },
  {
    keywords: ['bipartit', 'tripartit', 'hubungan industrial', 'phi', 'disnaker'],
    jawaban: 'Bipartit adalah perundingan langsung antara pekerja dan pengusaha. Tripartit melibatkan mediator/konsiliator dari Dinas Tenaga Kerja. Jika keduanya gagal, sengketa diselesaikan di Pengadilan Hubungan Industrial (PHI).',
    dasarHukum: ['UU No. 2 Tahun 2004 Pasal 3 (bipartit wajib sebelum ke PHI)', 'UU No. 2 Tahun 2004 Pasal 8 (mediasi ketenagakerjaan)', 'UU No. 2 Tahun 2004 Pasal 56 (kewenangan PHI)'],
    langkahBerikutnya: 'Mulai dengan bipartit. Catat hasilnya dalam risalah tertulis. Jika gagal, lapor ke Dinas Tenaga Kerja kabupaten/kota untuk proses tripartit.'
  },
  {
    keywords: ['konsiliasi', 'konsiliator'],
    jawaban: 'Konsiliasi adalah penyelesaian sengketa dengan bantuan konsiliator yang dapat memberikan anjuran. Berbeda dengan mediasi, konsiliator lebih aktif mengusulkan penyelesaian. Khusus digunakan dalam sengketa ketenagakerjaan.',
    dasarHukum: ['UU No. 2 Tahun 2004 Pasal 1 Ayat 13 (pengertian konsiliasi)', 'UU No. 2 Tahun 2004 Pasal 17–28 (mekanisme konsiliasi)'],
    langkahBerikutnya: 'Daftarkan perselisihan ke Dinas Tenaga Kerja dan minta ditunjuk konsiliator. Proses konsiliasi diselesaikan dalam 30 hari kerja.'
  },
  {
    keywords: ['hak konsumen', 'tanggung jawab pelaku usaha', 'garansi', 'refund', 'pengembalian uang'],
    jawaban: 'Konsumen berhak mendapat ganti rugi atas barang/jasa yang tidak sesuai atau cacat. Pelaku usaha wajib memberikan kompensasi dalam bentuk penggantian barang, perbaikan, atau pengembalian uang paling lambat 7 hari.',
    dasarHukum: ['UU No. 8 Tahun 1999 Pasal 4 (hak konsumen)', 'UU No. 8 Tahun 1999 Pasal 7 (kewajiban pelaku usaha)', 'UU No. 8 Tahun 1999 Pasal 19 (tanggung jawab pelaku usaha)'],
    langkahBerikutnya: 'Ajukan klaim tertulis ke pelaku usaha. Jika tidak ditanggapi dalam 7 hari, lapor ke BPSK di wilayah Anda atau YLKI (Yayasan Lembaga Konsumen Indonesia).'
  },
  {
    keywords: ['pkpu', 'kepailitan', 'pailit', 'bangkrut'],
    jawaban: 'PKPU (Penundaan Kewajiban Pembayaran Utang) adalah proses hukum untuk memberikan kesempatan kepada debitur merestrukturisasi utang. Jika PKPU gagal, debitur dapat dinyatakan pailit oleh Pengadilan Niaga.',
    dasarHukum: ['UU No. 37 Tahun 2004 tentang Kepailitan dan PKPU Pasal 222 (syarat PKPU)', 'UU No. 37 Tahun 2004 Pasal 2 (syarat permohonan pailit)'],
    langkahBerikutnya: 'Konsultasikan dengan advokat yang berspesialisasi di hukum kepailitan. Ajukan permohonan PKPU ke Pengadilan Niaga.'
  },
  {
    keywords: ['sengketa', 'apa itu sengketa', 'pengertian sengketa'],
    jawaban: 'Sengketa hukum adalah perselisihan antara dua pihak atau lebih tentang hak dan kewajiban yang diatur oleh hukum. Sengketa perdata berbeda dari pidana — diselesaikan atas inisiatif pihak yang dirugikan, bukan negara.',
    dasarHukum: ['KUHPerdata Pasal 1 (tentang berlakunya hukum perdata)', 'HIR Pasal 118 (gugatan perdata)'],
    langkahBerikutnya: 'Identifikasi jenis sengketa Anda menggunakan Diagnosis Sengketa di halaman ini untuk mendapat rekomendasi jalur yang tepat.'
  },
  {
    keywords: ['contoh somasi', 'template somasi', 'format somasi', 'cara menulis somasi'],
    jawaban: 'Surat somasi yang baik harus memuat: (1) identitas pengirim dan penerima, (2) uraian singkat permasalahan, (3) dasar hukum kewajiban yang dilanggar, (4) tuntutan konkret, dan (5) batas waktu pemenuhan tuntutan.',
    dasarHukum: ['KUHPerdata Pasal 1238 (somasi/ingebrekestelling)', 'KUHPerdata Pasal 1243 (ganti kerugian akibat keterlambatan)'],
    langkahBerikutnya: 'Gunakan fitur Pembuat Draf Somasi di halaman ini. Isi formulir dan draf profesional akan dibuat otomatis dan siap dicetak.'
  }
];

/* ================================================================
   2. DATA TAHAPAN SENGKETA
   ================================================================ */
const dataTahapan = [
  {
    id: 'somasi',
    label: 'Somasi',
    icon: '📩',
    tujuan: 'Memberikan teguran resmi dan memberi kesempatan penyelesaian damai sebelum jalur hukum.',
    dokumen: ['Identitas KTP pengirim & penerima', 'Uraian pelanggaran secara tertulis', 'Bukti perjanjian/kontrak awal', 'Bukti kerugian (kuitansi, transfer)'],
    waktu: '7–14 hari respons',
    biaya: 'Hampir gratis (materai Rp 10.000, pos/kurir)',
    dasarHukum: 'KUHPerdata Pasal 1238 & 1243',
    warna: 'bg-blue-100 text-blue-800'
  },
  {
    id: 'negosiasi',
    label: 'Negosiasi',
    icon: '🤝',
    tujuan: 'Mencapai kesepakatan langsung antara kedua pihak tanpa perantara.',
    dokumen: ['Somasi yang telah dikirim', 'Proposal penyelesaian tertulis', 'Perjanjian perdamaian (jika berhasil)', 'Notulen / risalah pertemuan'],
    waktu: '1–4 minggu',
    biaya: 'Minimal (ongkos pertemuan)',
    dasarHukum: 'KUHPerdata Pasal 1320 & 1338',
    warna: 'bg-green-100 text-green-800'
  },
  {
    id: 'mediasi',
    label: 'Mediasi',
    icon: '⚖️',
    tujuan: 'Menyelesaikan sengketa dengan bantuan mediator netral. Rahasia dan lebih cepat dari litigasi.',
    dokumen: ['Resume sengketa (1–2 halaman)', 'Semua bukti pendukung', 'Proposal penyelesaian', 'Surat kuasa (jika diwakili)'],
    waktu: '30–60 hari',
    biaya: 'Rp 500.000 – Rp 5.000.000 (tergantung lembaga)',
    dasarHukum: 'PERMA No. 1 Tahun 2016',
    warna: 'bg-teal-100 text-teal-800'
  },
  {
    id: 'arbitrase',
    label: 'Arbitrase',
    icon: '🏛️',
    tujuan: 'Penyelesaian oleh arbiter yang ditunjuk para pihak. Putusan final dan mengikat.',
    dokumen: ['Klausul arbitrase dalam kontrak', 'Permohonan arbitrase tertulis', 'Semua alat bukti', 'Surat kuasa advokat'],
    waktu: '3–6 bulan',
    biaya: 'Rp 5.000.000 – Rp 50.000.000+ (tergantung nilai sengketa)',
    dasarHukum: 'UU No. 30 Tahun 1999 Pasal 48',
    warna: 'bg-purple-100 text-purple-800'
  },
  {
    id: 'gugatan',
    label: 'Gugatan (Litigasi)',
    icon: '⚖️',
    tujuan: 'Penyelesaian sengketa melalui persidangan di Pengadilan Negeri oleh hakim.',
    dokumen: ['Surat gugatan', 'Semua alat bukti', 'Daftar saksi', 'Surat kuasa advokat (jika ada)', 'Bukti pembayaran panjar biaya'],
    waktu: '6–24 bulan (PN), dapat lebih lama jika banding/kasasi',
    biaya: 'Rp 500.000 – Rp 5.000.000 (panjar biaya, belum termasuk honorarium advokat)',
    dasarHukum: 'HIR Pasal 118–245',
    warna: 'bg-red-100 text-red-800'
  },
  {
    id: 'eksekusi',
    label: 'Eksekusi Putusan',
    icon: '✅',
    tujuan: 'Pelaksanaan paksa putusan pengadilan yang telah berkekuatan hukum tetap (inkracht).',
    dokumen: ['Salinan putusan inkracht', 'Permohonan eksekusi tertulis', 'Bukti identitas pemohon', 'Daftar aset tergugat (untuk sita)'],
    waktu: '1–6 bulan',
    biaya: 'Rp 300.000 – Rp 2.000.000 (biaya eksekusi)',
    dasarHukum: 'HIR Pasal 195–208',
    warna: 'bg-gold-100 text-amber-800'
  }
];

/* ================================================================
   3. DATA CHECKLIST BUKTI PER JENIS SENGKETA
   ================================================================ */
const dataChecklist = [
  // Umum (semua jenis)
  { id: 'ktp', label: 'Fotokopi KTP kedua pihak', jenis: 'semua', penting: true },
  { id: 'ktp_penerima', label: 'Alamat lengkap dan nomor telepon pihak lawan', jenis: 'semua', penting: true },
  // Utang Piutang
  { id: 'up_perjanjian', label: 'Perjanjian utang piutang tertulis / surat pengakuan hutang', jenis: 'utang_piutang', penting: true },
  { id: 'up_transfer', label: 'Bukti transfer atau kuitansi penyerahan uang', jenis: 'utang_piutang', penting: true },
  { id: 'up_chat', label: 'Percakapan (chat/email) terkait pinjaman dan janji bayar', jenis: 'utang_piutang', penting: false },
  { id: 'up_saksi', label: 'Saksi yang mengetahui transaksi pinjaman', jenis: 'utang_piutang', penting: false },
  { id: 'up_somasi', label: 'Salinan somasi yang telah dikirim (jika sudah)', jenis: 'utang_piutang', penting: false },
  // Wanprestasi
  { id: 'wp_kontrak', label: 'Kontrak / perjanjian tertulis yang ditandatangani', jenis: 'wanprestasi', penting: true },
  { id: 'wp_bukti_bayar', label: 'Bukti pembayaran atau pelaksanaan kewajiban dari pihak Anda', jenis: 'wanprestasi', penting: true },
  { id: 'wp_surat', label: 'Korespondensi (surat/email) terkait sengketa', jenis: 'wanprestasi', penting: true },
  { id: 'wp_kerugian', label: 'Bukti kerugian nyata (invoice, laporan keuangan)', jenis: 'wanprestasi', penting: true },
  { id: 'wp_foto', label: 'Foto/video bukti ketidaksesuaian pekerjaan/barang', jenis: 'wanprestasi', penting: false },
  // Sewa-Menyewa
  { id: 'sm_kontrak', label: 'Perjanjian sewa tertulis (kontrak sewa)', jenis: 'sewa_menyewa', penting: true },
  { id: 'sm_kwitansi', label: 'Kuitansi pembayaran sewa dan deposit', jenis: 'sewa_menyewa', penting: true },
  { id: 'sm_foto', label: 'Foto kondisi properti saat awal dan akhir sewa', jenis: 'sewa_menyewa', penting: true },
  { id: 'sm_chat', label: 'Percakapan dengan pemilik/penyewa terkait sengketa', jenis: 'sewa_menyewa', penting: false },
  { id: 'sm_saksi', label: 'Saksi (tetangga atau pihak ketiga) yang mengetahui kondisi properti', jenis: 'sewa_menyewa', penting: false },
  // Tanah
  { id: 'tn_shm', label: 'Sertifikat Hak Milik (SHM) / SHGB / sertifikat tanah lainnya', jenis: 'tanah', penting: true },
  { id: 'tn_ajb', label: 'Akta Jual Beli (AJB) atau akta PPAT lainnya', jenis: 'tanah', penting: true },
  { id: 'tn_sppt', label: 'SPPT PBB dan bukti pembayaran pajak tanah', jenis: 'tanah', penting: true },
  { id: 'tn_peta', label: 'Peta/gambar situasi tanah dari BPN', jenis: 'tanah', penting: true },
  { id: 'tn_foto', label: 'Foto batas-batas tanah yang bersengketa', jenis: 'tanah', penting: false },
  { id: 'tn_saksi', label: 'Saksi yang mengetahui riwayat kepemilikan tanah', jenis: 'tanah', penting: false },
  // Ketenagakerjaan
  { id: 'ktk_pkwt', label: 'Perjanjian Kerja (PKWT/PKWTT) atau Surat Pengangkatan', jenis: 'ketenagakerjaan', penting: true },
  { id: 'ktk_phk', label: 'Surat PHK atau pemberitahuan pemutusan hubungan kerja', jenis: 'ketenagakerjaan', penting: true },
  { id: 'ktk_slip', label: 'Slip gaji 3 bulan terakhir', jenis: 'ketenagakerjaan', penting: true },
  { id: 'ktk_bpjs', label: 'Kartu BPJS Ketenagakerjaan dan BPJS Kesehatan', jenis: 'ketenagakerjaan', penting: false },
  { id: 'ktk_peraturan', label: 'Peraturan Perusahaan atau PKB (Perjanjian Kerja Bersama)', jenis: 'ketenagakerjaan', penting: false },
  { id: 'ktk_chat', label: 'Korespondensi terkait pelanggaran hak (surat/email/chat)', jenis: 'ketenagakerjaan', penting: false },
  // Konsumen
  { id: 'kons_nota', label: 'Nota / faktur / bukti pembelian', jenis: 'konsumen', penting: true },
  { id: 'kons_foto', label: 'Foto/video produk cacat atau tidak sesuai', jenis: 'konsumen', penting: true },
  { id: 'kons_chat', label: 'Korespondensi dengan penjual/pelaku usaha', jenis: 'konsumen', penting: true },
  { id: 'kons_garansi', label: 'Kartu garansi atau syarat & ketentuan pembelian', jenis: 'konsumen', penting: false },
  { id: 'kons_iklan', label: 'Screenshot iklan/promosi yang tidak sesuai kenyataan', jenis: 'konsumen', penting: false }
];

/* ================================================================
   4. DATA FAQ
   ================================================================ */
const dataFAQ = [
  {
    q: 'Apakah saya wajib menggunakan advokat untuk menggugat ke pengadilan?',
    a: 'Tidak wajib untuk perkara perdata, namun sangat disarankan. Tanpa advokat, Anda harus memahami hukum acara perdata yang kompleks. Untuk perkara nilai kecil, Anda bisa mengajukan gugatan sendiri (pro se). Untuk nilai besar atau kompleks, gunakan advokat terdaftar.'
  },
  {
    q: 'Berapa lama proses mediasi berlangsung?',
    a: 'Berdasarkan PERMA No. 1 Tahun 2016, mediasi di pengadilan berlangsung maksimal 30 hari, dapat diperpanjang 30 hari atas persetujuan para pihak. Di luar pengadilan, durasinya lebih fleksibel sesuai kesepakatan.'
  },
  {
    q: 'Apakah draf somasi dari SengketaKu sudah bisa langsung digunakan?',
    a: 'Draf somasi yang dihasilkan adalah panduan umum. Sebaiknya ditinjau terlebih dahulu oleh advokat sebelum dikirimkan secara resmi, terutama untuk kasus dengan nilai besar atau kompleksitas tinggi. Disclaimer ini selalu kami cantumkan.'
  },
  {
    q: 'Apa perbedaan mediasi dan arbitrase?',
    a: 'Mediasi menghasilkan kesepakatan yang dicapai para pihak sendiri dengan bantuan mediator (tidak ada pihak yang "kalah/menang"). Arbitrase menghasilkan putusan dari arbiter yang mengikat seperti putusan pengadilan. Arbitrase umumnya dipilih bila ada klausul arbitrase dalam kontrak.'
  },
  {
    q: 'Bagaimana jika saya tidak punya bukti tertulis sama sekali?',
    a: 'Kesaksian tetap merupakan alat bukti yang sah (HIR Pasal 164). Pesan digital (chat, email) juga dapat digunakan sebagai bukti elektronik (UU ITE Pasal 5). Namun, kasus tanpa bukti tertulis lebih lemah. Konsultasikan dengan advokat untuk strategi pembuktian.'
  },
  {
    q: 'Apakah BPSK bisa menangani semua sengketa konsumen?',
    a: 'BPSK hanya berwenang menangani sengketa konsumen di bawah Rp 500 juta. Untuk nilai di atas itu atau bila salah pihak menolak putusan BPSK, perkara dilanjutkan ke Pengadilan Negeri. BPSK tersedia di sebagian besar kabupaten/kota.'
  },
  {
    q: 'Kapan sebaiknya saya langsung menggugat tanpa somasi?',
    a: 'Somasi tetap sangat disarankan sebagai itikad baik sebelum gugatan. Namun, dalam kondisi darurat (aset akan dijual, bukti akan dihilangkan), Anda dapat langsung mengajukan gugatan disertai permohonan sita jaminan (conservatoir beslag) ke Pengadilan Negeri.'
  },
  {
    q: 'Apa yang dimaksud dengan "perkara inkracht"?',
    a: 'Inkracht (dari bahasa Belanda: kracht van gewijsde) berarti putusan pengadilan yang sudah berkekuatan hukum tetap — tidak ada lagi upaya hukum yang tersedia atau batas waktu banding/kasasi telah lewat. Putusan inkracht dapat langsung dieksekusi.'
  }
];

/* ================================================================
   5. STATE APLIKASI
   ================================================================ */
let wizardData = { step: 1, jenisSengketa: '', pihakTerlibat: '', nilaiSengketa: '', bukti: [] };
let tahapanAktif = null;
let checklistFilter = 'semua';
let chatHistory = [];

/* ================================================================
   6. INISIALISASI SAAT DOM SIAP
   ================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  renderTahapan();
  renderChecklist('semua');
  renderFAQ();
  initChatbot();
  initNavbarScroll();
  initSectionReveal();
  initWizardOptions();
  updateSomasiPreview();
  updateChecklistProgress();
});

/* ================================================================
   7. NAVBAR
   ================================================================ */
function initNavbarScroll() {
  window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (window.scrollY > 10) navbar.classList.add('scrolled');
    else navbar.classList.remove('scrolled');
  });
}

function closeMobileMenu() {
  document.getElementById('mobileMenu').classList.add('hidden');
}

document.getElementById('menuBtn').addEventListener('click', () => {
  document.getElementById('mobileMenu').classList.toggle('hidden');
});

/* ================================================================
   8. WIZARD DIAGNOSIS
   ================================================================ */

/** Inisialisasi event listener klik pada wizard options */
function initWizardOptions() {
  // Radio buttons step 1–3
  document.querySelectorAll('.wizard-option input[type="radio"]').forEach(input => {
    input.addEventListener('change', () => {
      const name = input.name;
      // Hapus highlight dari semua option dalam grup yang sama
      document.querySelectorAll(`input[name="${name}"]`).forEach(r => {
        r.closest('.wizard-option').querySelector('div').classList.remove('border-teal-500', 'bg-teal-50');
      });
      // Tambahkan highlight pada yang dipilih
      input.closest('.wizard-option').querySelector('div').classList.add('border-teal-500', 'bg-teal-50');
      // Simpan ke state
      if (name === 'jenisSengketa') wizardData.jenisSengketa = input.value;
      if (name === 'pihakTerlibat') wizardData.pihakTerlibat = input.value;
      if (name === 'nilaiSengketa') wizardData.nilaiSengketa = input.value;
    });
  });
  // Checkboxes step 4
  document.querySelectorAll('.wizard-option-check input[type="checkbox"]').forEach(input => {
    input.addEventListener('change', () => {
      const div = input.closest('.wizard-option-check').querySelector('div');
      if (input.checked) {
        div.classList.add('border-teal-500', 'bg-teal-50');
        if (!wizardData.bukti.includes(input.value)) wizardData.bukti.push(input.value);
      } else {
        div.classList.remove('border-teal-500', 'bg-teal-50');
        wizardData.bukti = wizardData.bukti.filter(b => b !== input.value);
      }
    });
  });
}

/** Navigasi ke langkah berikutnya */
function wizardNext() {
  const currentStep = wizardData.step;
  // Validasi
  if (currentStep === 1 && !wizardData.jenisSengketa) {
    alert('Silakan pilih jenis sengketa terlebih dahulu.');
    return;
  }
  if (currentStep === 2 && !wizardData.pihakTerlibat) {
    alert('Silakan pilih pihak yang terlibat.');
    return;
  }
  if (currentStep === 3 && !wizardData.nilaiSengketa) {
    alert('Silakan pilih nilai sengketa.');
    return;
  }
  tampilkanStepWizard(currentStep + 1);
}

/** Navigasi ke langkah sebelumnya */
function wizardPrev() {
  tampilkanStepWizard(wizardData.step - 1);
}

/** Tampilkan step tertentu dan perbarui progress bar */
function tampilkanStepWizard(step) {
  // Sembunyikan semua step
  for (let i = 1; i <= 4; i++) {
    document.getElementById(`wizardStep${i}`).classList.add('hidden');
  }
  document.getElementById('wizardHasil').classList.add('hidden');

  if (step <= 4) {
    document.getElementById(`wizardStep${step}`).classList.remove('hidden');
    wizardData.step = step;
  }
  // Update progress bar
  const pct = (step / 4) * 100;
  document.getElementById('progressBar').style.width = pct + '%';
  document.getElementById('currentStep').textContent = step;
  document.getElementById('progressPercent').textContent = Math.round(pct) + '%';
  // Update dots
  document.querySelectorAll('.wizard-step-dot').forEach(dot => {
    const dotStep = parseInt(dot.dataset.step);
    dot.classList.remove('active', 'done');
    if (dotStep === step) dot.classList.add('active');
    else if (dotStep < step) dot.classList.add('done');
  });
}

/**
 * hitungRekomendasiTahap()
 * Logika inti diagnosis sengketa.
 * Menentukan tahap awal yang sebaiknya ditempuh berdasarkan input wizard.
 */
function hitungRekomendasiTahap() {
  // Kumpulkan bukti dari checkboxes
  const buktiChecked = [];
  document.querySelectorAll('input[name="bukti"]:checked').forEach(cb => buktiChecked.push(cb.value));
  wizardData.bukti = buktiChecked;

  const { jenisSengketa, pihakTerlibat, nilaiSengketa, bukti } = wizardData;

  // Hitung skor kekuatan bukti
  const skorBukti = bukti.length;
  const punya_kontrak = bukti.includes('kontrak');
  const punya_kuitansi = bukti.includes('kuitansi');
  const minim_bukti = bukti.includes('minim') || skorBukti === 0;

  // Tentukan rekomendasi tahap
  let rekomendasiTahap = 'somasi';
  let alasan = '';
  let tips = [];

  // Logika rekomendasi
  if (minim_bukti) {
    rekomendasiTahap = 'negosiasi';
    alasan = 'Bukti Anda masih minim, sehingga langkah terbaik adalah mencoba <strong>negosiasi langsung</strong> sambil mengumpulkan lebih banyak bukti. Hindari gugatan dulu karena posisi hukum Anda belum kuat.';
    tips = ['Kumpulkan semua bukti pendukung', 'Minta pengakuan tertulis dari pihak lawan', 'Gunakan Daftar Periksa Bukti untuk mengidentifikasi bukti yang perlu dicari'];
  } else if (jenisSengketa === 'ketenagakerjaan') {
    rekomendasiTahap = 'bipartit';
    alasan = 'Untuk sengketa ketenagakerjaan, hukum mewajibkan penyelesaian melalui <strong>Bipartit</strong> terlebih dahulu (perundingan langsung dengan pengusaha) sebelum ke jalur lain.';
    tips = ['Ajukan permohonan bipartit secara tertulis', 'Siapkan dokumen ketenagakerjaan Anda', 'Catat hasil perundingan dalam risalah tertulis'];
  } else if (jenisSengketa === 'konsumen' && nilaiSengketa === 'kecil') {
    rekomendasiTahap = 'bpsk';
    alasan = 'Sengketa konsumen dengan nilai kecil paling efisien diselesaikan melalui <strong>BPSK (Badan Penyelesaian Sengketa Konsumen)</strong>. Prosesnya gratis dan cepat.';
    tips = ['Siapkan bukti pembelian dan bukti kerugian', 'Daftarkan ke BPSK setempat', 'BPSK menyelesaikan dalam max 21 hari kerja'];
  } else if (punya_kontrak && (punya_kuitansi || bukti.includes('pesan'))) {
    if (nilaiSengketa === 'besar') {
      rekomendasiTahap = 'somasi';
      alasan = 'Bukti Anda cukup kuat. Mulailah dengan <strong>Somasi</strong> untuk memberi kesempatan penyelesaian damai. Dengan nilai sengketa besar, pertimbangkan arbitrase jika mediasi gagal.';
      tips = ['Kirim somasi dengan batas waktu 14 hari', 'Jika tidak direspons, pertimbangkan mediasi atau arbitrase', 'Periksa apakah kontrak memuat klausul arbitrase'];
    } else {
      rekomendasiTahap = 'somasi';
      alasan = 'Anda memiliki bukti yang memadai. Langkah pertama yang tepat adalah mengirim <strong>Somasi</strong> kepada pihak lawan sebagai teguran resmi dan membuka pintu penyelesaian damai.';
      tips = ['Buat surat somasi profesional menggunakan fitur di halaman ini', 'Kirim via pos tercatat atau kurir dengan tanda terima', 'Tunggu respons 7–14 hari sebelum lanjut ke mediasi'];
    }
  } else {
    rekomendasiTahap = 'somasi';
    alasan = 'Langkah pertama yang dianjurkan adalah <strong>Somasi</strong> kepada pihak lawan. Ini adalah teguran resmi yang menunjukkan itikad baik dan merupakan syarat moral sebelum jalur hukum.';
    tips = ['Siapkan bukti pendukung sebanyak mungkin', 'Kirim somasi melalui pos tercatat', 'Simpan tanda terima pengiriman sebagai bukti'];
  }

  // Pemetaan label tampilan
  const labelTahap = {
    somasi: { label: 'Somasi', color: 'bg-blue-100 text-blue-800', emoji: '📩' },
    negosiasi: { label: 'Negosiasi Langsung', color: 'bg-green-100 text-green-800', emoji: '🤝' },
    mediasi: { label: 'Mediasi', color: 'bg-teal-100 text-teal-800', emoji: '⚖️' },
    bipartit: { label: 'Bipartit (Ketenagakerjaan)', color: 'bg-orange-100 text-orange-800', emoji: '👥' },
    bpsk: { label: 'BPSK (Sengketa Konsumen)', color: 'bg-purple-100 text-purple-800', emoji: '🛡️' },
    arbitrase: { label: 'Arbitrase', color: 'bg-indigo-100 text-indigo-800', emoji: '🏛️' },
    gugatan: { label: 'Gugatan Pengadilan', color: 'bg-red-100 text-red-800', emoji: '⚖️' }
  };

  const info = labelTahap[rekomendasiTahap] || labelTahap.somasi;

  // Render hasil
  const html = `
    <div class="animate-fade-in">
      <div class="flex items-center gap-3 mb-4">
        <div class="w-10 h-10 ${info.color} rounded-xl flex items-center justify-center text-xl">${info.emoji}</div>
        <div>
          <p class="text-sm text-gray-500">Rekomendasi Tahap Awal</p>
          <h3 class="text-xl font-extrabold text-navy">${info.label}</h3>
        </div>
      </div>
      <div class="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-4 text-sm text-navy leading-relaxed">
        <strong>Mengapa tahap ini?</strong><br/>${alasan}
      </div>
      <div class="mb-4">
        <p class="text-sm font-semibold text-gray-700 mb-2">Langkah yang perlu Anda lakukan:</p>
        <ul class="space-y-2">
          ${tips.map(t => `<li class="flex items-start gap-2 text-sm text-gray-600"><span class="text-teal font-bold mt-0.5">✓</span>${t}</li>`).join('')}
        </ul>
      </div>
      <div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
        <strong>Disclaimer:</strong> Rekomendasi ini bersifat panduan umum berdasarkan informasi yang Anda berikan dan tidak menggantikan nasihat advokat untuk kasus spesifik Anda.
      </div>
    </div>
  `;
  document.getElementById('rekomendasiContent').innerHTML = html;
  // Tampilkan hasil
  for (let i = 1; i <= 4; i++) document.getElementById(`wizardStep${i}`).classList.add('hidden');
  document.getElementById('wizardHasil').classList.remove('hidden');
  // Update progress bar ke 100%
  document.getElementById('progressBar').style.width = '100%';
  document.getElementById('progressPercent').textContent = '100%';
  document.querySelectorAll('.wizard-step-dot').forEach(dot => dot.classList.add('done'));
}

/** Reset wizard ke awal */
function resetWizard() {
  wizardData = { step: 1, jenisSengketa: '', pihakTerlibat: '', bukti: [], nilaiSengketa: '' };
  document.querySelectorAll('input[name="jenisSengketa"], input[name="pihakTerlibat"], input[name="nilaiSengketa"], input[name="bukti"]').forEach(i => { i.checked = false; });
  document.querySelectorAll('.wizard-option div, .wizard-option-check div').forEach(d => d.classList.remove('border-teal-500', 'bg-teal-50'));
  tampilkanStepWizard(1);
}

/** Shortcut dari klik kartu jenis sengketa di section atas */
function piliJenisSengketa(jenis) {
  wizardData.jenisSengketa = jenis;
  const input = document.querySelector(`input[name="jenisSengketa"][value="${jenis}"]`);
  if (input) {
    input.checked = true;
    input.closest('.wizard-option').querySelector('div').classList.add('border-teal-500', 'bg-teal-50');
  }
  document.getElementById('diagnosis').scrollIntoView({ behavior: 'smooth' });
}

/* ================================================================
   9. PETA TAHAPAN (TIMELINE)
   ================================================================ */
function renderTahapan() {
  const container = document.getElementById('tahapanTimeline');
  container.innerHTML = dataTahapan.map((tahap, idx) => `
    <div class="timeline-item" id="tahap-${tahap.id}">
      <div class="timeline-dot">${idx + 1}</div>
      <div class="timeline-card" onclick="toggleTahapDetail('${tahap.id}')">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <span class="text-2xl">${tahap.icon}</span>
            <div>
              <h3 class="font-bold text-navy text-base">${tahap.label}</h3>
              <p class="text-gray-500 text-xs mt-0.5">${tahap.tujuan.substring(0, 60)}...</p>
            </div>
          </div>
          <div class="flex items-center gap-2 flex-shrink-0 ml-3">
            <span class="text-xs px-2 py-1 ${tahap.warna} rounded-full font-medium hidden sm:block">${tahap.waktu}</span>
            <svg class="tahap-chevron w-5 h-5 text-gray-400 transition-transform duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
        </div>
        <div class="timeline-detail" id="detail-${tahap.id}">
          <p class="text-sm text-gray-700 mb-3"><strong>Tujuan:</strong> ${tahap.tujuan}</p>
          <div class="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p class="font-semibold text-navy mb-2">📋 Dokumen yang Disiapkan:</p>
              <ul class="space-y-1">
                ${tahap.dokumen.map(d => `<li class="flex items-start gap-2 text-gray-600"><span class="text-teal font-bold">•</span>${d}</li>`).join('')}
              </ul>
            </div>
            <div class="space-y-3">
              <div class="bg-blue-50 rounded-lg p-3">
                <p class="font-semibold text-navy text-xs mb-1">⏱ Estimasi Waktu</p>
                <p class="text-gray-700 text-sm">${tahap.waktu}</p>
              </div>
              <div class="bg-green-50 rounded-lg p-3">
                <p class="font-semibold text-navy text-xs mb-1">💰 Estimasi Biaya</p>
                <p class="text-gray-700 text-sm">${tahap.biaya}</p>
              </div>
              <div class="bg-amber-50 rounded-lg p-3">
                <p class="font-semibold text-navy text-xs mb-1">📖 Dasar Hukum</p>
                <p class="text-gray-700 text-sm">${tahap.dasarHukum}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

/** Toggle buka/tutup detail tahap */
function toggleTahapDetail(id) {
  const detail = document.getElementById(`detail-${id}`);
  const item = document.getElementById(`tahap-${id}`);
  const chevron = item.querySelector('.tahap-chevron');
  const isOpen = detail.classList.contains('open');
  // Tutup semua
  document.querySelectorAll('.timeline-detail').forEach(d => d.classList.remove('open'));
  document.querySelectorAll('.timeline-item').forEach(i => i.classList.remove('active'));
  document.querySelectorAll('.tahap-chevron').forEach(c => c.style.transform = '');
  // Toggle yang diklik
  if (!isOpen) {
    detail.classList.add('open');
    item.classList.add('active');
    chevron.style.transform = 'rotate(180deg)';
    tahapanAktif = id;
  } else {
    tahapanAktif = null;
  }
}

/* ================================================================
   10. PEMBUAT DRAF SOMASI
   ================================================================ */

/** Peta teks somasi per jenis sengketa */
const teksPerkaraSomasi = {
  utang_piutang: 'tidak melunasi kewajiban pembayaran hutang/pinjaman sebagaimana yang telah disepakati',
  wanprestasi: 'tidak memenuhi kewajiban sebagaimana tertuang dalam Perjanjian/Kontrak yang telah disepakati bersama',
  sewa_menyewa: 'tidak memenuhi kewajiban sebagaimana tertuang dalam Perjanjian Sewa-Menyewa yang telah disepakati',
  tanah: 'melakukan perbuatan yang merugikan hak Kami atas tanah/properti yang sah secara hukum',
  ketenagakerjaan: 'tidak memenuhi kewajiban berupa hak-hak pekerja sebagaimana diatur dalam perjanjian kerja dan peraturan perundang-undangan',
  konsumen: 'tidak memenuhi kewajiban sebagai pelaku usaha sebagaimana diatur dalam Undang-Undang Perlindungan Konsumen'
};

const dasarHukumSomasi = {
  utang_piutang: 'Pasal 1238 dan 1243 Kitab Undang-Undang Hukum Perdata (KUHPerdata)',
  wanprestasi: 'Pasal 1234, 1238, dan 1243 Kitab Undang-Undang Hukum Perdata (KUHPerdata)',
  sewa_menyewa: 'Pasal 1548 dan seterusnya Kitab Undang-Undang Hukum Perdata (KUHPerdata)',
  tanah: 'Undang-Undang Nomor 5 Tahun 1960 tentang Pokok-Pokok Agraria (UUPA)',
  ketenagakerjaan: 'Undang-Undang Nomor 13 Tahun 2003 tentang Ketenagakerjaan dan UU No. 2 Tahun 2004 tentang PPHI',
  konsumen: 'Undang-Undang Nomor 8 Tahun 1999 tentang Perlindungan Konsumen Pasal 19'
};

/** Update pratinjau somasi secara real-time */
function updateSomasiPreview() {
  const pengirim = document.getElementById('somasiPengirim').value.trim() || '[NAMA PENGIRIM]';
  const alamatPengirim = document.getElementById('somasiAlamatPengirim').value.trim() || '[ALAMAT PENGIRIM]';
  const penerima = document.getElementById('somasiPenerima').value.trim() || '[NAMA PENERIMA]';
  const alamatPenerima = document.getElementById('somasiAlamatPenerima').value.trim() || '[ALAMAT PENERIMA]';
  const jenis = document.getElementById('somasiJenis').value;
  const uraian = document.getElementById('somasiUraian').value.trim() || '[uraian permasalahan]';
  const tuntutan = document.getElementById('somasiTuntutan').value.trim() || '[tuntutan Anda]';
  const bataswaktu = document.getElementById('somasiBataswaktu').value || '14';

  const tanggalHari = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const perkara = teksPerkaraSomasi[jenis] || '[deskripsi perkara]';
  const dasarHukum = dasarHukumSomasi[jenis] || '[dasar hukum yang berlaku]';

  const draf = `                                            ${tanggalHari}

SURAT SOMASI
(Peringatan / Teguran Resmi)

Kepada Yth.
${penerima}
${alamatPenerima}

Dengan hormat,

Yang bertanda tangan di bawah ini:

Nama    : ${pengirim}
Alamat  : ${alamatPengirim}

Selanjutnya disebut sebagai PIHAK PENGIRIM.

Melalui surat ini, PIHAK PENGIRIM menyampaikan teguran resmi (SOMASI) kepada Saudara/i ${penerima} atas permasalahan sebagai berikut:

DUDUK PERKARA:
${uraian}

DASAR HUKUM:
Berdasarkan ${dasarHukum}, Saudara/i ${penerima} telah ${perkara} dan oleh karenanya berkewajiban memenuhi tuntutan dalam surat ini.

TUNTUTAN:
PIHAK PENGIRIM menuntut Saudara/i untuk:
${tuntutan}

BATAS WAKTU:
Kami memberi batas waktu selama ${bataswaktu} (${angkaTerbilang(parseInt(bataswaktu))}) hari kalender sejak tanggal surat ini diterima untuk memenuhi tuntutan di atas.

Apabila dalam batas waktu tersebut Saudara/i tidak memenuhi tuntutan di atas, PIHAK PENGIRIM berhak mengambil langkah-langkah hukum lebih lanjut, termasuk mengajukan gugatan ke Pengadilan yang berwenang, dengan segala biaya dan risiko ditanggung oleh Saudara/i.

Demikian surat somasi ini kami sampaikan dengan harapan Saudara/i dapat memenuhi kewajiban sebagaimana mestinya.

Hormat kami,


(______________________)
${pengirim}


---
* Draf ini bersifat panduan umum. Tinjau bersama advokat sebelum digunakan.`;

  const preview = document.getElementById('somasiPreview');
  preview.textContent = draf;
  // Simpan draf untuk salin/cetak
  window._somasiDraf = draf;
  window._somasiPengirim = pengirim;
}

/** Konversi angka ke terbilang (sederhana, untuk batas waktu hari) */
function angkaTerbilang(n) {
  const kata = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan',
    'sepuluh', 'sebelas', 'dua belas', 'tiga belas', 'empat belas', 'lima belas',
    'enam belas', 'tujuh belas', 'delapan belas', 'sembilan belas', 'dua puluh',
    'dua puluh satu', 'dua puluh dua', 'dua puluh tiga', 'dua puluh empat',
    'dua puluh lima', 'dua puluh delapan', 'tiga puluh', 'empat puluh', 'enam puluh'];
  return kata[n] || `${n}`;
}

/** Salin draf ke clipboard */
function salinSomasi() {
  const draf = window._somasiDraf || document.getElementById('somasiPreview').textContent;
  navigator.clipboard.writeText(draf).then(() => {
    const btn = document.querySelector('[onclick="salinSomasi()"]');
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '✓ Disalin!';
    btn.classList.add('bg-green-500');
    btn.classList.remove('bg-teal');
    setTimeout(() => { btn.innerHTML = originalHTML; btn.classList.remove('bg-green-500'); btn.classList.add('bg-teal'); }, 2000);
  }).catch(() => {
    alert('Gagal menyalin. Silakan pilih teks dan salin manual (Ctrl+C).');
  });
}

/** Cetak draf somasi (hanya bagian print) */
function cetakSomasi() {
  // Buat elemen tersembunyi untuk print
  let printEl = document.getElementById('printable-somasi');
  if (!printEl) {
    printEl = document.createElement('div');
    printEl.id = 'printable-somasi';
    document.body.appendChild(printEl);
  }
  const draf = window._somasiDraf || document.getElementById('somasiPreview').textContent;
  printEl.innerHTML = `<pre style="font-family:Times New Roman,serif;font-size:12pt;line-height:1.8;white-space:pre-wrap;">${draf}</pre>`;
  window.print();
}

/* ================================================================
   11. DAFTAR PERIKSA BUKTI (CHECKLIST)
   ================================================================ */

/** Render checklist sesuai filter */
function renderChecklist(filter) {
  checklistFilter = filter;
  const container = document.getElementById('checklistContainer');
  const savedState = JSON.parse(localStorage.getItem('sengketaku_checklist') || '{}');
  const filtered = filter === 'semua' ? dataChecklist : dataChecklist.filter(item => item.jenis === filter || item.jenis === 'semua');

  container.innerHTML = filtered.map(item => {
    const isChecked = savedState[item.id] === true;
    return `
      <div class="checklist-item ${isChecked ? 'checked' : ''}" id="cl-${item.id}" onclick="toggleChecklistItem('${item.id}')">
        <div class="checklist-checkbox">
          ${isChecked ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
        </div>
        <div class="flex-1">
          <p class="text-sm font-medium text-gray-800 checklist-label ${isChecked ? 'line-through text-gray-400' : ''}">${item.label}</p>
          <div class="flex items-center gap-2 mt-1">
            ${item.penting ? '<span class="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full border border-red-100">Wajib</span>' : '<span class="text-xs bg-gray-50 text-gray-400 px-2 py-0.5 rounded-full border border-gray-100">Pendukung</span>'}
            ${filter === 'semua' && item.jenis !== 'semua' ? `<span class="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">${getLabelJenis(item.jenis)}</span>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');

  updateChecklistProgress();
}

/** Toggle centang item checklist dan simpan ke localStorage */
function toggleChecklistItem(id) {
  const savedState = JSON.parse(localStorage.getItem('sengketaku_checklist') || '{}');
  savedState[id] = !savedState[id];
  localStorage.setItem('sengketaku_checklist', JSON.stringify(savedState));
  renderChecklist(checklistFilter);
}

/** Update progress bar checklist */
function updateChecklistProgress() {
  const savedState = JSON.parse(localStorage.getItem('sengketaku_checklist') || '{}');
  const filtered = checklistFilter === 'semua' ? dataChecklist : dataChecklist.filter(i => i.jenis === checklistFilter || i.jenis === 'semua');
  const total = filtered.length;
  const checked = filtered.filter(i => savedState[i.id] === true).length;
  const pct = total > 0 ? Math.round((checked / total) * 100) : 0;
  document.getElementById('checklistProgress').textContent = `${checked} / ${total}`;
  document.getElementById('checklistProgressBar').style.width = pct + '%';
}

/** Filter checklist dan update tombol aktif */
function filterChecklist(jenis, btn) {
  document.querySelectorAll('.checklist-filter-btn').forEach(b => {
    b.classList.remove('bg-teal', 'text-white', 'border-teal');
    b.classList.add('border-gray-200', 'text-gray-600');
  });
  btn.classList.add('bg-teal', 'text-white', 'border-teal');
  btn.classList.remove('border-gray-200', 'text-gray-600');
  renderChecklist(jenis);
}

/** Reset semua centang checklist */
function resetChecklist() {
  if (confirm('Hapus semua centang? Data tidak bisa dikembalikan.')) {
    localStorage.removeItem('sengketaku_checklist');
    renderChecklist(checklistFilter);
  }
}

function getLabelJenis(jenis) {
  const map = { utang_piutang: 'Utang Piutang', wanprestasi: 'Wanprestasi', sewa_menyewa: 'Sewa', tanah: 'Tanah', ketenagakerjaan: 'Ketenagakerjaan', konsumen: 'Konsumen', semua: 'Umum' };
  return map[jenis] || jenis;
}

/* ================================================================
   12. FAQ ACCORDION
   ================================================================ */
function renderFAQ() {
  const container = document.getElementById('faqContainer');
  container.innerHTML = dataFAQ.map((item, idx) => `
    <div class="faq-item" id="faq-${idx}">
      <button class="faq-question" onclick="toggleFAQ(${idx})">
        <span>${item.q}</span>
        <svg class="faq-chevron w-5 h-5 text-gray-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      <div class="faq-answer">${item.a}</div>
    </div>
  `).join('');
}

function toggleFAQ(idx) {
  const item = document.getElementById(`faq-${idx}`);
  const isOpen = item.classList.contains('open');
  document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
  if (!isOpen) item.classList.add('open');
}

/* ================================================================
   13. CHATBOT AI
   ================================================================ */

/** Inisialisasi chatbot dengan pesan sapaan */
function initChatbot() {
  chatHistory = [];
  setTimeout(() => {
    tampilkanPesan('bot', 'Halo! Saya Asisten <strong>SengketaKu</strong>. Saya siap membantu Anda memahami langkah penyelesaian sengketa hukum. Silakan tanyakan apa yang Anda butuhkan! 👋');
    tampilkanSuggestedQuestions();
    // Tampilkan badge notifikasi
    document.getElementById('chatBadge').classList.remove('hidden');
  }, 500);
}

/** Render tombol saran pertanyaan */
function tampilkanSuggestedQuestions() {
  const container = document.getElementById('suggestedQuestions');
  const pertanyaan = [
    'Apa itu somasi?',
    'Kapan harus mediasi?',
    'Berapa lama gugatan?',
    'Apa itu wanprestasi?',
    'Hak konsumen apa saja?',
    'Bagaimana cara PHK yang sah?'
  ];
  container.innerHTML = pertanyaan.map(p =>
    `<button class="suggested-btn" onclick="kirimPertanyaanSuggest('${p}')">${p}</button>`
  ).join('');
}

/** Kirim pertanyaan dari tombol saran */
function kirimPertanyaanSuggest(teks) {
  document.getElementById('chatInput').value = teks;
  kirimPesan();
}

/** Toggle buka/tutup chatbot window */
function toggleChatbot() {
  const win = document.getElementById('chatbotWindow');
  const chatIcon = document.getElementById('chatIcon');
  const closeIcon = document.getElementById('closeIcon');
  const badge = document.getElementById('chatBadge');
  win.classList.toggle('hidden');
  chatIcon.classList.toggle('hidden');
  closeIcon.classList.toggle('hidden');
  badge.classList.add('hidden');
  if (!win.classList.contains('hidden')) {
    document.getElementById('chatInput').focus();
    scrollChatToBottom();
  }
}

/**
 * tampilkanPesan(pesan, role)
 * Render bubble chat untuk 'bot' atau 'user'.
 */
function tampilkanPesan(role, pesan, dasarHukum, langkahBerikutnya) {
  const container = document.getElementById('chatMessages');
  const wrapper = document.createElement('div');
  wrapper.className = `flex ${role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`;

  if (role === 'user') {
    wrapper.innerHTML = `<div class="chat-bubble-user">${pesan}</div>`;
  } else {
    let html = `<div class="chat-bubble-bot"><div>${pesan}</div>`;
    if (dasarHukum && dasarHukum.length > 0) {
      html += `<div class="mt-2">${dasarHukum.map(d => `<span class="chat-law-ref">📖 ${d}</span>`).join('')}</div>`;
    }
    if (langkahBerikutnya) {
      html += `<div class="chat-next-step">→ <strong>Langkah berikutnya:</strong> ${langkahBerikutnya}</div>`;
    }
    html += '</div>';
    wrapper.innerHTML = html;
  }

  chatHistory.push({ role, pesan });
  container.appendChild(wrapper);
  scrollChatToBottom();
}

/** Tampilkan indikator "sedang mengetik" */
function tampilkanTyping() {
  const container = document.getElementById('chatMessages');
  const typing = document.createElement('div');
  typing.id = 'typingIndicator';
  typing.className = 'flex justify-start animate-fade-in';
  typing.innerHTML = `<div class="chat-typing"><span></span><span></span><span></span></div>`;
  container.appendChild(typing);
  scrollChatToBottom();
}

/** Hapus indikator mengetik */
function hapusTyping() {
  const el = document.getElementById('typingIndicator');
  if (el) el.remove();
}

/** Scroll ke bawah chat */
function scrollChatToBottom() {
  const container = document.getElementById('chatMessages');
  container.scrollTop = container.scrollHeight;
}

/** Hapus semua riwayat chat */
function clearChat() {
  if (!confirm('Hapus semua riwayat percakapan?')) return;
  chatHistory = [];
  document.getElementById('chatMessages').innerHTML = '';
  document.getElementById('suggestedQuestions').innerHTML = '';
  initChatbot();
}

/**
 * cariJawaban(teks)
 * Fungsi pencocokan kata kunci utama chatbot.
 * Mencari entri di basisPengetahuan yang paling sesuai.
 * @param {string} teks - Input pengguna
 * @returns {object|null} - Entri jawaban atau null jika tidak ditemukan
 */
function cariJawaban(teks) {
  const input = teks.toLowerCase().trim();
  let bestMatch = null;
  let highestScore = 0;

  basisPengetahuan.forEach(entri => {
    let score = 0;
    entri.keywords.forEach(keyword => {
      if (input.includes(keyword.toLowerCase())) {
        // Beri skor lebih tinggi untuk keyword yang lebih panjang/spesifik
        score += keyword.length;
      }
    });
    if (score > highestScore) {
      highestScore = score;
      bestMatch = entri;
    }
  });

  // Threshold: harus ada minimal 1 keyword yang cocok
  return highestScore > 0 ? bestMatch : null;
}

/**
 * kirimPesan()
 * Handler utama pengiriman pesan chatbot.
 * Memanggil cariJawaban() dan menampilkan respons.
 */
function kirimPesan() {
  const input = document.getElementById('chatInput');
  const teks = input.value.trim();
  if (!teks) return;

  // Tampilkan pesan pengguna
  tampilkanPesan('user', teks);
  input.value = '';
  document.getElementById('suggestedQuestions').innerHTML = '';

  // Sembunyikan tombol saran saat sedang chat aktif
  tampilkanTyping();

  // Simulasi jeda "mengetik" (300–1000ms)
  const delay = 500 + Math.random() * 500;
  setTimeout(() => {
    hapusTyping();
    // Coba panggilAgenAI() — jika tersedia akan menggantikan jawaban lokal
    const responAgen = panggilAgenAI(teks);
    if (responAgen) {
      // Respons dari agen eksternal (masa depan)
      tampilkanPesan('bot', responAgen);
    } else {
      // Fallback ke basis pengetahuan lokal
      const hasil = cariJawaban(teks);
      if (hasil) {
        tampilkanPesan('bot', hasil.jawaban, hasil.dasarHukum, hasil.langkahBerikutnya);
      } else {
        // Tidak ada jawaban — terus terang, tidak menebak
        tampilkanPesan('bot',
          'Maaf, saya tidak memiliki informasi yang spesifik tentang pertanyaan Anda dalam basis pengetahuan saya saat ini. Untuk pertanyaan hukum yang spesifik dan mengikat, saya sangat menyarankan Anda <strong>berkonsultasi langsung dengan advokat terdaftar</strong>.',
          ['UU No. 18 Tahun 2003 tentang Advokat'],
          'Temukan advokat terdaftar di <a href="https://peradi.or.id" target="_blank" class="text-teal font-medium">peradi.or.id</a> atau <a href="https://bphn.go.id" target="_blank" class="text-teal font-medium">bphn.go.id</a>.'
        );
      }
    }
    // Tampilkan kembali saran pertanyaan setelah jawaban
    tampilkanSuggestedQuestions();
  }, delay);
}

/**
 * panggilAgenAI(teks)
 * ============================================================
 * TITIK SAMBUNGAN KE API AGEN LANGFLOW (TAHAP BERIKUTNYA)
 * ============================================================
 * Fungsi ini sengaja dikosongkan. Di tahap berikutnya,
 * implementasikan pemanggilan ke endpoint Langflow/AI agent di sini.
 *
 * Contoh implementasi masa depan:
 *   const response = await fetch('https://your-langflow-api/chat', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify({ message: teks, session_id: 'user_session' })
 *   });
 *   const data = await response.json();
 *   return data.output;
 *
 * @param {string} teks - Pesan pengguna
 * @returns {string|null} - Respons dari agen AI, atau null jika tidak tersedia
 */
function panggilAgenAI(teks) {
  // TODO: Sambungkan ke API Langflow atau agen AI eksternal di sini
  return null; // Kembalikan null agar fallback ke basis pengetahuan lokal
}

/* ================================================================
   14. SECTION REVEAL ANIMATION (INTERSECTION OBSERVER)
   ================================================================ */
function initSectionReveal() {
  const sections = document.querySelectorAll('section');
  if (!window.IntersectionObserver) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  sections.forEach(s => {
    s.classList.add('section-reveal');
    observer.observe(s);
  });
}

/* ================================================================
   15. ACTIVE NAV LINK (SCROLL SPY SEDERHANA)
   ================================================================ */
window.addEventListener('scroll', () => {
  const sections = ['beranda', 'jenis-sengketa', 'cara-kerja', 'diagnosis', 'tahapan', 'somasi', 'checklist', 'faq', 'kontak'];
  let current = '';
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && window.scrollY >= el.offsetTop - 100) current = id;
  });
  document.querySelectorAll('#navbar a').forEach(link => {
    link.classList.remove('nav-link-active');
    if (link.getAttribute('href') === `#${current}`) link.classList.add('nav-link-active');
  });
}, { passive: true });
