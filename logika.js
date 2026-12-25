
/* =========================
   PENGATURAN ADMIN
   ========================= */

const nomorAdminQRIS = "6283830770276";
const nomorAdminOffline = "6281393623725";


/* =========================
   PENGATURAN GOOGLE SHEET
   ========================= */

// GANTI DENGAN URL WEB APP GOOGLE APPS SCRIPT

const URL_SPREADSHEET = "https://script.google.com/macros/s/AKfycbxtEwmTBEZmPdoUARF28FUNksDjNAAmRf8u0bJDxR5bSgIBLtR-Z0huF5tIXDLqtGzc/exec";


/* =========================
   DATA PENDAFTARAN
   ========================= */

let jumlahTiket = 0;
let daftarID = [];
let sedangMengirim = false;


/* =========================
   PILIH TIKET
   ========================= */

function pilihTiket(jumlah) {

    jumlahTiket = jumlah;

    document.getElementById("halamanTiket").style.display = "none";
    document.getElementById("halamanData").style.display = "block";

    let form = document.getElementById("formPeserta");

    form.innerHTML = "";

    for (let i = 1; i <= jumlah; i++) {

        form.innerHTML += `

            <div class="peserta">

                <h3>Peserta ${i}</h3>

                <label>Nama Lengkap:</label>

                <input
                    type="text"
                    name="nama${i}"
                    placeholder="Nama peserta ${i}"
                    required
                >

                <label>Email:</label>

                <input
                    type="email"
                    name="email${i}"
                    placeholder="Email peserta ${i}"
                    required
                >

                <label>No. HP:</label>

                <input
                    type="tel"
                    name="hp${i}"
                    placeholder="Nomor HP peserta ${i}"
                    required
                >

                <label>Asal Sekolah:</label>

                <input
                    type="text"
                    name="sekolah${i}"
                    placeholder="Masukkan nama sekolah"
                    required
                >

                <label>Foto Kartu Pelajar / KIA:</label>

                <input
                    type="file"
                    name="kartu${i}"
                    accept="image/*"
                    required
                >

            </div>

        `;
    }

}


/* =========================
   ID PENDAFTARAN
   ========================= */

function buatIDPendaftaran() {

    let nomor = parseInt(
        localStorage.getItem("nomorPendaftaran") || "0",
        10
    );

    nomor++;

    localStorage.setItem("nomorPendaftaran", nomor);

    return "202716" + String(nomor).padStart(3, "0");

}


/* =========================
   VALIDASI DATA PESERTA
   ========================= */

function kePembayaran() {

    let form = document.getElementById("formPeserta");

    if (!form.reportValidity()) {
        return;
    }

    daftarID = [];

    for (let i = 1; i <= jumlahTiket; i++) {

        daftarID.push(buatIDPendaftaran());

    }

    document.getElementById("halamanData").style.display = "none";

    document.getElementById("halamanPembayaran").style.display = "block";

}


/* =========================
   KOMPRES FOTO
   ========================= */

function kompresFoto(file) {

    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = function(e) {

            const gambar = new Image();

            gambar.onload = function() {

                const canvas = document.createElement("canvas");

                const batas = 1200;

                let lebar = gambar.width;
                let tinggi = gambar.height;

                if (lebar > batas || tinggi > batas) {

                    const skala = Math.min(
                        batas / lebar,
                        batas / tinggi
                    );

                    lebar *= skala;
                    tinggi *= skala;

                }

                canvas.width = Math.round(lebar);
                canvas.height = Math.round(tinggi);

                const context = canvas.getContext("2d");

                context.drawImage(
                    gambar,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                resolve(
                    canvas.toDataURL("image/jpeg", 0.75)
                );

            };

            gambar.onerror = function() {
                reject("Foto tidak dapat dibaca.");
            };

            gambar.src = e.target.result;

        };

        reader.onerror = function() {
            reject("Gagal membaca file.");
        };

        reader.readAsDataURL(file);

    });

}


/* =========================
   MENGAMBIL DATA PESERTA
   ========================= */

async function ambilDataPeserta() {

    let peserta = [];

    for (let i = 1; i <= jumlahTiket; i++) {

        const fileKartu = document.querySelector(
            `[name="kartu${i}"]`
        ).files[0];

        const fotoKartu = await kompresFoto(fileKartu);

        peserta.push({

            id: daftarID[i - 1],

            nama: document.querySelector(
                `[name="nama${i}"]`
            ).value,

            email: document.querySelector(
                `[name="email${i}"]`
            ).value,

            hp: document.querySelector(
                `[name="hp${i}"]`
            ).value,

            sekolah: document.querySelector(
                `[name="sekolah${i}"]`
            ).value,

            fotoKartu: {
                data: fotoKartu
            }

        });

    }

    return peserta;

}


/* =========================
   KIRIM DATA KE SPREADSHEET
   ========================= */

