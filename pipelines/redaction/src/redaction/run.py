"""Orchestration + IO. Per-item failures become honest skips, never a crash
(mirrors protokoll/assemble.py fault-isolation). The day is always written."""
from __future__ import annotations

import argparse
import sys
import time
from datetime import date, datetime, timezone
from pathlib import Path

import httpx

from redaction import extract, live, prose, salience, textdiff, validity
from redaction.build import day_record, make_redaction, to_json
from redaction.cdx import DELETION_CANDIDATE, NONE, Capture, captures, classify, snapshot_url
from redaction.watchlist import WATCHLIST, WatchItem

USER_AGENT = "frankbueltge.de redaction-pipeline (hello@frankbueltge.de)"
PAUSE = 0.6  # gentle on the Wayback API
RECENT_DAYS = 30  # a change whose newest capture is older than this is not "recent"
                  # (Wayback captures these pages sparsely — this is the honest cadence)


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _fetch_text(url: str, *, client: httpx.Client) -> str:
    return client.get(url, timeout=30.0, follow_redirects=True).text


def _recent(after_ts: str, today: date, recent_days: int) -> bool:
    try:
        d = datetime.strptime(after_ts[:8], "%Y%m%d").date()
    except ValueError:
        return False
    return 0 <= (today - d).days <= recent_days


def _note(item: WatchItem, cap: Capture | None, side: str, reason: str, detail: str) -> dict:
    """One disclosure row: what could not be verified, where, and why."""
    return {
        "url": item.url,
        "institution": item.institution,
        "label": item.label,
        "side": side,
        "reason": reason,
        "detail": detail,
        "wayback_ts": cap.timestamp if cap else None,
    }


def _page(cap: Capture, item: WatchItem, *, client: httpx.Client) -> tuple[str, validity.Validity]:
    """Fetch one archived capture and put it through the validity gate.
    Returns (extracted text, verdict) — the text is used only if the verdict is ok."""
    html = _fetch_text(snapshot_url(cap.timestamp, item.url), client=client)
    text = extract.main_text(html)
    return text, validity.check(cap.status, html, text)


def _one(item: WatchItem, *, client: httpx.Client, today: date,
         recent_days: int = RECENT_DAYS,
         live_pause: float = live.PAUSE) -> tuple[dict | None, dict | None]:
    """(finding, disclosure) — at most one of the two is not None."""
    caps = captures(item.url, client=client)
    kind, before_cap, after_cap = classify(caps)
    if kind == NONE or before_cap is None or after_cap is None:
        return (None, None)
    # Daily instrument: ignore changes whose newest capture is not recent.
    if not _recent(after_cap.timestamp, today, recent_days):
        return (None, None)

    if kind == DELETION_CANDIDATE:
        # "gone" is a checked statement: the archive's 4xx is only a question.
        v = live.recheck(item.url, client=client, pause=live_pause)
        if v.cls != live.DELETION_CONFIRMED:
            return (None, _note(item, after_cap, "live", v.cls, v.detail))
        # The page is really gone — but the version it lost still has to be a page.
        before_text, before_ok = _page(before_cap, item, client=client)
        if not before_ok.ok:
            return (None, _note(item, before_cap, "before", before_ok.reason, before_ok.detail))
        removal = textdiff.Removal(passages=[], tokens=len(before_text.split()))
        sal = salience.score(before_text)
        return (
            make_redaction(item, "deletion", before_cap, after_cap, removal, sal, item.url),
            None,
        )

    # removal — both versions must clear the gate before anything is diffed
    before_text, before_ok = _page(before_cap, item, client=client)
    if not before_ok.ok:
        return (None, _note(item, before_cap, "before", before_ok.reason, before_ok.detail))
    after_text, after_ok = _page(after_cap, item, client=client)
    if not after_ok.ok:
        return (None, _note(item, after_cap, "after", after_ok.reason, after_ok.detail))

    rem = textdiff.removed(before_text, after_text)
    passages = prose.keep_prose(rem.passages)  # drop nav/menu/link-list noise
    if not passages:
        return (None, None)
    rem = textdiff.Removal(passages=passages, tokens=sum(len(p.split()) for p in passages))
    sal = salience.score(" ".join(passages))
    return (make_redaction(item, "removal", before_cap, after_cap, rem, sal, item.url), None)


def run(
    repo_root: str,
    *,
    client: httpx.Client,
    today: date,
    watchlist: list[WatchItem] = WATCHLIST,
    pause: float = 0.0,
    live_pause: float = live.PAUSE,
) -> dict:
    redactions: list[dict] = []
    unverifiable: list[dict] = []
    for item in watchlist:
        try:
            r, note = _one(item, client=client, today=today, live_pause=live_pause)
            if r is not None:
                redactions.append(r)
            if note is not None:
                unverifiable.append(note)
        except Exception:  # noqa: BLE001 — deliberate fault isolation
            continue
        if pause:
            time.sleep(pause)
    return day_record(
        today.isoformat(),
        _now_iso(),
        redactions,
        watched_count=len(watchlist),
        unverifiable=unverifiable,
    )


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--repo-root", default=".")
    p.add_argument("--date", default=None, help="YYYY-MM-DD (default: today UTC)")
    args = p.parse_args(argv)
    today = (
        datetime.strptime(args.date, "%Y-%m-%d").date()
        if args.date
        else datetime.now(timezone.utc).date()
    )
    out_dir = Path(args.repo_root) / "src" / "data" / "redaction"
    day_path = out_dir / f"{today.isoformat()}.json"
    # A committed day is never rewritten (the archive rule). The morning clock starts this run at its
    # due time and the cron stays the fallback, so the second run of a day finds the day written.
    if day_path.exists():
        print(f"redaction: {day_path.name} already committed, untouched")
        return 0
    with httpx.Client(headers={"User-Agent": USER_AGENT}) as client:
        rec = run(args.repo_root, client=client, today=today, pause=PAUSE)

    out_dir.mkdir(parents=True, exist_ok=True)
    payload = to_json(rec)
    day_path.write_text(payload, encoding="utf-8")
    (out_dir / "latest.json").write_text(payload, encoding="utf-8")
    print(
        f"redaction: {rec['changed_count']} change(s) of {rec['watched_count']} watched "
        f"→ pick={rec['pick']} · unverifiable={rec['unverifiable']['count']} "
        f"{rec['unverifiable']['reasons']}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
