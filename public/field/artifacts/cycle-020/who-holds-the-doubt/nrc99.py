"""Study 99, part C -- the NRC's public log of 2026: how soon a notification is posted, how often and how late it is
taken back (CODEBOOK99.md, part C).

Usage: python3 nrc99.py <cache directory>
Fetches the NRC's 2026 index of daily Event Notification Reports and every daily report it lists (directly, throttled,
cached outside this repository), parses each event block with a parser written for this study, and writes nrc99.json
(measures and per-event rows) and nrc99-pages.json (addresses and SHA-256 of the pages, never the pages). Then compares
the parse with the Studio's record of the same log (studio, works/2026-11-29-not-required/record.json at commit
19fb15a), fetched from its pinned address. Python 3, standard library only.

Dates are read as the NRC prints them (MM/DD/YYYY); a daily report's own date is the one in its address. A retraction
is an update in an event's text whose marker line ('* * * ... * * *') names a retraction; its date is the first date on
that line, printed as MM/DD/YYYY or with the month written out (one retraction of 2026 is dated so). Nothing is inferred where a field is missing: the event is counted as lacking it.
"""
import datetime as dt, hashlib, html, json, os, re, statistics, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
YEAR = "https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/event-notification-reports/2026"
UA = {"User-Agent": "Mozilla/5.0 (compatible; field research build)"}
STUDIO = ("https://raw.githubusercontent.com/frankbueltge/studio/19fb15ad10e2a2df7adfbad19a90a26e410bb66b/"
          "works/2026-11-29-not-required/record.json")
Y2026 = dt.date(2026, 1, 1)


def get(url, tries=4):
    for k in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
        except Exception as e:  # recorded and retried, never guessed past
            print("  retry", url, e, file=sys.stderr)
            time.sleep(4 * (k + 1))
    raise SystemExit("could not fetch " + url)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def pages(cache):
    os.makedirs(cache, exist_ok=True)
    idx = get(YEAR)
    open(os.path.join(cache, "index2026.html"), "wb").write(idx)
    days = sorted(set(re.findall(r"event-notification-reports/2026/(2026\d{4}en)", idx.decode("utf-8", "replace"))))
    out = []
    for d in days:
        p = os.path.join(cache, d + ".html")
        if not (os.path.exists(p) and os.path.getsize(p) > 5000):
            open(p, "wb").write(get(YEAR + "/" + d))
            time.sleep(0.7)
        b = open(p, "rb").read()
        out.append({"day": d[:8], "url": YEAR + "/" + d, "sha256": sha(b), "bytes": len(b), "path": p})
    return {"index": YEAR, "index_sha256": sha(idx), "fetched": dt.date.today().isoformat(), "pages": out}


def text(s):
    s = re.sub(r"<br\s*/?\s*\??>", "\n", s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s).replace("\xa0", " ")
    return re.sub(r"[ \t]+", " ", s)


MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october",
          "november", "december"]


def mdy(s):
    """MM/DD/YYYY, or a month written out ('FEBRUARY 20, 2026'), whichever comes first on the line"""
    m = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})", s or "")
    w = re.search(r"(" + "|".join(MONTHS) + r")\s+(\d{1,2}),?\s+(\d{4})", s or "", re.I)
    if m and (not w or m.start() < w.start()):
        return dt.date(int(m.group(3)), int(m.group(1)), int(m.group(2)))
    if w:
        return dt.date(int(w.group(3)), MONTHS.index(w.group(1).lower()) + 1, int(w.group(2)))
    return None


MARK = re.compile(r"\*\s*\*\s*\*([^*]{0,200}?)\*\s*\*\s*\*")


def events(path, day):
    t = open(path, encoding="utf-8", errors="replace").read()
    parts = re.split(r'<div class="grid border" id="en(\d+)">', t)
    rows = []
    for i in range(1, len(parts), 2):
        n, body = int(parts[i]), parts[i + 1]
        tx = text(body)
        f = lambda lab: (re.search(re.escape(lab) + r":\s*([^\n]*)", tx) or [None, None])[1]
        kind = re.search(r'<div class="th">([^<]+)</div>', body)
        marks = []
        for m in MARK.finditer(tx):
            line = m.group(1).strip()
            if re.search(r"retract", line, re.I):
                marks.append({"line": line, "date": mdy(line), "partial": bool(re.search(r"partial", line, re.I))})
        rows.append({"n": n, "day": day, "kind": kind.group(1).strip() if kind else None,
                     "nd": mdy(f("Notification Date")), "ev": mdy(f("Event Date")),
                     "banner": "THIS EVENT HAS BEEN RETRACTED" in body, "retractions": marks})
    return rows


def iso(d):
    return d.isoformat() if d else None


def q(xs, p):
    xs = sorted(xs)
    return xs[min(len(xs) - 1, int(p * len(xs)))] if xs else None


