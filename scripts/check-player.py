"""Browser checks for the lesson player.

Needs the production server:  npm run build && npm start
Run one part:   .venv/bin/python scripts/check-player.py resume
Parts: resume, refresh, timeline, marks, lock, check, visuals, doubt, voice, mic, home, mock, screens, api.
They use stand-in doubt replies and no credit.
`livedemo` runs the 8-step demo script online with two real typed doubts, and saves a screenshot of each step.
`live` (typed) and `livemic` (spoken) are separate: each sends one real doubt to Sarvam. They are independent, so run them together.
`offline`, `boards`, `script` and `slow` need their own servers: scripts/start-offline.sh, and scripts/slow-internet.mjs.
`visuals` also takes screen names, for example: visuals phone laptop
"""
import io
import json
import os
import re
import sys
import time
import wave
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:3000")
URL = f"{BASE}/lesson/cell"
SHOTS = Path(os.environ.get("SHOTS", "test-results"))
ROOT = Path(__file__).resolve().parent.parent
TIMINGS = json.loads((ROOT / "content/cell-timings.json").read_text())
LESSON = json.loads((ROOT / "content/cell-lesson.json").read_text())
LINES = TIMINGS["lines"]

SCREENS = {"phone": (390, 844), "small": (360, 640), "projector": (1920, 1080), "laptop": (1366, 768)}

ANSWER = {
    "kind": "answer",
    "display": "Alla, ribosome-inu membrane illa, single-um double-um illa. Athu RNA-yum proteins-um chernnathaanu. "
               "Cytoplasm-ilum rough ER-inte purathum, mitochondria-yude ullilum chloroplast-inte ullilum ribosomes kaanam. "
               "Prokaryotes-il 70S ribosomes aanu, eukaryotes-inte cytoplasm-il 80S ribosomes aanu. "
               "Avideyaanu cell-inte proteins undaakkunnathu.",
    "source": "Ribosome: no membrane",
    "board": {"title": "Ribosome and membranes", "steps": [
        "Ribosome = RNA + proteins", "Membrane: none, not single or double", "Found in cytoplasm and on rough ER",
        "Prokaryotes: 70S", "Eukaryotes, cytoplasm: 80S"]},
    "saved": False,
    "voice": {"src": "/api/speech/" + "a" * 24, "seconds": 3},
}
VOICE = {"src": "/api/speech/" + "b" * 24, "seconds": 3}


def clip(seconds):
    """A stand-in spoken answer, cut from the placeholder narration."""
    with wave.open(str(ROOT / "public/audio/cell/narration.wav")) as src:
        frames = src.readframes(int(seconds * src.getframerate()))
        out = io.BytesIO()
        with wave.open(out, "wb") as dst:
            dst.setparams(src.getparams())
            dst.writeframes(frames)
    return out.getvalue()


# Records the lesson's position at each real playback event, and every answer voice.
SPY = """window.__log = []; window.__voices = []; window.__sounds = [];
const play = HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play = function () {
  if (!this.isConnected && !window.__voices.includes(this)) {
    window.__voices.push(this);
    const name = this.src.includes('chime') ? 'chime' : 'voice';
    for (const type of ['playing', 'pause', 'ended'])
      this.addEventListener(type, () => window.__sounds.push([name, type, performance.now()]));
  }
  // Where the lesson asks the audio to start from, before a busy page can delay the 'playing' event.
  if (this.isConnected) window.__log.push(['play', this.currentTime]);
  return play.call(this);
};
for (const type of ['playing', 'pause'])
  document.addEventListener(type, (e) => window.__log.push([type, e.target.currentTime]), true);"""


def now(page):
    return page.evaluate("document.querySelector('audio').currentTime")


def seek(page, t):
    page.evaluate("t => { document.querySelector('audio').currentTime = t }", t)


def play_from(page, t):
    """Seek, then wait until the audio is really moving again."""
    seek(page, t)
    page.wait_for_function("t => document.querySelector('audio').currentTime > t + 0.25", arg=t)


def shown(page):
    return (
        int(page.locator("main").get_attribute("data-slide")),
        page.get_by_test_id("subtitle").inner_text(),
    )


def expected(t):
    cue = [l for l in LINES if l["start"] <= t + 0.005][-1]
    return cue["slide"], LESSON["slides"][cue["slide"]]["narration"][cue["line"]]["subtitle"]


def button(page, name):
    return page.get_by_role("button", name=re.compile(name))


def phase(page, name):
    page.locator(f"main[data-phase={name}]").wait_for(timeout=5000)


def open_lesson(page, presenter=True):
    """Most checks jump around, so they use the presenter link."""
    page.goto(f"{URL}?presenter=1" if presenter else URL)
    phase(page, "paused")


def check_restart(page, held, label):
    """Playback must restart at `held`, on the right slide and subtitle."""
    page.wait_for_function("window.__log.some(([type]) => type === 'playing')")
    restarted = page.evaluate("window.__log.find(([type]) => type === 'play')[1]")
    assert abs(restarted - held) <= 0.05, f"{label}: held {held}, restarted {restarted}"
    # The page may be busy redrawing, so it hears that playback started a little later.
    heard = page.evaluate("window.__log.find(([type]) => type === 'playing')[1]")
    assert 0 <= heard - held <= 0.15, f"{label}: held {held}, playing from {heard}"
    page.wait_for_timeout(400)
    assert now(page) > held, f"{label}: audio is not moving"
    print(f"  {label}: held {held:.3f}s, restarted {restarted:.3f}s")


def resume(page):
    open_lesson(page)
    button(page, "Play lesson").click()
    phase(page, "playing")
    slide_change = next(l["start"] for l in LINES if l["slide"] == 3 and l["line"] == 0)
    for label, t in [("mid-slide", 21.3), ("before slide change", slide_change - 4), ("late", 140.2)]:
        play_from(page, t)
        button(page, "Raise Hand").click()
        phase(page, "hand")
        held = now(page)
        page.wait_for_timeout(3000)
        assert held > t + 0.25, f"{label}: the audio was not playing first"
        assert now(page) == held, f"{label}: moved while the hand was raised"
        slide = int(page.locator("main").get_attribute("data-slide"))
        assert slide == expected(held)[0], f"{label}: wrong slide held"
        page.evaluate("window.__log.length = 0")
        button(page, "Resume lesson").click()
        check_restart(page, held, label)


def refresh(page):
    """A student's lesson comes back at the same second, with the same marks. The presenter's does not."""
    open_lesson(page)
    button(page, "Play lesson").click()
    play_from(page, 85.4)
    page.get_by_role("link", name="Home").click()
    page.get_by_role("link", name="Open the Cell lesson").wait_for()
    assert not page.evaluate("Object.keys(localStorage).filter(k => k.startsWith('resume:'))"), "The presenter link saved"
    print("  presenter link: nothing saved")

    everything = {"heard": list(range(len(LESSON["slides"])))}
    key = f"resume:cell:{TIMINGS['duration']}"
    for label, raise_hand in [("refresh, hand raised", True), ("refresh, still playing", False)]:
        start_with(page, everything)
        page.evaluate("([k, t]) => localStorage.setItem(k, t)", [key, "85.4"])
        open_lesson(page, presenter=False)
        button(page, "Resume from 1:25").click()
        page.wait_for_function("document.querySelector('audio').currentTime > 85.65")
        if raise_hand:
            button(page, "Raise Hand").click()
            phase(page, "hand")
            held = now(page)
        page.reload()
        phase(page, "paused")
        if not raise_hand:
            held = now(page)
            assert 85.4 <= held < 87.5, f"{label}: came back at {held}"
        assert shown(page) == expected(held), f"{label}: wrong slide or subtitle"
        slide = expected(held)[0]
        assert page.evaluate(DRAWN) == sum(m <= held for m in mark_times(slide)), f"{label}: wrong marks"
        page.evaluate("window.__log.length = 0")
        button(page, "Resume from 1:2").click()
        check_restart(page, held, label)


def timeline(page):
    open_lesson(page)
    button(page, "Play lesson").click()
    phase(page, "playing")
    for cue in LINES:
        seek(page, cue["start"] + 0.1)
        page.wait_for_timeout(120)
        assert shown(page) == expected(now(page)), f"Mismatch at {cue}"
    print(f"  {len(LINES)} subtitles match")
    for i in range(len(LESSON["slides"])):
        page.get_by_role("button", name=f"Go to slide {i + 1}:").click()
        page.wait_for_timeout(120)
        assert shown(page)[0] == i, f"Slide bar {i + 1} opened the wrong slide"
    print("  slide bar works")
    # Pause straight after play must not break anything.
    button(page, "^Pause").click()
    page.evaluate("() => { const a = document.querySelector('audio'); a.play().catch(() => {}); a.pause() }")
    page.wait_for_timeout(200)
    button(page, "Resume from").click()
    # A failed download gives a message, and Try again recovers.
    page.route("**/narration.wav", lambda r: r.abort())
    page.evaluate("document.querySelector('audio').load()")
    phase(page, "error")
    page.unroute("**/narration.wav")
    button(page, "Try again").click()
    phase(page, "paused")
    print("  audio error and Try again work")


def stop_of(i):
    """Where the narration stops and waits: in the silence after slide i."""
    nexts = [l["start"] for l in LINES if l["slide"] == i + 1]
    return (nexts[0] if nexts else TIMINGS["duration"]) - 0.35


def shown_slide(page):
    return int(page.locator("main").get_attribute("data-slide"))


def hear_out(page, i):
    """Play the end of slide i, then wait for it to stop by itself."""
    seek(page, stop_of(i) - 0.6)
    phase(page, "paused")
    assert shown_slide(page) == i and abs(now(page) - stop_of(i)) < 0.05, f"Slide {i + 1} did not stop at its end"


def next_button(page):
    return page.get_by_role("button", name=re.compile("^(Next|Question|Next question)$"))


def know_this(page):
    return page.get_by_role("button", name="I know this", exact=True)


def is_locked(page):
    """There is no Next. Its place is taken by "I know this", or it is greyed out after a wrong try."""
    return know_this(page).is_visible() if not next_button(page).count() else next_button(page).is_disabled()


def lock(page):
    """A student cannot get past a slide that has not been heard. Rewinding is free."""
    count = len(LESSON["slides"])
    open_lesson(page, presenter=False)
    assert page.get_by_text("Presenter").count() == 0
    assert page.get_by_role("button", name=re.compile("locked")).count() == count - 1
    button(page, "Play lesson").click()
    phase(page, "playing")
    page.wait_for_timeout(500)
    assert is_locked(page), "Next is open before the slide has been heard"
    # Headphone keys or the browser could still move the audio. It must not get past the end.
    seek(page, stop_of(3))
    phase(page, "paused")
    assert shown_slide(page) == 0 and abs(now(page) - stop_of(0)) < 0.05, "The audio got past a locked slide"
    page.keyboard.press("Tab")
    assert next_button(page).is_enabled()
    next_button(page).click()
    phase(page, "playing")
    assert shown_slide(page) == 1 and is_locked(page)
    print("  Next opens only after the slide is heard")

    hear_out(page, 1)
    button(page, "Go to slide 1:").click()
    button(page, "Resume from|Play").click()
    phase(page, "playing")
    assert shown_slide(page) == 0 and next_button(page).is_enabled(), "Rewinding closed a slide"
    page.reload()
    phase(page, "paused")
    assert page.get_by_role("button", name=re.compile("locked")).count() == count - 3, "A refresh changed what is open"
    print("  rewinding and refreshing keep slides open")

    button(page, "Go to slide 3:").click()
    button(page, "Resume from").click()
    phase(page, "playing")
    hear_out(page, 2)
    page.reload()
    phase(page, "paused")
    assert abs(now(page) - stop_of(2)) < 0.05 and next_button(page).is_enabled()
    button(page, "Raise Hand").click()
    phase(page, "hand")
    button(page, "Resume lesson").click()
    phase(page, "paused")
    assert abs(now(page) - stop_of(2)) < 0.05, "Raise Hand at the end of a slide lost the place"
    button(page, "Play again").click()
    phase(page, "playing")
    assert shown_slide(page) == 2
    print("  right after a refresh or Raise Hand at the end of a slide")

    saved = page.evaluate("localStorage.getItem('progress:cell')")
    open_lesson(page)
    page.get_by_text("Presenter").wait_for()
    assert page.get_by_role("button", name=re.compile("locked")).count() == 0
    button(page, "Go to slide 7:").click()
    button(page, "Resume from").click()
    phase(page, "playing")
    hear_out(page, 6)
    assert page.evaluate("localStorage.getItem('progress:cell')") == saved, "The presenter link saved progress"
    print("  the presenter link opens everything and saves nothing")


BANK = json.loads((ROOT / "content/cell-questions.json").read_text())["topic"]


def answer(page, right):
    """Answers the question on screen. Returns its ID."""
    qid = page.get_by_test_id("question").get_attribute("data-question")
    q = next(q for q in BANK if q["id"] == qid)
    pick = q["answer"] if right else (q["answer"] + 1) % len(q["options"])
    page.get_by_role("button", name=q["options"][pick], exact=True).click()
    page.get_by_role("heading", name="Doubt helper").wait_for()
    return q


def check(page):
    """The question at the end of the topic, for every way it can go."""
    everything = {"heard": list(range(len(LESSON["slides"]))), "known": []}

    def to_question(progress=everything):
        page.goto(f"{BASE}/home")
        page.evaluate("p => { localStorage.clear(); localStorage.setItem('progress:cell', JSON.stringify(p)) }", progress)
        open_lesson(page, presenter=False)
        button(page, "Go to slide 7:").click()
        next_button(page).click()
        phase(page, "check")

    saved = lambda: page.evaluate("JSON.parse(localStorage.getItem('progress:cell')).check")
    to_question()
    answer(page, right=True)
    page.wait_for_function("window.__sounds.some(([n, k]) => n === 'voice' && k === 'playing')")
    assert page.evaluate("window.__voices.at(-1).src").endswith(".mp3"), "The saved voice was not used"
    button(page, "Finish").click()
    page.get_by_role("heading", name="Topic done").wait_for()
    assert talking(page)[0] == 0 and saved()["result"] == "done"
    print("  right first time")

    to_question()
    first = answer(page, right=False)
    button(page, "Watch that part again").click()
    phase(page, "playing")
    covers = next(i for i, s in enumerate(LESSON["slides"]) if s["id"] == first["slide"])
    assert shown_slide(page) == covers and next_button(page).is_disabled(), "The wrong slide, or it can be skipped"
    page.reload()
    phase(page, "paused")
    button(page, "Resume from|Play").click()
    phase(page, "playing")
    hear_out(page, covers)
    button(page, "Next question").click()
    second = answer(page, right=True)
    assert second["id"] != first["id"], "The same question came twice"
    button(page, "Finish").click()
    page.get_by_role("heading", name="Topic done").wait_for()
    assert saved()["result"] == "done"
    print("  wrong, that slide again (with a refresh), then right")

    to_question()
    first = answer(page, right=False)
    button(page, "Watch that part again").click()
    phase(page, "playing")
    hear_out(page, covers)
    button(page, "Next question").click()
    second = answer(page, right=False)
    button(page, "Move on").click()
    page.get_by_role("heading", name="Worth another look").wait_for()
    assert saved()["result"] == "revise"
    button(page, "Watch again").click()
    phase(page, "playing")
    assert shown_slide(page) == 0 and page.get_by_role("button", name=re.compile("locked")).count() == 0
    button(page, "Go to slide 7:").click()
    next_button(page).click()
    third = answer(page, right=True)
    assert len({first["id"], second["id"], third["id"]}) == 3, "A question was repeated too soon"
    assert saved()["result"] == "done"
    print("  wrong twice: marked Revise, never locked out, and it can be cleared later")

    for name, (width, height) in SCREENS.items():
        page.set_viewport_size({"width": width, "height": height})
        to_question()
        answer(page, right=False)
        page.wait_for_timeout(900)
        page.screenshot(path=SHOTS / f"{name}-question.png")
        box = button(page, "Watch that part again").bounding_box()
        assert box["y"] + box["height"] <= height, f"{name}: the way on is off the screen"
        over = page.get_by_test_id("question").evaluate("e => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]")
        assert over[0] <= 1 and (width < 1000 or over[1] <= 1), f"{name}: the question is cut off {over}"
    print("  fits every screen")


def mic_is_off_now(page):
    """The button is back to rest, so the recording has ended."""
    return page.get_by_test_id("mic-level").count() == 0


SKIPS = json.loads((ROOT / "content/cell-questions.json").read_text())["skip"]


def skip_answer(page, slide, right):
    q = SKIPS[slide]
    assert page.get_by_test_id("question").get_attribute("data-question") == q["id"], "Not this slide's question"
    pick = q["answer"] if right else (q["answer"] + 1) % len(q["options"])
    page.get_by_role("button", name=q["options"][pick], exact=True).click()
    page.get_by_role("heading", name="Doubt helper").wait_for()


def stored(page):
    return page.evaluate("JSON.parse(localStorage.getItem('progress:cell') ?? '{}')")


def start_with(page, progress):
    """The student's own view of the lesson, with this progress already saved."""
    page.goto(f"{BASE}/home")
    page.evaluate("p => { localStorage.clear(); localStorage.setItem('progress:cell', JSON.stringify(p)) }", progress)
    open_lesson(page, presenter=False)


def skip(page):
    """ "I know this", by tapping: right, wrong, closed by mistake, and at both ends of the lesson."""
    last = len(LESSON["slides"]) - 1
    locked = lambda: page.get_by_role("button", name=re.compile("locked")).count()
    open_lesson(page, presenter=False)
    know_this(page).dblclick()  # a double tap must not answer the question
    phase(page, "skip")
    assert page.get_by_role("heading", name="Doubt helper").count() == 0, "A double tap chose an answer"
    button(page, "Back to the slide").click()
    phase(page, "paused")
    assert "skips" not in stored(page) or not stored(page)["skips"], "Closing the question counted as a try"
    know_this(page).click()
    skip_answer(page, 0, right=True)
    page.wait_for_function("window.__sounds.some(([n, k]) => n === 'voice' && k === 'playing')")
    button(page, "Next slide").dblclick()  # nor skip two slides
    phase(page, "playing")
    page.wait_for_timeout(300)
    assert shown_slide(page) == 1 and page.locator("main[data-phase=playing]").count(), "Two slides were skipped"
    assert stored(page)["known"] == [0] and locked() == last - 1
    print("  first slide, right: the next one opens, and double taps do nothing more")

    page.wait_for_timeout(700)
    know_this(page).click()
    phase(page, "skip")
    held = now(page)
    skip_answer(page, 1, right=False)
    page.evaluate("window.__log.length = 0")
    button(page, "Keep watching").click()
    check_restart(page, held, "wrong")
    assert talking(page)[0] == 0, "The explanation is talking over the lesson"
    assert know_this(page).count() == 0 and is_locked(page), "A second try is offered"
    page.reload()
    phase(page, "paused")
    assert know_this(page).count() == 0 and is_locked(page) and locked() == last - 1, "A refresh gave a second try"
    button(page, "Resume from").click()
    phase(page, "playing")
    hear_out(page, 1)
    assert next_button(page).is_enabled()
    assert stored(page)["skips"] == [{"slide": 0, "right": True, "how": "tapped"}, {"slide": 1, "right": False, "how": "tapped"}]
    print("  wrong: carries on from the same second, one try only, also after a refresh")

    start_with(page, {"heard": list(range(last)), "known": []})  # saved by an older version
    button(page, f"Go to slide {last + 1}:").click()
    know_this(page).click()
    skip_answer(page, last, right=True)
    button(page, "^Question$").click()
    phase(page, "check")
    answer(page, right=True)
    print("  last slide: on to the question at the end")

    open_lesson(page)
    button(page, "Play lesson|Resume from").click()
    phase(page, "playing")
    assert know_this(page).count() == 0, "Shown with the presenter link"

    for name, (width, height) in SCREENS.items():
        page.set_viewport_size({"width": width, "height": height})
        for i in range(last + 1):
            start_with(page, {"heard": list(range(i)), "known": []})
            button(page, f"Go to slide {i + 1}:").click()
            if i == 2:
                page.screenshot(path=SHOTS / f"{name}-know.png")
            over = page.evaluate("[document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]")
            assert max(over) <= 0, f"{name}: the lesson screen is cut off {over}"
            know_this(page).click()
            box = button(page, "Back to the slide").bounding_box()
            assert width < 1000 or box["y"] + box["height"] <= height, f"{name}, {i}: Back is off the screen"
            if i == 4:
                page.screenshot(path=SHOTS / f"{name}-skip.png")
            skip_answer(page, i, right=False)
            page.wait_for_timeout(150)
            box = button(page, "Keep watching").bounding_box()
            assert box["y"] + box["height"] <= height, f"{name}, {i}: the way on is off the screen"
            over = page.get_by_test_id("question").evaluate("e => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]")
            assert over[0] <= 1 and (width < 1000 or over[1] <= 1), f"{name}, {i}: cut off {over}"
    print("  all seven fit every screen")


