"""Study 99, part A -- who is inside each duty (CODEBOOK99.md, part A), with the check of every quoted passage.

Usage: python3 scope99.py <directory with the downloads and text copies of 2026-11-30>
Coded by the conductor on 2026-11-30 from the texts fetched that day. The twelve duties of study 98 (eight in four
domains, four AI duties at the maker's door), one variable, `scope`: `public act` | `role` | `self-assessed`, with
`doubt` where the check (third session) must read the code again. Every passage is at most 40 words and is looked up,
whitespace collapsed, in the text copy named in SOURCES; a copy made through an extraction service is not the
publisher's bytes and is marked so. Writes scope99.json and sources99.json beside this script.
"""
import hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
CELLAR = "https://publications.europa.eu/resource/celex/"
ECFR = "https://www.ecfr.gov/api/versioner/v1/full/"
NEG = "Publications Office cellar, content negotiation (Accept: application/xhtml+xml, Accept-Language: eng), HTTP 200"

# key: (url, download, text copy, how, note)
SOURCES = {
    "av-eu-376": (CELLAR + "32014R0376", "32014R0376.xhtml", "32014R0376.txt", "direct", NEG + "; the same bytes as on 2026-11-29."),
    "av-us-830": (ECFR + "2026-11-12/title-49.xml?part=830", "av-us-830.xml", "av-us-830.txt", "direct", "eCFR, compressed response, HTTP 200; the same bytes as on 2026-11-29."),
    "med-eu-2001-83": (CELLAR + "32001L0083", "32001L0083.html", "32001L0083.txt", "direct", "Cellar, Accept: text/html, HTTP 200. Dir. 2001/83 as adopted (Art. 6(1))."),
    "med-eu-2010-84": (CELLAR + "32010L0084", "32010L0084.xhtml", "32010L0084.txt", "direct", NEG + "; Dir. 2010/84, which rewrote Art. 107."),
    "med-us-314-80": (ECFR + "2026-11-25/title-21.xml?section=314.80", "med-us-314-80.xml", "med-us-314-80.txt", "direct", "eCFR, HTTP 200; the same bytes as on 2026-11-29."),
    "med-us-314-3": (ECFR + "2026-11-25/title-21.xml?section=314.3", "med-us-314-3.xml", "med-us-314-3.txt", "direct", "eCFR, HTTP 200; the definitions of part 314."),
    "nuc-us-50-72": (ECFR + "2026-11-25/title-10.xml?section=50.72", "nuc-us-50-72.xml", "nuc-us-50-72.txt", "direct", "eCFR, HTTP 200; the same bytes as on 2026-11-29."),
    "nuc-fr-order": ("https://aida.ineris.fr/reglementation/arrete-070212-fixant-regles-generales-relatives-installations-nucleaires-base",
                     "nuc-fr-arrete.html", "nuc-fr-arrete.txt", "direct", "INERIS regulatory base, HTTP 200. The order of 7 February 2012, Art. 1.3 (definitions)."),
    "fin-eu-dora": (CELLAR + "32022R2554", "32022R2554.xhtml", "32022R2554.txt", "direct", NEG + "; the same bytes as on 2026-11-29. Arts. 2, 3, 46."),
    "fin-us-53": (ECFR + "2026-11-25/title-12.xml?part=53", "fin-us-53.xml", "fin-us-53.txt", "direct", "eCFR, HTTP 200; the same bytes as on 2026-11-29."),
    "ai-act": (CELLAR + "32024R1689", "32024R1689.xhtml", "32024R1689.txt", "direct", NEG + ". Reg. (EU) 2024/1689, Arts. 3(63), 51, 52."),
    "ai-code": ("https://ec.europa.eu/newsroom/dae/redirection/document/118119", "eu-code.pdf", "eu-code.txt", "direct",
                "HTTP 200; the Code of Practice, Safety and Security chapter, as in study 94; text by pdftotext -layout."),
    "sb53": ("https://leginfo.legislature.ca.gov/faces/billTextClient.xhtml?bill_id=202520260SB53", None, "sb53.extract.txt", "extraction",
             "Refused directly (HTTP 403), as in studies 90 and 94; read through a web-fetch service, the passages saved by hand: not byte-checkable."),
}


def Q(src, text, ref, tr=None):
    return {"src": src, "text": text, "ref": ref, "tr": tr}


def R(i, v, quotes, by=None, note=None, doubt=None, power=None):
    return {"id": i, "scope": v, "by": by, "quotes": quotes, "note": note, "doubt": doubt, "power": power or []}


