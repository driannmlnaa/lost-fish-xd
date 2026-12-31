/* Cerita pendek 100 ikan (Giliran G): satu cerita unik per
   spesies, ditulis tangan mengikuti nama, bentuk, dan lore
   zonanya. Bukan teks pengisi dan bukan hasil templat —
   sim/giliran-g-test.ts memeriksa tepat 100 entri, semuanya
   unik, dan tidak ada yang sekadar mengulang deskripsi kartu.
   Cerita hanya tampil sesudah ikan tertangkap; siluet ikan
   belum tertangkap tidak membocorkannya. */

export const FISH_STORIES: Readonly<Record<string, string>> = {
  /* Zona 1 — Kolam Desa */
  "lele-kampung": "Pak Darma bersumpah lele ini sudah mencuri umpan dari tiga generasi keluarganya. Setiap kali tertangkap, ia selalu dilepas lagi dekat tiang dermaga yang sama, seolah kolam punya penjaga berkumis yang tidak pernah benar-benar pergi.",
  "nila-ceria": "Kawanan nila ini berputar mengelilingi teratai setiap pagi seperti rombongan arisan yang menunggu giliran. Anak-anak desa menghitung putarannya untuk menebak cuaca, dan anehnya tebakan itu lebih sering benar daripada salah.",
  "gurame-sultan": "Gurame ini berenang sangat pelan sampai ikan kecil berani menumpang di punggungnya. Warga desa menyebutnya sultan bukan karena ukurannya, melainkan karena semua penghuni kolam otomatis minggir sebelum ia meminta jalan.",
  "koi-emas": "Sisik koi ini pernah memantulkan cahaya sore ke jendela warung sampai pemiliknya mengira ada kebakaran. Sejak itu, siapa pun yang melihat kilau emas di kolam akan berhenti bekerja sebentar, sekadar untuk memastikan keberuntungan sedang lewat.",
  "naga-kolam": "Kakek buyutmu konon pernah berjanji tidak akan mengeringkan kolam selama naga ini masih menjaga mata air di dasarnya. Janji itu tidak tertulis di mana pun, tetapi tidak ada satu pun keturunannya yang berani melanggarnya.",
  "sepat-pelangi-kolam": "Sepat kecil ini berubah warna mengikuti jam makan: pucat saat lapar, merah muda sesudah kenyang. Pak Darma memakainya sebagai jam dinding hidup, dan ia lebih tepat daripada jam warung yang baterainya selalu habis.",

  /* Zona 2 — Sungai Jernih */
  "wader-kilat": "Wader ini berenang melawan arus hanya untuk membuktikan ia bisa, lalu hanyut kembali sambil berpura-pura itu rencananya sejak awal. Sari si pengantar kopi menamainya seperti kurir tercepat di desa, dan nama itu melekat sampai sekarang.",
  "ikan-mas-sungai": "Ikan mas sungai ini berotot karena setiap hari berlatih melawan arus di bawah jembatan bambu. Pemancing yang berhasil menariknya biasanya bukan yang paling kuat, melainkan yang paling sabar membiarkan arus ikut bekerja.",
  "baung-perak": "Kumis perak baung ini bergetar beberapa detik sebelum umpan menyentuh air, seolah ia mendengar niat pemancing lebih dulu. Trik lama para pemancing sungai: kalau kumisnya diam, berarti yang mendekat bukan umpan, melainkan predator.",
  "arwana-sungai": "Arwana ini melompat keluar air di tikungan sungai yang sama setiap senja, tepat saat cahaya membuat sisik merahnya menyala. Orang-orang yang pulang dari ladang sengaja melambat di tikungan itu, berharap jadi penonton pertunjukan singkatnya.",
  "siluman-arus": "Tidak ada yang pernah melihat siluman arus datang; yang terasa hanya senar yang tiba-tiba menegang seperti ditarik tangan tak terlihat. Sari bilang sungai menyembunyikannya karena ia adalah arus itu sendiri yang sesekali ingin jadi ikan.",
  "belanak-arus-jernih": "Belanak ini melompat melawan arus bukan untuk kabur, melainkan untuk olahraga, lalu mendarat dengan gaya yang terlalu rapi untuk ikan sekecil itu. Anak-anak sungai menirunya dengan melompat dari batu, dan belanak itu selalu menang.",

  /* Zona 3 — Danau Kabut */
  "mujair-kabut": "Mujair ini warnanya persis kabut pagi, sehingga pemancing sering mengira umpannya disambar bayangan sendiri. Mbah Wiryo bilang ikan yang tidak terlihat bukan berarti tidak ada; ia hanya sedang mengajarkanmu memancing dengan telinga.",
  "patin-bulan": "Perut pucat patin ini bercahaya samar saat kabut paling tebal, seperti bulan yang kesiangan pulang. Perahu-perahu kecil mengikuti cahayanya untuk menemukan dermaga, dan patin itu tidak pernah sekalipun menyesatkan mereka.",
  "belida-kaca": "Tubuh belida ini tembus pandang sampai tulangnya terlihat seperti peta sungai kecil di dalam kaca. Peneliti yang datang untuk memotretnya selalu pulang dengan foto kabut saja, karena belida kaca hanya muncul untuk yang tidak membawa kamera.",
  "koi-kabut-abadi": "Koi ini hanya muncul saat kabut menelan mercusuar kecil di tengah danau, dan hilang sebelum kabut sempat menipis. Mereka yang pernah melihatnya mengaku mendengar lonceng kecil yang sama seperti cerita Mbah Wiryo.",
  "hantu-danau": "Sirip hantu danau melayang seperti kain tipis yang lupa jatuh ke air. Ia tidak menakutkan siapa pun; justru perahu yang tersesat sering mengikutinya, karena hantu ini selalu berenang ke arah air yang paling tenang.",
  "sepat-kabut-perak": "Sepat pipih ini memantulkan kabut seperti cermin kecil yang berenang, sehingga kadang terlihat dua ekor padahal hanya satu. Mbah Wiryo menghitungnya dua kali selama bertahun-tahun sebelum sadar ia ditipu pantulannya sendiri.",

  /* Zona 4 — Rawa Bakau */
  "gabus-rawa": "Gabus ini bisa bertahan di lumpur saat air surut, menunggu hujan berikutnya dengan kesabaran yang membuat pemancing malu. Rani si pemanjat bakau pernah menandainya dengan pita merah; tiga musim kemudian gabus itu masih ada, pitanya sudah jadi bagian dari kulitnya.",
  "belut-listrik": "Belut ini pernah menyetrum ember logam sampai ikan di dalamnya melompat keluar semua. Sejak kejadian itu, aturan pertama di rawa bakau ditulis di papan dermaga: jangan pegang ekornya, serius, ini bukan pantun.",
  "toman-raksasa": "Toman ini menguasai tikungan rawa yang paling dalam dan semua predator lain tahu batas wilayahnya. Rani bilang toman raksasa tidak pernah menyerang perahu; ia hanya menatap, dan tatapan itu cukup membuat siapa pun mengayuh lebih cepat.",
  "arwana-bakau": "Sisik oranye arwana ini menyala di antara akar bakau yang gelap seperti lentera yang berenang. Saat air payau naik, kilainya terlihat dari jauh dan menjadi tanda bagi nelayan bahwa jalur pulang masih aman dilewati.",
  "ratu-rawa": "Semua predator rawa minggir saat ratu ini lewat, termasuk toman yang biasanya tidak takut apa pun. Tidak ada yang tahu umurnya; akar bakau tertua di rawa pun konon tumbuh sesudah ia sudah berkuasa di sini.",
  "kakap-bakau-kecil": "Kakap kecil ini berani menatap predator dari balik akar bakau, seolah ukuran bukan urusannya. Rani menyebutnya calon penguasa rawa, dan toman raksasa tampaknya setuju, karena ia tidak pernah mengganggunya.",

  /* Zona 5 — Pantai Karang */
  "kerapu-karang": "Kerapu ini diam di celah karang yang sama bertahun-tahun sampai karang tumbuh mengikuti bentuk badannya. Bimo si penyelam memberi nama celah itu 'gua kerapu', dan ikan lain tahu gua itu sudah ada pemiliknya.",
  "kakap-merah": "Merah kakap ini bukan karena malu, melainkan karena ia memang ikan paling mahal di pantai karang dan ia tahu itu. Nelayan yang menangkapnya selalu berfoto dulu sebelum menjual, untuk bukti bahwa hari itu mereka pernah kaya sebentar.",
  "tuna-karang": "Tuna ini tidak pernah berhenti berenang; bahkan saat tidur pun ia tetap bergerak mengelilingi terumbu. Bimo pernah mengikutinya dengan perahu selama sejam dan menyerah, sementara tuna itu baru pemanasan.",
  "hiu-karang": "Sirip hiu ini membelah permukaan air seperti pisau yang tahu persis ke mana ia pergi. Anehnya, ia tidak pernah mengganggu penyelam; Bimo bilang hiu karang hanya penasaran pada gelembung, bukan pada orangnya.",
  "putri-karang": "Ekor putri karang mengembang seperti gaun pesta setiap kali ia melewati taman terumbu. Koin tua yang ditemukan Bimo di celah karang berukir gambar ikan berekor gaun, dan sampai sekarang tidak ada yang tahu siapa yang mengukirnya.",
  "bawal-karang-emas": "Bawal bulat berkilau ini selalu dikawal ikan-ikan kecil seperti rombongan pengiring pengantin. Kalau kawalannya bubar, itu tanda ada predator dekat, dan nelayan pantai membaca tanda itu lebih cepat daripada ramalan cuaca.",

  /* Zona 6 — Laut Dalam */
  "ikan-lentera": "Ikan lentera membawa cahayanya sendiri ke mana-mana, dan pola kedipnya selalu sama tiap tengah malam. Dr. Laksmi mencatat pola itu bertahun-tahun; katanya itu bukan acak, melainkan jawaban untuk sesuatu yang jauh lebih besar di bawah.",
  "anglerfish": "Anglerfish ini memancing dengan umpan bercahaya di kepalanya, persis seperti pemancing yang menunggu di dermaga. Ironinya tidak pernah hilang: ikan yang tertangkap olehnya dan pemancing yang menangkapnya sama-sama kalah oleh rasa penasaran.",
  "cumi-raksasa": "Tentakel cumi ini lebih panjang dari perahu peneliti, tetapi ia memakainya hanya untuk melambai pelan dari kegelapan. Dr. Laksmi bersikeras cumi itu pemalu; kru kapal bersikeras mereka tidak mau membuktikannya dari dekat.",
  "naga-palung": "Sisik naga palung berpendar hijau di kegelapan abadi, meninggalkan jejak cahaya yang memudar perlahan. Kapal selam kecil yang pernah mengikutinya pulang dengan baterai habis dan cerita yang tidak dipercaya siapa pun di darat.",
  "leviathan-mini": "Leviathan ini disebut mini hanya karena ada versi yang jauh lebih besar, dan perbandingan itu tidak menenangkan siapa pun. Ia tetap cukup besar untuk membuat perahu terasa seperti mainan yang kebetulan mengapung.",
  "ikan-kapak-perak": "Badan ikan ini seperti mata kapak yang berenang tegak, membelah air gelap tanpa suara. Cahaya senter dermaga yang mengenainya selalu terpantul ke arah yang tidak terduga, seolah ia sengaja mengacaukan arah pulang cahaya itu.",

  /* Zona 7 — Palung Kristal */
  "ikan-kristal": "Ikan kristal berkilau tiap kena cahaya senter, dan kilainya berbeda-beda tergantung sudut datangnya. Peneliti palung memakainya untuk mengkalibrasi lampu mereka, sampai ikan itu sadar dan mulai menghindar setiap kali lampu menyala.",
  "ubur-permata": "Ubur permata berdenyut pelan seperti lampu hias yang digantung di ruang kaca bumi. Denyutnya teratur sekali sampai kru peneliti menjadikannya metronom untuk menghitung waktu di kedalaman yang tidak mengenal siang.",
  "kuda-laut-berlian": "Kuda laut ini berdiri tegak dan berkilau seperti perhiasan yang menolak disimpan di kotak. Ia berenang sangat pelan, tetapi tidak ada ikan palung yang berani mendahuluinya, seolah gaya memang punya hak jalan sendiri.",
  "phoenix-laut": "Sirip phoenix laut seperti api yang tidak padam di air, dan setiap kali ia berenang cepat, kristal di dinding palung ikut menyala. Legenda lama bilang ia lahir kembali dari abu vulkanik dasar laut, dan ia tidak pernah membantahnya.",
  "inti-bumi": "Perut ikan ini menyala seperti magma yang terperangkap di dalam tubuh yang sabar. Air di sekitarnya selalu sedikit lebih hangat, dan ikan-ikan kecil berkumpul di dekatnya saat arus dingin turun dari permukaan.",
  "belut-permata-palung": "Ruas tubuh belut ini berkilau seperti untaian permata yang dirangkai tangan tak terlihat. Saat ia melingkar di antara kristal, mustahil membedakan mana belut dan mana dinding palung, dan memang itu tujuannya.",

  /* Zona 8 — Samudra Bintang */
  "ikan-nebula": "Pola di sisik ikan nebula seperti awan gas antarbintang yang berputar sangat pelan. Kapten Arka mengaku polanya berubah setiap tahun, mengikuti langit yang hanya bisa dilihat dari samudra ini.",
  "paus-bintang": "Nyanyian paus bintang terdengar seperti radio luar angkasa yang mencari frekuensi pulang. Pelaut tua di samudra ini tidak pernah berlayar saat nyanyiannya berhenti, karena itu berarti ada sesuatu yang lebih besar sedang mendengarkan.",
  "koi-galaksi": "Bintik-bintik koi ini membentuk rasi yang tidak ada di peta langit mana pun. Astronom yang pernah melihatnya pulang dengan catatan penuh dan kesimpulan sederhana: langit di bawah air lebih luas daripada langit di atasnya.",
  "naga-kosmik": "Ekor naga kosmik meninggalkan jejak cahaya seperti komet yang berenang di dalam samudra. Jejak itu bertahan semalaman, dan kapal-kapal mengikuti garis cahayanya untuk menyeberangi bagian samudra yang tidak terpetakan.",
  "dewa-samudra": "Matanya seperti dua matahari kecil, dan ikan-ikan lain berenang menghadap cahayanya seperti berjemur. Kapten Arka bilang dewa samudra tidak pernah meminta disembah; ia hanya ingin ditemani, dan itu jauh lebih masuk akal.",
  "pari-nebula-bintang": "Sayap pari ini bertabur bintang yang tidak tercatat di peta langit, dan taburannya bergeser tiap kali ia mengepak. Kalau kamu melihat bintang jatuh di samudra ini, mungkin itu hanya pari nebula yang sedang berbelok.",

  /* Zona 9 — Sungai Bawah Tanah */
  "lele-gua-buta": "Lele gua ini kehilangan matanya dimakan gelap, tetapi kumisnya membaca sungai lebih baik daripada mata siapa pun. Nara si pemandu gua bilang lele ini tahu tamu datang dari getaran langkah di batu, jauh sebelum senter menyala.",
  "sidat-gema": "Sidat ini bergerak mengikuti pantulan suara di dinding gua, menari mengikuti gemanya sendiri. Kalau kamu bertepuk sekali di sungai bawah tanah, sidat gema akan menjawab dengan gerakan yang sama persis, hanya lebih anggun.",
  "pari-batu-sungai": "Pari ini pipih seperti batu sungai dan diam menunggu mangsa lewat di atasnya. Nara pernah duduk di atasnya mengira itu batu datar; pari itu berenang pergi dengan sopan, dan Nara tidak pernah duduk sembarangan lagi.",
  "arwana-kristal-gua": "Sisik arwana ini memantulkan cahaya kristal gua jadi pelangi kecil yang menari di dinding batu. Pemandu gua sengaja mematikan senter saat ia lewat, karena pertunjukan itu terlalu bagus untuk diterangi lampu buatan.",
  "naga-bawah-tanah": "Tanduk naga ini menggaruk langit-langit gua setiap kali ia berenang ke hulu, meninggalkan garis-garis yang dikira ukiran kuno. Arkeolog yang datang untuk menelitinya pulang dengan kesimpulan jujur: ukirannya masih hidup dan sedang lewat.",
  "ratu-sungai-gelap": "Ekor ratu sungai gelap seperti gaun malam tanpa bintang, dan ia hanya muncul saat gema gua paling jernih. Nara bilang ratu ini penjaga sungai bawah tanah, dan sungai yang dijaga ratu tidak pernah menelan tamu yang sopan.",

  /* Zona 10 — Danau Obsidian */
  "ikan-kaca-hitam": "Badan ikan ini seperti serpihan kaca vulkanik yang memutuskan untuk berenang. Vera si pengrajin kaca pernah mencoba meniru warnanya selama setahun dan gagal, karena hitamnya berubah tergantung siapa yang menatapnya.",
  "belut-obsidian": "Belut ini licin, hitam, dan tepinya setajam pisau batu purba. Ia meluncur di air danau tanpa riak, dan pantulannya di permukaan selalu tertinggal sepersekian detik, seolah bayangannya ragu untuk ikut.",
  "kakap-cermin-danau": "Sisik kakap ini memantulkan wajahmu sebelum ia menyambar umpan, jadi kamu selalu melihat dirimu sendiri yang terkejut. Vera bilang danau obsidian memang begitu: ia menunjukkan pemancing yang akan datang kalau kamu tidak menyerah.",
  "pari-obsidian": "Sayap pari ini membelah air hitam tanpa suara, meninggalkan garis pantulan yang menutup kembali seperti tidak pernah dibuka. Kapal yang melintas di atasnya sering mengira melihat bayangan awan, padahal langit sedang cerah.",
  "leviathan-kaca": "Raksasa tembus pandang ini jantungnya ungu menyala, terlihat berdenyut dari permukaan danau. Denyutnya pelan dan teratur, dan orang-orang di tepi danau tanpa sadar menyamakan napas mereka dengannya.",
  "mahkota-obsidian": "Duri kepala ikan ini seperti mahkota raja vulkanik yang tidak pernah turun takhta. Ia berenang selalu di tengah danau, dan ikan lain menjaga jarak yang sama persis, seperti istana yang tahu tata krama.",

  /* Zona 11 — Laut Awan */
  "ikan-awan-kecil": "Ikan ini selembut kapas dan secepat angin pagi, dan ia sering tidur di atas awan yang paling tebal. Pilot Bara pernah menemukannya menumpang di sayap pesawat pos langit, tertidur pulas sampai tujuan.",
  "layur-angin": "Layur ini panjang dan tipis seperti pita yang diterbangkan angin, berenang dengan meliuk mengikuti arus udara. Kalau layur angin terlihat dari dermaga awan, itu tanda angin baik untuk berlayar hari itu.",
  "pari-awan": "Pari ini melayang di atas lautan awan seperti layang-layang hidup yang tidak butuh benang. Anak-anak dermaga langit berlomba menebak ke mana ia akan berbelok, dan pari itu seolah sengaja mengacaukan semua tebakan.",
  "koi-langit": "Sirip koi langit seperti sayap burung camar, dan ia kadang benar-benar terbang beberapa meter sebelum menyelam kembali ke awan. Camar-camar asli menganggapnya kerabat jauh yang aneh tetapi tetap kerabat.",
  "naga-awan": "Badan naga ini bergulung seperti awan badai yang jinak, dan guntur kecil terdengar setiap kali ia bersin. Petani langit menunggu bersinnya sebagai tanda hujan akan turun ke ladang di bawah.",
  "ikan-sayap-senja": "Sayap ikan ini berwarna langit jam enam sore, oranye yang berubah ungu saat ia berbelok. Surat balasan tanpa pengirim yang diterima Bara bergambar ikan ini, dan sampai sekarang pengirimnya masih misteri.",

  /* Zona 12 — Kepulauan Kabut Abadi */
  "mujair-kabut-abadi": "Mujair ini tidak pernah melihat matahari dan tampaknya tidak peduli juga. Ia mengenal kepulauan kabut dari suhu air dan bunyi mercusuar, peta yang tidak pernah berubah walau pulaunya berpindah.",
  "belida-kabut": "Belida ini muncul dari kabut dan hilang lagi sebelum sempat difoto, selalu selangkah lebih cepat dari kamera mana pun. Nenek Sinta bilang belida kabut bukan menghindar; ia hanya tidak suka jadi kenang-kenangan.",
  "kerapu-pulau-hantu": "Kerapu ini menjaga bangkai kapal yang tidak ada di peta mana pun, di pulau yang berpindah setiap pagi. Yang pernah menemukannya mengaku kapalnya masih utuh dan lampunya masih menyala, tetapi tidak ada yang bisa kembali ke tempat yang sama.",
  "arwana-kabut-perak": "Sisik perak arwana ini berkilau samar di balik kabut, cukup untuk menunjukkan jalan, tidak cukup untuk ditangkap kamera. Nelayan kepulauan mengikutinya saat mercusuar tertutup kabut, dan ia tidak pernah salah arah.",
  "penguasa-kabut": "Tanduk penguasa kabut adalah mercusuar terakhir di kepulauan ini, menyala redup saat kabut paling tebal. Nenek Sinta menjaga mercusuar batu, tetapi ia selalu bilang yang sebenarnya menjaga kepulauan adalah ikan ini.",
  "putri-kepulauan-kabut": "Ekor putri ini meninggalkan jejak kabut merah muda yang bertahan beberapa menit di permukaan air. Kapal yang mengikuti jejak merah muda selalu sampai ke pulau yang dicari, walau pulau itu kemarin tidak ada di sana.",

  /* Zona 13 — Palung Matahari */
  "ikan-abu-surya": "Sisik ikan ini seperti abu hangat yang belum padam, berpendar pelan setiap kali arus dingin lewat. Vera mengumpulkannya untuk campuran kaca, tetapi ikan abu surya selalu lolos dengan cara yang sopan: berenang pergi sebelum jaring turun.",
  "kakap-bara": "Sirip kakap ini menyala oranye seperti bara ditiup angin, makin terang makin cepat ia berenang. Pemancing palung membaca terangnya sirip untuk menebak kapan ia akan menyambar, dan kakap itu tahu ia sedang dibaca.",
  "pari-lidah-api": "Sayap pari ini menjilat air seperti lidah api raksasa, meninggalkan jejak uap tipis di permukaan palung. Dari jauh ia terlihat seperti kebakaran yang berenang, dan tidak ada kapal yang berani mendekat untuk memastikan.",
  "arwana-matahari": "Arwana ini melompat dan sesaat menutupi matahari palung, membuat seluruh perairan berkedip sekali. Koin tua dari pantai karang ternyata bergambar ikan ini, dan koin itu tetap hangat bahkan setelah semalaman di air dingin.",
  "serafim-palung": "Sayap sirip serafim berlapis cahaya dan air di sekitarnya mendidih pelan seperti teh yang baru diseduh. Ia tidak pernah terburu-buru; kehadirannya saja cukup membuat ikan palung lain berenang lebih rapi.",
  "raja-palung-matahari": "Tanduk raja ini adalah mahkota api yang tidak pernah padam, bahkan di kedalaman yang paling dingin. Senar pemancing terasa hangat di tangan saat ia mendekat, peringatan paling jujur yang pernah diberikan ikan mana pun.",

  /* Zona 14 — Samudra Cermin */
  "ikan-perak-pantul": "Badan ikan ini memantulkan ikan di sebelahnya, bukan dirinya sendiri, sehingga ia selalu terlihat seperti ikan lain. Kapten Arka pernah menghitung kawanan ini dua kali lipat dari jumlah sebenarnya, dan ikan-ikan itu tampaknya menikmati kekacauannya.",
  "belanak-cermin": "Belanak ini melompat berpasangan dengan bayangannya sendiri, mendarat tepat saat bayangannya menyentuh air. Tidak ada yang tahu mana yang asli dan mana yang pantulan, termasuk, mungkin, belanak itu sendiri.",
  "kakap-kembar": "Kakap ini selalu berenang berdua, dan yang satu mungkin cuma pantulan yang terlalu setia. Pemancing yang menangkap salah satunya selalu merasa kehilangan, karena yang tertinggal di air terlihat menunggu pasangannya pulang.",
  "pari-cermin-retak": "Sayap pari ini berfaset seperti cermin yang retak seribu, memantulkan langit jadi ribuan keping kecil. Setiap keping menunjukkan langit yang sedikit berbeda, dan pari itu berenang membawa semua kemungkinan cuaca sekaligus.",
  "dewi-pantulan": "Wajah dewi ini adalah wajah pemancing yang menatapnya, versi yang lebih berani. Arka pernah melihat dirinya sepuluh tahun lebih muda memancing dari perahu yang sama, dan pemuda itu mengangguk sebelum melempar ke arah berlawanan.",
  "penguasa-dua-wajah": "Satu wajah penguasa ini menghadap masa lalu, satu lagi masa depan, dan keduanya tidak pernah sepakat soal arah berenang. Ia berputar perlahan di tengah samudra cermin, seperti kompas yang menimbang dua kehidupan sekaligus.",

  /* Zona 15 — Gerbang Akhir Langit */
  "ikan-anak-tangga-langit": "Ikan ini berenang naik-turun seperti menaiki tangga tak terlihat yang menghubungkan laut dan langit. Ia tidak pernah sampai ke atas dan tidak pernah turun ke dasar; tangganya memang untuk dinaiki, bukan untuk diselesaikan.",
  "layur-gerbang": "Panjang layur ini seperti kunci yang membuka ambang langit, dan gerbang bergetar pelan setiap kali ia lewat. Bara si pilot pos langit selalu menunggu layur ini lewat dulu sebelum menerbangkan pesawatnya menembus gerbang.",
  "pari-penjaga-awan": "Pari ini berpatroli di ambang gerbang, memeriksa siapa yang lewat dengan tatapan petugas yang tidak bisa disuap. Ia membiarkan semua orang lewat pada akhirnya, tetapi urutan pemeriksaannya tidak pernah bisa ditebak.",
  "koi-ambang-fajar": "Sisik koi ini berwarna langit lima menit sebelum matahari terbit, warna yang tidak punya nama di bahasa mana pun. Ia hanya muncul di ambang gerbang saat fajar, seolah warna itu memang hanya ada di tempat dan waktu tersebut.",
  "naga-gerbang-terakhir": "Badan naga ini melingkari gerbang; kepalanya menjaga, ekornya mengunci, dan ia menguji kesabaran, bukan kekuatan. Surat tanpa pengirim itu akhirnya terbaca di cahaya gerbang: jangan takut pada ikan terakhir, takutlah berhenti penasaran sebelum melihatnya.",
  "malaikat-komet": "Ekor malaikat ini meninggalkan jejak komet yang tidak pernah padam, membentang dari gerbang sampai ke samudra di bawah. Kapal langit mengikuti jejaknya pulang, dan jejak itu selalu cukup terang untuk yang paling tersesat sekalipun.",

  /* Zona 16 — Inti Samudra Semesta */
  "ikan-debu-bintang": "Ikan ini terbuat dari debu bintang yang menolak jadi bintang, memilih berenang daripada bersinar diam. Di inti samudra, ia adalah yang paling kecil dan paling tua sekaligus, dan tidak ada yang berani meremehkannya.",
  "belut-gravitasi": "Air melengkung mengikuti badan belut ini yang panjang, sehingga umpan selalu jatuh sedikit meleset dari titik bidik. Pemancing inti belajar membidik bayangannya, bukan ikannya, dan belut itu menghargai usaha tersebut.",
  "kakap-lubang-hitam": "Mulut kakap ini menarik cahaya dan umpan sama rakusnya, dan air di sekitarnya selalu berputar pelan ke arahnya. Ia tidak jahat; ia hanya sangat lapar sejak awal semesta, dan semesta tampaknya memakluminya.",
  "pari-galaksi-inti": "Sayap pari ini memuat galaksi spiral yang berputar pelan, lengkap dengan bintang-bintang yang lahir dan padam di dalamnya. Mengepak sekali saja menggeser arus inti, jadi ia mengepak dengan sangat, sangat hati-hati.",
  "leviathan-semesta": "Setiap sisik leviathan ini adalah samudra yang pernah kamu kunjungi, dari kolam desa sampai gerbang langit. Menatapnya seperti membaca peta kakek yang sudah selesai digambar, dan halaman terakhirnya adalah dirimu sendiri.",
  "jantung-samudra-semesta": "Denyut jantung ini adalah pasang surut semua perairan, dari kolam desa sampai inti semesta. Di halaman terakhir petanya kakek menulis: sisanya, gambar sendiri petamu. Ikan ini adalah titik di akhir kalimat itu, sekaligus awal kalimat berikutnya.",

  /* Ikan rahasia */
  "saksi-aurora-terakhir": "Ia menyaksikan aurora pertama dan berjanji menyaksikan yang terakhir, janji yang membuatnya menunggu lebih lama dari umur bintang mana pun. Siapa pun yang menangkapnya mewarisi separuh janjinya: menatap langit sampai cahaya terakhir padam.",
  "penjaga-empat-gerbang": "Empat gerbang perairan pernah ia jaga bergantian, dan ia mengingat setiap pemancing yang pernah melewatinya. Ia hanya muncul untuk yang sudah membuktikan keberanian di empat zona berbeda, karena penjaga tidak menghormati jalan pintas.",
  "ratu-empat-mutasi": "Albino, Emas, Kristal, dan Raksasa pernah singgah di sisiknya dalam satu malam, dan sejak itu ia tidak pernah kembali ke warna aslinya. Ia menunggu pemancing yang mengumpulkan keempat mutasi, satu-satunya yang bisa memahami kenapa ia berubah.",
  "anak-pelayaran-kedua": "Ia lahir dari musim yang sudah lewat dua kali, dan mutiara adalah mainannya sejak kecil. Hanya pemancing yang sudah berlayar dua kali yang bisa melihatnya, karena ikan ini hanya percaya pada orang yang pernah memulai lagi dari awal.",
};