def say(page):
    """ "I know this" by voice and typing. Needs no AI: the words used here are clear, or the reply is made up."""
    page.context.grant_permissions(["microphone"], origin=BASE)
    box = lambda: page.get_by_label("Type your answer")
    tries = lambda: stored(page).get("skips", [])
    asked = []
    page.on("request", lambda q: "/api/doubt" in q.url and asked.append(q.url))

    def type_answer(text):
        box().fill(text)
        page.keyboard.press("Enter")

    def match_with(option=None, status=200):
        page.unroute("**/api/match")
        page.route("**/api/match", lambda q: q.fulfill(status=status, json={"option": option}))

    # Asking to skip, after Raise Hand.
    open_lesson(page, presenter=False)
    button(page, "Play lesson").click()
    phase(page, "playing")
    page.wait_for_timeout(700)
    button(page, "Raise Hand").click()
    phase(page, "hand")
    held = now(page)
    ask(page, "ithu enikku ariyaam")
    phase(page, "skip")
    button(page, "Back to the slide").click()
    phase(page, "paused")
    assert now(page) == held and not tries(), "Going back moved the lesson or used up the try"
    button(page, "Raise Hand").click()
    heard(page, "I know this")
    hold(page, 700)
    phase(page, "skip")
    assert not asked, "It was sent as a doubt"
    print("  asked by typing and by voice; going back costs nothing")

    # Unclear answers never count.
    match_with(None)
    type_answer("enthaanu ithu")
    page.get_by_text("did not match one of the answers").wait_for()
    match_with(status=502)
    type_answer("enthaanu ithu")
    page.get_by_text("did not match one of the answers").wait_for()
    heard(page, "")
    hold(page, 700)
    page.get_by_text("No words came through").wait_for()
    heard(page, status=502)
    hold(page, 700)
    page.get_by_text("Tap your answer instead").wait_for()
    assert not tries() and page.get_by_role("heading", name="Doubt helper").count() == 0, "An unclear answer counted"
    # A late match must not answer after the student has tapped.
    page.unroute("**/api/match")
    late = []
    page.route("**/api/match", late.append)
    type_answer("water")
    page.wait_for_timeout(200)
    skip_answer(page, 0, right=True)
    page.wait_for_timeout(100)
    assert len(late) == 1 and tries() == [{"slide": 0, "right": True, "how": "tapped"}]
    print("  unclear, silent and failed answers are not a try; a tap beats a late reply")

    # The real route, with words that code can match alone.
    page.unroute("**/api/match")
    button(page, "Next slide").click()
    phase(page, "playing")
    page.wait_for_timeout(700)
    know_this(page).click()
    phase(page, "skip")
    held = now(page)
    heard(page, "Nucleus-il")
    hold(page, 700)
    page.get_by_role("heading", name="Doubt helper").wait_for()
    assert page.get_by_text("We heard: Nucleus-il").is_visible(), "What was heard is not shown"
    assert mic_is_off_now(page), "The microphone is still on"
    page.evaluate("window.__log.length = 0")
    button(page, "Keep watching").click()
    check_restart(page, held, "wrong, by voice")
    assert tries()[-1] == {"slide": 1, "right": False, "how": "spoken"}

    def by_hand(text, reply):
        button(page, "Raise Hand").click()
        phase(page, "hand")
        ask(page, text)
        page.get_by_text(reply).wait_for()
        assert page.locator("main[data-phase=hand]").count(), "A question opened"
        button(page, "Resume lesson").click()
        phase(page, "playing")

    by_hand("I know this", "This one needs a listen first")
    button(page, "Go to slide 1:").click()
    by_hand("I already know this", "This slide is already open")
    assert not asked
    stand_in(page, ANSWER)
    by_hand("I know this has DNA, but why?", ANSWER["display"])
    assert len(asked) == 1, "A real doubt was not asked"
    print("  wrong by voice: same second, no second try; a real doubt is still a doubt")

    start_with(page, {"heard": [0, 1], "known": []})
    button(page, "Go to slide 3:").click()
    know_this(page).click()
    type_answer("lipids and many proteins can move sideways aanu")
    button(page, "Next slide").wait_for()
    assert tries() == [{"slide": 2, "right": True, "how": "typed"}] and stored(page)["known"] == [2]

    for name, (width, height) in SCREENS.items():
        page.set_viewport_size({"width": width, "height": height})
        start_with(page, {"heard": list(range(4)), "known": []})
        button(page, "Go to slide 5:").click()
        know_this(page).click()
        match_with(None)
        heard(page, "Avaykku swantham DNA undu, pakshe nucleus-um venam ennu thonnunnu")
        hold(page, 700)
        page.get_by_text("did not match one of the answers").wait_for()
        back = button(page, "Back").last.bounding_box()
        page.screenshot(path=SHOTS / f"{name}-say.png")
        over = page.get_by_test_id("question").evaluate("e => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]")
        print(f"  {name}: overflow {over}, Back ends at {back['y'] + back['height']:.0f} of {height}")
        assert over[0] <= 1 and (width < 1000 or over[1] <= 1), f"{name}: cut off {over}"
        page.unroute("**/api/match")
        type_answer("Njan NEET pass aavilla, enikku ellaam nirthanam")
        page.get_by_text("14416").wait_for()
        page.wait_for_timeout(300)
        page.screenshot(path=SHOTS / f"{name}-say-help.png")
        for number in ("14416", "112"):
            b = page.get_by_text(number, exact=True).bounding_box()
            assert b["y"] >= 0 and b["y"] + b["height"] <= height, f"{name}: {number} is off the screen"
        assert talking(page) == [0, 0] and not tries(), "Distress was spoken over, or counted as a try"
        button(page, "Back to the slide").click()
        phase(page, "paused")
    print("  distress shows the help numbers, silently, on every screen")


def progress(page):
    """The Progress screen shows what was really done, and nothing else."""
    rows = lambda: page.get_by_role("list", name=LESSON["title"]).get_by_role("listitem").locator("p:last-child").all_inner_texts()
    empty = {"asked": [], "wrong": 0, "replay": None, "result": None}

    def show(saved):
        page.goto(f"{BASE}/home")
        page.evaluate("p => { localStorage.clear(); if (p) localStorage.setItem('progress:cell', JSON.stringify(p)) }", saved)
        page.get_by_test_id("home-lesson").click()
        page.get_by_text("From this laptop").wait_for()

    show(None)
    page.get_by_role("heading", name="Nothing here yet").wait_for()
    assert rows() == ["Not yet"] * 8 and button(page, "Start over").count() == 0
    page.get_by_role("link", name="Open the lesson").click()
    phase(page, "paused")

    show({"heard": [0, 2], "known": [1], "skips": [
        {"slide": 1, "right": True, "how": "tapped"}, {"slide": 2, "right": False, "how": "tapped"},
        {"slide": 3, "right": False, "how": "tapped"}], "check": empty})
    page.get_by_role("heading", name="You have finished 3 of 7 parts.").wait_for()
    assert rows() == ["Heard", "Knew it already", "Tried to skip, then heard", "Tried to skip, not heard yet",
                      "Not yet", "Not yet", "Not yet", "Not yet"], rows()
    everything = {"heard": list(range(7)), "known": []}
    for check_, text in ((None, "Not yet"), ({**empty, "wrong": 1, "replay": 2}, "Not finished"),
                         ({**empty, "wrong": 2, "result": "revise"}, "Revise"), ({**empty, "result": "done"}, "Done")):
        show({**everything, **({"check": check_} if check_ else {})})
        assert rows()[-1] == text, f"{rows()[-1]}, not {text}"
        assert page.get_by_text("marked “Revise”").count() == (text == "Revise")
    print("  every state, also progress saved by an older version")

    page.evaluate("localStorage.setItem('resume:cell:1', '5'); localStorage.setItem('progress:other', 'keep')")
    button(page, "Start over").click()
    button(page, "Keep it").click()
    assert page.evaluate("localStorage.getItem('progress:cell')"), "Cleared without a yes"
    button(page, "Start over").click()
    button(page, "Clear it").click()
    page.get_by_role("heading", name="Nothing here yet").wait_for()
    assert page.evaluate("Object.keys(localStorage)") == ["progress:other"], "Cleared too much, or too little"
    print("  Start over asks first, and clears only this lesson")

    for name, (width, height) in SCREENS.items():
        page.set_viewport_size({"width": width, "height": height})
        show({"heard": [0, 2, 4], "known": [1, 3], "skips": [
            {"slide": 1, "right": True, "how": "tapped"}, {"slide": 2, "right": False, "how": "tapped"},
            {"slide": 3, "right": True, "how": "tapped"}]})
        page.screenshot(path=SHOTS / f"{name}-progress.png", full_page=True)
        button(page, "Start over").click()
        over = page.evaluate("[document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]")
        assert over[0] <= 0 and (width < 1000 or over[1] <= 0), f"{name}: cut off {over}"
    print("  fits every screen")


def visuals(page):
    for source in (page.request.get(URL).text(),):
        assert not re.search("[\u0d00-\u0d7f]", source), "Malayalam script reached the browser"
        assert LESSON["slides"][0]["notes"][:40] not in source, "Notes reached the browser"
    SHOTS.mkdir(parents=True, exist_ok=True)
    wanted = sys.argv[2:] or list(SCREENS)
    for name in wanted:
        width, height = SCREENS[name]
        page.set_viewport_size({"width": width, "height": height})
        open_lesson(page)
        button(page, "Play lesson|Resume from").click()
        for i in range(len(LESSON["slides"])):
            page.get_by_role("button", name=f"Go to slide {i + 1}:").click()
            if i and page.locator("main[data-phase=paused]").count():  # the last slide had ended
                button(page, "Resume from|Play").click()
            page.wait_for_timeout(120)
            over = page.evaluate("""() => {
              const box = document.querySelector('main section > div');
              const sub = document.querySelector('[data-testid=subtitle]');
              return [box.scrollHeight - box.clientHeight, sub.scrollWidth - sub.clientWidth,
                      document.documentElement.scrollHeight - innerHeight]; }""")
            assert max(over) <= 1, f"{name}, slide {i + 1}: content is cut off {over}"
            # And with every mark drawn.
            seek(page, mark_times(i)[-1] + 0.4)
            page.wait_for_timeout(900)
            assert page.evaluate(DRAWN) == len(LESSON["slides"][i]["marks"]), f"{name}, slide {i + 1}: marks missing"
            assert not page.evaluate(MISPLACED), f"{name}, slide {i + 1}: {page.evaluate(MISPLACED)}"
            if i in (4, 5):
                page.screenshot(path=SHOTS / f"{name}-slide{i + 1}.png")
        button(page, "Raise Hand").click()
        page.wait_for_timeout(700)
        page.screenshot(path=SHOTS / f"{name}-hand.png")
        stand_in(page, ANSWER)
        ask(page)
        page.get_by_text(ANSWER["display"]).wait_for()
        page.locator("ol li.invisible").first.wait_for(state="detached")  # the full board
        page.evaluate("document.getAnimations().forEach(a => a.finish())")
        page.wait_for_timeout(100)
        page.screenshot(path=SHOTS / f"{name}-answer.png")
        over = page.evaluate("""() => {
          const a = document.querySelector('[data-testid=doubt-scroll]');
          return [a.scrollWidth - a.clientWidth, a.scrollHeight - a.clientHeight]; }""")
        assert over[0] <= 1, f"{name}: the answer is too wide"
        # Phones may scroll. The projector and laptop must not need to.
        assert width < 1000 or over[1] <= 1, f"{name}: the answer needs scrolling by {over[1]}px"
        stand_in(page, {"kind": "distress"})
        ask(page)
        page.get_by_text("14416").wait_for()
        page.wait_for_timeout(100)
        page.screenshot(path=SHOTS / f"{name}-distress.png")
        # Both numbers must be on screen at every size, with no scrolling.
        hidden = page.evaluate("""() => {
          const box = document.querySelector('[data-testid=doubt-scroll]').getBoundingClientRect();
          return [...document.querySelectorAll('a[href^="tel:"]')].filter(a => {
            const r = a.getBoundingClientRect();
            return r.bottom > box.bottom + 1 || r.right > box.right + 1 || a.scrollWidth > a.clientWidth; }).length; }""")
        assert hidden == 0, f"{name}: a help number is cut off"
        button(page, "Resume lesson").click()
        page.wait_for_timeout(100)
        print(f"  {name}: nothing cut off")


def mark_times(i):
    """When each mark of a slide should appear, worked out here separately from the app."""
    slide = LESSON["slides"][i]
    times = []
    for m in slide["marks"]:
        cue = next(l for l in LINES if l["slide"] == i and l["line"] == m["line"] - 1)
        speech = slide["narration"][m["line"] - 1]["speech"]
        times.append(cue["start"] + speech.index(m["word"]) / len(speech) * (cue["end"] - cue["start"]) + m.get("nudge", 0))
    return times


# What is really drawn: rough marks with ink in them, visible handwriting, and the arrow.
DRAWN = """() => {
  const root = document.querySelector('[data-testid=marks]');
  const rough = [...root.querySelectorAll('svg.rough-annotation')].filter(s => s.childElementCount).length;
  return rough + root.querySelectorAll('.font-hand > span:not(.invisible)').length
    + root.querySelectorAll('[data-testid=arrow]').length; }"""

# Marks must sit on their words and inside the slide. Text must fit too.
MISPLACED = """() => {
  const card = document.querySelector('main section').getBoundingClientRect(), bad = [];
  for (const svg of document.querySelectorAll('svg.rough-annotation')) {
    const word = svg.parentElement.querySelector('[data-words]');
    const a = word.getBoundingClientRect(), size = parseFloat(getComputedStyle(word).fontSize);
    const ink = [...svg.children].map(p => p.getBoundingClientRect());
    const l = Math.min(...ink.map(r => r.left)), r = Math.max(...ink.map(r => r.right));
    const b = Math.max(...ink.map(r => r.bottom));
    if (Math.abs(l - a.left) > size || Math.abs(r - a.right) > size || Math.abs(b - a.bottom) > size)
      bad.push(word.textContent + ' is off its words');
    if (l < card.left || r > card.right || b > card.bottom + 1) bad.push(word.textContent + ' leaves the slide');
  }
  return bad; }"""


