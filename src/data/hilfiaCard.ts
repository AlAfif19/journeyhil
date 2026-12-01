import type { GalleryItem } from "./journey";

const game = "/assets/processed/game";
const overlay = "/assets/processed/overlay3d";
const thumbs = "/assets/thumbs/profile";

export const hilfiaCard = {
  nickname: "qisthii",
  id: "06122003",
  birthday: { year: 2003, month: 12, day: 6 },
  titles: ["Bandung No.1 Paling Lucu", "Squad: HMTL, DPM, Teater Lima Wajah"],
  avatar: `${thumbs}/hilfia-kerudung-suka.webp`,
  hero: "/assets/photos/hilfia-selfie-kemeja-hijau.webp",
  counters: [
    { icon: "flame", value: "999k", label: "Popularitas" },
    { icon: "heart", value: "24/7", label: "Dikangenin" },
    { icon: "thumb", value: "7.566", label: "Disayang" },
  ],
  badges: [
    { image: `${overlay}/love-aset.png`, value: "★ 111", label: "Rank Lucu Saat Ini" },
    { image: `${overlay}/star-aset.png`, value: "★ 112", label: "Rank Lucu Tertinggi" },
    { image: `${overlay}/moon-aset.png`, value: "15", label: "Medali Manyun" },
    { image: `${game}/strawberry.png`, value: "", label: "Last Bite" },
    { image: `${overlay}/ribbon-aset.png`, value: "", label: "Infinite Cerita" },
    { image: `${game}/kuromi-doll.png`, value: "", label: "Best Baby" },
  ],
  favorites: [
    { image: `${game}/strawberry.png`, label: "Strawberry" },
    { image: `${game}/eskrim.png`, label: "Ice cream" },
    { image: `${game}/kuromi-doll.png`, label: "Kuromi" },
  ],
  ribbons: ["Titan Stiker Level 1", "Kolektor Kuromi II"],
  visitors: [`${thumbs}/cutee.webp`, `${thumbs}/lucuuu.webp`, `${thumbs}/hilfia-pap-helm.webp`],
  totals: [
    { label: "Total senyum", value: "16.358" },
    { label: "Like dari aku", value: "tak terhingga" },
  ],
} as const;

export type StatSeason = {
  label: string;
  circles: { value: string; label: string }[];
  rows: { label: string; value: string }[];
  radar: { label: string; value: number }[];
};

export const hilfiaSeasons: StatSeason[] = [
  {
    label: "Season Saat Ini",
    circles: [
      { value: "331", label: "Selfie" },
      { value: "100%", label: "Win Rate Lucu" },
      { value: "53", label: "MVP di Hati" },
    ],
    rows: [
      { label: "Senyum Legendary", value: "54" },
      { label: "Cemburu Savage", value: "5" },
      { label: "Ketawa Maniac", value: "11" },
      { label: "Triple Cemberut", value: "49" },
      { label: "Double Selfie", value: "260" },
      { label: "Ngambek tapi Lucu", value: "27" },
      { label: "Stiker Terbanyak / Hari", value: "22" },
      { label: "Es Krim Terbanyak", value: "26" },
      { label: "Manyun Beruntun", value: "11" },
      { label: "First Bite Sale Pisang", value: "38" },
      { label: "Kangen Diberikan / Menit", value: "9.718" },
      { label: "Kangen Diterima / Menit", value: "12.875" },
      { label: "Lupa Makan", value: "1.028" },
    ],
    radar: [
      { label: "Lucu", value: 100 },
      { label: "Pinter", value: 100 },
      { label: "Sabar", value: 78 },
      { label: "Ngomong", value: 96 },
      { label: "Manyun", value: 88 },
      { label: "Cemburu", value: 94 },
    ],
  },
  {
    label: "Semua Season",
    circles: [
      { value: "16.358", label: "Selfie" },
      { value: "100%", label: "Win Rate Lucu" },
      { value: "1", label: "MVP Selamanya" },
    ],
    rows: [
      { label: "Senyum Legendary", value: "2.973" },
      { label: "Cemburu Savage", value: "412" },
      { label: "Ketawa Maniac", value: "877" },
      { label: "Triple Cemberut", value: "350" },
      { label: "Double Selfie", value: "7.553" },
      { label: "Ngambek tapi Lucu", value: "352" },
      { label: "Stiker Terbanyak / Hari", value: "62" },
      { label: "Es Krim Terbanyak", value: "66" },
      { label: "Manyun Beruntun", value: "23" },
      { label: "First Bite Sale Pisang", value: "870" },
      { label: "Kangen Diberikan / Menit", value: "99.999" },
      { label: "Kangen Diterima / Menit", value: "99.999" },
      { label: "Lupa Makan", value: "lupa ngitung" },
    ],
    radar: [
      { label: "Lucu", value: 100 },
      { label: "Pinter", value: 100 },
      { label: "Sabar", value: 90 },
      { label: "Ngomong", value: 100 },
      { label: "Manyun", value: 95 },
      { label: "Cemburu", value: 100 },
    ],
  },
];

export function ageOn(date: Date, birthday: { year: number; month: number; day: number } = hilfiaCard.birthday) {
  const hadBirthday =
    date.getMonth() + 1 > birthday.month || (date.getMonth() + 1 === birthday.month && date.getDate() >= birthday.day);
  return date.getFullYear() - birthday.year - (hadBirthday ? 0 : 1);
}

/** Playful numbers that stay the same for a photo on every visit. */
export function photoStats(item: GalleryItem) {
  let seed = 7;
  for (const character of item.src) seed = (seed * 31 + character.charCodeAt(0)) % 99991;
  return {
    cutePower: 2500 + (seed % 1500),
    viewed: 120 + (seed % 780),
    cuteRate: (95 + (seed % 50) / 10).toFixed(1),
  };
}

/**
 * Photos whose subject sits low, as the percentage to focus on from the top.
 * They are shown above the caption so it never covers the person.
 */
const lowSubjects: Record<string, number> = {
  "after-sidang-sempro": 100,
  "mentor-anak": 72,
  "hilfi-mubes": 80,
  "hilfia-mubes": 75,
  "hilfia-clean-bisa-jadi-hero": 100,
  "hilfia-alay": 55,
  "hilfia-ombak": 85,
  "hilfia-ombak-inagurasi": 80,
  "hilfia-stia": 100,
  "hilfia-stia-lapang": 85,
  "hilfia-pengenalan-ring-1": 75,
  "panitia-ombak": 65,
};

export function photoFocus(item: GalleryItem): number | undefined {
  const fileName = item.src.split("/").at(-1) ?? "";
  return lowSubjects[fileName.replace(/\.[a-z0-9]+$/, "")];
}

export function photoThumb(item: GalleryItem) {
  return item.src.replace("/library/", "/thumbs/").replace(/\.[a-z0-9]+$/, ".webp");
}

/** A lighter copy for the gallery: opening many full photos in a row can exhaust a phone. */
export function photoStage(item: GalleryItem) {
  return item.src.replace("/library/", "/stage/").replace(/\.[a-z0-9]+$/, ".webp");
}

export function videoPoster(item: GalleryItem) {
  return item.src.replace("/library/profile/", "/posters/").replace(/\.mp4$/, "-poster.webp");
}
