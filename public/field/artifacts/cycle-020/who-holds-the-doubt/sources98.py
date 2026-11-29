"""The texts of study 98, where they were fetched on 2026-11-29 and how; writes sources98.json with their hashes.

Usage: python3 sources98.py <directory with the downloads and the text copies>
Nothing fetched is carried in this repository; only addresses, hashes and the short passages of regimes98.py.
The text read is made from a download by stripping markup (HTML, XML) or by pdftotext (PDF); its hash is of that text.
"""
import hashlib, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
CELLAR = "https://publications.europa.eu/resource/celex/"
ECFR = "https://www.ecfr.gov/api/versioner/v1/full/"
EURLEX_202 = ("EUR-Lex answered HTTP 202 with an empty body; fetched from the Publications Office's cellar by content "
              "negotiation (Accept: application/xhtml+xml, Accept-Language: eng), HTTP 200.")
EXTRACT = "refused directly (HTTP 403); read through a page-extraction service, the passages saved by hand: not byte-checkable"

SOURCES = [
    # key, url, downloads, text read, how, note
    ("av-eu-376", CELLAR + "32014R0376", ["av-eu-376.xhtml"], "av-eu-376.txt", "direct", EURLEX_202 + " Reg. (EU) 376/2014 as adopted; Arts. 2, 4, 7, 13-16, 21 read."),
    ("av-eu-1018", CELLAR + "32015R1018", ["av-eu-1018.xhtml"], "av-eu-1018.txt", "direct", EURLEX_202 + " Impl. Reg. (EU) 2015/1018, the list (annexes I-V)."),
    ("av-eu-gm", "https://www.easa.europa.eu/en/downloads/119244/en", ["av-eu-ear.pdf"], "av-eu-ear.txt", "direct",
     "EASA, Easy Access Rules for Occurrence Reporting (December 2022, 140 pages), which carry the Commission's guidance material to Reg. 376/2014; searched, not read whole."),
    ("av-us-830", ECFR + "2026-11-12/title-49.xml?part=830", ["av-us-830.xml"], "av-us-830.txt", "direct",
     "eCFR, title 49 as of its latest issue (2026-11-12); the API needs a compressed response. Part 830 read whole."),
    ("pub-ntsb", "https://www.ntsb.gov/safety/data/Pages/Data_Stats.aspx", ["pub-ntsb.html"], "pub-ntsb.txt", "direct", "The receiver's data page."),
    ("med-eu-2001-83", CELLAR + "32001L0083", ["32001L0083.html", "32001L0083.pdf"], "32001L0083.txt", "direct",
     "Dir. 2001/83/EC as adopted (Accept: text/html; the xhtml rendition is 404). No consolidated text was read: the Directive is read with its amending Dir. 2010/84."),
    ("med-eu-2010-84", CELLAR + "32010L0084", ["med-eu-2010-84.xhtml"], "med-eu-2010-84.txt", "direct", "Dir. 2010/84/EU, which rewrote Arts. 101-108 of Dir. 2001/83."),
    ("med-eu-1235", CELLAR + "32010R1235", ["med-eu-1235.xhtml"], "med-eu-1235.txt", "direct", "Reg. (EU) 1235/2010, which rewrote Art. 24 of Reg. 726/2004."),
    ("med-eu-726", CELLAR + "32004R0726", ["32004R0726.html", "32004R0726.pdf"], "32004R0726.txt", "direct", "Reg. (EC) 726/2004 as adopted; Art. 24 read beside its amendment. Not quoted."),
    ("med-eu-gvp6", "https://www.ema.europa.eu/en/documents/regulatory-procedural-guideline/guideline-good-pharmacovigilance-practices-gvp-module-vi-collection-management-and-submission-reports-suspected-adverse-reactions-medicinal-products-rev-2_en.pdf",
     ["med-eu-gvp6.pdf"], "med-eu-gvp6.txt", "direct", "EMA, GVP Module VI (Rev 2), 144 pages; searched, not read whole."),
    ("pub-adrreports", "https://www.adrreports.eu/en/index.html", ["pub-adrreports.html"], "pub-adrreports.txt", "direct", "The receiver's public page; the search behind it was not opened."),
    ("med-us-314-80", ECFR + "2026-11-25/title-21.xml?section=314.80", ["med-us-314-80.xml"], "med-us-314-80.txt", "direct", "eCFR, title 21 as of 2026-11-25. Read whole."),
    ("pub-aems", "https://www.fda.gov/drugs/fdas-adverse-event-reporting-system-faers/fda-adverse-event-reporting-system-faers-public-dashboard",
     ["pub-faers.html"], "pub-faers.txt", "direct", "The page is now titled for the Adverse Event Monitoring System (AEMS), formerly FAERS; the dashboard itself was not opened."),
    ("nuc-us-50-72", ECFR + "2026-11-25/title-10.xml?section=50.72", ["nuc-us-50-72.xml"], "nuc-us-50-72.txt", "direct", "eCFR, title 10 as of 2026-11-25. Read whole."),
    ("nuc-us-50-73", ECFR + "2026-11-25/title-10.xml?section=50.73", ["nuc-us-50-73.xml"], "nuc-us-50-73.txt", "direct", "Read for reference (the written report of 60 days, not coded)."),
    ("nuc-us-50-110", ECFR + "2026-11-25/title-10.xml?section=50.110", ["nuc-us-50-110.xml"], "nuc-us-50-110.txt", "direct", ""),
    ("nuc-us-50-111", ECFR + "2026-11-25/title-10.xml?section=50.111", ["nuc-us-50-111.xml"], "nuc-us-50-111.txt", "direct", ""),
    ("nuc-us-nureg1022", "https://www.nrc.gov/docs/ML1303/ML13032A220.pdf", [], "nuc-us-nureg1022.extract.txt", "extraction",
     "NUREG-1022 Rev. 3, " + EXTRACT + ". Sections 2.1, 2.8 and 4.2.3."),
    ("pub-nrc-enr", "https://www.nrc.gov/reading-rm/doc-collections/event-status/event/index.html", [], "nuc-us-enr.extract.txt", "extraction",
     "The receiver's page and its last-month data file (https://www.nrc.gov/sites/default/files/doc_library/reading-rm/doc-collections/event-status/event/event-notification-rpt-lastmonth.txt), " + EXTRACT + "."),
    ("nuc-fr-code", "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000049572758", [], "nuc-fr-l591-5.extract.txt", "extraction",
     "Code de l'environnement L591-5 and, from https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006074220/LEGISCTA000025110842, L596-11 V; " + EXTRACT + "."),
    ("nuc-fr-order", "https://aida.ineris.fr/reglementation/arrete-070212-fixant-regles-generales-relatives-installations-nucleaires-base",
     ["nuc-fr-arrete.html"], "nuc-fr-arrete.txt", "direct", "The order of 7 February 2012, from the INERIS regulatory base (Légifrance refused). Arts. 1.3, 2.6.4, 2.6.5 read."),
    ("nuc-fr-guide", "https://www.asn.fr/Media/Files/00-Guide-INB-et-TMR/Guide-complet", ["nuc-fr-guide-full.pdf"], "nuc-fr-guide-full.txt", "direct",
     "The nuclear safety authority's guide on declaring significant events (36 pages, dated 21 October 2005, with a note on its parts updated since 1 April 2019). Read whole. annual-report.asn.fr answered 502."),
    ("nuc-eu-2009-71", CELLAR + "32009L0071", ["nuc-eu-2009-71.xhtml"], "nuc-eu-2009-71.txt", "direct", "Searched for a duty on the operator: none with a list or a clock."),
    ("nuc-eu-2014-87", CELLAR + "32014L0087", ["nuc-eu-2014-87.xhtml"], "nuc-eu-2014-87.txt", "direct", "Its Art. 8b is the framework the Member States must hold; no list, no clock."),
    ("pub-asnr", "https://www.asnr.fr/actualites?type=avis-d-incident", ["pub-asnr.html"], "pub-asnr.txt", "direct",
     "The authority's news list filtered for incident notices: no notice on the page as served to a script."),
    ("fin-eu-dora", CELLAR + "32022R2554", ["fin-eu-dora.xhtml"], "fin-eu-dora.txt", "direct", EURLEX_202 + " Reg. (EU) 2022/2554 (DORA); Arts. 17-20, 22, 50 read."),
    ("fin-eu-1772", CELLAR + "32024R1772", ["fin-eu-1772.xhtml"], "fin-eu-1772.txt", "direct", "Del. Reg. (EU) 2024/1772, classification. Read whole."),
    ("fin-eu-301", CELLAR + "32025R0301", ["fin-eu-301.xhtml"], "fin-eu-301.txt", "direct", "Del. Reg. (EU) 2025/301, time limits. Read whole."),
    ("fin-us-53", ECFR + "2026-11-25/title-12.xml?part=53", ["fin-us-53.xml"], "fin-us-53.txt", "direct", "eCFR, title 12 as of 2026-11-25. Read whole."),
    ("fin-us-preamble", "https://www.govinfo.gov/content/pkg/FR-2021-11-23/pdf/2021-25510.pdf", ["fin-us-fr.pdf"], "fin-us-fr.txt", "direct",
     "86 FR 66424 (23 November 2021), the joint rule with its preamble; federalregister.gov served a page for robots, govinfo the PDF."),
]