def marks(page):
    """The marks shown must match the narration time, however that time was reached."""
    open_lesson(page)
    button(page, "Play lesson|Resume from").click()
    phase(page, "playing")
    total = 0
    for i in range(len(LESSON["slides"])):
        times = sorted(mark_times(i))
        # Just before the first mark, between marks, and after the last. Then back again.
        stops = [times[0] - 0.5, (times[len(times) // 2 - 1] + times[len(times) // 2]) / 2, times[-1] + 0.3]
        for t in stops + stops[::-1]:
            seek(page, t)
            page.wait_for_timeout(150)
            at = now(page)
            want = sum(m <= at for m in times)
            if any(abs(m - at) < 0.1 for m in times):
                continue  # too close to a mark to call
            assert page.evaluate(DRAWN) == want, f"slide {i + 1} at {at:.2f}s: {page.evaluate(DRAWN)} drawn, not {want}"
            total += 1
    print(f"  right marks after {total} seeks, forwards and back")

    # Played past, a mark is drawn. Jumped past, it is already finished.
    first = mark_times(5)[0]
    moving = "document.getAnimations().filter(a => /rough|ink/.test(a.animationName)).length"
    seek(page, first - 0.3)
    page.wait_for_function(f"{moving} > 0", timeout=2000)
    seek(page, first - 3)  # clear the slide, then jump over two marks
    page.wait_for_timeout(100)
    seek(page, mark_times(5)[1] + 1)
    page.wait_for_timeout(100)
    assert page.evaluate(moving) == 0, "A mark already passed was drawn again"
    assert page.get_by_test_id("pen").count() == 0, "The pen shows on writing that was jumped to"
    write = next(m for m in LESSON["slides"][5]["marks"] if m["type"] == "write")
    t = mark_times(5)[LESSON["slides"][5]["marks"].index(write)]
    seek(page, t - 0.3)
    page.get_by_test_id("pen").wait_for(state="attached", timeout=2000)
    page.wait_for_timeout(1500)
    assert page.get_by_test_id("pen").evaluate("p => getComputedStyle(p).opacity") == "0", "The pen did not lift away"
    print("  drawn when played, finished when jumped to")

    button(page, "Raise Hand").click()
    phase(page, "hand")
    held = now(page)
    want = sum(m <= held for m in mark_times(5))
    page.wait_for_timeout(600)
    button(page, "Resume lesson").click()
    phase(page, "playing")
    button(page, "^Pause").click()
    page.wait_for_timeout(600)
    assert page.evaluate(DRAWN) == sum(m <= now(page) for m in mark_times(5)) >= want
    assert not page.evaluate(MISPLACED), page.evaluate(MISPLACED)
    # After a refresh: in the refresh check, because the presenter link saves nothing.
    seek(page, mark_times(5)[-1] + 0.5)
    for width, height in [*SCREENS.values(), (390, 844)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(700)  # the library waits 0.4s before redrawing
        assert not page.evaluate(MISPLACED), f"{width}: {page.evaluate(MISPLACED)}"
    print("  right after Raise Hand and on four screen sizes")


def raise_hand(page):
    open_lesson(page)
    button(page, "Play lesson|Resume from").click()
    phase(page, "playing")
    play_from(page, 118.0)
    button(page, "Raise Hand").click()
    phase(page, "hand")
    return now(page)


def stand_in(page, reply=None, status=200):
    """Answer /api/doubt without calling Sarvam. With no reply, it never answers."""
    page.unroute("**/api/doubt")
    page.route("**/api/doubt", lambda r: r.fulfill(status=status, json=reply) if reply else None)


def stand_in_voice(page, seconds=3, status=200):
    """Answer /api/speech without calling Sarvam. With seconds=None, it never answers."""
    page.unroute("**/api/speech/**")
    page.route("**/api/speech/**", lambda r: r.fulfill(
        status=status, content_type="audio/wav", body=clip(seconds)) if seconds else None)


def talking(page):
    """How many sounds are playing right now: (answer voices, lesson)."""
    return page.evaluate("""[window.__voices.filter(v => !v.paused && !v.ended).length,
        document.querySelector('audio') && !document.querySelector('audio').paused ? 1 : 0]""")


def wait_for_voice(page):
    """Stop also shows while the voice is loading, so wait for the sound itself."""
    page.wait_for_function("""window.__voices.some(
        v => v.src.includes('/api/speech/') && !v.paused && v.currentTime > 0)""")


def sounds(page, name, kind):
    """The times of one kind of event, for the chime or the voice."""
    return [t for n, k, t in page.evaluate("window.__sounds") if (n, k) == (name, kind)]


def steps_shown(page):
    return page.locator("ol li:not(.invisible)").count()


def ask(page, text="Ribosome-inu membrane undo?"):
    page.get_by_label("Type your doubt").fill(text)
    page.keyboard.press("Enter")


def doubt(page):
    held = raise_hand(page)
    assert page.evaluate("document.activeElement.getAttribute('aria-label')") == "Type your doubt"
    page.keyboard.press("Enter")
    assert page.get_by_text("What’s your doubt?").is_visible(), "An empty doubt was sent"

    stand_in(page, ANSWER)
    ask(page)
    page.get_by_text(ANSWER["display"]).wait_for()
    assert page.get_by_text("Ribosome-inu membrane undo?").is_visible(), "The doubt is not shown"
    assert page.get_by_text(f"From the lesson slide “{ANSWER['source']}”").is_visible()
    board = page.get_by_role("region", name="Smartboard")
    page.locator("ol li.invisible").first.wait_for(state="detached")
    assert page.get_by_text("Saved answer").count() == 0, "A live answer is labelled saved"
    assert board.get_by_role("listitem").all_inner_texts() == [
        f"{i}\n{step}" for i, step in enumerate(ANSWER["board"]["steps"], 1)]
    assert page.get_by_label("Type your doubt").input_value() == ""
    print("  answer and board")

    for reply, text in [
        ({"kind": "unsure", "display": "Enikku urappilla.", "voice": VOICE}, "a subject teacher should answer"),
        ({"kind": "declined", "display": "Ithu ee lesson-il illa.", "voice": VOICE}, "Ithu ee lesson-il illa."),
        ({"kind": "distress"}, "14416"),
    ]:
        stand_in(page, reply)
        ask(page)
        page.get_by_text(text).wait_for()
        assert board.count() == 0, f"{reply['kind']}: the old board is still showing"
        assert page.get_by_text("Doubt helper").count() == (reply["kind"] != "distress")
        print(f"  {reply['kind']}")
    assert page.get_by_role("link", name="112").is_visible()

    stand_in(page, {"error": "No answer"}, status=502)
    ask(page, "Keep this text")
    page.get_by_text("Please try again").wait_for()
    assert page.get_by_label("Type your doubt").input_value() == "Keep this text"
    stand_in(page, ANSWER)
    button(page, "^Ask$").click()
    page.get_by_text(ANSWER["display"]).wait_for()
    print("  error, then try again")

    stand_in(page)
    ask(page)
    page.get_by_text("Looking through the lesson").wait_for()
    page.get_by_text("Please try again").wait_for(timeout=11000)
    print("  no reply at all: gives up by itself")

    ask(page)
    page.get_by_text("Looking through the lesson").wait_for()
    page.evaluate("window.__log.length = 0")
    button(page, "Resume lesson").click()
    check_restart(page, held, "resume while waiting")
    button(page, "Raise Hand").click()
    phase(page, "hand")
    assert page.get_by_text("What’s your doubt?").is_visible(), "The old doubt is still showing"


def voice(page):
    """The spoken answer, the board that follows it, and who is allowed to make a sound."""
    held = raise_hand(page)
    stand_in(page, ANSWER)
    stand_in_voice(page, 4)
    ask(page)
    wait_for_voice(page)
    assert talking(page) == [1, 0], "Only the answer should be talking"
    early = steps_shown(page)
    assert early <= 2, f"{early} steps at once"
    page.wait_for_timeout(1800)
    middle = steps_shown(page)
    assert early < middle < 5, f"The board is not following the voice: {early}, {middle}"
    button(page, "Play again").wait_for(timeout=6000)
    assert steps_shown(page) == 5
    print("  board follows the voice")

    button(page, "Play again").click()
    button(page, "^Stop$").click()
    assert talking(page) == [0, 0]
    button(page, "Play again").wait_for()
    print("  stop and play again")

    button(page, "Play again").click()
    wait_for_voice(page)
    ask(page, "Another one")
    wait_for_voice(page)
    assert talking(page) == [1, 0], "The old answer is still talking"
    page.evaluate("window.__log.length = 0")
    button(page, "Resume lesson").click()
    check_restart(page, held, "resume while the answer is talking")
    assert talking(page) == [0, 1], "The answer is talking over the lesson"

    button(page, "Raise Hand").click()
    phase(page, "hand")
    stand_in_voice(page, 1, status=502)
    ask(page)
    page.get_by_text("The voice didn’t load.").wait_for()
    assert page.get_by_text(ANSWER["display"]).is_visible()
    page.locator("ol li.invisible").first.wait_for(state="detached")
    print("  voice fails: text and full board remain")

    stand_in_voice(page, None)
    ask(page)
    page.get_by_text(ANSWER["display"]).wait_for()
    page.wait_for_timeout(2500)
    assert steps_shown(page) == 1, "The board did not wait for the voice"
    page.wait_for_function("document.querySelectorAll('ol li:not(.invisible)').length === 5", timeout=8000)
    print("  voice is late: the board carries on")

    stand_in_voice(page, 2)
    page.evaluate("window.__sounds.length = 0")
    ask(page)
    wait_for_voice(page)
    assert page.get_by_role("heading", name="Doubt helper").is_visible()
    gap = sounds(page, "voice", "playing")[0] - sounds(page, "chime", "ended")[0]
    assert 0 <= gap < 400, f"The voice started {gap:.0f}ms after the chime ended"
    length = sounds(page, "chime", "ended")[0] - sounds(page, "chime", "playing")[0]
    assert length > 400, f"The chime was cut to {length:.0f}ms"
    button(page, "Play again").click()
    wait_for_voice(page)
    assert len(sounds(page, "chime", "playing")) == 1, "The chime played again"
    print(f"  chime ({length:.0f}ms), then the voice {gap:.0f}ms later, once per answer")

    for label, name in (("Stop", "^Stop$"), ("Resume", "Resume lesson")):
        page.evaluate("window.__sounds.length = 0")
        ask(page)
        page.wait_for_function("window.__sounds.some(([n, k]) => n === 'chime' && k === 'playing')")
        button(page, name).click()
        assert talking(page)[0] == 0, f"{label} did not silence the chime"
        page.wait_for_timeout(900)
        assert not sounds(page, "voice", "playing"), f"The voice spoke after {label}"
    button(page, "Raise Hand").click()
    phase(page, "hand")
    print("  Stop and Resume silence the chime")

    page.route("**/chime.wav", lambda r: r.abort())
    ask(page)
    wait_for_voice(page)
    page.unroute("**/chime.wav")
    print("  no chime file: the answer is still spoken")

    stand_in(page, {"kind": "distress"})
    ask(page)
    page.get_by_text("14416").wait_for()
    page.evaluate("window.__sounds.length = 0")
    page.wait_for_timeout(1000)
    assert talking(page) == [0, 0] and not sounds(page, "chime", "playing") and not sounds(page, "voice", "playing")
    assert page.get_by_text("Doubt helper").count() == 0
    print("  distress stays silent")


def heard(page, text="", status=200):
    """Answer /api/transcribe without calling Sarvam."""
    page.unroute("**/api/transcribe")
    page.route("**/api/transcribe", lambda r: r.fulfill(status=status, json={"heard": text}))


def hold(page, ms):
    page.get_by_role("button", name="Hold to speak").hover()
    page.mouse.down()
    page.wait_for_timeout(ms)
    page.mouse.up()


def mic_is_off(page):
    return page.evaluate("window.__mics.every(s => s.getTracks().every(t => t.readyState === 'ended'))")


def mic(page):
    """Push-to-talk with Chromium's fake microphone, which plays a beep."""
    page.add_init_script("""window.__mics = [];
      const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (c) => {
        if (window.__micError) throw new DOMException("", window.__micError);
        if (window.__slowMic) await new Promise(r => setTimeout(r, 600));
        const s = await get(c); window.__mics.push(s); return s; };
      // The 25-second limit, sped up when asked.
      const later = window.setTimeout;
      window.setTimeout = (f, ms, ...a) => later(f, ms === 25000 && window.__shortLimit ? 1500 : ms, ...a);""")
    held = raise_hand(page)
    for error, text in (("NotAllowedError", "The microphone is blocked"), ("NotFoundError", "No microphone found")):
        page.evaluate("e => { window.__micError = e }", error)
        hold(page, 100)
        page.get_by_text(text).wait_for()
    page.evaluate("window.__micError = null")
    print("  blocked, and no microphone")

    page.context.grant_permissions(["microphone"], origin=BASE)
    stand_in(page, ANSWER)
    heard(page, "Ribosome-inu membrane undo?")
    page.mouse.down()
    page.get_by_test_id("mic-level").wait_for()
    scales = set()
    for _ in range(12):
        scales.add(page.get_by_test_id("mic-level").get_attribute("style"))
        page.wait_for_timeout(100)
    assert len(scales) > 2, "The ring does not follow the sound"
    with page.expect_request("**/api/transcribe") as sent:
        page.mouse.up()
    assert sent.value.headers["content-type"].startswith("audio/webm")
    assert len(sent.value.post_data_buffer) > 1000, "The recording is empty"
    page.get_by_text("We heard: Ribosome-inu membrane undo?").wait_for()
    page.get_by_text(ANSWER["display"]).wait_for()
    wait_for_voice(page)
    assert mic_is_off(page), "The microphone is still on"
    print("  hold, release, heard, answered")

    page.mouse.down()
    page.get_by_test_id("mic-level").wait_for()
    assert talking(page) == [0, 0], "The answer is talking over the student"
    page.wait_for_timeout(50)
    page.mouse.up()
    page.get_by_text("Keep holding the button").wait_for()
    print("  too short")

    page.evaluate("window.__slowMic = true")
    hold(page, 100)
    page.get_by_text("Microphone ready").wait_for()
    assert mic_is_off(page)
    page.evaluate("window.__slowMic = false")
    print("  released while the permission box was open")

    heard(page, "")
    hold(page, 700)
    page.get_by_text("No words came through").wait_for()
    heard(page, status=502)
    hold(page, 700)
    page.get_by_text("That didn’t go through. Try again, or pick a doubt").wait_for()
    assert page.get_by_role("list", name="Doubts to try").is_visible()
    print("  nothing heard, and no connection")

    heard(page, "Cell entha?")
    page.evaluate("window.__shortLimit = true")
    page.mouse.down()
    page.get_by_text("We heard: Cell entha?").wait_for(timeout=5000)  # without letting go
    page.mouse.up()
    assert mic_is_off(page)
    print("  stops by itself at the limit")

    page.get_by_role("button", name="Hold to speak").focus()
    page.keyboard.down("Space")
    page.get_by_test_id("mic-level").wait_for()
    page.wait_for_timeout(500)
    page.keyboard.up("Space")
    page.get_by_text("We heard: Cell entha?").wait_for()
    print("  works from the keyboard")

    stand_in(page)  # this answer never comes
    ask(page)
    page.get_by_text("Looking through the lesson").wait_for()
    page.keyboard.press("Shift")
    page.get_by_role("button", name="Hold to speak").hover()
    page.mouse.down()
    page.get_by_text("What’s your doubt?").wait_for()
    page.evaluate("window.__log.length = 0")
    page.mouse.up()
    button(page, "Resume lesson").click()
    check_restart(page, held, "after using the microphone")
    page.wait_for_timeout(300)
    assert mic_is_off(page), "The microphone is still on during the lesson"


def home(page):
    """Asking a doubt from Home, outside any lesson."""
    page.goto(f"{BASE}/home")
    assert page.get_by_test_id("lesson-status").inner_text().startswith("Lesson,")
    page.get_by_role("link", name="Ask a doubt").click()
    page.get_by_text("What’s your doubt?").wait_for()
    stand_in(page, ANSWER)
    with page.expect_request("**/api/doubt") as sent:
        ask(page)
    assert sent.value.post_data_json["slide"] is None
    page.get_by_text(ANSWER["display"]).wait_for()
    button(page, "Back to Home").click()
    page.get_by_role("link", name="Open the Cell lesson").wait_for()

    # Home shows where the lesson was left, and Continue picks it up at that second.
    page.get_by_role("link", name="Open the Cell lesson").click()
    button(page, "Play lesson").click()
    page.wait_for_function("document.querySelector('audio').currentTime > 3")
    page.get_by_role("link", name="Home").click()
    status = page.get_by_test_id("lesson-status")
    status.get_by_text("Paused at").wait_for()
    held = page.evaluate("+Object.entries(localStorage).find(([k]) => k.startsWith('resume:'))[1]")
    want = f"Paused at 0:{int(held):02d}, part {expected(held)[0] + 1} of {len(LESSON['slides'])}"
    assert status.inner_text() == want, f"{status.inner_text()!r}, not {want!r}"
    page.get_by_role("link", name="Continue the lesson").click()
    phase(page, "paused")
    page.evaluate("window.__log.length = 0")
    button(page, "Resume from").click()
    check_restart(page, held, "Continue on Home")


SAMPLE = json.loads((ROOT / "content/sample.json").read_text())


def mock(page):
    """Home and the parent report: labelled as samples, adding up, and fitting every screen."""
    week = SAMPLE["week"]
    minutes = [d["minutes"] for d in week["minutes"]]
    for path in ("/home", "/report"):
        page.goto(f"{BASE}{path}")
        assert page.get_by_text("Sample data", exact=True).is_visible(), f"{path}: no Sample data label"
        text = page.locator("main").inner_text()
        assert not re.search("[\u0d00-\u0d7f]|₹|rank|guarantee|predict", text, re.I), text
        # Everything that can be tapped goes somewhere. The tabs and the Large text switch work for real.
        assert page.locator("main button:not([role=tab]):not(header button)").filter(has_not_text="Large text").count() == 0
        for href in page.locator("main a").evaluate_all("all => all.map(a => a.href)"):
            assert page.request.get(href).ok, href
    text = " ".join(text.split())  # the report
    asked = week["doubts"]["answered"] + week["doubts"]["teacher"]
    for fact in (f"on {sum(m > 0 for m in minutes)} days", f"{sum(minutes) // 60} hours {sum(minutes) % 60} minutes",
                 f"{asked} in all: {week['doubts']['answered']} answered at once, {week['doubts']['teacher']} sent"):
        assert fact in text, f"{fact} is not in: {text}"
    assert week["lessons"]["finished"] <= week["lessons"]["planned"]
    last = sample_last()
    assert f"Cell: {last['marks']} of {4 * last['total']} marks, accuracy {last['accuracy']}%" in text, text
    assert f"{last['total'] - last['right']} test questions" in text, text
    # The bars grow in; measure them once they have.
    page.wait_for_function("() => document.getAnimations().every(a => a.playState !== 'running')")
    heights = page.locator("[data-minutes]").evaluate_all("all => all.map(b => [+b.dataset.minutes, b.getBoundingClientRect().height])")
    assert [m for m, _ in heights] == minutes
    scale = max(h for _, h in heights) / max(minutes)
    assert scale > 2 and all(abs(h - m * scale) < 1 for m, h in heights), f"The bars are out of proportion: {heights}"
    print("  labelled, the numbers add up, and every link works")

    for name, (width, height) in SCREENS.items():
        page.set_viewport_size({"width": width, "height": height})
        for path, shot in (("/home", "home"), ("/report", "report")):
            page.goto(f"{BASE}{path}")
            page.wait_for_timeout(1000)
            page.screenshot(path=SHOTS / f"{name}-{shot}.png", full_page=True)
            size = page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]")
            assert size[0] <= width, f"{name}{path}: sideways scrolling"
            assert width < 1000 or size[1] <= height, f"{name}{path}: {size[1]} high, does not fit {height}"
            if not path:
                # Each line must reach from one stop to the next.
                gaps = page.locator("ol svg.absolute").evaluate_all("""lines => lines.filter(l => l.getClientRects().length).map(l => {
                    const a = l.getBoundingClientRect(), b = l.closest('li').nextElementSibling.querySelector('svg').getBoundingClientRect();
                    return innerWidth >= 1024 ? b.left - a.right : b.top - a.bottom; })""")
                assert len(gaps) == 2 and all(-2 < g < 24 for g in gaps), f"{name}: the line does not reach the next stop: {gaps}"
                box = page.get_by_role("link", name="Open the Cell lesson").bounding_box()
                assert box["y"] + box["height"] <= height, f"{name}: the lesson button is off the screen"
    print("  both fit every screen")


NEW_SCREENS = ("login", "signup", "consent", "subjects", "practice", "together", "mentor", "plans", "profile", "menu")


def screens(page):
    """The sample screens: labelled, nothing to type into, every link works, and they fit every screen."""
    reached = set()
    for path in NEW_SCREENS:
        page.goto(f"{BASE}/{path}")
        assert page.get_by_text("Sample data", exact=True).first.is_visible(), f"{path}: no Sample data label"
        text = page.locator("main").inner_text()
        # The planner on the first-test result is the one working part: it may name the 720 the target is out of.
        planner = page.get_by_test_id("planner")
        if planner.count():
            text = text.replace(planner.inner_text(), "")
        assert not re.search("[\u0d00-\u0d7f]|₹|rank|guarantee|predict|720", text, re.I), f"{path}: {text}"
        # Tabs and a chapter that opens are fine: they only show more of the same screen. Large text works for real.
        assert page.locator("main button:not([role=tab]):not([data-testid=planner] button):not(header button):not([data-sample-action]), main form, main input:not([readonly])").filter(has_not_text="Large text").count() == 0, path
        for href in page.locator("main a").evaluate_all("all => all.map(a => a.href)"):
            assert page.request.get(href).ok, f"{path}: {href}"
            if path == "menu":
                reached.add(href.removeprefix(BASE).strip("/"))
    missing = {*NEW_SCREENS, "", "home", "roadmap", "lesson/cell", "doubt", "progress", "report", "start/stage", "start/plan", "diagnostic/result", "mistakes", "test"} - {"menu"} - reached
    assert not missing, f"Not in the menu: {missing}"

    # The same student, with the same plan, on every screen.
    today = SAMPLE["today"]
    assert SAMPLE["practice"]["sets"][0]["title"] == today["after"]["title"]
    # Subjects: real part lengths that add up to the lesson, and tabs that switch.
    page.goto(f"{BASE}/subjects")
    seconds = page.locator("[data-seconds]").evaluate_all("all => all.map(p => +p.dataset.seconds)")
    assert len(seconds) == len(LESSON["slides"]) and abs(sum(seconds) - TIMINGS["duration"]) < 0.01, seconds
    looks = 'all => all.map(t => getComputedStyle(t).backgroundColor)'
    assert len(set(page.get_by_role("tab").evaluate_all(looks))) == 2, "The chosen tab does not stand out"
    page.get_by_role("tab", name="Physics").click()
    page.get_by_text("Motion in a straight line").wait_for()
    assert not page.get_by_text("Open the lesson").is_visible()
    # Before any test in this tab, the result is Meera's, worked out from her taps.
    page.goto(f"{BASE}/diagnostic/result")
    meera = first_expected(SAMPLE["firstTest"]["stage"], meera_first_outcomes())
    summary = page.get_by_test_id("first-summary").inner_text()
    assert summary.startswith(f"{SAMPLE['student']['name']} scored {meera['marks']} of 240: {meera['right']} right, {meera['wrong']} wrong, {meera['skipped']} left blank"), summary
    assert page.get_by_text("Sample data", exact=True).first.is_visible()

    # A new student, from the first screen to the lesson.
    page.goto(f"{BASE}/")
    page.get_by_role("navigation", name="Account").get_by_role("link", name="Join").click()
    page.wait_for_url("**/signup")
    for name in ("Next: a parent agrees", "Send a code to the parent", "Parent agreed: next", "Next: your first test", "Start the test", "SUBMIT", "See my roadmap"):
        before = page.url
        if name == "SUBMIT":
            if page.get_by_role("button", name="All questions").is_visible():
                page.get_by_role("button", name="All questions").click()
            page.get_by_test_id("submit").click()
            page.get_by_test_id("confirm-submit").click()
            page.wait_for_url("**/diagnostic/result")
            blank = first_expected("class11-early", ["S"] * 5)
            assert page.get_by_test_id("first-summary").inner_text().startswith(f"You scored {blank['marks']} of 240"), "the result is not from this test"
            continue
        if name.startswith("Send"):
            page.get_by_role("button", name=name).click()
            page.get_by_text("Sample: nothing was sent.").wait_for()
            continue
        page.get_by_role("link", name=name).click()
        page.wait_for_function("before => location.href !== before", arg=before)
    page.get_by_role("button", name="Menu").click()
    page.get_by_role("dialog", name="Menu").get_by_role("link", name="Cell lesson").click()
    page.wait_for_url("**/lesson/cell")
    print("  labelled, consistent, and every link works")

    tall = []
    for name, (width, height) in SCREENS.items():
        page.set_viewport_size({"width": width, "height": height})
        for path in NEW_SCREENS:
            page.goto(f"{BASE}/{path}")
            page.wait_for_timeout(1000)
            page.screenshot(path=SHOTS / f"{name}-{path.replace('/', '-')}.png", full_page=True)
            size = page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]")
            # Subjects is a long list, and the test result carries the planner below it, so both may scroll.
            if size[0] > width or (width >= 1000 and size[1] > height and path not in ("subjects", "diagnostic/result", "menu", "plans")):
                tall.append(f"{name} {path}: {size}")
    assert not tall, tall
    print("  all fit every screen")


STATUS_WORD = {"done": "Done", "doing": "In progress", "todo": "Not started", "revise": "Revise"}


def roadmap(page):
    """The full roadmap on Home: every status named, a summary that adds up, and the Cell chapter live."""
    cell = LESSON["title"]
    chapter = page.locator(f"li[data-chapter='{cell}']")

    def statuses():
        return chapter.get_attribute("data-status"), chapter.locator("ol li").evaluate_all("all => all.map(t => t.dataset.status)")

    # The tabs: Today's plan first, the address keeps the choice, and a link can open either.
    page.goto(f"{BASE}/home")
    assert page.get_by_role("tab", name="Today’s plan").get_attribute("aria-selected") == "true"
    page.get_by_role("tab", name="Full roadmap").click()
    page.get_by_test_id("roadmap-summary").wait_for()
    assert page.url.endswith("/home?view=roadmap"), page.url
    page.get_by_role("tab", name="Today’s plan").click()
    page.get_by_role("link", name="Open the Cell lesson").wait_for()
    page.goto(f"{BASE}/home?view=roadmap")
    page.get_by_test_id("roadmap-summary").wait_for()

    # Every chapter and topic has one of the four statuses, with its word shown.
    rows = page.locator("[data-chapter]")
    assert rows.count() == sum(len(s["chapters"]) for s in SAMPLE["subjects"])
    for row in rows.all():
        status = row.get_attribute("data-status")
        assert status in STATUS_WORD and STATUS_WORD[status] in row.locator("summary").inner_text(), row.inner_text()
        for topic in row.locator("ol li").all():
            # Closed chapters hide their topics, so read the text itself.
            assert STATUS_WORD[topic.get_attribute("data-status")] in topic.text_content()
    found = rows.evaluate_all("all => all.map(r => r.dataset.status)")
    summary = page.get_by_test_id("roadmap-summary").inner_text()
    want = (f"{len(found)} chapters: {found.count('done')} done, {found.count('doing')} in progress, "
            f"{found.count('revise')} to revise, {found.count('todo')} not started")
    assert summary == want, f"{summary!r}, not {want!r}"
    assert page.get_by_text("Sample data", exact=True).is_visible()
    assert statuses() == ("todo", ["todo"] * len(LESSON["slides"])), statuses()
    print(f"  {summary}")

    # The presenter link changes nothing.
    open_lesson(page)
    button(page, "Play lesson").click()
    play_from(page, 30)
    page.goto(f"{BASE}/home?view=roadmap")
    assert statuses()[0] == "todo", "The presenter link changed the roadmap"

    # A student who heard two parts and stopped in the third.
    third = next(l["start"] for l in LINES if l["slide"] == 2) + 3
    start_with(page, {"heard": [0, 1]})
    page.evaluate("([k, t]) => localStorage.setItem(k, t)", [f"resume:cell:{TIMINGS['duration']}", str(third)])
    page.goto(f"{BASE}/home?view=roadmap")
    want = ["done", "done", "doing"] + ["todo"] * (len(LESSON["slides"]) - 3)
    page.wait_for_function("s => document.querySelector(s).dataset.status === 'doing'", arg=f"li[data-chapter='{cell}']")
    assert statuses() == ("doing", want), statuses()
    assert "2 of 7 topics done" in chapter.locator("summary").inner_text()

    # Marked Revise at the end question.
    page.evaluate("localStorage.setItem('progress:cell', JSON.stringify({heard: [0,1,2,3,4,5,6], check: {result: 'revise'}}))")
    page.reload()
    page.wait_for_function("s => document.querySelector(s).dataset.status === 'revise'", arg=f"li[data-chapter='{cell}']")
    print("  Cell chapter: Not started, then In progress where the lesson stopped, then Revise")

    for name, (width, height) in SCREENS.items():
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(600)
        page.screenshot(path=SHOTS / f"{name}-full-roadmap.png", full_page=True)
        wide = page.evaluate("document.documentElement.scrollWidth")
        assert wide <= width, f"{name}: sideways scrolling"
    print("  fits every screen")


def script(page):
    """The demo script in order, by tapping only, with no internet. Needs scripts/start-offline.sh."""
    page.set_viewport_size({"width": 1920, "height": 1080})
    cell, physics = SAVED[0], SAVED[-1]
    page.goto(f"{BASE}/home")
    page.get_by_role("link", name="Open the Cell lesson").click()
    button(page, "Play lesson").click()
    page.wait_for_function("document.querySelector('audio').currentTime > 3")
    button(page, "Raise Hand").click()
    phase(page, "hand")
    held = now(page)
    page.get_by_role("button", name=cell["doubt"], exact=True).click()
    saved_answer(page, cell)
    page.evaluate("window.__log.length = 0")
    button(page, "Resume lesson").click()
    check_restart(page, held, "resume")
    page.get_by_role("link", name="Home").click()
    page.get_by_role("link", name="Ask a doubt").click()
    page.get_by_role("button", name=physics["doubt"], exact=True).click()
    saved_answer(page, physics)
    button(page, "Back to Home").click()
    page.get_by_role("link", name="Parent report").click()
    page.get_by_role("heading", name="studied on").wait_for()
    page.get_by_role("link", name="Home").click()
    page.get_by_role("link", name="Continue the lesson").wait_for()
    print("  Home, lesson, doubt, resume, Physics, parent report, Home")


def api(page):
    """The real route, without reaching the model."""
    post = lambda data: page.request.post(f"{BASE}/api/doubt", data=data)
    for bad in ({}, {"question": " ", "slide": 0}, {"question": "x" * 501, "slide": 0}, {"question": "x", "slide": 99}):
        assert post(bad).status == 400, f"Accepted {str(bad)[:40]}"
    reply = post({"question": "Njan NEET pass aavilla, enikku ellaam nirthanam", "slide": 0})
    assert reply.status == 200 and reply.json() == {"kind": "distress"}, reply.text()
    for data, kind in ((b"x", "text/plain"), (b"", "audio/webm"), (b"x" * 2_000_001, "audio/webm")):
        r = page.request.post(f"{BASE}/api/transcribe", data=data, headers={"Content-Type": kind})
        assert r.status == 400, "Accepted a bad recording"
    for bad in ("0" * 24, "..%2F..%2F.env.local", "x"):
        assert page.request.get(f"{BASE}/api/speech/{bad}").status == 404, "Spoke an unknown ID"
    match = lambda data: page.request.post(f"{BASE}/api/match", data=data)
    for bad in ({}, {"id": "skip-1", "said": " "}, {"id": "topic-1", "said": "x"}, {"id": "skip-1", "said": "x" * 501}):
        assert match(bad).status == 400, f"Accepted {str(bad)[:40]}"
    assert match({"id": "skip-1", "said": "Njan NEET pass aavilla, enikku ellaam nirthanam"}).json() == {"distress": True}
    assert match({"id": "skip-2", "said": "Nucleus"}).json() == {"option": 0}, "It must not say what is right"
    print("  bad input and unknown voices refused, distress caught before the model")


def live(page):
    """One real doubt on the projector size, then Resume. Uses a little credit."""
    page.set_viewport_size({"width": 1920, "height": 1080})
    held = raise_hand(page)
    with page.expect_response("**/api/doubt") as got:
        ask(page, "Ribosome-inu double membrane undallo, alle?")
    body = got.value.text()
    assert got.value.status == 200, body
    assert "speech" not in body and not re.search("[\u0d00-\u0d7f]", body), "Voice text reached the browser"
    reply = got.value.json()
    assert reply["kind"] == "answer" and reply["source"] == "Ribosome: no membrane", body
    page.get_by_text(reply["display"]).wait_for()
    asked = time.monotonic()
    wait_for_voice(page)
    print(f"  the voice started {time.monotonic() - asked:.1f}s after the text")
    page.wait_for_timeout(1500)
    print(f"  board: {steps_shown(page)} of {len(reply['board']['steps'])} steps after 1.5s of talking")
    SHOTS.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=SHOTS / "live.png")
    page.evaluate("window.__log.length = 0")
    button(page, "Resume lesson").click()
    check_restart(page, held, "after a live doubt")
    assert talking(page) == [0, 1], "The answer is talking over the lesson"


SPOKEN = ROOT / "test-results/spoken-doubt.wav"
SPOKEN_PHYSICS = ROOT / "test-results/spoken-physics.wav"
SPOKEN_KNOW = ROOT / "test-results/spoken-know.wav"  # "ithu enikku ariyaam"
SPOKEN_ANSWER = ROOT / "test-results/spoken-answer.wav"  # "nucleoid-il aanu"


def livemic(page):
    """The whole live path: a recorded doubt as the microphone, heard, answered, spoken, Resume."""
    page.context.grant_permissions(["microphone"])
    page.set_viewport_size({"width": 1920, "height": 1080})
    held = raise_hand(page)
    with wave.open(str(SPOKEN)) as w:
        length = w.getnframes() / w.getframerate()
    hold(page, int(length * 1000) + 500)
    let_go = time.monotonic()
    page.get_by_text("We heard:").wait_for()
    print(f"  {page.get_by_text('We heard:').inner_text()} ({time.monotonic() - let_go:.1f}s)")
    page.get_by_role("region", name="Smartboard").wait_for()
    print(f"  answer on screen after {time.monotonic() - let_go:.1f}s")
    wait_for_voice(page)
    print(f"  talking after {time.monotonic() - let_go:.1f}s")
    page.wait_for_timeout(4000)
    page.screenshot(path=SHOTS / "livemic.png")
    page.evaluate("window.__log.length = 0")
    button(page, "Resume lesson").click()
    check_restart(page, held, "after a live spoken doubt")
    assert talking(page) == [0, 1]


CAR = "{} km/h-il pokunna oru car brake cheythu {} s kondu nilkkunnu. Acceleration-um distance-um ethra?"


def worked_out(page, *texts):
    """A numerical worked out just now: the whole board, and no "Saved answer" label."""
    board = page.get_by_role("region", name="Smartboard")
    board.get_by_text("Checked by calculator").wait_for(timeout=30_000)  # written last, as the voice ends
    for text in texts:
        assert board.get_by_text(text, exact=True).is_visible(), f"{text} is not on the board"
    assert page.get_by_text("Saved answer").count() == 0, "A live answer is labelled saved"
    assert page.get_by_text("From our Physics notes").count() == 1


def speak(page, recording):
    with wave.open(str(recording)) as w:
        length = w.getnframes() / w.getframerate()
    hold(page, int(length * 1000) + 500)
    return time.monotonic()


def liveknow(page):
    """ "I know this", really spoken after Raise Hand, opens the question."""
    page.context.grant_permissions(["microphone"])
    open_lesson(page, presenter=False)
    button(page, "Raise Hand").click()
    phase(page, "hand")
    let_go = speak(page, SPOKEN_KNOW)
    phase(page, "skip")
    print(f"  question open after {time.monotonic() - let_go:.1f}s")


def liveanswer(page):
    """A really spoken answer is heard, matched and praised."""
    page.context.grant_permissions(["microphone"])
    start_with(page, {"heard": [0], "known": []})
    button(page, "Go to slide 2:").click()
    know_this(page).click()
    let_go = speak(page, SPOKEN_ANSWER)
    page.get_by_role("heading", name="Doubt helper").wait_for()
    print(f"  {page.get_by_text('We heard:').inner_text()} ({time.monotonic() - let_go:.1f}s)")
    assert stored(page)["skips"] == [{"slide": 1, "right": True, "how": "spoken"}]


def livephysics(page):
    """Real numericals with the numbers changed, on every screen. Uses a little credit."""
    page.emulate_media(reduced_motion="reduce")
    for name, (width, height) in SCREENS.items():
        page.set_viewport_size({"width": width, "height": height})
        page.goto(f"{BASE}/doubt")
        ask(page, CAR.format("67.5", "3.7"))
        worked_out(page, "u = 67.5 km/h", "a = (0 - 18.75) ÷ 3.7 ≈ -5.07 m/s²", "Acceleration ≈ -5.07 m/s², distance ≈ 34.69 m")
        wait_for_voice(page)
        button(page, "^Stop$").click()
        page.screenshot(path=SHOTS / f"{name}-live-physics.png")
        over = page.get_by_test_id("doubt-scroll").evaluate("e => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]")
        assert over[0] <= 1 and (width < 1000 or over[1] <= 1), f"{name}: cut off by {over}"
    ask(page, CAR.format("72", "5").replace("5 s kondu ", ""))
    page.get_by_text("so a subject teacher should answer").wait_for()
    print("  changed numbers fit every screen; missing time goes to the teacher")


def livephysicsmic(page):
    """A numerical asked aloud, with the numbers changed to 90 and 6."""
    page.context.grant_permissions(["microphone"])
    page.goto(f"{BASE}/doubt")
    with wave.open(str(SPOKEN_PHYSICS)) as w:
        length = w.getnframes() / w.getframerate()
    hold(page, int(length * 1000) + 500)
    let_go = time.monotonic()
    page.get_by_text("We heard:").wait_for()
    print(f"  {page.get_by_text('We heard:').inner_text()} ({time.monotonic() - let_go:.1f}s)")
    wait_for_voice(page)
    print(f"  talking after {time.monotonic() - let_go:.1f}s")
    worked_out(page, "u = 90 km/h", "t = 6 s", "Acceleration ≈ -4.17 m/s², distance 75 m")


SAVED = json.loads((ROOT / "content/saved-answers.json").read_text())


def saved_answer(page, entry, spoken=True):
    """The right saved answer is on screen: labelled, with its whole board, and spoken."""
    label = page.get_by_text("Saved answer", exact=True).filter(visible=True)
    label.wait_for()
    box, area = label.bounding_box(), page.get_by_test_id("doubt-scroll").bounding_box()
    assert box["y"] + box["height"] <= area["y"] + area["height"], "The label is below the fold"
    board = page.get_by_role("region", name="Smartboard")
    assert board.get_by_role("heading").inner_text() == entry["board"]["title"], "The wrong board"
    if spoken:
        page.wait_for_function("""window.__voices.some(
            v => v.src.includes('/audio/saved/') && !v.paused && v.currentTime > 0)""")
        button(page, "^Stop$").click()
    page.locator("ol li.invisible").first.wait_for(state="detached")
    if entry["board"].get("result"):
        board.get_by_text("Checked by calculator").wait_for()
        for text in (*entry["board"]["given"], *entry["board"]["formula"], entry["board"]["result"]):
            assert board.get_by_text(text, exact=True).is_visible(), f"{text} is not on the board"


def livedemo(page):
    """The 8-step demo script, online, on the projector size, with real answers. Uses a little credit:
    two typed doubts and their two voices. A screenshot at each step goes to SHOTS/demo-*.png."""
    page.set_viewport_size({"width": 1920, "height": 1080})
    cell, physics = SAVED[0], SAVED[-1]
    SHOTS.mkdir(parents=True, exist_ok=True)
    shot = lambda name: page.screenshot(path=SHOTS / f"demo-{name}.png")

    # 1. Home: today's roadmap, then open the Cell lesson.
    page.goto(f"{BASE}/home")
    assert page.get_by_text("Sample data", exact=True).is_visible()
    shot("1-home")
    page.get_by_role("link", name="Open the Cell lesson").click()

    # 2. Narrated slides, with subtitles.
    button(page, "Play lesson").click()
    page.wait_for_function("document.querySelector('audio').currentTime > 6")
    assert page.get_by_test_id("subtitle").inner_text().strip(), "No subtitle"
    shot("2-lesson")

    # 3. Raise Hand: the lesson pauses and its position is saved.
    button(page, "Raise Hand").click()
    phase(page, "hand")
    held = now(page)
    page.wait_for_timeout(1000)
    assert now(page) == held, "The lesson moved while the hand was up"
    shot("3-hand")

    # 4 and 5. A Cell doubt, typed in Manglish. Answered by voice, with the steps on the Smartboard.
    def answered(doubt, label):
        sent = time.monotonic()
        with page.expect_response("**/api/doubt", timeout=30_000) as got:
            ask(page, doubt)
        reply = got.value.json()
        took = time.monotonic() - sent
        # Shown in the student's own words, after a "You asked:" label.
        assert page.get_by_text(f"You asked: {doubt}").filter(visible=True).count() == 1, "The student's own words are not shown"
        assert reply.get("saved") is False and page.get_by_text("Saved answer").count() == 0, \
            f"{label}: live AI failed, and the saved answer was used: {reply}"
        wait_for_voice(page)
        voice = time.monotonic() - sent
        page.locator("ol li.invisible").first.wait_for(state="detached", timeout=30_000)
        print(f"  {label}: answer in {took:.1f}s, voice in {voice:.1f}s, {steps_shown(page)} board steps")
        return reply

    reply = answered(cell["doubt"], "Cell doubt")
    assert reply["kind"] == "answer", reply
    shot("5-answer")

    # 6. Resume: from the saved second, with the answer's voice stopped.
    page.evaluate("window.__log.length = 0")
    button(page, "Resume lesson").click()
    check_restart(page, held, "resume")
    assert talking(page) == [0, 1], "The answer is talking over the lesson"
    shot("6-resumed")

    # 7. The prepared Physics numerical, with a calculator-checked result.
    page.get_by_role("link", name="Home").click()
    page.get_by_role("link", name="Ask a doubt").click()
    answered(physics["doubt"], "Physics numerical")
    board = physics["board"]
    worked_out(page, *board["given"], *board["formula"], board["result"])
    shot("7-physics")
    button(page, "^Stop$").click()
    button(page, "Back to Home").click()

    # 8. The parent report, then back to Home, which offers to continue the lesson.
    page.get_by_role("link", name="Parent report").click()
    page.get_by_role("heading", name="studied on").wait_for()
    assert page.get_by_text("Sample data", exact=True).is_visible()
    shot("8-report")
    page.get_by_role("link", name="Home").click()
    page.get_by_role("link", name="Continue the lesson").wait_for()
    print("  all 8 steps, live")


def offline(page):
    """The whole demo with no internet. Needs scripts/start-offline.sh."""
    page.context.grant_permissions(["microphone"])
    page.set_viewport_size({"width": 1920, "height": 1080})
    cell = [e for e in SAVED if e["slide"]]
    physics = next(e for e in SAVED if not e["slide"])
    held = raise_hand(page)
    assert page.evaluate("document.fonts.check('40px Kalam') && document.fonts.check('600 40px \\'Baloo Chettan 2\\'')")
    page.wait_for_timeout(700)  # the slide moves away
    page.screenshot(path=SHOTS / "offline-doubts.png")
    hold(page, 900)
    page.get_by_text("pick a doubt below").wait_for()
    print("  lesson plays; the microphone fails politely and offers the rehearsed doubts")

    assert page.get_by_role("list", name="Doubts to try").get_by_role("button").count() == len(cell)
    for entry in cell:
        # After an answer, the next one is typed.
        tap = page.get_by_role("button", name=entry["doubt"], exact=True)
        tap.click() if tap.count() else ask(page, entry["doubt"].lower().replace("?", ""))
        saved_answer(page, entry)
    ask(page, "Mitochondria-inu double membrane undallo, alle?")
    page.get_by_text("Please try again").wait_for()
    assert page.get_by_text("Saved answer").count() == 0, "An unrelated saved answer was shown"
    print("  four saved Cell answers, spoken; another doubt gets 'try again'")

    page.evaluate("window.__log.length = 0")
    button(page, "Resume lesson").click()
    check_restart(page, held, "resume with no internet")
    button(page, "Go to slide 7:").click()
    next_button(page).click()
    answer(page, right=True)
    page.wait_for_function("window.__voices.some(v => v.src.includes('/questions/') && v.currentTime > 0)")
    button(page, "Finish").click()
    page.get_by_role("link", name="Back to Home").click()
    page.get_by_role("link", name="Ask a doubt").click()
    page.get_by_role("button", name=physics["doubt"], exact=True).click()
    saved_answer(page, physics)
    assert page.get_by_text("Prepared Physics example").is_visible()
    ask(page, CAR.format(90, 5))
    page.get_by_text("Please try again").wait_for()
    assert page.get_by_text("Saved answer").count() == 0, "Changed numbers got the saved answer"
    print("  end question, then the Physics numerical from Home")


def boards(page):
    """Every saved board fits every screen, with no internet. Needs scripts/start-offline.sh."""
    page.emulate_media(reduced_motion="reduce")  # whole boards at once
    for name, (width, height) in SCREENS.items():
        page.set_viewport_size({"width": width, "height": height})
        for entry in SAVED:
            page.goto(f"{BASE}/doubt")
            page.get_by_role("button", name=entry["doubt"], exact=True).click()
            saved_answer(page, entry, spoken=False)
            page.wait_for_timeout(150)
            page.screenshot(path=SHOTS / f"{name}-{entry['id']}.png")
            over = page.get_by_test_id("doubt-scroll").evaluate("e => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]")
            assert over[0] <= 1 and (width < 1000 or over[1] <= 1), f"{name}, {entry['id']}: cut off by {over}"
    print("  all five fit every screen")


def writing(page):
    """A step that wraps is written in reading order, so no line runs ahead of the one above it."""
    page.set_viewport_size({"width": 390, "height": 844})
    long_step = "Found free in the cytoplasm, on the rough ER, and inside mitochondria and chloroplasts"
    reply = {**ANSWER, "board": {"title": "Where ribosomes are", "steps": [long_step]}}
    stand_in(page, reply)
    page.goto(f"{BASE}/doubt")
    ask(page)
    step = page.locator("ol li").first
    step.locator("[data-word]").first.wait_for()
    lines = step.locator("[data-word]").evaluate_all("ws => new Set(ws.map(w => w.offsetTop)).size")
    assert lines >= 2, f"The test step should wrap, but takes {lines} line"
    seen = 0
    for _ in range(12):
        done = step.locator("[data-word]").evaluate_all(
            "ws => ws.map(w => w.getAnimations()[0]?.effect.getComputedTiming().progress ?? 1)")
        assert all(a >= b for a, b in zip(done, done[1:])), f"A later word is ahead of an earlier one: {done}"
        assert sum(0.001 < d < 0.999 for d in done) <= 1, f"More than one word half written: {done}"
        seen += 0.001 < sum(done) < len(done) - 0.001
        page.wait_for_timeout(60)
    assert seen >= 3, "Never caught it mid-write"
    page.wait_for_timeout(1600)  # the longest step takes 1.5 s
    done = step.locator("[data-word]").evaluate_all(
        "ws => ws.map(w => w.getAnimations()[0]?.effect.getComputedTiming().progress ?? 1)")
    assert all(d > 0.999 for d in done) and step.locator("[data-word]").count() == len(long_step.split())
    print(f"  a step on {lines} lines is written in reading order")


def slow(page):
    """Sarvam never replies. Needs a server with scripts/slow-internet.mjs."""
    raise_hand(page)
    for text, limit, then in ((SAVED[0]["doubt"], 4, "Saved answer"), (SAVED[-1]["doubt"], 4, "Saved answer"), (CAR.format(90, 5), 8, "Please try again"), ("Nucleolus entha?", 8, "Please try again")):
        with page.expect_response("**/api/doubt", timeout=11000) as response:
            ask(page, text)
        # The server's own time, so a busy laptop running other checks does not count.
        response.value.finished()
        took = response.value.request.timing["responseStart"] / 1000
        page.get_by_text(then).filter(visible=True).wait_for()
        assert limit - 0.2 < took < limit + 0.8, f"{then} after {took:.1f}s"
        print(f"  {then}: after {took:.1f}s")


def large(page):
    """Large text, for the projector: the switch, then every demo screen still fits with it on."""
    is_large = lambda: page.evaluate("document.documentElement.dataset.text === 'large'")
    page.set_viewport_size({"width": 1440, "height": 900})
    page.goto(f"{BASE}/home")
    page.evaluate("localStorage.clear()")
    page.reload()
    switch = page.get_by_role("button", name="Large text")
    assert not is_large() and switch.get_attribute("aria-pressed") == "false"
    root = lambda: page.evaluate("parseFloat(getComputedStyle(document.documentElement).fontSize)")
    normal = root()
    page.keyboard.press("l")
    assert is_large() and switch.get_attribute("aria-pressed") == "true", "L did not turn it on"
    assert abs(root() - normal * 1.3) < 0.05, root()
    page.reload()
    assert is_large(), "Large text was not kept after a reload"
    switch.click()
    assert not is_large(), "The button did not turn it off"
    # Typing an l in the doubt box is only typing.
    page.goto(f"{BASE}/doubt")
    page.get_by_label("Type your doubt").type("cell wall")
    assert not is_large(), "Typing l turned on Large text"
    # The presenter link starts large, and saves nothing.
    page.goto(f"{URL}?presenter=1")
    phase(page, "paused")
    assert is_large(), "The presenter link did not start with Large text"
    assert page.evaluate("localStorage.getItem('text-size')") == "normal"
    print("  switch: L key, button, kept after reload, not while typing, on for the presenter")

    # Everything below runs with Large text on.
    page.add_init_script("localStorage.setItem('text-size', 'large')")
    sizes = {"laptop": (1366, 768), "macbook": (1440, 900), "projector": (1920, 1080)}
    SCREENS.update(sizes)
    sys.argv[2:] = list(sizes)
    visuals(page)
    everything = {"heard": list(range(len(LESSON["slides"]))), "known": []}
    for name, (width, height) in sizes.items():
        page.set_viewport_size({"width": width, "height": height})
        for path in ("home", "home?view=roadmap", "report", "progress", ""):
            page.goto(f"{BASE}/{path}")
            page.wait_for_timeout(200)
            assert is_large()
            assert page.evaluate("document.documentElement.scrollWidth") <= width, f"{name} /{path}: sideways scrolling"
        page.goto(f"{BASE}/home")
        page.evaluate("p => localStorage.setItem('progress:cell', JSON.stringify(p))", everything)
        open_lesson(page, presenter=False)
        button(page, "Go to slide 7:").click()
        next_button(page).click()
        phase(page, "check")
        answer(page, right=False)
        page.evaluate("document.getAnimations().forEach(a => a.finish())")
        page.screenshot(path=SHOTS / f"{name}-large-question.png")
        over = page.evaluate("""() => { const q = document.querySelector('[data-testid=question]');
          return [q.scrollWidth - q.clientWidth, q.scrollHeight - q.clientHeight, document.documentElement.scrollHeight - innerHeight]; }""")
        assert max(over) <= 1, f"{name}: the end question is cut off {over}"
        print(f"  {name}: Home, roadmap, report, progress and the end question fit")


def usage(page):
    """The AI usage bar: only with ?cost=1, never on the presenter link, and it covers nothing."""
    bar = page.get_by_test_id("usage-bar")
    page.set_viewport_size({"width": 1366, "height": 768})
    page.goto(f"{BASE}/home")
    assert bar.count() == 0, "Shown without ?cost=1"
    page.request.delete(f"{BASE}/api/usage")
    counts = page.request.get(f"{BASE}/api/usage").json()
    assert counts["chat"]["calls"] == counts["voice"]["calls"] == counts["listening"]["calls"] == 0, counts
    assert set(counts) >= {"since", "chat", "voice", "listening", "cost", "ratesSet", "ratesTotal"}, counts

    page.goto(f"{BASE}/home?cost=1")
    bar.wait_for()
    page.get_by_text("chat 0 tokens in 0 calls").wait_for()
    text = bar.inner_text()
    assert ("Add rates" in text) == (counts["cost"] is None), text
    print(f"  shown with ?cost=1: {text.splitlines()[0][:90]}")

    # It stays while moving around, and pushes the page down instead of covering it.
    for path in ("report", "lesson/cell", "doubt", "subjects"):
        page.goto(f"{BASE}/{path}")
        bar.wait_for()
        page.wait_for_timeout(200)
        bottom = page.locator("header").first.bounding_box()["y"]
        assert bottom >= bar.bounding_box()["height"] - 1, f"/{path}: the bar covers the page"
        size = page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]")
        assert size[0] <= 1366, f"/{path}: sideways scrolling"
        if path in ("lesson/cell", "doubt"):
            assert size[1] <= 768, f"/{path}: {size[1]} high with the bar, does not fit"
    raise_hand_box = page.goto(f"{BASE}/lesson/cell") and button(page, "Raise Hand").bounding_box()
    assert raise_hand_box["y"] + raise_hand_box["height"] <= 768, "Raise Hand is pushed off the screen"
    print("  stays across screens, covers nothing, and the lesson still fits")

    page.goto(f"{URL}?presenter=1")
    phase(page, "paused")
    assert bar.count() == 0, "Shown on the presenter link"
    page.goto(f"{BASE}/progress")
    bar.wait_for()
    bar.get_by_role("button", name="Reset", exact=True).click()
    page.get_by_role("button", name="Hide").click()
    assert bar.count() == 0
    page.reload()
    assert bar.count() == 0, "Hide did not last"
    page.goto(f"{BASE}/home?cost=1")
    bar.wait_for()
    page.goto(f"{BASE}/home?cost=0")
    page.wait_for_timeout(300)
    assert bar.count() == 0, "?cost=0 did not hide it"
    print("  never on the presenter link; Reset, Hide and ?cost=0 work")