async function simpanKeSpreadsheet(metode) {

    if (URL_SPREADSHEET === "MASUKKAN_URL_WEB_APP_DISINI") {

        alert("URL Google Spreadsheet belum diatur.");

        return false;

    }

    try {

        const peserta = await ambilDataPeserta();

        let buktiPembayaran = null;

        // Ambil bukti pembayaran QRIS
        if (metode === "QRIS") {

            const fileBukti = document.getElementById(
                "buktiPembayaran"
            ).files[0];

            const fotoBukti = await kompresFoto(fileBukti);

            buktiPembayaran = {
                data: fotoBukti
            };

        }

        const dataPendaftaran = {

            jumlahTiket: jumlahTiket,

            metode: metode,

            peserta: peserta,

            buktiPembayaran: buktiPembayaran

        };

        await fetch(URL_SPREADSHEET, {

            method: "POST",

            mode: "no-cors",

            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },

            body: JSON.stringify(dataPendaftaran)

        });

        return true;

    } catch (error) {

        console.error(error);

        alert(
            "Gagal mengirim data. Periksa koneksi internet dan coba kembali."
        );

        return false;

    }

}


/* =========================
   AMBIL NAMA PESERTA
   ========================= */

function ambilNamaPeserta() {

    let nama = [];

    for (let i = 1; i <= jumlahTiket; i++) {

        nama.push(
            document.querySelector(`[name="nama${i}"]`).value
        );

    }

    return nama;

}


/* =========================
   KIRIM WHATSAPP ADMIN
   ========================= */

function kirimWhatsApp(metode) {

    let namaPeserta = ambilNamaPeserta();

    let nomorAdmin = metode === "QRIS"
        ? nomorAdminQRIS
        : nomorAdminOffline;

    let daftarPeserta = "";

    for (let i = 0; i < jumlahTiket; i++) {

        daftarPeserta +=
            `${i + 1}. - *Nama*: ${namaPeserta[i]}\n` +
            `     - *ID*: ${daftarID[i]}\n`;

    }

    let pesan =
`*KONFIRMASI PENDAFTARAN TOUCH#16*

Halo Admin TOUCH#16, saya ingin mengonfirmasi pendaftaran tiket.

*DATA PESERTA*
${daftarPeserta}
*Jumlah Tiket*: ${jumlahTiket} Orang
*Metode Pembayaran*: ${metode}

Mohon konfirmasi pendaftaran saya. Terima kasih.`;

    let linkWhatsApp =
        "https://wa.me/" +
        nomorAdmin +
        "?text=" +
        encodeURIComponent(pesan);

   window.location.href = linkWhatsApp;

}


/* =========================
   PILIH METODE PEMBAYARAN
   ========================= */

async function lanjutPembayaran() {

    if (sedangMengirim) return;

    let metode = document.querySelector(
        'input[name="metode"]:checked'
    );

    if (!metode) {

        alert("Silakan pilih metode pembayaran terlebih dahulu.");

        return;

    }

    // PEMBAYARAN QRIS
    if (metode.value === "QRIS") {

        document.getElementById("halamanPembayaran").style.display = "none";

        document.getElementById("halamanQRIS").style.display = "block";

    }

    // PEMBAYARAN OFFLINE
    else if (metode.value === "Offline") {

        sedangMengirim = true;

        try {

            const berhasil = await simpanKeSpreadsheet("Offline");

            if (berhasil) {

                kirimWhatsApp("Offline");

                alert(
                    "Data pendaftaran telah dikirim ke Google Spreadsheet. Silakan lanjutkan konfirmasi melalui WhatsApp."
                );

            }

        } finally {

            sedangMengirim = false;

        }

    }

}


/* =========================
   CHAT ADMIN QRIS
   ========================= */

async function chatAdminQRIS() {

    if (sedangMengirim) return;

    let bukti = document.getElementById("buktiPembayaran");

    if (!bukti.files || bukti.files.length === 0) {

        alert("Silakan upload bukti pembayaran terlebih dahulu.");

        return;

    }

    if (!bukti.files[0].type.startsWith("image/")) {

        alert("Bukti pembayaran harus berupa gambar.");

        return;

    }

    sedangMengirim = true;

    try {

        const berhasil = await simpanKeSpreadsheet("QRIS");

        if (berhasil) {

            kirimWhatsApp("QRIS");

            alert(
                "Data pendaftaran telah dikirim. Silakan lampirkan kembali bukti pembayaran pada chat WhatsApp admin."
            );

        }

    } finally {

        sedangMengirim = false;

    }

}


/* =========================
   FUNGSI KEMBALI
   ========================= */

function kembali() {

    document.getElementById("halamanData").style.display = "none";

    document.getElementById("halamanTiket").style.display = "block";

}

function kembaliKeData() {

    document.getElementById("halamanPembayaran").style.display = "none";

    document.getElementById("halamanData").style.display = "block";

}

function kembaliKePembayaran() {

    document.getElementById("halamanQRIS").style.display = "none";

    document.getElementById("halamanPembayaran").style.display = "block";

}
