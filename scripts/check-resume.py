"""Browser checks for the lesson player.

Needs the production server:  npm run build && npm start
Run one part:   .venv/bin/python scripts/check-resume.py resume
Parts: resume, refresh, timeline, visuals. They are independent, so run them together.
`visuals` also takes screen names, for example: visuals phone laptop
"""
import json
import os
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:3000")
URL = f"{BASE}/lesson/cell"
SHOTS = Path(os.environ.get("SHOTS", "test-results"))
ROOT = Path(__file__).resolve().parent.parent
TIMINGS = json.loads((ROOT / "content/cell-timings.json").read_text())
LESSON = json.loads((ROOT / "content/cell-lesson.json").read_text())
LINES = TIMINGS["lines"]

SCREENS = {"phone": (390, 844), "small": (360, 640), "projector": (1920, 1080), "laptop": (1366, 768)}

# Records the audio position at each real playback event.
SPY = """window.__log = [];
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


def open_lesson(page):
    page.goto(URL)
    phase(page, "paused")


def check_restart(page, held, label):
    """Playback must restart at `held`, on the right slide and subtitle."""
    page.wait_for_function("window.__log.some(([type]) => type === 'playing')")
    restarted = page.evaluate("window.__log.find(([type]) => type === 'playing')[1]")
    assert abs(restarted - held) <= 0.05, f"{label}: held {held}, restarted {restarted}"
    page.wait_for_timeout(400)
    assert now(page) > held, f"{label}: audio is not moving"
    print(f"  {label}: held {held:.3f}s, restarted {restarted:.3f}s")


def resume(page):
    open_lesson(page)
    button(page, "Play lesson").click()
    phase(page, "playing")
    slide_change = next(l["start"] for l in LINES if l["slide"] == 3 and l["line"] == 0)
    for label, t in [("mid-slide", 21.3), ("before slide change", slide_change - 0.7), ("late", 140.2)]:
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
    open_lesson(page)
    button(page, "Play lesson").click()
    phase(page, "playing")
    for label, raise_hand in [("refresh, hand raised", True), ("refresh, still playing", False)]:
        play_from(page, 83.4)
        if raise_hand:
            button(page, "Raise Hand").click()
            phase(page, "hand")
            held = now(page)
        page.reload()
        phase(page, "paused")
        if not raise_hand:
            held = now(page)
            assert 83.4 <= held < 85.5, f"{label}: came back at {held}"
        assert shown(page) == expected(held), f"{label}: wrong slide or subtitle"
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
    seek(page, TIMINGS["duration"] - 0.6)
    phase(page, "finished")
    button(page, "Watch again").click()
    phase(page, "playing")
    assert now(page) < 1, "Watch again did not start from 0"
    print("  finish and watch again work")
    # A failed download gives a message, and Try again recovers.
    page.route("**/narration.wav", lambda r: r.abort())
    page.evaluate("document.querySelector('audio').load()")
    phase(page, "error")
    page.unroute("**/narration.wav")
    button(page, "Try again").click()
    phase(page, "paused")
    print("  audio error and Try again work")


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
            page.wait_for_timeout(120)
            over = page.evaluate("""() => {
              const box = document.querySelector('main section > div');
              const sub = document.querySelector('[data-testid=subtitle]');
              return [box.scrollHeight - box.clientHeight, sub.scrollWidth - sub.clientWidth,
                      document.documentElement.scrollHeight - innerHeight]; }""")
            assert max(over) <= 1, f"{name}, slide {i + 1}: content is cut off {over}"
            if i in (4, 5):
                page.screenshot(path=SHOTS / f"{name}-slide{i + 1}.png")
        button(page, "Raise Hand").click()
        page.wait_for_timeout(700)
        page.screenshot(path=SHOTS / f"{name}-hand.png")
        button(page, "Resume lesson").click()
        page.wait_for_timeout(100)
        print(f"  {name}: nothing cut off")


PARTS = {f.__name__: f for f in (resume, refresh, timeline, visuals)}

if __name__ == "__main__":
    part = sys.argv[1]
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 390, "height": 844})
        problems = []
        page.on("pageerror", lambda e: problems.append(f"page error: {e}"))
        # The timeline part breaks the audio on purpose, which logs a network error.
        page.on("console", lambda m: problems.append(m.text)
                if m.type == "error" and "ERR_FAILED" not in m.text else None)
        page.on("request", lambda r: problems.append(f"outside request: {r.url}")
                if not r.url.startswith((BASE, "data:", "blob:")) else None)
        page.add_init_script(SPY)
        print(part)
        PARTS[part](page)
        browser.close()
        assert not problems, problems
        print(f"PASS {part}")