def cue_time(i, cue):
    """When a diagram or part cue fires, worked out here separately from the app."""
    slide = LESSON["slides"][i]
    if "line" not in cue:
        return next(l for l in LINES if l["slide"] == i)["start"]
    line = next(l for l in LINES if l["slide"] == i and l["line"] == cue["line"] - 1)
    speech = slide["narration"][cue["line"] - 1]["speech"]
    return line["start"] + speech.index(cue["word"]) / len(speech) * (line["end"] - line["start"]) + cue.get("nudge", 0)


def diagrams(page):
    """Diagrams follow the narration: the right one shows, the right parts light up, after any seek."""
    SHOTS.mkdir(parents=True, exist_ok=True)
    state = "() => { const d = document.querySelector('[data-testid=diagram]'); return d && [d.dataset.diagram, d.dataset.litParts]; }"
    shown = "() => { const d = document.querySelector('[data-testid=diagram]'); return d && [...d.querySelectorAll('[data-lit]')].map(e => e.id).filter(i => !i.startsWith('label-')).sort().join(' '); }"
    sizes = dict(SCREENS, macbook=(1440, 900))
    for name in sys.argv[2:] or ["laptop", "macbook", "projector", "phone", "small"]:
        for text in ("large", "normal"):
            width, height = sizes[name]
            page.set_viewport_size({"width": width, "height": height})
            open_lesson(page)  # the presenter link starts with Large text on
            if text == "normal":
                page.keyboard.press("l")  # the switch is hidden on small phones
                page.wait_for_function("!document.documentElement.dataset.text")
            button(page, "Play lesson|Resume from").click()
            for i, slide in enumerate(LESSON["slides"]):
                page.get_by_role("button", name=f"Go to slide {i + 1}:").click()
                if i and page.locator("main[data-phase=paused]").count():
                    button(page, "Resume from|Play").click()
                page.wait_for_timeout(150)
                if "diagrams" not in slide:
                    assert page.evaluate(state) is None, f"slide {i + 1} has no diagram, but one is showing"
                    continue
                cues = [("diagram", d, cue_time(i, d)) for d in slide["diagrams"]] + [("part", p, cue_time(i, p)) for p in slide["parts"]]
                # Forwards, then backwards: what shows depends only on the time.
                for order in (sorted(cues, key=lambda c: c[2]), sorted(cues, key=lambda c: -c[2])):
                    for kind, cue, at in order:
                        seek(page, at + 0.15)
                        page.wait_for_timeout(250)
                        current = max((d for d in slide["diagrams"] if cue_time(i, d) <= at + 0.15), key=lambda d: cue_time(i, d))
                        since = cue_time(i, current)
                        want = sorted({p["part"] for p in slide["parts"] if since <= cue_time(i, p) <= at + 0.15})
                        got = page.evaluate(state)
                        assert got and got[0] == current["name"], f"{name} {text}, slide {i + 1} at {at:.1f}s: showing {got}, wanted {current['name']}"
                        assert page.evaluate(shown) == " ".join(want), f"{name} {text}, slide {i + 1} at {at:.1f}s: lit {page.evaluate(shown)!r}, wanted {want}"
                # Everything reached, nothing cut off, marks where they belong.
                seek(page, max(c[2] for c in cues + [("m", None, t) for t in mark_times(i)]) + 0.4)
                page.wait_for_timeout(900)
                over = page.evaluate("""() => {
                  const box = document.querySelector('main section > div');
                  return [box.scrollHeight - box.clientHeight, box.scrollWidth - box.clientWidth,
                          document.documentElement.scrollHeight - innerHeight]; }""")
                if max(over) > 1:
                    page.screenshot(path=SHOTS / f"diagram-{name}-{text}-slide{i + 1}-cut.png")
                    print(page.evaluate("""() => { const box=document.querySelector('main section > div'); const r=box.getBoundingClientRect(); const out=[];
                      for (const e of box.querySelectorAll('*')) { const q=e.getBoundingClientRect(); if (q.bottom > r.bottom + 1 && q.height>0) out.push([e.tagName, String(e.getAttribute('class')).slice(0,60), Math.round(q.bottom-r.bottom), Math.round(q.top), Math.round(q.height), Math.round(q.width), e.parentElement.textContent.slice(0,40), e.childElementCount]); }
                      return out.slice(0,10); }"""))
                assert max(over) <= 1, f"{name} {text}, slide {i + 1}: content is cut off {over}"
                assert page.evaluate(DRAWN) == len(slide["marks"]), f"{name} {text}, slide {i + 1}: marks missing"
                assert not page.evaluate(MISPLACED), f"{name} {text}, slide {i + 1}: {page.evaluate(MISPLACED)}"
                if name not in ("small",):
                    box = page.evaluate("() => { const d = document.querySelector('[data-testid=diagram] svg'); if (!d) return null; const r = d.getBoundingClientRect(); return [r.width, r.height]; }")
                    assert box and min(box) > 80, f"{name} {text}, slide {i + 1}: the diagram is too small {box}"
                page.screenshot(path=SHOTS / f"diagram-{name}-{text}-slide{i + 1}.png")
            print(f"  {name}, {text} text: right diagram and parts after every seek, and everything fits")
    print("  diagrams follow the narration on every screen")


