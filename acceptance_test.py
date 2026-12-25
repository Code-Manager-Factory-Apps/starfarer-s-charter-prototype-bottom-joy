#!/usr/bin/env python3
"""Playwright 390x844 acceptance test suite for Starfarer's Charter prototype."""

from __future__ import annotations

import functools
import http.server
import math
import socketserver
import sys
import threading
from pathlib import Path
from typing import Optional

from playwright.sync_api import Page, expect, sync_playwright


def find_site_root() -> Path:
    """Locate the directory containing index.html."""
    here = Path(__file__).resolve().parent
    candidates = [
        here,
        here / "site",
        here.parent / "site",
        Path.cwd(),
        Path.cwd() / "site",
    ]
    for candidate in candidates:
        if (candidate / "index.html").is_file():
            return candidate
    raise FileNotFoundError(
        f"Could not locate index.html from {here} or {Path.cwd()}"
    )


class DualRootHandler(http.server.SimpleHTTPRequestHandler):
    """Serve files from site_root, with fallback to site_root/site for split worktree lanes."""

    def translate_path(self, path: str) -> str:
        primary = super().translate_path(path)
        p = Path(primary)
        if p.exists():
            return primary
        rel = path.split("?", 1)[0].split("#", 1)[0].lstrip("/")
        fallback = Path(self.directory) / "site" / rel
        if fallback.exists():
            return str(fallback)
        return primary

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        return


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_server(root: Path) -> tuple[ReusableTCPServer, int]:
    handler = functools.partial(DualRootHandler, directory=str(root))
    server = ReusableTCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def assert_min_touch_target(page: Page, selector: str, min_px: int = 44) -> None:
    box = page.locator(selector).bounding_box()
    assert box is not None, f"Missing bounding box for {selector}"
    assert box["width"] >= min_px and box["height"] >= min_px, (
        f"{selector} too small: {box['width']}x{box['height']} (need >= {min_px}px)"
    )


def complete_planet_sequence(
    page: Page,
    planet_name: str,
    min_cards: int,
    preferred_choices: Optional[dict[int, int]] = None,
) -> list[str]:
    """Walk through all cards on the currently open planet overlay."""
    preferred_choices = preferred_choices or {}
    expect(page.locator("#overlayPlanet")).to_have_class(
        __import__("re").compile(r"\bopen\b")
    )
    actual_name = page.locator("#planetName").inner_text().strip()
    assert actual_name == planet_name, f"Expected {planet_name}, got {actual_name}"

    seen_texts: list[str] = []
    cards_completed = 0

    while True:
        # Stop if services view is already active (sequence finished)
        story_visible = page.locator("#planetStoryView").is_visible()
        if not story_visible:
            break

        title = page.locator("#cardTitle").inner_text().strip()
        prose = page.locator("#cardProse").inner_text().strip()
        seen_texts.append(f"{title}\n{prose}")

        choices = page.locator("#cardChoices button:not([disabled])")
        count = choices.count()
        assert count >= 1, f"No enabled choices on card {cards_completed + 1} ({title})"

        idx = preferred_choices.get(cards_completed, 0)
        if idx >= count:
            idx = 0
        choices.nth(idx).click()

        expect(page.locator("#cardResult")).to_be_visible()
        result_text = page.locator("#cardResultText").inner_text().strip()
        assert result_text, "Expected non-empty result text"
        seen_texts.append(result_text)

        deltas_count = page.locator("#cardResultDeltas .delta-pill, #cardResultDeltas > *").count()
        assert deltas_count >= 1, f"Expected exact deltas on card {title}"

        cards_completed += 1
        page.locator("#btnCardContinue").click()

    assert cards_completed >= min_cards, (
        f"{planet_name}: expected >= {min_cards} cards, completed {cards_completed}"
    )
    return seen_texts


def launch_chromium(playwright_instance):
    """Launch headless Chromium, falling back to cached ms-playwright binaries if needed."""
    try:
        return playwright_instance.chromium.launch(headless=True)
    except Exception:
        cache_dir = Path.home() / ".cache" / "ms-playwright"
        patterns = [
            "chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell",
            "chromium-*/chrome-linux64/chrome",
            "chromium-*/chrome-linux/chrome",
        ]
        for pattern in patterns:
            matches = sorted(cache_dir.glob(pattern), reverse=True)
            for candidate in matches:
                if candidate.is_file():
                    return playwright_instance.chromium.launch(
                        headless=True, executable_path=str(candidate)
                    )
        raise


