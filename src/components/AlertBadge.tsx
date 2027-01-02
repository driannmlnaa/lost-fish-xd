/* Badge alert "!" satu-satunya untuk semua menu (permintaan
   Andrian 2 Jan 2027: "samain alertnya"): ukuran dan posisi
   persis sama di menu header (Mission/Skill/Boss/Event),
   menu bawah (Rod/Item/Crew/Talent/Dock), tab slot Item,
   tab Misi, panel adegan, dan Pet — 20px, pojok kanan atas
   tombol menunya (kelas .ph-badge di theme.css yang
   menentukan ukuran + posisinya, bukan kelas per menu).
   Badge hanya dirender pemanggil bila memang ada yang bisa
   dibeli/di-upgrade/diklaim saat itu juga di menu tersebut;
   tidak ada yang bisa = tidak ada badge. Gambarnya
   merah-putih saja: lingkaran merah polos, tanda "!" putih,
   tanpa gradasi/bayangan dan tanpa efek hover (.ph-badge
   di theme.css). */
export function AlertBadge() {
  return (
    <span className="ph-badge font-game" aria-hidden="true">!</span>
  );
}