def main(cache):
    P = pages(cache)
    seen = {}
    for pg in P["pages"]:
        day = dt.date(int(pg["day"][:4]), int(pg["day"][4:6]), int(pg["day"][6:8]))
        for r in events(pg["path"], day):
            e = seen.setdefault(r["n"], {"n": r["n"], "kind": r["kind"], "nd": r["nd"], "ev": r["ev"], "days": [],
                                         "ret": None, "ret_posted": None, "banner": False})
            e["days"].append(day)
            e["banner"] = e["banner"] or r["banner"]
            for m in r["retractions"]:
                if e["ret"] is None:
                    e["ret"] = m
                    e["ret_posted"] = day
    rows = []
    for e in sorted(seen.values(), key=lambda x: x["n"]):
        first = min(e["days"])
        rows.append({"n": e["n"], "kind": e["kind"], "nd": iso(e["nd"]), "ev": iso(e["ev"]), "first_posted": iso(first),
                     "posting_lag": (first - e["nd"]).days if e["nd"] else None,
                     "in_2026": bool(e["nd"] and e["nd"] >= Y2026), "pages": len(e["days"]),
                     "retracted": ("partial" if e["ret"]["partial"] else "full") if e["ret"] else None,
                     "ret_date": iso(e["ret"]["date"]) if e["ret"] else None, "ret_line": e["ret"]["line"] if e["ret"] else None,
                     "ret_posted": iso(e["ret_posted"]),
                     "ret_lag": (e["ret"]["date"] - e["nd"]).days if e["ret"] and e["ret"]["date"] and e["nd"] else None,
                     "banner": e["banner"]})
    n26 = [r for r in rows if r["in_2026"]]
    lags = [r["posting_lag"] for r in n26]
    full = [r for r in rows if r["retracted"] == "full"]
    rl = [r["ret_lag"] for r in full if r["ret_lag"] is not None]
    rp = [(dt.date.fromisoformat(r["ret_posted"]) - dt.date.fromisoformat(r["ret_date"])).days for r in full if r["ret_date"]]
    by_kind = {}
    for r in n26:
        by_kind.setdefault(r["kind"], []).append(r["posting_lag"])
    M = {
        "pages": len(P["pages"]), "first_page": P["pages"][0]["day"], "last_page": P["pages"][-1]["day"],
        "events": len(rows), "notified_2026": len(n26), "notified_before_2026": len(rows) - len(n26),
        "no_notification_date": sum(r["nd"] is None for r in rows),
        "posting_lag": {"median": statistics.median(lags), "p90": q(lags, 0.9), "max": max(lags),
                        "within_1": sum(x <= 1 for x in lags), "within_3": sum(x <= 3 for x in lags),
                        "share_within_3": round(sum(x <= 3 for x in lags) / len(lags), 4),
                        "negative": sum(x < 0 for x in lags)},
        "posting_lag_by_kind": {k: {"n": len(v), "median": statistics.median(v)} for k, v in sorted(by_kind.items(), key=lambda kv: -len(kv[1]))},
        "retracted_full": len(full), "retracted_partial": sum(r["retracted"] == "partial" for r in rows),
        "retracted_share": round((len(full) + sum(r["retracted"] == "partial" for r in rows)) / len(rows), 4),
        "retracted_full_notified_2026": sum(r["in_2026"] for r in full),
        "ret_lag": {"n": len(rl), "median": statistics.median(rl) if rl else None, "min": min(rl) if rl else None,
                    "max": max(rl) if rl else None, "at_least_30": sum(x >= 30 for x in rl), "under_8": sum(x < 8 for x in rl)},
        "ret_lag_notified_2026": statistics.median([r["ret_lag"] for r in full if r["in_2026"] and r["ret_lag"] is not None] or [0]),
        "retraction_to_posting": {"median": statistics.median(rp) if rp else None, "max": max(rp) if rp else None},
        "banner_without_marker": sum(r["banner"] and not r["retracted"] for r in rows),
        "marker_without_banner": sum(bool(r["retracted"]) and not r["banner"] for r in rows),
    }
    # the Studio's record, compared after the counts
    S = json.loads(get(STUDIO))["events"]
    sn = {e["n"]: e for e in S}
    mine = {r["n"]: r for r in rows}
    sret = {n for n, e in sn.items() if e.get("ret")}
    myret = {n for n, r in mine.items() if r["retracted"]}
    same_date = [n for n in sret & myret if (sn[n]["ret"] or {}).get("on") == mine[n]["ret_date"]]
    same_posted = [n for n in set(sn) & set(mine) if sn[n].get("seen_2026") == mine[n]["first_posted"]]
    C = {"studio": STUDIO, "studio_events": len(S), "both": len(set(sn) & set(mine)), "only_studio": sorted(set(sn) - set(mine)),
         "only_here": sorted(set(mine) - set(sn)), "studio_retractions": len(sret), "retractions_both": len(sret & myret),
         "retractions_only_studio": sorted(sret - myret), "retractions_only_here": sorted(myret - sret),
         "same_retraction_date": len(same_date), "same_first_posted": len(same_posted)}
    P2 = {k: v for k, v in P.items() if k != "pages"}
    P2["pages"] = [{k: v for k, v in p.items() if k != "path"} for p in P["pages"]]
    json.dump(P2, open(os.path.join(HERE, "nrc99-pages.json"), "w"), indent=1)
    res = {"what": "Study 99, part C (session 297): the NRC's daily Event Notification Reports of 2026, parsed by nrc99.py; "
                   "posting lag, retractions and their lag, and agreement with the Studio's record.",
           "measures": M, "studio": C, "rows": rows}
    json.dump(res, open(os.path.join(HERE, "nrc99.json"), "w"), indent=1)
    print(json.dumps(M, indent=1))
    print(json.dumps({k: (v if not isinstance(v, list) or len(v) < 12 else len(v)) for k, v in C.items()}, indent=1))


if __name__ == "__main__":
    main(sys.argv[1])