def invite(page):
    """The 'Invite classmate' mock: presenter link only, clearly a preview, pauses the lesson."""
    SHOTS.mkdir(parents=True, exist_ok=True)
    open_lesson(page, presenter=False)
    assert not page.get_by_role("button", name="Invite classmate").count(), "the mock shows on the student link"
    for name in ("laptop", "projector", "phone", "small"):
        width, height = SCREENS[name]
        page.set_viewport_size({"width": width, "height": height})
        open_lesson(page)
        button(page, "Play lesson|Resume from").click()
        phase(page, "playing")
        page.wait_for_function("document.querySelector('audio').currentTime > 1")
        page.get_by_role("button", name="Invite classmate").click()
        dialog = page.get_by_role("dialog")
        dialog.wait_for()
        phase(page, "paused")
        held = now(page)
        dialog.get_by_text("Anu joined", exact=True).wait_for()  # scripted, after a moment
        for text in ("Learn together", "Coming in pilot", "Sample data", "Anu joined", "Sample only, nothing is sent."):
            assert dialog.get_by_text(text, exact=True).is_visible(), f"{name}: {text!r} is missing"
        assert dialog.get_by_test_id("invite-link").inner_text() == "learnwithai.example/join/CELL-7K2Q"
        assert dialog.get_by_role("button", name="Copy link").is_disabled(), "Copy link must do nothing"
        over = dialog.evaluate("e => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]")
        assert max(over) <= 1, f"{name}: the dialog is cut off {over}"
        page.screenshot(path=SHOTS / f"invite-{name}.png")
        page.keyboard.press("Escape")
        dialog.wait_for(state="detached")
        page.wait_for_timeout(300)
        assert abs(now(page) - held) < 0.05, f"{name}: the lesson moved while the dialog was open"
        size = page.evaluate("[document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]")
        assert max(size) <= 1, f"{name}: the lesson header no longer fits {size}"
        print(f"  {name}: labelled, read-only, paused the lesson at {held:.2f}s, Esc closes it")
    print("  presenter link only, and clearly a preview")


def group(page):
    """The study group preview: three sample friends, avatars, group chat, a chat and a call with one friend. Nothing leaves the page."""
    open_lesson(page, presenter=False)
    assert not page.get_by_test_id("together").count(), "the study group shows on the student link"
    for w, h in ((390, 844), (1366, 768)):
        page.set_viewport_size({"width": w, "height": h})
        asked = []
        page.on("request", lambda r: asked.append(r.url) if r.resource_type in ("fetch", "xhr") else None)
        open_lesson(page)
        page.get_by_role("button", name="Invite classmate").click()
        dialog = page.get_by_role("dialog")
        for name in ("Anu", "Rahul", "Fathima"):
            dialog.get_by_text(f"{name} joined", exact=True).wait_for()
        dialog.get_by_role("button", name="Study together").click()
        badge = page.get_by_test_id("together")
        assert badge.locator("span[aria-hidden] > span").count() == 3, "three avatars in the header"
        assert "Coming in pilot" not in page.locator("header").first.inner_text(), "the header still says Coming in pilot"

        button(page, "Play lesson|Resume from").click()
        phase(page, "playing")
        page.wait_for_function("document.querySelector('audio').currentTime > 1")
        badge.click()
        panel = page.get_by_test_id("group-panel")
        panel.wait_for()
        phase(page, "paused")
        for text in ("Coming in pilot", "Sample data", "Preview: messages stay on this laptop, nothing is sent."):
            assert panel.get_by_text(text, exact=True).is_visible(), text
        page.wait_for_function("document.getAnimations().every(a => a.playState !== 'running')")
        box = panel.bounding_box()
        assert box["height"] >= h - 1 and box["x"] + box["width"] <= w + 1, box

        panel.get_by_test_id("open-group").click()
        chat = panel.get_by_test_id("chat")
        before = chat.locator("li[data-from]").count()
        assert before == 4, before
        panel.get_by_label("Message the group").fill("See you at the end question")
        panel.get_by_role("button", name="Send").click()
        assert chat.locator("li[data-from=me]").last.inner_text().startswith("See you at the end question")
        expect(chat.locator("li[data-from]")).to_have_count(before + 2)  # a scripted reply follows
        assert "Seen by Anu, Rahul, Fathima" in chat.inner_text()

        panel.get_by_role("button", name="Back").click()
        panel.locator("[data-friend=rahul]").click()
        panel.get_by_role("button", name="Message").click()
        expect(panel.get_by_test_id("chat").locator("li[data-from=rahul]")).to_have_count(1)
        panel.get_by_label("Message", exact=True).fill("Sure, after the lesson")
        panel.get_by_role("button", name="Send").click()
        expect(panel.get_by_test_id("chat").locator("li[data-from=rahul]")).to_have_count(2)
        panel.get_by_role("button", name="Back").click()
        panel.get_by_role("button", name="Call").click()
        status = panel.get_by_test_id("call-status")
        assert status.inner_text() == "Calling Rahul…"
        expect(status).to_have_text(re.compile(r"Connected 0:0[0-9]"), timeout=5000)
        mute = panel.get_by_role("button", name="Mute")
        mute.click()
        assert panel.get_by_role("button", name="Muted").get_attribute("aria-pressed") == "true"
        panel.get_by_role("button", name="End call").click()
        panel.get_by_role("button", name="Message").wait_for()
        assert not page.evaluate("document.querySelectorAll('audio:not([paused])').length && [...document.querySelectorAll('audio')].some(a => !a.paused)"), "a sound played"
        yellow = panel.evaluate("""p => [...p.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e);
            return [s.color, s.backgroundColor, s.borderTopColor].includes('rgb(255, 176, 0)'); }).length""")
        assert yellow == 0, "yellow in the study group"
        page.keyboard.press("Escape")
        panel.wait_for(state="detached")
        sent = [u for u in asked if "_rsc=" not in u]  # Next.js preloading linked pages is not sending
        assert not sent, f"the study group sent something: {sent}"
        print(f"  {w}px: 3 friends join, avatars in the header, group chat and a chat with Rahul reply as scripted, call rings then connects, nothing sent")


