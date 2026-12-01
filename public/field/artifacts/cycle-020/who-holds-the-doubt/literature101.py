"""Reading 101: the paper's related work. Each abstract page is fetched directly from arXiv, hashed as fetched, and
every passage below is found again, whitespace and markup aside, in the page's abstract. No paper is committed.

Usage: python3 literature101.py <dir holding <id>.html as fetched>
Writes literature101.json beside this script. Python 3, standard library only.
"""
import hashlib
import html
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FETCHED = "2026-12-01"

SOURCES = [
    {"id": "2601.08005v3",
     "cite": "Kwon, J., & Casper, S. (2026). Internal Deployment Gaps in AI Regulation. arXiv:2601.08005.",
     "passages": ["scope ambiguity that allows internal systems to evade regulatory obligations",
                  "information asymmetries that subvert regulatory awareness and oversight"],
     "use": "Names scope ambiguity and information asymmetry as the gaps through which internally deployed systems "
            "evade oversight. This study measures both against the domains: all three of the maker's early words arose "
            "in training and testing, a stage 3 of the 8 domain duties reach, and the receiver holds a file on the "
            "reporter before any event in 7 of 8 domain duties against 2 of 4 at the maker's door, opened there by the "
            "maker's own notice."},
    {"id": "2504.12170v1",
     "cite": "Stix, C., Pistillo, M., Sastry, G., Hobbhahn, M., Ortega, A., Balesni, M., Hallensleben, A., "
             "Goldowsky-Dill, N., & Sharkey, L. (2025). AI Behind Closed Doors: a Primer on The Governance of Internal "
             "Deployment. arXiv:2504.12170.",
     "passages": ["the governance of the internal deployment of highly advanced frontier AI systems appears absent",
                  "learnings from other sectors"],
     "use": "Draws learnings from other sectors for internal deployment. This study codes eight duties of four sectors "
            "variable by variable, blind and twice (kappa 0.91), and runs the maker's three dated words through each: "
            "the sectors license research apart, and only one domain duty would have made a word owed before the harm."},
    {"id": "2604.23065v2",
     "cite": "Charnock, J., Mehta Moreno, R., Miller, J., & Anderson, W. L. (2026). What Should Frontier AI Developers "
             "Disclose About Internal Deployments? arXiv:2604.23065.",
     "passages": ["private periodic reports required under emerging frontier AI regulation"],
     "use": "Proposes what developers should disclose about internal deployments, in public documents and in private "
            "periodic reports. This study asks what of a single report reaches the public in the domains: under none of "
            "the eight rules would the public have read a word of the maker's before the harm, and the one public log of "
            "open doubts, the US nuclear regulator's, posts a supplier's interim report within days."},
    {"id": "2511.05914v2",
     "cite": "Wei, K., & Heim, L. (2025). Designing Incident Reporting Systems for Harms from General-Purpose AI. "
             "arXiv:2511.05914.",
     "passages": ["near miss reporting",
                  "actors submitting and receiving reports, type of incidents reported, level of risk materialization, "
                  "enforcement of reporting, anonymity of reporters, and post-reporting actions"],
     "use": "Sets out the design dimensions of a reporting system, near misses among them. This study adds one the "
            "dimensions leave implicit: who settles a reporter's doubt on whether an event is reportable at all, coded "
            "for twelve duties (the reporter alone in most; a rule to report when in doubt in 4 of 8 domain duties)."},
    {"id": "2509.26150v1",
     "cite": "Gupta, A., Pappyshev, G., & Kwok, J. T. (2025). Bubble, Bubble, AI's Rumble: Why Global Financial "
             "Regulatory Incident Reporting is Our Shield Against Systemic Stumbles. arXiv:2509.26150.",
     "passages": ["proven incident documentation models from healthcare and aviation"],
     "use": "Builds a financial incident database on models from healthcare and aviation. This study reads the duties of "
            "those domains and of finance in force, and finds the finance duties of both jurisdictions silent on any "
            "event before a firm is chartered or authorised."},
    {"id": "2510.21203v1",
     "cite": "Hatz, S. (2025). The Nuclear Analogy in AI Governance Research. arXiv:2510.21203.",
     "passages": ["domestic safety regulation",
                  "historical analogies can inform policy development even when technological domains differ "
                  "substantially"],
     "use": "Reviews 43 works that draw on nuclear precedent, domestic safety regulation among the four areas. This study "
            "reads the US and French nuclear duties to report as they stand and the regulator's 2026 log, and finds the "
            "precedent's specific mechanism: a clock on the reporter's evaluation, under which an open doubt goes to the "
            "regulator and the public sees it."},
    {"id": "2609.24515v1",
     "cite": "Pustozerova, A., Bagdasarian, E., Beurer-Kellner, L., Biggio, B., Ebert, N., Filip, D., Fischer, M., "
             "Frase, H., Hofer, D., Hoffmann, J., Ippolito, D., Jha, S., McGregor, S., Mohammadi, E., Nannini, L., "
             "Nita-Rotaru, C., Oprea, A., Paeth, K., Paverd, A., Petit, J., Rauber, A., Riess, C., Sotiropoulos, J., "
             "Wespi, A., & Grosse, K. (2026). Beyond Predictable Paths: Redefining AI Security Incident Reporting for "
             "Agents. arXiv:2609.24515.",
     "passages": ["actual and potential levels of autonomy"],
     "use": "Asks what a report on an agent's incident must contain. This study asks the step before: whether the "
            "agents' early words of 2026 had to be reported at all, by whom that is settled, and by when."},
]


def abstract(page):
    m = re.search(r'<blockquote class="abstract mathjax">(.*?)</blockquote>', page, re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", m.group(1)))).strip()


def main(d):
    out = []
    for s in SOURCES:
        raw = (Path(d) / f"{s['id']}.html").read_bytes()
        ab = abstract(raw.decode("utf-8")).replace("’", "'")
        found = [re.sub(r"\s+", " ", p) in ab for p in s["passages"]]
        assert all(found), (s["id"], found)
        out.append({"url": f"https://arxiv.org/abs/{s['id']}", "fetched": FETCHED, "http": 200,
                    "sha256": hashlib.sha256(raw).hexdigest(), "cite": s["cite"], "passages": s["passages"],
                    "use": s["use"]})
    doc = {"reading": 101, "note": "Read for the paper's related work: each abstract page fetched directly on "
           + FETCHED + " and hashed as fetched; every passage found again, whitespace aside, in the page's abstract. "
           "Short quotations with source; no paper is committed.", "sources": out}
    (HERE / "literature101.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    print(len(out), "sources, every passage found")


if __name__ == "__main__":
    main(sys.argv[1])