ROWS = [
    R("AV-EU", "public act", [
        Q("av-eu-376", "each organisation established in a Member State which is certified or approved by the Agency shall report to the Agency", "Reg. 376/2014 Art. 4(9)"),
        Q("av-eu-376", "a person engaged in designing, manufacturing, continuous airworthiness monitoring, maintaining or modifying an aircraft, or any equipment or part thereof, under the oversight of a Member State or of the Agency", "Reg. 376/2014 Art. 4(6)(b)")],
      by="the Agency or a Member State (certificate, approval, registration, oversight)",
      note="An organisation reports what the persons of Art. 4(6) report to it; those persons fly aircraft registered in a Member State, work under a certificate, an authorisation or a state's oversight.",
      doubt="Art. 4(8) reaches any organisation established in a Member State that employs or uses those persons, and two of them (airport safety management, ground handling) are named by role only."),
    R("AV-US", "role", [
        Q("av-us-830", "Operator means any person who causes or authorizes the operation of an aircraft, such as the owner, lessee, or bailee of an aircraft.", "49 CFR 830.2"),
        Q("av-us-830", "The operator of any civil aircraft, or any public aircraft not operated by the Armed Forces or an intelligence agency of the United States, or any foreign aircraft shall immediately", "49 CFR 830.5")],
      note="Registration and airworthiness certificates exist outside part 830 and were not read; part 830 itself names the activity, not an act."),
    R("MED-EU", "public act", [
        Q("med-eu-2010-84", "Marketing authorisation holders shall record all suspected adverse reactions in the Union or in third countries which are brought to their attention", "Dir. 2001/83 Art. 107(1), as amended by Dir. 2010/84"),
        Q("med-eu-2001-83", "No medicinal product may be placed on the market of a Member State unless a marketing authorization has been issued by the competent authorities of that Member State", "Dir. 2001/83 Art. 6(1)")],
      by="the competent authority of a Member State, or the Union"),
    R("MED-US", "public act", [
        Q("med-us-314-80", "Each applicant having an approved application under § 314.50", "21 CFR 314.80(b)"),
        Q("med-us-314-3", "any person who owns an approved NDA (including a 505(b)(2) application) or ANDA", "21 CFR 314.3")],
      by="the FDA (approval of the application)"),
    R("NUC-US", "public act", [
        Q("nuc-us-50-72", "Each nuclear power reactor licensee licensed under §§ 50.21(b) or 50.22 holding an operating license under this part or a combined license under part 52 of this chapter after the Commission makes the finding under § 52.103(g)", "10 CFR 50.72(a)(1)")],
      by="the NRC (operating or combined licence)",
      note="The duty reaches a reactor licensed to operate, or under a combined licence once the Commission finds it may operate; a reactor being built or used for research stands under other permissions, not read here."),
    R("NUC-FR", "role", [
        Q("nuc-fr-order", "exploitant : personne physique ou morale exploitant une installation nucléaire de base, que sa situation soit régulière ou non, ou ayant déposé une demande d'autorisation de création prévue par l'article L. 593-7 du code de l'environnement",
          "Order of 7 February 2012, Art. 1.3",
          tr="licensee: a natural or legal person operating a basic nuclear installation, whether its situation is regular or not, or having applied for the authorisation of creation provided for by Article L. 593-7 of the environment code (this practice's translation)")],
      note="The ordinary route into the duty is the authorisation of creation (L. 593-7, not read); the definition also reaches an operator without one.",
      doubt="Coded role because the definition follows the activity 'whether its situation is regular or not'; the installation's class is set by a decree's list, not read, and nothing in the texts read leaves it to the operator's own count."),
    R("FIN-EU", "public act", [
        Q("fin-eu-dora", "crypto-asset service providers as authorised under a Regulation of the European Parliament and of the Council on markets in crypto-assets", "Reg. 2022/2554 Art. 2(1)(f)"),
        Q("fin-eu-dora", "the conditions and obligations of its authorisation", "Reg. 2022/2554 Art. 3, the definition of a critical or important function")],
      by="the competent authorities of sectoral law (Art. 46)",
      doubt="Art. 2 names categories of sectoral law, defined in Art. 3 by reference to it and supervised by the authorities of Art. 46; only point (f) names the authorisation in Art. 2 itself, and the sectoral acts were not read."),
    R("FIN-US", "public act", [
        Q("fin-us-53", "This part applies to all national banks, Federal savings associations, and Federal branches and agencies of foreign banks.", "12 CFR 53.1(c)"),
        Q("fin-us-53", "computer-security incidents that may materially and adversely affect Office of the Comptroller of the Currency (OCC)-supervised institutions", "12 CFR 53.1(b)")],
      by="the OCC (charter)",
      doubt="The charters are granted under the statutes part 53 cites as its authority (12 U.S.C.), which were not read; part 53 names the chartered kinds, not the charter."),
    R("EU4", "self-assessed", [
        Q("ai-act", "except AI models that are used for research, development or prototyping activities before they are placed on the market", "AI Act Art. 3(63)"),
        Q("ai-act", "the relevant provider shall notify the Commission without delay and in any event within two weeks after that requirement is met or it becomes known that it will be met", "AI Act Art. 52(1)")],
      note="Whether a model is a general-purpose AI model at all, or one used for research before the market, and whether its training computation passes the presumption of Art. 51(2), turn on facts the provider holds; the first word is the provider's notification.",
      power=[Q("ai-act", "The Commission may designate a general-purpose AI model as presenting systemic risks, ex officio or following a qualified alert from the scientific panel", "AI Act Art. 52(4)"),
             Q("ai-act", "The Commission shall ensure that a list of general-purpose AI models with systemic risk is published and shall keep that list up to date", "AI Act Art. 52(6)")],
      doubt="A public act exists (a designation, a published list), but it reaches only a general-purpose AI model, which the definition excludes while it is used for research before the market: the case's scope condition."),
    R("COP3", "self-assessed", [
        Q("ai-code", "Safety and Security Chapter (“Chapter”) is only relevant for providers of general-purpose AI models with systemic risk and not AI systems.", "Code of Practice, Safety and Security chapter, principle (b)"),
        Q("ai-act", "except AI models that are used for research, development or prototyping activities before they are placed on the market", "AI Act Art. 3(63)")],
      note="The Code binds its signatories, whose signatures are their own acts; what it binds them on is the models the AI Act classes, as for EU4.",
      doubt="Signing is a public act of the maker's own, not of a public body; the models it reaches are classed as for EU4."),
    R("CA4", "self-assessed", [
        Q("sb53", "“Frontier developer” means a person who has trained, or initiated the training of, a frontier model, with respect to which the person has used, or intends to use, at least as much computing power", "Bus. & Prof. Code § 22757.11(h)"),
        Q("sb53", "The extent to which a person will be able to determine, before beginning to train or deploy a foundation model, whether that person will be subject to the definition as a frontier developer", "Bus. & Prof. Code § 22757.14(b)(3)")],
      note="The law asks the Department of Technology to weigh how far a person can determine for itself whether it is a frontier developer: the determination is the developer's, from computation only it has counted. No text read gives the Office of Emergency Services an act that fixes it."),
    R("CA5", "self-assessed", [
        Q("sb53", "“Frontier developer” means a person who has trained, or initiated the training of, a frontier model, with respect to which the person has used, or intends to use, at least as much computing power", "Bus. & Prof. Code § 22757.11(h)")],
      note="The same definition as CA4."),
]