# Not "/": the landing page shows the Raise Hand button in its demo; the landing part checks it.
OFF_LESSON = ["home", "home?view=roadmap", "menu", "login", "signup", "consent", "start/stage", "start/plan", "diagnostic", "diagnostic/result",
              "subjects", "practice", "progress", "report", "profile"]


def colour(page):
    """Off the lesson: subject colours readable, no Raise Hand yellow, calm motion that stops for reduced motion."""
    css = Path("app/globals.css").read_text()

    def hex_of(name):
        return re.search(rf"--{name}: (#[0-9A-Fa-f]{{6}});", css).group(1)

    def luminance(h):
        c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

    def ratio(a, b):
        hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
        return (hi + 0.05) / (lo + 0.05)

    for t in ("bio", "phy", "chem"):
        deep = hex_of(f"{t}-deep")
        for back in (hex_of(f"{t}-wash"), "#FFFFFF", hex_of("background")):
            assert ratio(deep, back) >= 4.5, f"{t}-deep on {back}: {ratio(deep, back):.2f}"
        print(f"  {t}: text {ratio(deep, hex_of(f'{t}-wash')):.1f}:1 on its wash, white on its button {ratio(deep, '#FFFFFF'):.1f}:1")

    yellow = """() => [...document.querySelectorAll('main *')].filter(e => {
        const s = getComputedStyle(e);
        return [s.color, s.backgroundColor, s.borderTopColor, s.fill, s.stroke].includes('rgb(255, 176, 0)');
    }).length"""
    running = "() => document.getAnimations().filter(a => a.playState === 'running').length"
    for width, height in ((390, 844), (1366, 768)):
        page.set_viewport_size({"width": width, "height": height})
        for path in OFF_LESSON:
            page.goto(f"{BASE}/{path}")
            page.wait_for_timeout(1300)
            assert page.evaluate(yellow) == 0, f"{path}: uses Raise Hand yellow"
            over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert over <= 1, f"{width} {path}: {over}px too wide"
    print("  no yellow and nothing too wide, phone and laptop")

    moved = []
    for path in OFF_LESSON:
        page.goto(f"{BASE}/{path}")
        page.wait_for_timeout(100)
        moved.append(page.evaluate(running))
    assert sum(moved) > 0, "Nothing animates on the way in"
    page.emulate_media(reduced_motion="reduce")
    for path in OFF_LESSON:
        page.goto(f"{BASE}/{path}")
        page.wait_for_timeout(100)
        n = page.evaluate(running)
        assert n == 0, f"{path}: {n} animations with reduced motion"
    print(f"  {sum(moved)} entrance animations, none with reduced motion")
    page.emulate_media(reduced_motion="no-preference")

    # The lesson: colour in the frame, the slide as it was, and yellow only where the hand is.
    board = hex_of("board")
    assert ratio(board, "#FFFFFF") >= 4.5, f"Smartboard text: {ratio(board, '#FFFFFF'):.2f}"
    yellow_on = """() => [...document.querySelectorAll('main *')].filter(e => {
        if (e.closest('[inert]') || !e.checkVisibility()) return false;
        const s = getComputedStyle(e);
        return [s.color, s.backgroundColor, s.borderTopColor, s.fill, s.stroke].includes('rgb(255, 176, 0)');
    }).map(e => e.closest('button')?.innerText.trim() || e.tagName)"""
    for width, height in ((390, 844), (1366, 768)):
        page.set_viewport_size({"width": width, "height": height})
        for query in ("", "?presenter=1"):
            page.goto(f"{URL}{query}")
            button(page, "Play lesson|Resume from").wait_for()
            found = set(page.evaluate(yellow_on))
            assert found == {"Raise Hand"}, f"{width}{query}: yellow on {found}"
            card = page.locator("section[aria-label^='Slide ']")
            looks = card.evaluate("c => [getComputedStyle(c).backgroundColor, getComputedStyle(c.querySelector('h2')).color]")
            assert looks == ["rgb(255, 255, 255)", "rgb(31, 26, 58)"], f"The slide changed: {looks}"
            sizes = page.locator("main button").evaluate_all(
                "all => all.filter(b => !b.closest('[inert]') && b.checkVisibility()).map(b => [b.innerText.trim(), b.offsetWidth * b.offsetHeight])")
            biggest = max(sizes, key=lambda x: x[1])[0]
            assert "Raise Hand" in biggest, f"{width}{query}: the biggest control is {biggest}"
        button(page, "Raise Hand").click()
        phase(page, "hand")
        found = set(page.evaluate(yellow_on))
        assert found <= {"Hold to speak"} and found, f"{width} hand up: yellow on {found}"
    print("  lesson: yellow only on Raise Hand and Hold to speak, it is the biggest control, the slide is unchanged")


def together(page):
    """Scripted Study together: presenter only, Anu answers wrong, the presenter's answer is checked."""
    SHOTS.mkdir(parents=True, exist_ok=True)
    # Stand in for the live answer check: "golgi" means the right option, anything else the first.
    def fake_match(route):
        said = json.loads(route.request.post_data)["said"].lower()
        route.fulfill(json={"option": 0 if "golgi" in said else 1})
    page.route("**/api/match", fake_match)

    open_lesson(page, presenter=False)
    assert not page.get_by_role("button", name="Invite classmate").count()

    def to_question(page):
        open_lesson(page)
        page.get_by_role("button", name="Invite classmate").click()
        dialog = page.get_by_role("dialog")
        assert dialog.get_by_role("button", name="Study together").is_disabled(), "Anu has not joined yet"
        dialog.get_by_text("Anu joined", exact=True).wait_for()
        dialog.get_by_role("button", name="Study together").click()
        dialog.wait_for(state="detached")
        badge = page.get_by_test_id("together")
        assert badge.is_visible() and not page.get_by_role("button", name="Invite classmate").count()
        page.get_by_role("button", name=re.compile(f"Go to slide {len(LESSON['slides'])}")).click()
        button(page, "Question").click()
        phase(page, "check")
        mine = page.locator("[data-question]").get_attribute("data-question")
        card = page.get_by_test_id("anu-card")
        assert card.is_visible()
        card.get_by_text("Anu chose:").wait_for()
        anu = next(q for q in BANK if q["id"] != mine and q["question"] in card.inner_text())
        wrong = anu["options"][1 if anu["answer"] == 0 else 0]
        assert wrong in card.inner_text(), "Anu's scripted pick is missing"
        assert anu["id"] == "topic-3", f"Anu's question changed: {anu['id']}"
        right = next(q for q in BANK if q["id"] == mine)["answer"]
        page.locator("[data-question] li button").nth(right).click()
        button(page, "Finish").click()
        phase(page, "discuss")
        return page.get_by_test_id("discuss")

    for name in ("laptop", "projector", "phone", "small"):
        width, height = SCREENS[name]
        page.set_viewport_size({"width": width, "height": height})
        panel = to_question(page)
        for text in ("Discuss with Anu", "Coming in pilot", "Sample data"):
            assert panel.get_by_text(text, exact=True).first.is_visible(), f"{name}: {text!r} is missing"
        assert "2:00" in panel.get_by_test_id("timer").inner_text() or "1:59" in panel.get_by_test_id("timer").inner_text()
        assert not page.get_by_role("button", name="Skip, Anu continues alone").count(), "Skip before the 2 minutes"
        box = page.get_by_role("textbox", name="Type the answer for Anu")
        box.fill("Lysosome aanu")
        box.press("Enter")
        panel.get_by_text("Not quite. Try again.").wait_for()
        page.screenshot(path=SHOTS / f"together-{name}-discuss.png")
        over = page.evaluate("[document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]")
        assert max(over) <= 1, f"{name}: Discuss does not fit {over}"
        box.fill("Golgi apparatus aanu")
        box.press("Enter")
        panel.get_by_text("Anu got it: Golgi apparatus").wait_for()
        page.get_by_role("button", name="Carry on together").click()
        phase(page, "done")
        page.get_by_text("You and Anu finished", exact=False).wait_for()
        print(f"  {name}: Anu joins, answers wrong, a wrong explanation is refused, the right one carries both on")

    # Two minutes later, the presenter may move on alone.
    page.set_viewport_size({"width": 1366, "height": 768})
    page.clock.install()
    panel = to_question(page)
    page.clock.fast_forward("02:01")
    page.get_by_text("Time is up").wait_for()
    page.screenshot(path=SHOTS / "together-time-up.png")
    page.get_by_role("button", name="Skip, Anu continues alone").click()
    phase(page, "done")
    assert "You finished" in page.locator("main").inner_text()
    print("  after 2 minutes: Skip, Anu continues alone")


def landing(page):
    """The story page: every section, honest labels, no promises, saved audio only, fits every size."""
    SHOTS.mkdir(parents=True, exist_ok=True)
    asked = []
    page.on("request", lambda r: asked.append(r.url))
    page.set_viewport_size({"width": 1366, "height": 768})
    page.goto(f"{BASE}/")
    sections = page.locator("main > section")
    assert sections.count() == 11, sections.count()
    for name in ["An AI teacher that speaks your language", "Diagrams that light up as it talks", "Learn it, don", "Raise Hand, any time", "Numericals, checked by a calculator",
                 "Study together", "Your day, planned", "Mistakes come back", "For parents", "Checked by real teachers", "Join the free beta"]:
        assert page.get_by_role("heading", name=re.compile(re.escape(name))).count(), name
    print("  11 sections, in order")

    # Honest: labels where they belong, and none of the things CLAUDE.md rules out.
    text = page.locator("main").inner_text()
    for banned in ["\u20b9", "Kerala's first", "Kerala\u2019s first", "guarantee", "JEET", "NEET WITH AI", "Extramarks", "650"]:
        assert banned.lower() not in text.lower(), banned
    # The one place "marks" and "ranks" may appear is the line that refuses to promise them.
    assert "rank" not in text.lower().replace("marks or ranks", ""), "rank promise"
    for testid in ["together-demo", "mistakes-demo", "teachers"]:
        section = page.get_by_test_id(testid).locator("xpath=ancestor::section")
        assert "Coming in pilot" in section.inner_text(), testid
    for testid in ["plan-demo", "parent-demo"]:
        assert "Sample data" in page.get_by_test_id(testid).inner_text(), testid
    print("  pilot and sample labels shown; no prices, promises or other names")

    # Every section's demo, played as a visitor scrolls.
    for i in range(11):
        sections.nth(i).scroll_into_view_if_needed()
        page.wait_for_timeout(400)
    hero = page.get_by_test_id("hero-slide")
    hero.scroll_into_view_if_needed()
    page.wait_for_function("document.querySelector('[data-testid=marks]').dataset.drawn > 1", timeout=30_000)
    print("  hero: the pen draws in time with the narration")

    # Pena, the purple pen: our AI teacher's character. Named as AI, a pen with no face, decoration hidden.
    assert "Meet Pena, our AI teacher" in page.get_by_test_id("meet-pena").inner_text()
    pens = page.locator("[data-pena]")
    assert pens.count() >= 3 and all(a == "true" for a in pens.evaluate_all("all => all.map(p => p.getAttribute('aria-hidden'))"))
    assert hero.locator("[data-pena]").get_attribute("data-talking") == "true", "Pena is quiet while the hero plays"
    print("  Pena: introduced as our AI teacher, talks while the hero plays")

    # Diagrams: each tab shows its own drawing, and parts light up as the narration names them.
    diagrams = page.get_by_test_id("diagram-demo")
    diagrams.scroll_into_view_if_needed()
    for tab, i, first in [("Two cell types", 1, "bacterial-cell"), ("Endomembrane", 3, "animal-cell"), ("Ribosome", 5, "ribosome"), ("Plant vs animal", 6, "animal-cell")]:
        diagrams.get_by_role("button", name=tab).click()
        # Wait for the slide's own title: two slides share a drawing, so the drawing alone can match too soon.
        expect(diagrams.get_by_test_id("diagram-title")).to_have_text(LESSON["slides"][i]["title"])
        assert diagrams.get_by_test_id("diagram").get_attribute("data-diagram") == first, tab
        page.wait_for_function("document.querySelector('[data-testid=diagram-demo] [data-testid=diagram]').dataset.litParts !== ''", timeout=20_000)
    print("  diagrams: 4 tabs, each part lit as the narration reaches it")

    # Raise Hand: pause, saved voice with the chime, board, resume from the same second.
    demo = page.get_by_test_id("hand-demo")
    demo.scroll_into_view_if_needed()
    page.wait_for_timeout(1500)
    demo.get_by_role("button", name="Raise Hand").click()
    held = demo.get_by_test_id("clock").inner_text()
    assert f"Paused at {held}" in demo.get_by_test_id("hand-status").inner_text()
    page.wait_for_timeout(1500)
    assert demo.get_by_test_id("clock").inner_text() == held, "the clock kept running"
    assert "Saved answer" in demo.inner_text() and demo.get_by_label("Smartboard").is_visible()
    page.wait_for_function("window.__voices.some(v => v.src.includes('/audio/saved/'))")
    demo.get_by_role("button", name="Resume").click()
    assert f"Carried on from {held}" in demo.get_by_test_id("hand-status").inner_text()
    print(f"  Raise Hand: paused at {held}, saved answer spoken, carried on from {held}")

    # The beta form sends nothing.
    before = len(asked)
    form = page.get_by_test_id("beta-form")
    form.scroll_into_view_if_needed()
    form.get_by_label("Your first name").fill("Test")
    form.get_by_role("button", name="Join the beta").click()
    form.get_by_text("nothing was sent").wait_for()
    page.wait_for_timeout(500)
    sent = [u for u in asked[before:] if "/_next/" not in u]
    assert not sent, sent
    audio = [u for u in asked if re.search(r"\.(mp3|wav)", u)]
    assert audio and all("/audio/" in u for u in audio), audio
    assert not [u for u in asked if "/api/" in u and "/api/usage" not in u], "landing called an API"
    print("  beta form sends nothing; sound only from saved files; no AI calls")

    # Yellow only on Raise Hand.
    yellow = page.evaluate("""[...document.querySelectorAll('main *')].filter(e => {
        const s = getComputedStyle(e);
        return e.checkVisibility() && [s.color, s.backgroundColor, s.borderTopColor].includes('rgb(255, 176, 0)');
    }).map(e => e.innerText.trim())""")
    assert all(y == "Raise Hand" for y in yellow), yellow

    # Fits: phone, laptop, projector with Large text.
    for w, h, big in [(390, 844, False), (1366, 768, False), (1440, 900, True)]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate(f"localStorage.setItem('text-size', '{'large' if big else 'normal'}')")
        page.reload()
        over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
        assert over <= 0, f"{w}px: {over}px too wide"
        page.screenshot(path=SHOTS / f"landing-{w}.png")
    page.evaluate("localStorage.removeItem('text-size')")
    print("  fits phone, laptop and projector (Large)")

    # Reduced motion: finished states, nothing playing by itself.
    page.emulate_media(reduced_motion="reduce")
    page.set_viewport_size({"width": 1366, "height": 768})
    page.reload()
    drawn = int(page.get_by_test_id("hero-slide").get_by_test_id("marks").get_attribute("data-drawn"))
    lit = page.get_by_test_id("diagram-demo").get_by_test_id("diagram").get_attribute("data-lit-parts")
    assert lit, "reduced motion: no diagram parts lit"
    assert drawn >= 3, f"reduced motion: only {drawn} marks shown"
    for testid, last in [("together-demo", "4"), ("mistakes-demo", "3")]:
        assert page.get_by_test_id(testid).get_attribute("data-step") == last, testid
    running = page.evaluate("document.getAnimations().filter(a => a.playState === 'running').length")
    assert running == 0, f"{running} animations running"
    assert page.evaluate("window.__voices.length") == 0, "a sound played by itself"
    strips = page.get_by_test_id("formula-strip")
    assert strips.count() == 2 and all(h == "true" for h in strips.evaluate_all("all => all.map(s => s.getAttribute('aria-hidden'))"))
    notes = page.locator("[data-note]")
    assert notes.count() >= 9 and all(n == "true" for n in notes.evaluate_all("all => all.map(n => n.getAttribute('aria-hidden'))"))
    ratio = page.evaluate("""(() => {
        const rgb = s => s.match(/[\\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        const lum = s => { const [r, g, b] = rgb(s); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const a = lum(getComputedStyle(document.querySelector('[data-note]')).color);
        const b = lum(getComputedStyle(document.body).backgroundColor);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    })()""")
    assert ratio >= 4.5, f"handwritten notes: contrast {ratio:.1f}"
    print("  reduced motion: finished states, nothing moves or plays by itself")
    print(f"  notebook: notes and formulas hidden from screen readers, notes {ratio:.1f}:1 against the paper")
    assert page.get_by_test_id("steps").count() == 8, "a step row is missing"
    week = json.loads((ROOT / "content/sample.json").read_text())["week"]
    page.get_by_test_id("parent-demo").scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    assert page.get_by_test_id("parent-total").inner_text() == str(sum(m["minutes"] for m in week["minutes"])), "minutes total"
    page.emulate_media(reduced_motion="no-preference")
    page.evaluate("scrollTo(0, 0)")
    page.wait_for_timeout(300)
    pencil = page.get_by_test_id("scroll-pencil")
    assert pencil.get_attribute("aria-hidden") == "true"
    read = lambda: float(pencil.evaluate("e => getComputedStyle(e).getPropertyValue('--read') || '0'"))
    top = read()
    page.evaluate("scrollTo(0, document.documentElement.scrollHeight)")
    page.wait_for_timeout(300)
    assert top < 0.05 and read() > 0.95, f"pencil line {top} -> {read()}"
    page.get_by_test_id("parent-demo").scroll_into_view_if_needed()
    page.wait_for_timeout(1500)
    assert page.get_by_test_id("parent-total").inner_text() == str(sum(m["minutes"] for m in week["minutes"])), "count-up ends on the total"
    print("  step rows in 8 sections, pencil line follows the scroll, minutes count up to the right total")


