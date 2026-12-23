import {
  BookOpen, CalendarDays, ChartColumn, ClipboardList, FileText, Flag, Layers, ListChecks, LogIn, Map as MapIcon, Megaphone,
  MessageCircleQuestion, PencilLine, Play, Repeat, ShieldCheck, Sparkles, Timer, UserPlus, UserRound, Users, UserRoundSearch,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  calendar: CalendarDays, map: MapIcon, play: Play, doubt: MessageCircleQuestion, book: BookOpen, pencil: PencilLine,
  timer: Timer, repeat: Repeat, users: Users, list: ListChecks, file: FileText, mentor: UserRoundSearch, megaphone: Megaphone,
  sparkles: Sparkles, "user-plus": UserPlus, shield: ShieldCheck, "log-in": LogIn, flag: Flag, clipboard: ClipboardList,
  chart: ChartColumn, user: UserRound, layers: Layers,
};
export const navIcon = (name: string) => ICONS[name] ?? Sparkles;
