"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeft, MessageCircle, Mic, MicOff, Phone, PhoneOff, Send, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SampleLabel } from "@/components/sample-label";
import { TONE, type Tone } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";

/*
 * A scripted preview of a study group, for the presenter link only. There is no networking:
 * the friends are invented sample classmates, their messages are written here, and what the
 * presenter types stays in this tab until the lesson closes. Calls show a screen, with no sound.
 */

export type Friend = { id: string; name: string; tone: Tone; hello: string; replies: string[] };

export const FRIENDS: Friend[] = [
  {
    id: "anu",
    name: "Anu",
    tone: "ink",
    hello: "Hi! Are you on the Cell lesson too?",
    replies: ["Same here. Let's finish this topic together.", "Okay, see you at the end question!", "Thanks, that helps."],
  },
  {
    id: "rahul",
    name: "Rahul",
    tone: "phy",
    hello: "Can you explain the ribosome part after the lesson?",
    replies: ["Super, thank you!", "I'll replay that slide once more.", "Got it now."],
  },
  {
    id: "fathima",
    name: "Fathima",
    tone: "bio",
    hello: "I made notes on the cell types slide, want them?",
    replies: ["Sending them after class.", "Let's revise together tomorrow?", "Nice!"],
  },
];

/** The group chat when the friends join. Plain chat, no science claims. */
const GROUP_START: Message[] = [
  { from: "anu", text: "Hi everyone!" },
  { from: "rahul", text: "Which slide are you on?" },
  { from: "fathima", text: "Slide 6, the ribosome one." },
  { from: "anu", text: "The ribosome part was tough. Let's ask a doubt if we get stuck." },
];
const GROUP_REPLIES: Message[] = [
  { from: "rahul", text: "Agreed." },
  { from: "fathima", text: "Okay, see you all at the end question." },
  { from: "anu", text: "Good idea!" },
];

const REPLY_MS = 1500;
const RING_MS = 2000;

type Message = { from: string; text: string };
type View = { kind: "home" } | { kind: "group" } | { kind: "friend" | "chat" | "call"; id: string };

const friend = (id: string) => FRIENDS.find((f) => f.id === id)!;

export function FriendAvatar({ who, className }: { who: Friend; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full font-heading text-body font-semibold ring-2 ring-card",
        TONE[who.tone].wash,
        TONE[who.tone].text,
        className,
      )}
    >
      {who.name[0]}
    </span>
  );
}

function Stack({ className }: { className?: string }) {
  return (
    <span aria-hidden className="flex -space-x-2">
      {FRIENDS.map((f) => (
        <FriendAvatar key={f.id} who={f} className={className} />
      ))}
    </span>
  );
}