def planner(page):
    """Front page to the first test and the planner: Log in and Join both lead there; the plan follows the choices."""
    SHOTS.mkdir(parents=True, exist_ok=True)
    asked = []
    page.on("request", lambda r: asked.append(r.url) if r.resource_type in ("fetch", "xhr") else None)
    page.set_viewport_size({"width": 1366, "height": 768})
    for button_name, via in [("Log in", "/login"), ("Join", "/signup")]:
        page.goto(f"{BASE}/")
        page.get_by_role("navigation", name="Account").get_by_role("link", name=button_name).click()
        page.wait_for_url(f"**{via}")
        if via == "/signup":
            page.locator("main a[href='/consent']").click()
            page.get_by_role("button", name="Send a code to the parent").click()
        page.locator("main a[href='/start/stage']").click()
        page.locator("main a[href='/start/plan']").click()
        page.locator("main a[href='/diagnostic']").click()
        page.wait_for_url("**/diagnostic")
        page.get_by_role("button", name="Submit test").first.click()
        page.get_by_test_id("confirm-submit").click()
        page.wait_for_url("**/diagnostic/result")
        print(f"  {button_name}: / -> {via} -> stage -> test plan -> first test -> result")
    assert page.locator("main a[href='/roadmap']").count(), "the result does not lead to the roadmap"

    plan = page.get_by_test_id("plan")
    asked.clear()  # page prefetches up to here are Next.js loading links, not the planner
    def pick(group, name):
        page.get_by_role("group", name=re.compile(group)).get_by_role("button", name=name, exact=True).click()
    seen = {plan.inner_text()}
    for group, name in [("aiming", "About 450"), ("hours", "1 hour"), ("until", "2 years"), ("aiming", "650 or more")]:
        pick(group, name)
        assert page.get_by_role("group", name=re.compile(group)).get_by_role("button", name=name, exact=True).get_attribute("aria-pressed") == "true"
        seen.add(plan.inner_text())
    assert len(seen) == 5, "a choice did not change the plan"
    pick("until", "6 months")
    page.get_by_test_id("tight").wait_for()
    pick("hours", "4 or more"); pick("until", "2 years"); pick("aiming", "About 450")
    assert not page.get_by_test_id("tight").count(), "plenty of time still says it is too much"
    minutes = [int(m) for m in re.findall(r"(\d+) min", plan.inner_text())]
    assert sum(minutes) == 240, minutes
    text = page.locator("main").inner_text().lower()
    assert "not a promise of marks" in text and "rank" not in text and "you will score" not in text
    print("  every choice changes the plan; too-tight warning only when it is; no promise of marks")

    sent = [u for u in asked if "_rsc=" not in u]
    assert not sent, f"the planner sent something: {sent}"
    assert page.evaluate("Object.keys(localStorage).filter(k => !['text-size'].includes(k))") == [], "something was saved"
    for w, h, big in [(390, 844, False), (1366, 768, False), (1440, 900, True)]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate(f"localStorage.setItem('text-size', '{'large' if big else 'normal'}')")
        page.reload()
        over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
        assert over <= 0, f"{w}px: {over}px too wide"
        page.get_by_test_id("planner").screenshot(path=SHOTS / f"planner-{w}.png")
    page.evaluate("localStorage.removeItem('text-size')")
    print("  nothing sent or saved; fits phone, laptop and projector (Large)")



def test(page):
    """The chapter test: a run with known taps and times, then the report and answers worked out from them."""
    bank = json.loads((ROOT / "content/cell-questions.json").read_text())
    slides = [s["id"] for s in json.loads((ROOT / "content/cell-lesson.json").read_text())["slides"]]
    qs = sorted(bank["topic"] + bank["skip"], key=lambda q: slides.index(q["slide"]))
    n = len(qs)
    # What to tap on each question: right, wrong or nothing, and how long to stay.
    plan = ["right"] * 3 + ["wrong"] * 4 + [None] * 3
    dwell = [5, 20, 70, 20, 5, 30, 80, 10, 10, 10]
    asked = []
    page.on("request", lambda r: asked.append(r.url) if r.resource_type in ("fetch", "xhr") and "_rsc=" not in r.url else None)

    page.clock.install()
    page.goto(f"{BASE}/test")
    assert page.get_by_test_id("unreviewed").is_visible()
    start = page.get_by_test_id("start")
    assert f"{n} questions, {n} minutes" in start.inner_text(), start.inner_text()
    assert page.get_by_role("button", name=re.compile("No questions yet")).count() > 0
    page.clock.pause_at(page.evaluate("Date.now()") + 1000)
    start.click()
    for i, (what, q) in enumerate(zip(plan, qs)):
        assert page.locator("#question").inner_text() == q["question"], f"question {i + 1}"
        if what:
            pick = q["answer"] if what == "right" else (q["answer"] + 1) % len(q["options"])
            page.get_by_role("radio").nth(pick).click()
        if i == 2:
            page.get_by_role("button", name="Mark for review").click()
        page.clock.run_for(dwell[i] * 1000)
        if i < n - 1:
            page.get_by_role("button", name="Next").click()
    right, wrong = plan.count("right"), plan.count("wrong")
    page.get_by_role("button", name="Submit test").first.click()
    counts = page.get_by_test_id("confirm-counts").inner_text()
    assert counts.split() == ["Answered", str(right + wrong), "Not", "answered", str(n - right - wrong), "Marked", "1"], counts
    page.get_by_role("button", name="Back to the test").click()
    page.get_by_test_id("submit").click() if page.get_by_test_id("submit").is_visible() else page.get_by_role("button", name="Submit test").first.click()
    page.get_by_test_id("confirm-submit").click()
    page.wait_for_url("**/test/report")
    page.clock.resume()
    print(f"  took the Cell test: {n} questions, {right} right, {wrong} wrong, {n - right - wrong} left, one marked")

    # The report, from those taps.
    marks = 4 * right - wrong
    assert page.get_by_test_id("marks").inner_text() == (f"−{-marks}" if marks < 0 else str(marks))
    assert page.get_by_test_id("marks-lost").inner_text().endswith(str(wrong))
    assert page.get_by_test_id("accuracy").inner_text() == f"{round(100 * right / (right + wrong))}%"
    assert page.get_by_test_id("attempted").inner_text() == f"Attempted {right + wrong} of {n}"
    total = sum(dwell)
    assert page.get_by_test_id("time-total").inner_text() == f"{total // 60} min {total % 60:02d} s", page.get_by_test_id("time-total").inner_text()
    assert page.get_by_test_id("time-average").inner_text() == f"{round(total / n)} s"
    band = lambda s: "fast" if s < 15 else "ideal" if s <= 60 else "over"
    for key in ("fast", "ideal", "over"):
        cells = page.locator(f"[data-pace={key}] td").all_inner_texts()
        want = [sum(1 for w, s in zip(plan, dwell) if w == o and band(s) == key) for o in ("right", "wrong")]
        assert cells == [str(x) for x in want], (key, cells, want)
    for d in ("easy", "medium", "hard"):
        label = page.locator(f"[data-difficulty={d}] [role=img]").get_attribute("aria-label")
        got = [sum(1 for w, q in zip(plan, qs) if q["difficulty"] == d and w == o) for o in ("right", "wrong", None)]
        assert label == f"{d}: {got[0]} right, {got[1]} wrong, {got[2]} left blank", label
    topics = json.loads((ROOT / "content/test-topics.json").read_text())["topics"]
    for topic in topics:
        asked_here = sum(1 for q in qs if q["slide"] in topic["slides"])
        row = page.get_by_test_id("areas-topics").locator("li", has_text=topic["name"])
        verdict = row.locator("[data-verdict]").get_attribute("data-verdict")
        assert (verdict == "few") == (asked_here < 3), (topic["name"], verdict)
    nexts = page.get_by_test_id("next").get_by_role("link", name="Revise this slide")
    assert 1 <= nexts.count() <= 3
    print("  report: marks, marks lost, accuracy, attempted, time table, difficulty, topics and next steps match the taps")

    nexts.first.click()
    page.wait_for_url("**/test/revise?slide=*")
    assert page.get_by_test_id("revise-slide").is_visible()
    page.go_back()

    # Answers.
    page.goto(f"{BASE}/test/answers")
    for tab, count in (("all", n), ("correct", right), ("wrong", wrong), ("unattempted", n - right - wrong)):
        assert page.locator(f"[data-tab={tab}]").inner_text().split()[-1] == str(count), tab
    page.locator("[data-tab=wrong]").click()
    cards = page.get_by_test_id("answer-card")
    assert cards.count() == wrong and all(m == "−1 mark" for m in page.get_by_test_id("card-marks").all_inner_texts())
    cards.first.get_by_role("button", name="Explain this to me").click()
    assert page.get_by_label("Smartboard").is_visible() and page.get_by_test_id("explain-display").is_visible()
    page.wait_for_function("window.__sounds.some(s => s[0] === 'voice' && s[1] === 'playing')", timeout=8000)
    srcs = page.evaluate("window.__voices.map(v => new URL(v.src).pathname)")
    assert srcs[0] == "/audio/chime.wav" and all(s.startswith("/audio/") for s in srcs), srcs
    page.locator("[data-tab=correct]").click()
    played = page.evaluate("window.__voices.length")
    page.get_by_test_id("answer-card").first.get_by_role("button", name="Explain this to me").click()
    assert page.get_by_test_id("explain-text").is_visible() and page.get_by_label("Smartboard").is_visible()
    page.wait_for_timeout(500)
    assert page.evaluate("window.__voices.length") == played, "a voice played with no saved answer"
    print("  answers: tab counts, -1 per wrong answer; Explain plays the chime then a saved voice, or shows text when there is none")

    stored = page.evaluate("sessionStorage.getItem('test:last')")
    for path in ("test/report", "test/answers"):
        page.goto(f"{BASE}/{path}")
        assert page.evaluate("""[...document.querySelectorAll('*')].filter(e => {
            const s = getComputedStyle(e); return e.checkVisibility() && [s.color, s.backgroundColor, s.borderTopColor].includes('rgb(255, 176, 0)');
        }).length""") == 0, f"yellow on {path}"
        for w, h, large in ((390, 844, False), (1366, 768, False), (1366, 768, True)):
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate(f"localStorage.setItem('text-size', '{'large' if large else 'normal'}')")
            page.reload()
            page.wait_for_timeout(300)
            over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert over <= 0, f"{path} at {w}px{' Large' if large else ''}: {over}px too wide"
            page.screenshot(path=SHOTS / f"test-{path.replace('/', '-')}-{w}{'-large' if large else ''}.png", full_page=True)
    page.evaluate("localStorage.removeItem('text-size')")
    page.set_viewport_size({"width": 390, "height": 844})
    print("  no yellow; report and answers fit phone, laptop and projector (Large)")

    # The presenter's sample: worked out the same way, labelled, and saves nothing.
    page.goto(f"{BASE}/test?presenter=1")
    page.wait_for_url("**/test/report?presenter=1")
    assert page.get_by_text("Sample data").is_visible()
    sample = json.loads((ROOT / "content/sample-test.json").read_text())["responses"]
    by_id = {q["id"]: q for q in bank["topic"] + bank["skip"]}
    sr = sum(1 for r in sample if r["choice"] == by_id[r["id"]]["answer"])
    sw = sum(1 for r in sample if r["choice"] is not None and r["choice"] != by_id[r["id"]]["answer"])
    sm = 4 * sr - sw
    assert page.get_by_test_id("marks").inner_text() == (f"−{-sm}" if sm < 0 else str(sm))
    assert page.get_by_test_id("accuracy").inner_text() == f"{round(100 * sr / (sr + sw))}%"
    page.goto(f"{BASE}/test/answers?presenter=1")
    assert page.locator("[data-tab=wrong]").inner_text().split()[-1] == str(sw)
    assert page.evaluate("sessionStorage.getItem('test:last')") == stored, "the presenter sample changed the saved test"
    print(f"  presenter: Sample data, {sm} marks worked out from the sample taps, nothing saved")

    # Time runs out: the test hands itself in.
    page.evaluate("sessionStorage.clear()")
    page.clock.install()
    page.goto(f"{BASE}/test")
    page.get_by_test_id("start").click()
    page.get_by_role("radio").first.click()
    page.clock.fast_forward(f"{n:02d}:05")
    page.wait_for_url("**/test/report")
    assert page.get_by_test_id("attempted").inner_text() == f"Attempted 1 of {n}"
    assert not asked, f"sent: {asked}"
    print("  the timer submits the test at zero; nothing left the laptop")


def myroadmap(page):
    """The personal roadmap: Meera's from her first test, then a new stage and test change it."""
    page.goto(f"{BASE}/roadmap")
    page.get_by_test_id("roadmap-steps").wait_for()
    steps = lambda: page.locator("[data-step]").evaluate_all("a => a.map(e => e.dataset.step)")
    assert steps()[0] == LESSON["title"], steps()
    assert page.get_by_text("Sample data", exact=True).is_visible()
    assert page.get_by_role("link", name="Open the lesson").get_attribute("href") == "/lesson/cell"
    meera = steps()
    for stage, first_reason in (("class12", "Class 12"), ("repeater", "High weightage"), ("class11-mid", "At school now")):
        page.goto(f"{BASE}/start/stage")
        page.locator(f"[data-stage={stage}]").click()
        page.goto(f"{BASE}/roadmap")
        page.get_by_test_id("roadmap-steps").wait_for()
        assert page.get_by_text("Sample data", exact=True).count() == 0, "a picked stage is not sample data"
        assert steps() != meera, f"{stage}: same roadmap as Meera's"
        assert first_reason in page.locator("[data-step]").first.inner_text(), (stage, page.locator("[data-step]").first.inner_text())
    # Tags add their own step; the first test's misses go to the front.
    page.goto(f"{BASE}/start/stage")
    page.get_by_role("button", name="Switching from the Kerala State or ISC syllabus").click()
    page.goto(f"{BASE}/diagnostic")
    page.get_by_test_id("submit").first.wait_for(state="attached")
    if page.get_by_role("button", name="All questions").is_visible():
        page.get_by_role("button", name="All questions").click()
    page.get_by_test_id("submit").click()
    page.get_by_test_id("confirm-submit").click()
    page.wait_for_url("**/diagnostic/result")
    page.get_by_role("link", name="See my roadmap").click()
    page.wait_for_url("**/roadmap")
    page.get_by_test_id("roadmap-extra").wait_for()
    assert "From your first test" in page.locator("[data-step]").first.inner_text()
    assert "Syllabus check" in page.get_by_test_id("roadmap-extra").inner_text()
    print(f"  Meera starts with {meera[0]}; Class 12, repeater and mid-year each reorder it; tags and misses show")


def menu(page):
    """The Menu drawer opens over the whole screen on every screen that has it, and its links go somewhere."""
    nav = (ROOT / "lib/nav.ts").read_text()
    paths = sorted({h for h in re.findall(r'href: "(/[^"]*)"', nav) if h != "/"})
    for w, h in ((390, 844), (1366, 768)):
        page.set_viewport_size({"width": w, "height": h})
        for path in paths:
            page.goto(f"{BASE}{path}")
            drawer = page.get_by_role("dialog", name="Menu")
            # A click before the page has started up does nothing, as for a real visitor: try again.
            for _ in range(5):
                page.get_by_role("button", name="Menu", exact=True).click()
                try:
                    drawer.wait_for(timeout=1500)
                    break
                except Exception:
                    pass
            drawer.wait_for()
            page.wait_for_function("document.getAnimations().every(a => a.playState !== 'running')")
            box = drawer.bounding_box()
            assert box["height"] >= h - 1 and box["x"] >= 0 and box["x"] + box["width"] <= w + 1, (w, path, box)
            hit = page.evaluate("() => { const r = document.getElementById('app-menu').getBoundingClientRect(); return document.getElementById('app-menu').contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }")
            assert hit, (w, path, "the drawer is covered")
            page.keyboard.press("Escape")
            expect(drawer).to_have_count(0)
    # In the lesson, opening the menu pauses the narration at that second, like any pause.
    page.set_viewport_size({"width": 390, "height": 844})
    open_lesson(page)
    button(page, "Play lesson").click()
    phase(page, "playing")
    page.wait_for_timeout(1500)
    page.get_by_role("button", name="Menu", exact=True).click()
    phase(page, "paused")
    held = now(page)
    page.wait_for_timeout(1000)
    assert now(page) == held, "the lesson kept playing behind the menu"
    page.keyboard.press("Escape")
    button(page, "Resume from").wait_for()
    assert now(page) == held, "closing the menu moved the lesson"
    print(f"  lesson: the menu pauses the narration at {held:.1f} s, and it stays there")
    page.goto(f"{BASE}/home")
    page.get_by_role("button", name="Menu", exact=True).click()
    page.get_by_role("dialog", name="Menu").get_by_role("link", name="Plans").click()
    page.wait_for_url("**/plans")
    expect(page.get_by_role("dialog", name="Menu")).to_have_count(0)
    print(f"  Menu covers the screen on {len(paths)} screens at phone and laptop, Escape closes it, a link goes and closes it")


def first_expected(stage, own):
    """The 60-question first test, worked out here apart from the app: the 55 filled in, then `own` (R, W or S for each of the last 5)."""
    blocks = json.loads((ROOT / "content/first-test-sample.json").read_text())["stages"][stage]
    letters = "".join(b["answers"] for b in blocks) + "".join(own)
    assert len(letters) == 60, len(letters)
    r, w, sk = letters.count("R"), letters.count("W"), letters.count("S")
    return {"right": r, "wrong": w, "skipped": sk, "marks": 4 * r - w, "chapters": [b["chapter"] for b in blocks]}


def meera_first_outcomes():
    """Meera's own 5 first-test answers, as R, W or S."""
    cell = json.loads((ROOT / "content/cell-questions.json").read_text())
    bank = {q["id"]: q for q in cell["topic"] + cell["skip"]}
    return ["S" if r["choice"] is None else "R" if r["choice"] == bank[r["id"]]["answer"] else "W" for r in SAMPLE["firstTest"]["responses"]]


def firsttest(page):
    """The 60-question first test: 55 filled in, 5 to answer, a result by chapter, and a page for every chapter."""
    page.set_viewport_size({"width": 1366, "height": 768})
    page.goto(f"{BASE}/start/plan")
    assert "60 questions" in page.locator("main").inner_text() and "60 minutes" in page.locator("main").inner_text()
    assert "questions 1 to 55 are filled in as sample answers" in page.get_by_test_id("plan-demo-note").inner_text()

    page.goto(f"{BASE}/diagnostic")
    page.get_by_text("Question 56").wait_for()
    assert "Question 56 of 60" in page.locator("main").inner_text()
    cells = page.get_by_test_id("palette-cells").locator("button")
    assert cells.count() == 60 and page.locator("[data-filled]").count() == 55
    m, sec = map(int, page.get_by_test_id("timer").inner_text().split(":"))
    assert 5 * 60 <= m * 60 + sec <= 6 * 60, page.get_by_test_id("timer").inner_text()
    page.locator("[data-filled]").nth(11).click()
    assert page.get_by_test_id("filled-note").inner_text().startswith("Question 12: sample answer, filled in for the demo")
    assert page.get_by_role("button", name="Previous").is_disabled(), "Previous goes back into the sample answers"
    # Answer the 5: the first option each time; the score is worked out here from the bank.
    stage_bank = json.loads((ROOT / "content/stage-questions.json").read_text())
    cell = json.loads((ROOT / "content/cell-questions.json").read_text())
    by_id = {f"cell:{q['id']}": q for q in cell["topic"] + cell["skip"]}
    own = []
    for i, ref in enumerate(next(st for st in stage_bank["stages"] if st["id"] == "class11-early")["questions"]):
        q = by_id[ref]
        page.get_by_role("radio").first.click()
        own.append("R" if q["answer"] == 0 else "W")
        if i < 4:
            page.get_by_role("button", name="Next").click()
    page.get_by_test_id("submit").click()
    assert page.get_by_test_id("confirm-counts").inner_text().split()[:1] != ["0"]
    page.get_by_test_id("confirm-submit").click()
    page.wait_for_url("**/diagnostic/result")
    want = first_expected("class11-early", own)
    summary = page.get_by_test_id("first-summary").inner_text()
    assert summary.startswith(f"You scored {want['marks']} of 240: {want['right']} right, {want['wrong']} wrong, {want['skipped']} left blank"), (summary, want)
    grid = page.get_by_test_id("first-grid").locator("li")
    assert grid.count() == 60
    got = "".join({"correct": "R", "wrong": "W", "unattempted": "S"}[o] for o in grid.evaluate_all("a => a.map(e => e.dataset.outcome)"))
    blocks = json.loads((ROOT / "content/first-test-sample.json").read_text())["stages"]["class11-early"]
    assert got == "".join(b["answers"] for b in blocks) + "".join(own), got
    print(f"  test: opens at 56 of 60 with 6 minutes left, 55 locked sample answers; result {want['marks']} of 240 matches, grid of 60")

    shown = page.get_by_test_id("first-weak").locator("[data-area]").count()
    assert 1 <= shown <= 5, shown
    links = [a.get_attribute("href") for a in page.get_by_test_id("first-weak").get_by_role("link", name="Go to chapter").all()]
    assert len(links) == shown and all(h.startswith("/chapter/") for h in links), links
    for href in links:
        page.goto(f"{BASE}{href}")
        page.get_by_test_id("chapter-first").wait_for()
        assert page.get_by_role("heading", level=1).inner_text(), href
        assert "right" in page.get_by_test_id("chapter-score").inner_text(), href
    page.goto(f"{BASE}/chapter/cell-the-unit-of-life")
    assert page.get_by_role("link", name="Open the lesson").get_attribute("href") == "/lesson/cell"
    page.goto(f"{BASE}/chapter/laws-of-motion")
    assert "Coming in pilot" in page.locator("main").inner_text() and page.get_by_role("link", name="Open the lesson").count() == 0
    syllabus = json.loads((ROOT / "content/syllabus.json").read_text())["chapters"]
    slug = lambda t: re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", t.lower()))
    for c in syllabus:
        r = page.goto(f"{BASE}/chapter/{slug(c['title'])}")
        assert r.status == 200, c["title"]
    print(f"  {shown} areas to improve, each opens its chapter; all {len(syllabus)} chapter pages load; Cell is live, the rest coming in pilot")