def run_tests() -> None:
    site_root = find_site_root()
    server, port = start_server(site_root)
    url = f"http://127.0.0.1:{port}/index.html"

    console_errors: list[str] = []
    page_errors: list[str] = []

    try:
        with sync_playwright() as p:
            browser = launch_chromium(p)
            context = browser.new_context(
                viewport={"width": 390, "height": 844},
                has_touch=True,
                is_mobile=True,
            )
            page = context.new_page()
            page.on(
                "console",
                lambda msg: console_errors.append(msg.text)
                if msg.type == "error"
                else None,
            )
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            page.goto(url, wait_until="networkidle")
            page.wait_for_function("() => Boolean(window.STARFARER)")

            # 1. Dismiss intro briefing
            expect(page.locator("#overlayIntro")).to_be_visible()
            page.locator("#btnStartFlight").click()
            expect(page.locator("#overlayIntro")).not_to_be_visible()

            # 2. Check 390x844 layout: no horizontal overflow, bottom control zone, >=44px targets
            overflow = page.evaluate(
                "() => document.documentElement.scrollWidth > window.innerWidth"
            )
            assert not overflow, "Horizontal overflow detected at 390x844"

            for sel in ("#joystickPad", "#btnFire", "#btnLand", "#btnBoost", "#btnFleet", "#btnMenu"):
                expect(page.locator(sel)).to_be_visible()
                assert_min_touch_target(page, sel, 44)

            layout = page.evaluate(
                """() => {
                    const pad = document.getElementById('joystickPad').getBoundingClientRect();
                    const fire = document.getElementById('btnFire').getBoundingClientRect();
                    const land = document.getElementById('btnLand').getBoundingClientRect();
                    const hud = document.querySelector('.hud-top').getBoundingClientRect();
                    const ctrl = document.getElementById('controlZone').getBoundingClientRect();
                    return {
                        padLeft: pad.left, padRight: pad.right, padBottom: pad.bottom,
                        fireLeft: fire.left, fireRight: fire.right, fireBottom: fire.bottom,
                        landLeft: land.left, landRight: land.right,
                        hudBottom: hud.bottom, ctrlTop: ctrl.top,
                        landDisabled: document.getElementById('btnLand').disabled
                    };
                }"""
            )
            assert layout["padLeft"] < 195 and layout["padBottom"] <= 844, f"Joystick not bottom-left: {layout}"
            assert layout["fireLeft"] >= 195 and layout["fireRight"] <= 390, f"FIRE not bottom-right: {layout}"
            assert layout["landLeft"] >= 195 and layout["landRight"] <= 390, f"LAND not bottom-right: {layout}"
            assert layout["ctrlTop"] >= layout["hudBottom"], f"Control zone overlaps HUD: {layout}"
            assert layout["landDisabled"] is True, "LAND should be disabled away from planets"

            # 3. Joystick drag turns & thrusts ship; release stops thrust; canvas drag does not steer
            pad_box = page.locator("#joystickPad").bounding_box()
            assert pad_box is not None
            cx = pad_box["x"] + pad_box["width"] / 2
            cy = pad_box["y"] + pad_box["height"] / 2

            before = page.evaluate(
                "() => { const s = window.STARFARER.getState(); return { x: s.x, y: s.y, angle: s.angle }; }"
            )
            page.mouse.move(cx, cy)
            page.mouse.down()
            page.mouse.move(cx + 46, cy, steps=8)
            page.wait_for_timeout(420)

            during = page.evaluate(
                """() => {
                    const inp = window.STARFARER.getInput();
                    const s = window.STARFARER.getState();
                    const nub = document.getElementById('joystickNub').style.transform;
                    return {
                        joyThrust: inp.joyThrust,
                        vx: s.vx, vy: s.vy, x: s.x, y: s.y, angle: s.angle,
                        nub
                    };
                }"""
            )
            assert during["joyThrust"] > 0.5, f"Expected joyThrust > 0.5, got {during}"
            assert math.hypot(during["vx"], during["vy"]) > 5, f"Ship did not thrust: {during}"
            assert during["angle"] != before["angle"], "Ship angle did not turn with joystick"
            assert "translate(" in during["nub"], f"Nub did not move: {during['nub']}"

            page.mouse.up()
            page.wait_for_timeout(80)
            after_release = page.evaluate(
                "() => ({ joyThrust: window.STARFARER.getInput().joyThrust, nub: document.getElementById('joystickNub').style.transform })"
            )
            assert after_release["joyThrust"] == 0, f"Thrust did not stop on release: {after_release}"

            # Canvas drag should NOT steer
            page.mouse.move(200, 320)
            page.mouse.down()
            page.mouse.move(300, 420, steps=6)
            during_canvas_drag = page.evaluate(
                "() => ({ joyThrust: window.STARFARER.getInput().joyThrust, joyTurn: window.STARFARER.getInput().joyTurn })"
            )
            page.mouse.up()
            assert during_canvas_drag["joyThrust"] == 0 and during_canvas_drag["joyTurn"] == 0, (
                f"Canvas drag steered ship: {during_canvas_drag}"
            )

            # 4. Kepler Reach: >=4 cards, deltas, Continue, and flag set (stranded_pilot_rescued & charts)
            page.evaluate("() => window.STARFARER.teleportTo(-360, -240)")
            page.wait_for_timeout(120)
            expect(page.locator("#btnLand")).to_be_enabled()
            page.locator("#btnLand").click()

            kepler_texts = complete_planet_sequence(
                page,
                "Kepler Reach",
                min_cards=4,
                preferred_choices={1: 0, 2: 0, 4: 0},
            )
            assert len(kepler_texts) >= 4
            expect(page.locator("#planetServicesView")).to_be_visible()
            page.locator("#btnUndock").click()
            expect(page.locator("#overlayPlanet")).not_to_be_visible()

            flags_after_kepler = page.evaluate("() => window.STARFARER.getState().flags")
            assert flags_after_kepler.get("stranded_pilot_rescued") is True, (
                f"Expected stranded_pilot_rescued flag, got {flags_after_kepler}"
            )

            # 5. Tinker's Yard: >=4 cards + buy scout ships up to 3/3 + 4th blocked
            page.evaluate("() => window.STARFARER.teleportTo(420, -180)")
            page.wait_for_timeout(120)
            expect(page.locator("#btnLand")).to_be_enabled()
            page.locator("#btnLand").click()

            complete_planet_sequence(
                page,
                "Tinker's Yard",
                min_cards=4,
                preferred_choices={0: 0, 1: 2, 2: 0, 3: 0},
            )
            expect(page.locator("#planetServicesView")).to_be_visible()

            # Ensure enough credits to purchase 2 scout ships to test 3/3 cap
            page.evaluate(
                """() => {
                    const s = window.STARFARER.getState();
                    if (s.credits < 260) { s.credits = 260; window.STARFARER.saveState(); }
                }"""
            )
            page.locator("#tabStory").click()
            page.locator("#tabServices").click()

            buy_btn = page.locator("#planetServicesList .service-row").first.locator("button")
            credits_before_buy = page.evaluate("() => window.STARFARER.getState().credits")
            buy_btn.click()
            after_buy_1 = page.evaluate(
                "() => ({ credits: window.STARFARER.getState().credits, fleetLen: window.STARFARER.getState().fleet.length })"
            )
            assert after_buy_1["fleetLen"] == 2, f"Expected fleet 2/3, got {after_buy_1}"
            assert after_buy_1["credits"] < credits_before_buy, "Credits not deducted on ship purchase"
            expect(page.locator("#hudFleetCount")).to_have_text("Fleet 2/3")

            buy_btn.click()
            after_buy_2 = page.evaluate(
                "() => ({ fleetLen: window.STARFARER.getState().fleet.length })"
            )
            assert after_buy_2["fleetLen"] == 3, f"Expected fleet 3/3, got {after_buy_2}"
            expect(page.locator("#hudFleetCount")).to_have_text("Fleet 3/3")
            expect(buy_btn).to_be_disabled()
            assert "Fleet 3/3" in page.locator("#planetServicesList .service-row").first.inner_text()

            page.locator("#btnUndock").click()

            # 6. Delayed consequence on Vespera Outpost + Captain's Log
            page.evaluate("() => window.STARFARER.teleportTo(-120, 470)")
            page.wait_for_timeout(120)
            expect(page.locator("#btnLand")).to_be_enabled()
            page.locator("#btnLand").click()

            vespera_texts = complete_planet_sequence(
                page,
                "Vespera Outpost",
                min_cards=4,
                preferred_choices={0: 0, 2: 0},
            )
            combined_vespera = "\n".join(vespera_texts)
            assert "Because of your decision at Kepler Reach" in combined_vespera, (
                "Expected delayed consequence line on Vespera Outpost"
            )
            page.locator("#btnUndock").click()

            page.locator("#btnMenu").click()
            expect(page.locator("#overlayMenu")).to_be_visible()
            page.locator("#btnMenuLog").click()
            expect(page.locator("#overlayLog")).to_be_visible()
            assert page.locator("#logEntriesList > *").count() >= 1, "Captain's Log has no entries"
            page.locator("#btnCloseLog").click()

            # 7. Battle kill Credits/Glory payout
            pre_battle = page.evaluate(
                "() => { const s = window.STARFARER.getState(); return { credits: s.credits, glory: s.glory }; }"
            )
            page.evaluate("() => window.STARFARER.spawnSkirmish(true)")
            page.wait_for_timeout(100)
            expect(page.locator("#battleBanner")).to_have_class(
                __import__("re").compile(r"\bactive\b")
            )

            # Aim at target and fire until skirmish ends
            for _ in range(40):
                done = page.evaluate(
                    "() => document.getElementById('overlayResult').classList.contains('open')"
                )
                if done:
                    break
                page.evaluate(
                    """() => {
                        const s = window.STARFARER.getState();
                        const rt = window.STARFARER.getRuntime();
                        const enemies = rt.battle?.enemies || [];
                        if (enemies.length > 0) {
                            const en = enemies[0];
                            s.angle = Math.atan2(en.y - s.y, en.x - s.x);
                            en.x = s.x + Math.cos(s.angle) * 90;
                            en.y = s.y + Math.sin(s.angle) * 90;
                            en.hull = Math.min(en.hull, 16);
                        }
                    }"""
                )
                page.locator("#btnFire").click()
                page.wait_for_timeout(140)

            expect(page.locator("#overlayResult")).to_be_visible()
            page.locator("#btnResultContinue").click()
            expect(page.locator("#overlayResult")).not_to_be_visible()

            post_battle = page.evaluate(
                "() => { const s = window.STARFARER.getState(); return { credits: s.credits, glory: s.glory }; }"
            )
            assert post_battle["credits"] > pre_battle["credits"], (
                f"Expected credits payout: {pre_battle} -> {post_battle}"
            )
            assert post_battle["glory"] > pre_battle["glory"], (
                f"Expected glory payout: {pre_battle} -> {post_battle}"
            )

            # 8. Reload persistence
            saved_snapshot = page.evaluate(
                """() => {
                    const s = window.STARFARER.getState();
                    return {
                        credits: s.credits,
                        glory: s.glory,
                        fleetLen: s.fleet.length,
                        keplerDone: Boolean(s.planetProgress?.kepler?.completed),
                        rescued: Boolean(s.flags?.stranded_pilot_rescued),
                        logLen: (s.log || []).length
                    };
                }"""
            )
            page.reload(wait_until="networkidle")
            page.wait_for_function("() => Boolean(window.STARFARER)")
            expect(page.locator("#overlayIntro")).not_to_be_visible()

            reloaded_snapshot = page.evaluate(
                """() => {
                    const s = window.STARFARER.getState();
                    return {
                        credits: s.credits,
                        glory: s.glory,
                        fleetLen: s.fleet.length,
                        keplerDone: Boolean(s.planetProgress?.kepler?.completed),
                        rescued: Boolean(s.flags?.stranded_pilot_rescued),
                        logLen: (s.log || []).length
                    };
                }"""
            )
            assert reloaded_snapshot == saved_snapshot, (
                f"Reload mismatch: expected {saved_snapshot}, got {reloaded_snapshot}"
            )

            browser.close()

        assert not console_errors, f"Console errors: {console_errors}"
        assert not page_errors, f"Page errors: {page_errors}"
        print("ACCEPTANCE TEST PASSED: all 390x844 checks succeeded.")
    except Exception:
        if console_errors:
            print(f"Captured console errors: {console_errors}", file=sys.stderr)
        if page_errors:
            print(f"Captured page errors: {page_errors}", file=sys.stderr)
        raise
    finally:
        server.shutdown()


if __name__ == "__main__":
    try:
        run_tests()
    except Exception as exc:
        print(f"ACCEPTANCE TEST FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