NOT_READ = [
    {"what": "FDA guidance on postmarketing safety reporting for human drugs", "urls": ["https://fda.gov/media/72504/download", "https://fda.gov/media/73593/download"],
     "why": "HTTP 404 at both addresses (the files saved hold an error page); not coded, the regulation itself suffices for MED-US."},
    {"what": "49 U.S.C. 1155 (a possible penalty for AV-US)", "urls": ["https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title49-section1155&num=0&edition=prelim"],
     "why": "HTTP 404; outside the fixed corpus; AV-US sanction coded 'none found' in the texts read."},
    {"what": "An operator's own page of declared events (France)", "urls": ["https://www.edf.fr/la-centrale-nucleaire-de-saint-laurent/les-actualites-de-la-centrale-nucleaire-de-saint-laurent/les-evenements-declares-a-l-asnr-en-avril-2026"],
     "why": "HTTP 403; an operator's page is not the receiver's and would not have been coded."},
    {"what": "A consolidated text of Dir. 2009/71 and the consolidated versions of the EU acts", "urls": ["https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02009L0071-20140814", "https://publications.europa.eu/webapi/rdf/sparql"],
     "why": "EUR-Lex HTTP 202 with an empty body; the query for consolidated versions timed out. The acts are read as adopted with their amending acts."},
    {"what": "NUREG-1022 directly", "urls": ["https://www.nrc.gov/docs/ML1303/ML13032A220.pdf", "https://adamswebsearch2.nrc.gov/webSearch2/main.jsp?AccessionNumber=ML13032A220"],
     "why": "HTTP 403 (the NRC refuses scripts); read through the extraction service, as above."},
    {"what": "The French guide's 9-page part and the 2014 collection of nuclear texts", "urls": ["https://www.asn.fr/content/download/50890/352552", "https://asn.fr/content/download/85914/file/Recueil%20de%20textes%20relatifs%20%C3%A0%20la%20s%C3%BBret%C3%A9%20nucl%C3%A9aire.pdf"],
     "why": "Fetched (HTTP 200) and set aside: the first is a part of the guide read whole above, the second is a collection of 2014, older than the texts in force."},
]


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def main(d):
    out = []
    for key, url, downloads, text, how, note in SOURCES:
        out.append({"key": key, "url": url, "fetched": "2026-11-29", "how": how,
                    "sha256_as_downloaded": {f: sha(os.path.join(d, f)) for f in downloads},
                    "text_read": text, "sha256_text_read": sha(os.path.join(d, text)), "note": note})
    res = {"what": "The texts of study 98 (session 296), fetched on 2026-11-29; none is carried here. The four AI rows are "
                   "coded from this practice's record (receivers94.json, blind97-shown.json), with no new fetch.",
           "sources": out, "not_read": NOT_READ}
    json.dump(res, open(os.path.join(HERE, "sources98.json"), "w"), indent=1, ensure_ascii=False)
    print(len(out), "sources;", sum(s["how"] == "extraction" for s in out), "through extraction;", len(NOT_READ), "not read")


if __name__ == "__main__":
    main(sys.argv[1])
