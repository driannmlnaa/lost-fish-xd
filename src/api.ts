/* Titik akses save versi publik: seluruhnya lokal di perangkat
   pemain (lihat platform/localSave.ts). Tidak ada server,
   tidak ada akun, tidak ada data yang dikirim ke mana pun. */
import { getLocalSaveApi, type LocalSaveApi } from "./platform/localSave";

export const api: LocalSaveApi = new Proxy({} as LocalSaveApi, {
  get(_target, prop) {
    const real = getLocalSaveApi();
    const value = real[prop as keyof LocalSaveApi];
    return typeof value === "function" ? value.bind(real) : value;
  },
});