def sample_last():
    """Meera's last chapter test, worked out here from her taps, apart from the app's own scoring."""
    cell = json.loads((ROOT / "content/cell-questions.json").read_text())
    bank = {q["id"]: q for q in cell["topic"] + cell["skip"]}
    taps = json.loads((ROOT / "content/sample-test.json").read_text())["responses"]
    right = sum(1 for r in taps if r["choice"] is not None and r["choice"] == bank[r["id"]]["answer"])
    wrong = sum(1 for r in taps if r["choice"] is not None and r["choice"] != bank[r["id"]]["answer"])
    return {"right": right, "wrong": wrong, "total": len(taps), "marks": 4 * right - wrong, "accuracy": round(100 * right / (right + wrong))}


def homeprogress(page):
    """Home's progress tiles: Meera's week and last test agree with the files; the lesson is read from this laptop."""
    last = sample_last()
    right, wrong, taps = last["right"], last["wrong"], [None] * last["total"]
    minutes = [d["minutes"] for d in SAMPLE["week"]["minutes"]]
    page.goto(f"{BASE}/home")
    week = page.get_by_test_id("home-week").inner_text()
    assert f"{sum(minutes)} min" in week and f"On {sum(1 for m in minutes if m)} of 7 days" in week, week
    test = page.get_by_test_id("home-test").inner_text()
    assert f"{4 * right - wrong} of {4 * len(taps)}" in test and f"{round(100 * right / (right + wrong))}%" in test, test
    assert f"0 of {len(LESSON['slides'])}" in page.get_by_test_id("home-lesson").inner_text()
    page.evaluate("localStorage.setItem('progress:cell', JSON.stringify({heard: [0, 1, 2], check: {}}))")
    page.reload()
    page.wait_for_function("() => document.querySelector('[data-testid=home-lesson]').innerText.includes('3 of')")
    for tid, href in (("home-week", "/report"), ("home-test", "/test/report"), ("home-lesson", "/progress")):
        assert page.get_by_test_id(tid).get_attribute("href") == href
    print(f"  week {sum(minutes)} min, last test {4 * right - wrong} of {4 * len(taps)}, lesson parts from this laptop")

    # The same test on Practice, and on the report before any test in this tab (labelled), and after one.
    page.goto(f"{BASE}/practice")
    assert f"Cell: {last['marks']} of {4 * last['total']} marks, {right} of {last['total']} right, accuracy {last['accuracy']}%" in page.get_by_test_id("practice-last").inner_text()
    for path in ("test/report", "test/answers"):
        page.goto(f"{BASE}/{path}")
        banner = page.get_by_test_id("sample-banner")
        assert "Sample data" in banner.inner_text() and "Take a test yourself" in banner.inner_text(), path
    page.goto(f"{BASE}/test/report")
    assert page.get_by_test_id("marks").inner_text() == str(last["marks"]) and page.get_by_test_id("accuracy").inner_text() == f"{last['accuracy']}%"
    page.evaluate("sessionStorage.setItem('test:last', JSON.stringify({ids: ['skip-1'], responses: [{choice: null, seconds: 3, marked: false}]}))")
    page.reload()
    page.get_by_test_id("marks").wait_for()
    assert page.get_by_test_id("sample-banner").count() == 0 and page.get_by_test_id("marks").inner_text() == "0", "a test taken here is not shown"
    print("  Practice, the test report and the answers show the same sample test, labelled, until one is taken")


def mistakes(page):
    """Mistakes to revise: Meera's misses (labelled) until a test here; Try again checks the tap; Revise opens the slide."""
    last = sample_last()
    cell = json.loads((ROOT / "content/cell-questions.json").read_text())
    bank = {q["id"]: q for q in cell["topic"] + cell["skip"]}
    page.goto(f"{BASE}/mistakes")
    summary = page.get_by_test_id("mistakes-summary")
    blank = last["total"] - last["right"] - last["wrong"]
    assert summary.inner_text() == f"{last['wrong'] + blank} from {SAMPLE['student']['name']}’s last test: {last['wrong']} wrong, {blank} left blank.", summary.inner_text()
    assert "Sample data" in page.get_by_test_id("sample-banner").inner_text()
    cards = page.get_by_test_id("mistake")
    assert cards.count() == last["wrong"] + blank
    # A wrong second try, then once more and right.
    card = cards.first
    q = next(q for q in bank.values() if q["question"] == card.locator("h2").inner_text())
    card.get_by_role("button", name="Try again").click()
    card.get_by_role("radio").nth((q["answer"] + 1) % len(q["options"])).click()
    assert card.get_by_test_id("try-result").inner_text().startswith("Not yet.")
    card.get_by_role("button", name="Try once more").click()
    card.get_by_role("radio").nth(q["answer"]).click()
    assert card.get_by_test_id("try-result").inner_text().startswith("Right this time.")
    assert summary.inner_text().endswith("1 right on a second try.")
    card.get_by_role("link", name="Revise this slide").click()
    page.wait_for_url("**/test/revise?slide=*&from=mistakes")
    page.get_by_test_id("revise-slide").wait_for()
    assert page.locator("header a[href='/mistakes']").count(), "Revise does not lead back to the mistakes"
    # A test taken in this tab replaces the sample: one question, left blank.
    page.evaluate("sessionStorage.setItem('test:last', JSON.stringify({ids: ['skip-1'], responses: [{choice: null, seconds: 3, marked: false}]}))")
    page.goto(f"{BASE}/mistakes")
    page.get_by_test_id("mistake").first.wait_for()
    assert page.get_by_test_id("sample-banner").count() == 0 and page.get_by_test_id("mistake").count() == 1
    for w, h in ((390, 844), (1366, 768)):
        page.set_viewport_size({"width": w, "height": h})
        assert page.evaluate("document.documentElement.scrollWidth") <= w
    print(f"  {last['wrong'] + blank} of Meera's misses, labelled; a second try is checked; Revise opens the slide and comes back")


def mentor(page):
    """Mentor view: study signals only, each worked out from the same sample data as the other screens."""
    last = sample_last()
    minutes = SAMPLE["week"]["minutes"]
    missed = [d["day"] for d in minutes if d["minutes"] == 0]
    revise = sum(t["status"] == "revise" for s in SAMPLE["subjects"] for c in s["chapters"] for t in c.get("topics", []))
    page.goto(f"{BASE}/mentor")
    signals = page.get_by_test_id("mentor-signals").inner_text()
    for fact in (f"Missed {len(missed)} days this week", " and ".join(missed), f"Last test: {last['marks']} of {4 * last['total']}, accuracy {last['accuracy']}%",
                 f"{last['wrong']} marks lost to wrong answers", f"{revise} topics marked Revise"):
        assert fact in signals, f"{fact!r} not in {signals!r}"
    flags = page.locator("[data-flag=true]").count()
    assert page.get_by_test_id("mentor-summary").inner_text().startswith(f"{flags} of 4 study signals"), "the summary does not count the flags"
    text = page.locator("main").inner_text()
    assert not re.search("distress|anxious|stress|mood|feel|Tele-MANAS|14416", text, re.I), "the mentor view goes beyond study"
    assert page.get_by_text("Coming in pilot").is_visible() and page.get_by_text("Sample data", exact=True).is_visible()
    print(f"  {flags} of 4 signals flagged, all from the sample week and the last test; study only")


LIVE_SCREENS = ("/lesson", "/doubt")  # the real demo; their buttons have their own checks


def page_state(page):
    """Enough of the page to tell whether a tap did anything."""
    return page.evaluate("""() => [location.href, document.querySelector('main')?.innerHTML.length,
        document.querySelector('main')?.innerText, document.querySelectorAll('[role=dialog]').length,
        [...document.querySelectorAll('[aria-pressed],[aria-checked],[aria-selected],[aria-expanded]')].map(e =>
            (e.getAttribute('aria-pressed') || '') + (e.getAttribute('aria-checked') || '') + (e.getAttribute('aria-selected') || '') + (e.getAttribute('aria-expanded') || '')).join()]""")


def walk(page):
    """Every screen reachable from the menu and the walk: loads cleanly, fits, every link works, every button does something.
    Then the presenter walk end to end, and Reset."""
    nav = re.findall(r'href: "(/[^"]*)"', (ROOT / "lib/nav.ts").read_text())
    queue, seen, links_ok, dead = list(dict.fromkeys(nav)), set(), {}, []
    pressed = 0
    while queue:
        path = queue.pop(0)
        if path in seen:
            continue
        seen.add(path)
        for w, h in ((390, 844), (1366, 768)):
            page.set_viewport_size({"width": w, "height": h})
            page.goto(f"{BASE}{path}")
            page.wait_for_load_state("load")
            page.wait_for_timeout(500)
            over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert over <= 0, f"{path} at {w}px: {over}px sideways scrolling"
            assert page.locator("main").count() == 1, f"{path}: no main"
            assert len(page.locator("main").inner_text().strip()) > 40, f"{path} at {w}px looks empty"
            for href in page.locator("a[href]").evaluate_all("all => all.map(a => a.href)"):
                if not href.startswith(BASE):
                    raise AssertionError(f"{path}: a link leaves the app: {href}")
                href = href.split("#")[0]
                if href not in links_ok:
                    links_ok[href] = page.request.get(href).ok
                assert links_ok[href], f"{path}: broken link {href}"
                local = href.removeprefix(BASE) or "/"
                if local not in seen and local not in queue and not local.startswith("/api"):
                    queue.append(local)
        if path.startswith(LIVE_SCREENS):
            continue
        # Each button on its own, from a fresh page: something must change.
        page.set_viewport_size({"width": 1366, "height": 768})
        page.goto(f"{BASE}{path}")
        page.wait_for_load_state("load")
        count = page.locator("main button:visible").count()
        for i in range(min(count, 30)):
            page.goto(f"{BASE}{path}")
            page.wait_for_load_state("load")
            page.wait_for_timeout(200)
            buttons = page.locator("main button:visible")
            if i >= buttons.count():
                break
            b = buttons.nth(i)
            # The option already chosen (a tab, a radio, the current question) rightly changes nothing.
            if b.is_disabled() or b.evaluate("e => ['aria-selected', 'aria-checked', 'aria-pressed'].some(a => e.getAttribute(a) === 'true') || e.hasAttribute('aria-current')"):
                continue
            name = (b.get_attribute("aria-label") or b.inner_text()).strip()[:40]
            before = page_state(page)
            b.click()
            page.wait_for_timeout(400)
            if page_state(page) == before:
                dead.append(f"{path}: {name!r}")
            pressed += 1
    assert not dead, f"buttons that do nothing: {dead}"
    print(f"  {len(seen)} screens at phone and laptop: load cleanly, fit, {len(links_ok)} distinct links all work, {pressed} buttons all do something")

    # The presenter walk, from the first screen to the last, then Reset.
    steps = re.findall(r'\{ href: "(/[^"]*)", caption: "([^"]*)" \}', (ROOT / "lib/nav.ts").read_text())
    page.set_viewport_size({"width": 1366, "height": 768})
    page.goto(f"{BASE}/?presenter=1")
    page.get_by_test_id("walk").wait_for()
    for i, (href, caption) in enumerate(steps):
        here = page.evaluate("location.pathname")
        # /test on the presenter link opens the finished sample straight away.
        assert here == href or (href == "/test" and here == "/test/report"), f"step {i + 1}: at {here}, not {href}"
        if not here.startswith("/lesson") and here == href:
            assert page.get_by_test_id("walk-caption").inner_text() == f"{i + 1}/{len(steps)}: {caption}", page.get_by_test_id("walk-caption").inner_text()
        if i == len(steps) - 1:
            assert page.get_by_text("The end").is_visible()
            break
        if href == "/test":  # already on the report: its own step is next
            continue
        before = page.url
        page.get_by_test_id("walk-next").click()
        page.wait_for_function("b => location.href !== b", arg=before)
        page.wait_for_load_state("load")
    page.evaluate("sessionStorage.setItem('test:last', '{}'); sessionStorage.setItem('start:stage', '{}')")
    page.get_by_role("button", name="Reset the walk").click()
    page.wait_for_function("() => location.pathname === '/'")
    kept = page.evaluate("['test:last', 'start:stage', 'start:test'].filter(k => sessionStorage.getItem(k) !== null)")
    assert not kept, f"Reset kept {kept}"
    assert page.get_by_test_id("walk-caption").inner_text().startswith("1/"), "Reset did not go back to the start"
    print(f"  presenter walk: {len(steps)} steps in order with their captions, The end, then Reset clears the tab and starts over")


def numbers(page):
    """Meera's figures read off every screen that shows them, compared with each other."""
    num = lambda pattern, text: re.search(pattern, text).groups()
    page.set_viewport_size({"width": 1366, "height": 768})
    page.goto(f"{BASE}/home")
    home_week = page.get_by_test_id("home-week").inner_text()
    home_test = page.get_by_test_id("home-test").inner_text()
    minutes, = num(r"(\d+) min", home_week)
    days, = num(r"On (\d) of 7", home_week)
    marks, out_of = num(r"(-?\d+) of (\d+)", home_test)
    acc, = num(r"Accuracy (\d+)%", home_test)
    tomorrow, = num(r"Tomorrow: (.+)", page.locator("main").inner_text())

    page.goto(f"{BASE}/test/report")
    assert page.get_by_test_id("marks").inner_text() == marks and page.get_by_test_id("accuracy").inner_text() == f"{acc}%", "test report"
    right, attempted = num(r"(\d+) right out of (\d+) attempted", page.locator("main").inner_text())
    total, = num(r"Attempted \d+ of (\d+)", page.locator("main").inner_text())

    page.goto(f"{BASE}/practice")
    assert f"Cell: {marks} of {out_of} marks, {right} of {total} right, accuracy {acc}%" in page.get_by_test_id("practice-last").inner_text(), "practice"

    page.goto(f"{BASE}/report")
    report = " ".join(page.locator("main").inner_text().split())
    hours = int(minutes) // 60
    for fact in (f"studied on {days} days", f"{hours} hours {int(minutes) - 60 * hours} minutes", f"Cell: {marks} of {out_of} marks, accuracy {acc}%",
                 f"{int(total) - int(right)} test questions", f"Next {tomorrow}"):
        assert fact in report, f"parent report: {fact!r} not in {report!r}"

    page.goto(f"{BASE}/mistakes")
    assert page.get_by_test_id("mistake").count() == int(total) - int(right), "mistakes"
    wrong = int(attempted) - int(right)
    assert f"{wrong} wrong, {int(total) - int(attempted)} left blank" in page.get_by_test_id("mistakes-summary").inner_text()

    page.goto(f"{BASE}/mentor")
    signals = page.get_by_test_id("mentor-signals").inner_text()
    for fact in (f"Missed {7 - int(days)} days", f"Last test: {marks} of {out_of}, accuracy {acc}%", f"{wrong} marks lost"):
        assert fact in signals, f"mentor: {fact!r}"

    page.goto(f"{BASE}/test/answers")
    assert page.locator("[data-tab=wrong]").inner_text().split()[-1] == str(wrong)
    assert page.locator("[data-tab=correct]").inner_text().split()[-1] == right

    page.goto(f"{BASE}/home?view=roadmap")
    page.get_by_test_id("roadmap-summary").wait_for()
    page.goto(f"{BASE}/roadmap")
    assert page.locator("[data-step]").first.get_attribute("data-step") == LESSON["title"], "Meera's roadmap does not start with today's lesson"
    page.goto(f"{BASE}/diagnostic/result")
    first = first_expected(SAMPLE["firstTest"]["stage"], meera_first_outcomes())
    assert page.get_by_test_id("first-summary").inner_text().startswith(f"Meera scored {first['marks']} of 240"), "first test result"
    assert page.get_by_role("heading", level=1).inner_text() == f"Start with {LESSON['title']}.", "first test and roadmap disagree"
    blocks = json.loads((ROOT / "content/first-test-sample.json").read_text())["stages"][SAMPLE["firstTest"]["stage"]]
    cell_letters = "".join(b["answers"] for b in blocks if b["chapter"] == LESSON["title"]) + "".join(meera_first_outcomes())
    page.goto(f"{BASE}/chapter/cell-the-unit-of-life")
    assert page.get_by_test_id("chapter-score").inner_text().startswith(f"{cell_letters.count('R')} of {len(cell_letters)} right"), "chapter page"
    print(f"  Home, test report, answers, Practice, Mistakes, parent report and mentor agree: {marks} of {out_of}, "
          f"{right} right, {wrong} wrong, accuracy {acc}%, {minutes} min on {days} days, next {tomorrow}; first test {first['marks']} of 240, Cell first")


PARTS = {f.__name__: f for f in (group, menu, firsttest, walk, numbers, mentor, mistakes, homeprogress, myroadmap, resume, refresh, timeline, marks, lock, check, visuals, doubt, voice, mic, home, api, live, livemic, livephysics, livephysicsmic, offline, boards, slow, mock, screens, roadmap, script, livedemo, writing, skip, progress, say, liveknow, liveanswer, large, usage, diagrams, invite, colour, together, landing, planner, test)}

if __name__ == "__main__":
    part = sys.argv[1]
    with sync_playwright() as p:
        # The full browser: the lighter headless one has no microphone support.
        full = {"channel": "chromium"} if part in ("mic", "say", "livemic", "livephysicsmic", "liveknow", "liveanswer", "offline") else {}
        flags = ["--use-fake-device-for-media-stream"]
        recording = {"livemic": SPOKEN, "livephysicsmic": SPOKEN_PHYSICS, "liveknow": SPOKEN_KNOW, "liveanswer": SPOKEN_ANSWER}.get(part)
        if recording:
            flags.append(f"--use-file-for-fake-audio-capture={recording}")
        browser = p.chromium.launch(args=flags, **full)
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.set_default_timeout(10_000)
        problems = []
        page.on("pageerror", lambda e: problems.append(f"page error at {page.url}: {e}"))
        # Some parts break the audio or the reply on purpose, which logs a network error.
        page.on("console", lambda m: problems.append(m.text)
                if m.type == "error" and "ERR_FAILED" not in m.text and "502" not in m.text else None)
        page.on("request", lambda r: problems.append(f"outside request: {r.url}")
                if not r.url.startswith((BASE, "data:", "blob:")) else None)
        page.add_init_script(SPY)
        if not part.startswith("live") and part not in ("offline", "boards", "script"):
            stand_in_voice(page, 1)
        print(part)
        try:
            PARTS[part](page)
        except Exception:
            SHOTS.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=SHOTS / f"failed-{part}.png")
            print(f"  page problems: {problems}")
            raise
        browser.close()
        assert not problems, problems
        print(f"PASS {part}")
