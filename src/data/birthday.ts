// In the text below, *word* is set in the flowing script and _word_ in the pixel font.
export const birthdayGift = {
  sprite: "/assets/birthday/gift-sprite.webp",
  envelopeSprite: "/assets/birthday/envelope-sprite.webp",
  paper: [
    "/assets/birthday/paper-top.webp",
    "/assets/birthday/paper-mid.webp",
    "/assets/birthday/paper-bottom.webp",
    "/assets/birthday/paper-bow.webp",
    "/assets/birthday/paper-skull.webp",
  ],
  tapsToOpen: 3,
  tapHints: ["pencet kadonya *3 kali*", "eh, *goyang!* 2 kali lagi", "dikit lagi... *satu kali lagi!*"],
  song: {
    youtubeId: "ckjD6YuXOy0",
    title: "Zhu ni shengri kuai le",
  },
  photos: [
    {
      src: "/assets/birthday/kemeja-hijau.webp",
      alt: "Hilfia selfie memakai kemeja hijau dan kerudung hitam",
      caption: "si *kemeja* _hijau_",
      position: "52% 50%",
    },
    {
      src: "/assets/birthday/jas-lab.webp",
      alt: "Hilfia selfie memakai jas lab",
      caption: "_anak_ *lab*",
      position: "50% 12%",
    },
    {
      src: "/assets/birthday/dekat-kamera.webp",
      alt: "Hilfia manyun sangat dekat dengan kamera",
      caption: "*kedeketan* _ih_",
      position: "50% 30%",
    },
    {
      src: "/assets/birthday/turun-lapangan.webp",
      alt: "Hilfia selfie saat kegiatan di lapangan",
      caption: "_turun_ *lapangan*",
      position: "50% 25%",
    },
  ],
  title: "hbd lop baby",
  subtitle: "*today is* _ur day,_ *always happy*",
  greeting: ["*Selamat ulang tahun,*", "_Hilfia Qisthi Amalia._"],
  letter: [
    "Hari ini *semuanya tentang kamu,* jadi _senyum_ yang *banyak* ya.",
    "Semoga di umur yang baru kamu *sehat terus,* makin _bahagia,_ rezekinya *lancar,* dan semua yang lagi kamu perjuangin *dimudahin* _satu per satu._",
    "Makasih udah jadi _kamu._ *Kemeja formal* di _DPM_ di _HMTL,_ jas lab, lagi panas panasan di *lapangan,* atau selfie kameranya _deket pican,_ di mataku kamu tetap *yang paling lucu.*",
    "Kalau nanti ada hari yang *berat,* inget aku selalu _bangga_ sama kamu dan bakal *tetap ada di sini.*",
  ],
  signature: ["*i lop u,*", "_hari ini dan seterusnya_"],
} as const;