/** In the lesson header once friends have joined: their avatars. It opens the group. */
export function StudyGroup({ onOpen }: { onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>({ kind: "home" });
  const [threads, setThreads] = useState<Record<string, Message[]>>(() => ({
    group: GROUP_START,
    ...Object.fromEntries(FRIENDS.map((f) => [f.id, [{ from: f.id, text: f.hello }]])),
  }));
  const said = useRef<Record<string, number>>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => clearTimeout(t));
  }, []);

  const send = (key: string, text: string) => {
    setThreads((t) => ({ ...t, [key]: [...t[key], { from: "me", text }] }));
    const n = (said.current[key] ?? 0) + 1;
    said.current[key] = n;
    const reply = key === "group" ? GROUP_REPLIES[(n - 1) % GROUP_REPLIES.length] : { from: key, text: friend(key).replies[(n - 1) % friend(key).replies.length] };
    timers.current.push(setTimeout(() => setThreads((t) => ({ ...t, [key]: [...t[key], reply] })), REPLY_MS));
  };

  const back: View | null =
    view.kind === "home" ? null : view.kind === "chat" || view.kind === "call" ? { kind: "friend", id: view.id } : { kind: "home" };
  const title =
    view.kind === "home" ? "Study group" : view.kind === "group" ? "Group chat" : view.kind === "call" ? "Call" : friend(view.id).name;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          onOpen();
          setView({ kind: "home" });
        }
      }}
    >
      <Dialog.Trigger
        data-testid="together"
        aria-label={`Study group: ${FRIENDS.map((f) => f.name).join(", ")}`}
        className="flex h-9 shrink-0 items-center gap-2 rounded-full border border-line bg-card py-0.5 pr-3 pl-1 text-small font-semibold transition-colors hover:border-foreground/30 focus-visible:outline-3 focus-visible:outline-ring"
      >
        <Stack className="size-7 text-small" />
        <span className="max-md:hidden">Studying with {FRIENDS.length} friends</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/30" />
        <Dialog.Popup
          data-testid="group-panel"
          className="drawer-in fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-background shadow-lift focus-visible:outline-none sm:max-w-md"
        >
          <div className="flex items-center gap-2 border-b border-line px-4 py-3 md:px-5">
            {back && (
              <button type="button" aria-label="Back" onClick={() => setView(back)} className="-m-1 rounded-lg p-1.5 focus-visible:outline-3 focus-visible:outline-ring">
                <ArrowLeft className="size-5" />
              </button>
            )}
            <Dialog.Title className="mr-auto font-heading text-h2 font-semibold">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="-m-1 rounded-lg p-1.5 focus-visible:outline-3 focus-visible:outline-ring">
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <div className="flex flex-wrap items-center gap-2 px-4 pt-3 md:px-5">
            <p className="shrink-0 rounded-full border border-ink/50 bg-ink-wash px-3 py-0.5 text-small font-semibold text-ink">Coming in pilot</p>
            <SampleLabel />
          </div>
          <Dialog.Description className="px-4 pt-2 text-small text-muted-foreground md:px-5">
            Preview: messages stay on this laptop, nothing is sent.
          </Dialog.Description>

          {view.kind === "home" && <Home threads={threads} go={setView} />}
          {view.kind === "group" && <Chat key="group" messages={threads.group} group onSend={(t) => send("group", t)} />}
          {view.kind === "friend" && <FriendView who={friend(view.id)} go={setView} />}
          {view.kind === "chat" && <Chat key={view.id} messages={threads[view.id]} onSend={(t) => send(view.id, t)} />}
          {view.kind === "call" && <Call key={view.id} who={friend(view.id)} onEnd={() => setView({ kind: "friend", id: view.id })} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const row = "flex w-full items-center gap-3 rounded-2xl border border-line bg-card p-3 text-left transition-colors hover:border-ink/40 focus-visible:outline-3 focus-visible:outline-ring";

function Home({ threads, go }: { threads: Record<string, Message[]>; go: (v: View) => void }) {
  const last = threads.group.at(-1)!;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 md:p-5">
      <button type="button" onClick={() => go({ kind: "group" })} className={row} data-testid="open-group">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white">
          <Users className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-body font-semibold">Group chat</span>
          <span className="block truncate text-small text-muted-foreground">
            {last.from === "me" ? "You" : friend(last.from).name}: {last.text}
          </span>
        </span>
        <Stack className="size-7 text-small" />
      </button>
      <section className="flex flex-col gap-2">
        <h3 className="text-small font-semibold text-muted-foreground">In this lesson with you</h3>
        <ul className="flex flex-col gap-2">
          {FRIENDS.map((f) => (
            <li key={f.id}>
              <button type="button" onClick={() => go({ kind: "friend", id: f.id })} className={row} data-friend={f.id}>
                <FriendAvatar who={f} className="size-11 text-h2" />
                <span className="flex-1">
                  <span className="block text-body font-semibold">{f.name}</span>
                  <span className="flex items-center gap-1.5 text-small text-muted-foreground">
                    <span aria-hidden className="size-2 rounded-full bg-bio" /> In the Cell lesson
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function FriendView({ who, go }: { who: Friend; go: (v: View) => void }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-4 overflow-y-auto p-6 text-center">
      <FriendAvatar who={who} className="mt-4 size-24 text-[2.5rem]" />
      <div>
        <p className="font-heading text-h1 font-semibold">{who.name}</p>
        <p className="text-small text-muted-foreground">Sample classmate, in the Cell lesson</p>
      </div>
      <div className="flex w-full max-w-xs gap-3">
        <Button onClick={() => go({ kind: "chat", id: who.id })} className="h-12 flex-1 rounded-xl bg-ink text-body font-semibold text-white hover:bg-ink/90">
          <MessageCircle aria-hidden /> Message
        </Button>
        <Button variant="outline" onClick={() => go({ kind: "call", id: who.id })} className="h-12 flex-1 rounded-xl border-ink/40 text-body font-semibold text-ink">
          <Phone aria-hidden /> Call
        </Button>
      </div>
    </div>
  );
}

function Chat({ messages, group = false, onSend }: { messages: Message[]; group?: boolean; onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);
  const lastMine = messages.findLastIndex((m) => m.from === "me");
  return (
    <>
      <ol className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-4 md:p-5" data-testid="chat" aria-live="polite">
        {messages.map((m, i) => {
          const mine = m.from === "me";
          const who = mine ? null : friend(m.from);
          return (
            <li key={i} data-from={m.from} className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
              {who && group && <FriendAvatar who={who} className="size-7 text-small" />}
              <div className={cn("flex max-w-[80%] flex-col gap-0.5", mine && "items-end")}>
                {who && group && <span className={cn("text-small font-semibold", TONE[who.tone].text)}>{who.name}</span>}
                <p className={cn("rounded-2xl px-3.5 py-2 text-body text-pretty", mine ? "rounded-br-md bg-ink text-white" : "rounded-bl-md border border-line bg-card")}>
                  {m.text}
                </p>
                {mine && i === lastMine && (
                  <span className="text-small text-muted-foreground">{group ? `Seen by ${FRIENDS.map((f) => f.name).join(", ")}` : "Seen"}</span>
                )}
              </div>
            </li>
          );
        })}
        <li ref={end} aria-hidden />
      </ol>
      <form
        className="flex gap-2 border-t border-line p-3 md:p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const said = text.trim();
          if (!said) return;
          onSend(said);
          setText("");
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={group ? "Message the group" : "Message"}
          placeholder={group ? "Message the group" : "Message"}
          className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-card px-4 text-body focus-visible:outline-3 focus-visible:outline-ring"
        />
        <Button type="submit" disabled={!text.trim()} className="h-12 rounded-xl bg-ink px-4 text-body font-semibold text-white hover:bg-ink/90">
          <Send aria-hidden /> Send
        </Button>
      </form>
    </>
  );
}

function Call({ who, onEnd }: { who: Friend; onEnd: () => void }) {
  const [started] = useState(() => Date.now());
  const [now, setNow] = useState(started);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, []);
  const ms = now - started;
  const talking = Math.max(0, Math.floor((ms - RING_MS) / 1000));
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center" data-testid="call">
      <FriendAvatar who={who} className={cn("size-28 text-[3rem]", ms < RING_MS && "animate-pulse motion-reduce:animate-none")} />
      <div className="flex flex-col gap-1">
        <p className="font-heading text-h1 font-semibold">{who.name}</p>
        <p role="status" className="text-body text-muted-foreground tabular-nums" data-testid="call-status">
          {ms < RING_MS ? `Calling ${who.name}…` : `Connected ${Math.floor(talking / 60)}:${String(talking % 60).padStart(2, "0")}`}
        </p>
      </div>
      <div className="flex gap-4">
        <Button
          variant="outline"
          aria-pressed={muted}
          onClick={() => setMuted((m) => !m)}
          className={cn("h-14 rounded-full px-5 text-body font-semibold", muted && "border-ink bg-ink-wash text-ink")}
        >
          {muted ? <MicOff aria-hidden /> : <Mic aria-hidden />} {muted ? "Muted" : "Mute"}
        </Button>
        <Button onClick={onEnd} className="h-14 rounded-full bg-chem-deep px-5 text-body font-semibold text-white hover:bg-chem-deep/90">
          <PhoneOff aria-hidden /> End call
        </Button>
      </div>
      <p className="text-small text-muted-foreground">Preview: no sound, nothing is sent.</p>
    </div>
  );
}
