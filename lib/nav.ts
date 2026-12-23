// Every screen in the app, in one place: the menu, the Menu page and the presenter walk all use it.

export type NavItem = { name: string; href: string; icon: string; tone: "bio" | "phy" | "chem" | "ink"; live?: boolean };
export type NavGroup = { name: string; items: NavItem[] };

/** Screens still being built: left out of the menu and the walk until they exist. */
const PENDING = new Set(["/consent", "/start/stage", "/start/plan", "/mistakes", "/together", "/mentor", "/plans"]);

const ALL_NAV: NavGroup[] = [
  {
    name: "Learn",
    items: [
      { name: "Today’s plan", href: "/home", icon: "calendar", tone: "ink" },
      { name: "My roadmap", href: "/roadmap", icon: "map", tone: "bio" },
      { name: "Cell lesson", href: "/lesson/cell", icon: "play", tone: "ink", live: true },
      { name: "Ask a doubt", href: "/doubt", icon: "doubt", tone: "ink", live: true },
      { name: "Subjects", href: "/subjects", icon: "book", tone: "phy" },
    ],
  },
  {
    name: "Practise",
    items: [
      { name: "Practice and tests", href: "/practice", icon: "pencil", tone: "chem" },
      { name: "Chapter test", href: "/test", icon: "timer", tone: "ink", live: true },
      { name: "Mistakes to revise", href: "/mistakes", icon: "repeat", tone: "chem" },
      { name: "Study together", href: "/together", icon: "users", tone: "phy" },
    ],
  },
  {
    name: "Progress",
    items: [
      { name: "My progress", href: "/progress", icon: "list", tone: "ink", live: true },
      { name: "Parent report", href: "/report", icon: "file", tone: "bio" },
      { name: "Mentor view", href: "/mentor", icon: "mentor", tone: "phy" },
    ],
  },
  {
    name: "Getting started",
    items: [
      { name: "Landing page", href: "/", icon: "megaphone", tone: "chem" },
      { name: "Welcome", href: "/welcome", icon: "sparkles", tone: "bio" },
      { name: "Create account", href: "/signup", icon: "user-plus", tone: "phy" },
      { name: "Parent consent", href: "/consent", icon: "shield", tone: "bio" },
      { name: "Log in", href: "/login", icon: "log-in", tone: "chem" },
      { name: "Your stage", href: "/start/stage", icon: "flag", tone: "ink" },
      { name: "First test", href: "/diagnostic", icon: "clipboard", tone: "bio" },
      { name: "First test result", href: "/diagnostic/result", icon: "chart", tone: "phy" },
    ],
  },
  {
    name: "Account",
    items: [
      { name: "Profile", href: "/profile", icon: "user", tone: "phy" },
      { name: "Plans", href: "/plans", icon: "layers", tone: "ink" },
    ],
  },
];

/** The presenter's story, in order. Each step: where to go, and what to say there. */
const ALL_WALK: { href: string; caption: string }[] = [
  { href: "/", caption: "The story: an AI teacher that speaks Manglish" },
  { href: "/welcome", caption: "A student opens the app" },
  { href: "/signup", caption: "Sign up" },
  { href: "/consent", caption: "A parent agrees" },
  { href: "/start/stage", caption: "Where the student is: their stage" },
  { href: "/start/plan", caption: "A short test for that stage" },
  { href: "/diagnostic", caption: "The first test" },
  { href: "/diagnostic/result", caption: "The result, and a plan to aim with" },
  { href: "/roadmap", caption: "A roadmap made from the result" },
  { href: "/home", caption: "Every day starts here" },
  { href: "/lesson/cell", caption: "The lesson, with Raise Hand" },
  { href: "/test", caption: "A chapter test" },
  { href: "/test/report", caption: "The test report" },
  { href: "/test/answers", caption: "Every answer, explained" },
  { href: "/mistakes", caption: "Mistakes come back" },
  { href: "/together", caption: "Study together" },
  { href: "/report", caption: "The weekly parent report" },
  { href: "/mentor", caption: "A mentor sees who needs help" },
  { href: "/plans", caption: "Plans" },
];

export const NAV: NavGroup[] = ALL_NAV.map((g) => ({ ...g, items: g.items.filter((i) => !PENDING.has(i.href)) }));
export const WALK = ALL_WALK.filter((s) => !PENDING.has(s.href));
