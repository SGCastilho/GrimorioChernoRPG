import {
  Settings,
  ScrollText,
  Trophy,
  BookOpen,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Pause,
  ArrowLeft,
  ChevronRight,
  Skull,
  Feather,
  Play,
  RotateCcw,
  House,
  Heart,
  Wind,
  Shield,
  Sun,
  Star,
  Sparkles,
  Timer,
  Magnet,
  Lock,
  Check,
  Flame,
  Download,
  Upload,
} from "lucide";
const icons = {
  Settings,
  ScrollText,
  Trophy,
  BookOpen,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Pause,
  ArrowLeft,
  ChevronRight,
  Skull,
  Feather,
  Play,
  RotateCcw,
  House,
  Heart,
  Wind,
  Shield,
  Sun,
  Star,
  Sparkles,
  Timer,
  Magnet,
  Lock,
  Check,
  Flame,
  Download,
  Upload,
};
const special: Record<string, string> = {
  Torii:
    "M1 3Q12 6 23 3L22 6H2ZM3 10H21M6 6L5 21M18 6L19 21M4 21H7M17 21H20M12 6V10M7 13Q12 16 17 13M10 15V17M14 15V17",
  Fox: "M3 3L9 7Q12 6 15 7L21 3L20 12Q20 17 12 22Q4 17 4 12ZM6 11L10 14L7 13ZM18 11L14 14L17 13ZM11 18H13L12 19ZM12 9V11",
  Flower:
    "M12 12Q3 2 12 1Q21 2 12 12Q19 1 23 9Q24 16 12 12Q25 16 18 22Q11 24 12 12Q13 24 6 22Q-1 16 12 12Q0 16 1 9Q5 1 12 12Z",
};
export function icon(n: string) {
  const body = special[n]
    ? '<path d="' + special[n] + '"/>'
    : icons[n as keyof typeof icons]
        [2]!.map(
          ([t, a]) =>
            "<" +
            t +
            " " +
            Object.entries(a)
              .map(([k, v]) => k + '="' + v + '"')
              .join(" ") +
            "/>",
        )
        .join("");
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' +
    body +
    "</svg>"
  );
}
export const crest = `<div class="crest"><i></i><svg viewBox="0 0 100 84" fill="currentColor"><path d="M24 11C-7 65 79 100 89 33A40 40 0 1 1 24 11"/><path d="M50 2L53 13L50 18L47 13ZM46 25L50 20L54 25L50 34ZM18 14L37 25L35 31L23 21L27 39L20 34ZM82 14L63 25L65 31L77 21L73 39L80 34Z"/><path id="ear" d="M22 27L40 39L46 59L37 47L24 43L37 44L26 38ZM22 49Q34 47 47 63Q37 55 22 49ZM41 24L46 33L46 42L37 32Z"/><use href="#ear" transform="translate(100,0) scale(-1,1)"/><path d="M45 62H55L50 68Z"/></svg><i></i></div>`;
export const logo = `<div class="wordmark">${crest}<h1>CHERNO<span>SURVIVALS</span></h1><div class="subtitle"><i></i>SANKEI · BLOOD MOON<i></i></div></div>`;
export const clock = (t: number) =>
  [Math.floor(t / 60), Math.floor(t % 60)]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
import { badge } from "./collection";
import { hinako } from "../entities/character";
export const pic = (i: number) => badge(hinako, i);
export const btn = (a: string, t: string, n = "", cl = "") =>
  `<button class="${cl}" data-act="${a}">${n ? icon(n) : ""}${t}</button>`;
export const jade = (v: number) =>
  `<span class="jade">${pic(15)} ${v.toLocaleString("pt-BR")}</span>`;
export const menu = [
  ["hero", "Iniciar Jornada", "Torii"],
  ["shrine", "Bênçãos do Santuário", "Flower"],
  ["beasts", "Bestiário", "Fox"],
  ["book", "Grimório", "BookOpen"],
  ["awards", "Conquistas", "Trophy"],
  ["settings", "Configurações", "Settings"],
  ["board", "Ranking", "Trophy"],
  ["credits", "Créditos", "ScrollText"],
];
export const round = (a: string, n: string, t: string) =>
  `<button title="${t}" aria-label="${t}" class="round" data-act="${a}">${icon(n)}</button>`;
export function petals(count: number) {
  return (
    '<div class="mist"></div>' +
    Array.from(
      { length: count },
      (_, j) =>
        `<b class="petal" style="left:${(j * 37.4) % 112}%;animation-duration:${9 + (j % 8) * 1.5}s;animation-delay:-${j * 3.437}s;--s:${(j % 4) + 3}px"></b>`,
    ).join("")
  );
}