def norm(s):
    s = re.sub(r"-\s*\n\s*", "-", s)
    s = re.sub(r"\s+", " ", s)
    return s.strip()


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def main(d):
    texts = {k: norm(open(os.path.join(d, v[2]), encoding="utf-8", errors="replace").read()) for k, v in SOURCES.items()}
    items = []
    for r in ROWS:
        for part in ("quotes", "power"):
            for q in r[part]:
                t = norm(q["text"])
                items.append({"id": r["id"], "part": part, "src": q["src"], "found": t in texts[q["src"]],
                              "words": len(t.split()), "byte_checkable": SOURCES[q["src"]][3] != "extraction"})
    src = [{"key": k, "url": v[0], "fetched": "2026-11-30", "how": v[3],
            "sha256_as_downloaded": {v[1]: sha(os.path.join(d, v[1]))} if v[1] else None,
            "text_read": v[2], "sha256_text_read": sha(os.path.join(d, v[2])), "note": v[4]} for k, v in SOURCES.items()]
    json.dump({"what": "The texts of study 99, part A (session 297), fetched on 2026-11-30; none is carried here.",
               "sources": src}, open(os.path.join(HERE, "sources99.json"), "w"), indent=1, ensure_ascii=False)
    res = {"what": "Study 99, part A (session 297): who is inside each of the twelve duties, coded by CODEBOOK99.md.",
           "rows": ROWS, "quotes": {"n": len(items), "found": sum(i["found"] for i in items),
                                    "over_40_words": sum(i["words"] > 40 for i in items),
                                    "not_byte_checkable": sum(not i["byte_checkable"] for i in items), "items": items}}
    json.dump(res, open(os.path.join(HERE, "scope99.json"), "w"), indent=1, ensure_ascii=False)
    print(res["quotes"]["found"], "of", res["quotes"]["n"], "found;", res["quotes"]["over_40_words"], "over 40;",
          res["quotes"]["not_byte_checkable"], "not byte-checkable")
    for i in items:
        if not i["found"] or i["words"] > 40:
            print("  ", i)


if __name__ == "__main__":
    main(sys.argv[1])
