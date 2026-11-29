"""Study 98 -- who holds the doubt where a duty to report early word works (CODEBOOK98.md).

Coded by the conductor on 2026-11-29 from the texts as fetched that day (sources98.json). Eight duties: four domains
(aviation, medicines, nuclear power, finance), the European Union and the United States federal level, one duty each,
as fixed in the codebook; then the four AI duties at the maker's door of step 7, coded by the same variables from
passages already in this practice's record, with no new fetch.

Every code other than no / none / none found / not said rests on its quoted passages (each at most 40 words, verbatim,
checked by check_quotes98.py against the local copy named in LOCAL). A negative code rests on the search recorded in
`searched`. `doubt` marks a code the check (third session) must read again. French passages are quoted in French with
this practice's translation beside them (`tr`), marked as such.

Two rulings of this session, not of the codebook, named here and on the page:
  1. `doubt_on`: a doubt rule settles either whether the event is of the reportable kind (`reportability`) or whether
     the reporter's product or system caused it (`cause`). The codebook's three forms do not tell these apart; the
     step's question is about the first, so both counts are reported.
  2. `consult`: two texts invite a reporter in doubt to ask the receiver, without saying that the receiver's answer
     settles it. That is not a say before (`say_before: no`), and it is not a rule that the event is to be reported;
     it is recorded beside `say_before`, and P171 is reported with and without it.
"""

# key -> (local file, how it was read). "record": a file of this practice's own record, path from the repository root.
LOCAL = {
    "av-eu-376": ("av-eu-376.txt", "direct"),
    "av-eu-1018": ("av-eu-1018.txt", "direct"),
    "av-eu-gm": ("av-eu-ear.txt", "direct"),
    "av-us-830": ("av-us-830.txt", "direct"),
    "pub-ntsb": ("pub-ntsb.txt", "direct"),
    "med-eu-2001-83": ("32001L0083.txt", "direct"),
    "med-eu-2010-84": ("med-eu-2010-84.txt", "direct"),
    "med-eu-1235": ("med-eu-1235.txt", "direct"),
    "med-eu-gvp6": ("med-eu-gvp6.txt", "direct"),
    "pub-adrreports": ("pub-adrreports.txt", "direct"),
    "med-us-314-80": ("med-us-314-80.txt", "direct"),
    "pub-aems": ("pub-faers.txt", "direct"),
    "nuc-us-50-72": ("nuc-us-50-72.txt", "direct"),
    "nuc-us-50-110": ("nuc-us-50-110.txt", "direct"),
    "nuc-us-50-111": ("nuc-us-50-111.txt", "direct"),
    "nuc-us-nureg1022": ("nuc-us-nureg1022.extract.txt", "extraction"),
    "pub-nrc-enr": ("nuc-us-enr.extract.txt", "extraction"),
    "nuc-fr-code": ("nuc-fr-l591-5.extract.txt", "extraction"),
    "nuc-fr-order": ("nuc-fr-arrete.txt", "direct"),
    "nuc-fr-guide": ("nuc-fr-guide-full.txt", "direct"),
    "nuc-eu-2014-87": ("nuc-eu-2014-87.txt", "direct"),
    "fin-eu-dora": ("fin-eu-dora.txt", "direct"),
    "fin-eu-1772": ("fin-eu-1772.txt", "direct"),
    "fin-eu-301": ("fin-eu-301.txt", "direct"),
    "fin-us-53": ("fin-us-53.txt", "direct"),
    "fin-us-preamble": ("fin-us-fr.txt", "direct"),
    "rec-blind97": ("artifacts/cycle-019/on-receipt/blind97-shown.json", "record"),
    "rec-receivers94": ("artifacts/cycle-019/on-receipt/receivers94.json", "record"),
}

VARS = ["trigger", "residual", "list_set_by", "say_before", "doubt_rule", "clock", "sanction", "public", "asked_visible"]
DOUBT_TERMS = "doubt, uncertain, unsure, err on, conservative, suspect, retract, withdraw"


def Q(src, text, ref, tr=None):
    return {"src": src, "text": text, "ref": ref, "tr": tr}


def C(v, quotes=None, note=None, doubt=None, **extra):
    c = {"v": v, "quotes": quotes or [], "note": note, "doubt": doubt}
    c.update(extra)
    return c


def D(i, domain, jur, duty, reporter, receiver, codes, searched, kind="domain", note=None):
    missing = [k for k in VARS if k not in codes]
    assert not missing, (i, missing)
    return {"id": i, "kind": kind, "domain": domain, "jurisdiction": jur, "duty": duty, "reporter": reporter,
            "receiver": receiver, "codes": codes, "searched": searched, "note": note}


NO_AFTER = "no public trace of a single report to leave"

DUTIES = [
    # ---------------- aviation ----------------
    D("AV-EU", "aviation", "EU", "occurrence reporting by the organisation", "the organisation (operator, maintenance, air navigation, aerodrome)",
      "the competent authority of the Member State (or the Agency)", {
          "trigger": C("fixed", [Q("av-eu-376", "Occurrences which may represent a significant risk to aviation safety and which fall into the following categories shall be reported", "Reg. 376/2014 Art. 4(1)")],
                       note="The categories of Art. 4(1) are filled by the Commission's list (Impl. Reg. 2015/1018, its annexes I to V)."),
          "residual": C("yes", [Q("av-eu-gm", "Regulation 2015/1018 also includes situations in which a judgement has to be made by the reporter to assess whether the aircraft or its occupants have or might have been endangered.", "Guidance material to Reg. 376/2014")],
                        note="And the duty itself is bounded by 'may represent a significant risk' (Art. 4(1))."),
          "list_set_by": C("regulator", [Q("av-eu-376", "The Commission shall, by means of implementing acts, adopt a list classifying occurrences to be referred to when reporting occurrences pursuant to paragraph 1.", "Reg. 376/2014 Art. 4(5)")]),
          "say_before": C("no", note="No text read gives the authority or the Agency a ruling on a given occurrence before it is reported; the authority analyses what it receives (Art. 13)."),
          "doubt_rule": C("yes", [Q("av-eu-gm", "In situations where the reporter is aware about an occurrence and suspects it is reportable but cannot determine it with certainty, he/she is expected to report it.", "Guidance material to Reg. 376/2014, 'Key principle'")],
                          form="report when in doubt", doubt_on="reportability",
                          note="Guidance, not the Regulation; the Regulation's text holds none of the search terms."),
          "clock": C("72 hours from awareness", [Q("av-eu-376", "no later than 72 hours after becoming aware of the occurrence", "Reg. 376/2014 Art. 4(8)")],
                     hours=72, start="discovery or awareness"),
          "sanction": C("delegated", [Q("av-eu-376", "Member States shall lay down the rules on penalties applicable to infringements of this Regulation.", "Reg. 376/2014 Art. 21")]),
          "public": C("aggregate", [Q("av-eu-376", "contain aggregated and anonymised information on the type of occurrences", "Reg. 376/2014 Art. 13(11)(a)"),
                                    Q("av-eu-376", "Member States may also publish anonymised occurrence reports and risk analysis outcomes.", "Reg. 376/2014 Art. 13(12)")],
                      note="A yearly safety review of totals is owed; single reports may be published, and nothing requires it. Confidentiality: Art. 15(1)."),
          "asked_visible": C("no", note=NO_AFTER),
      }, "Reg. 376/2014 Arts. 2, 4, 7, 13-16, 21 read; Impl. Reg. 2015/1018 annexes read for the list; guidance material (EASA Easy Access Rules, December 2022) searched. Doubt terms (" + DOUBT_TERMS + ") in all three: none in the Regulation; 'suspect' once in 2015/1018 (parts of suspect origin); the guidance as quoted."),

    D("AV-US", "aviation", "US", "immediate notification of accidents and serious incidents", "the operator of the aircraft",
      "the National Transportation Safety Board", {
          "trigger": C("fixed", [Q("av-us-830", "(a) An aircraft accident or any of the following listed serious incidents occur:", "49 CFR 830.5(a)")],
                       note="Accident, serious injury and substantial damage are defined in 830.2; the serious incidents are listed in 830.5(a)(1)-(13)."),
          "residual": C("yes", [Q("av-us-830", "Substantial damage means damage or failure which adversely affects the structural strength, performance, or flight characteristics of the aircraft, and which would normally require major repair or replacement of the affected component.", "49 CFR 830.2"),
                                Q("av-us-830", "necessary to avert a substantial risk of collision", "49 CFR 830.5(a)(10)")]),
          "list_set_by": C("regulator", note="A rule of the receiver itself (the Board's regulations, 49 CFR chapter VIII).", doubt="The authority under which the Board issues part 830 was not read."),
          "say_before": C("no"),
          "doubt_rule": C("no"),
          "clock": C("immediately, from occurrence", [Q("av-us-830", "shall immediately, and by the most expeditious means available, notify the nearest National Transportation Safety Board (NTSB) office", "49 CFR 830.5")],
                     hours=0, start="occurrence", label="immediately",
                     note="'When' an accident or a listed incident 'occur[s]': the clock is the occurrence, with no hours."),
          "sanction": C("none found", note="Part 830 names no penalty. The statute that might (49 U.S.C. 1155) was sought and refused (HTTP 404); it is outside the fixed corpus and was not read."),
          "public": C("single", [Q("pub-ntsb", "CAROL (Case Analysis and Reporting Online) allows you to search investigations and recommendations data across all modes.", "NTSB, data and statistics page")],
                      doubt="What is open to search is the investigation a notification may open, not the notification itself; how many notifications open none is not said on the page."),
          "asked_visible": C("not said"),
      }, "49 CFR part 830 read whole (830.1-830.15). Doubt terms (" + DOUBT_TERMS + "): none. 'penalt', 'violat', 'enforce': none."),

    # ---------------- medicines ----------------
    D("MED-EU", "medicines", "EU", "serious suspected adverse reactions within 15 days", "the marketing-authorisation holder",
      "EudraVigilance (the Agency's database)", {
          "trigger": C("fixed", [Q("med-eu-2001-83", "Serious adverse reaction: An adverse reaction which results in death, is life-threatening, requires inpatient hospitalisation or prolongation of existing hospitalisation, results in persistent or significant disability or incapacity, or is a congenital anomaly/birth defect.", "Dir. 2001/83 Art. 1(12)")]),
          "residual": C("yes", [Q("med-eu-gvp6", "Medical judgement should be exercised in deciding whether other situations should be considered serious.", "GVP Module VI (Rev 2), VI.A.2.4")],
                        note="And 'significant disability' in the definition itself."),
          "list_set_by": C("legislator", note="The outcomes are written into the Directive (Art. 1(12))."),
          "say_before": C("no", [Q("med-eu-gvp6", "In case of doubt, the management of individual safety reports should be clarified with the concerned competent authority in the Member State.", "GVP Module VI (Rev 2), VI.C.1.2.1")],
                          consult=True, note="A consult, and only for reports from studies; nothing says the authority's answer settles it.",
                          doubt="The consult is coded as no say before (ruling 2)."),
          "doubt_rule": C("yes", [Q("med-eu-2010-84", "The suspicion of an adverse drug reaction, meaning that there is at least a reasonable possibility of there being a causal relationship between a medicinal product and an adverse event, should be sufficient reason for reporting.", "Dir. 2010/84 recital 5"),
                                  Q("med-eu-gvp6", "if an event is spontaneously reported, even if the relationship is unknown or unstated, it meets the definition of an adverse reaction.", "GVP Module VI (Rev 2), VI.A.2.1.1")],
                          form="report what is suspected", doubt_on="cause",
                          note="The doubt settled is the cause, not the seriousness. A nullification route exists for a report later found erroneous (GVP VI.B.7.2)."),
          "clock": C("15 days from knowledge", [Q("med-eu-2010-84", "within 15 days following the day on which the marketing authorisation holder concerned gained knowledge of the event", "Dir. 2001/83 Art. 107(3), as amended by Dir. 2010/84")],
                     hours=360, start="discovery or awareness"),
          "sanction": C("delegated", [Q("med-eu-2010-84", "subject to effective, proportionate and dissuasive penalties", "Dir. 2001/83 Art. 102, as amended by Dir. 2010/84")]),
          "public": C("single", [Q("pub-adrreports", "Online access to suspected side-effect reports", "adrreports.eu, home page")],
                      note="The law asks only for totals: Reg. 726/2004 Art. 24(2) as amended by Reg. 1235/2010.",
                      law=[Q("med-eu-1235", "shall be made publicly accessible in an aggregated format together with an explanation of how to interpret the data", "Reg. 726/2004 Art. 24, as amended by Reg. 1235/2010")],
                      doubt="The law says aggregated; the receiver's page offers reports to search. Whether a single case can be read there was not seen: the search itself was not opened."),
          "asked_visible": C("not said", note="GVP VI.B.7.2 lets a report found erroneous be nullified; whether a nullified case leaves a public trace is not said."),
      }, "Dir. 2001/83 Arts. 1(11)-(12), 101-107, 111, 116 read (as amended by Dir. 2010/84); Reg. 726/2004 Art. 24 as amended by Reg. 1235/2010; GVP Module VI searched. Doubt terms (" + DOUBT_TERMS + "): 'doubt' once in GVP VI (as quoted); 'suspect' throughout, as the name of the reportable event; 'withdraw' only of authorisations."),

    D("MED-US", "medicines", "US", "15-day alert reports", "the applicant (holder of the approved application)",
      "the Food and Drug Administration", {
          "trigger": C("fixed", [Q("med-us-314-80", "Serious adverse drug experience. Any adverse drug experience occurring at any dose that results in any of the following outcomes:", "21 CFR 314.80(a)")],
                       note="The alert report is owed for experiences both serious and unexpected (314.80(c)(1)(i))."),
          "residual": C("yes", [Q("med-us-314-80", "based upon appropriate medical judgment, they may jeopardize the patient", "21 CFR 314.80(a)")]),
          "list_set_by": C("regulator", note="A rule of the receiver (21 CFR, the agency's regulations)."),
          "say_before": C("no"),
          "doubt_rule": C("yes", [Q("med-us-314-80", "Any adverse event associated with the use of a drug in humans, whether or not considered drug related", "21 CFR 314.80(a)"),
                                  Q("med-us-314-80", "does not necessarily reflect a conclusion by the applicant or FDA that the report or information constitutes an admission that the drug caused or contributed to an adverse effect.", "21 CFR 314.80(l)")],
                          form="report what is suspected", doubt_on="cause",
                          doubt="The definition settles the doubt on cause by reaching every event 'whether or not considered drug related'; the text does not use the word 'suspected' for it."),
          "clock": C("15 calendar days from receipt", [Q("med-us-314-80", "as soon as possible but no later than 15 calendar days from initial receipt of the information by the applicant", "21 CFR 314.80(c)(1)(i)")],
                     hours=360, start="discovery or awareness"),
          "sanction": C("named", [Q("med-us-314-80", "FDA may withdraw approval of the application and, thus, prohibit continued marketing of the drug product", "21 CFR 314.80(k)")]),
          "public": C("single", [Q("pub-aems", "expand access of AEMS data to the general public to search for information related to human adverse events reported to the FDA by the pharmaceutical industry", "FDA, AEMS public dashboard page"),
                                 Q("pub-aems", "For any given report, there is no certainty that a suspected drug caused the event.", "FDA, AEMS public dashboard page")],
                      note="The page was renamed: formerly the FAERS public dashboard."),
          "asked_visible": C("not said"),
      }, "21 CFR 314.80 read whole. Doubt terms (" + DOUBT_TERMS + "): 'suspect' once (a form field), 'withdraw' only of approval. The FDA's guidance on postmarketing reporting could not be fetched (HTTP 404 at both addresses tried) and is not coded."),

    # ---------------- nuclear power ----------------
    D("NUC-US", "nuclear power", "US", "immediate notification of non-emergency events (1, 4 or 8 hours)", "the licensee",
      "the Nuclear Regulatory Commission (Operations Center)", {
          "trigger": C("fixed", [Q("nuc-us-50-72", "within eight hours of the occurrence of any of the following", "10 CFR 50.72(b)(3)")],
                       note="Three lists, by hours: 50.72(b)(1) one hour, (b)(2) four hours, (b)(3) eight hours."),
          "residual": C("yes", [Q("nuc-us-50-72", "seriously degraded", "10 CFR 50.72(b)(3)(ii)(A)"),
                                Q("nuc-us-50-72", "unanalyzed condition that significantly degrades plant safety", "10 CFR 50.72(b)(3)(ii)(B)"),
                                Q("nuc-us-nureg1022", "the use of engineering judgment is involved in determining reportability.", "NUREG-1022, section 2.1")]),
          "list_set_by": C("regulator", note="A rule of the receiver (10 CFR, the Commission's regulations)."),
          "say_before": C("no"),
          "doubt_rule": C("yes", [Q("nuc-us-nureg1022", "If a licensee makes a 10 CFR 50.72 ENS notification and later determines that the event or condition was not reportable, the licensee should call the NRC Operations Center on the ENS telephone to retract the notification", "NUREG-1022, section 4.2.3")],
                          form="report and retract", doubt_on="reportability",
                          note="Read through an extraction service (the NRC refused direct fetches): not byte-checkable."),
          "clock": C("8 hours from occurrence (1, 4 or 8)", [Q("nuc-us-50-72", "within one hour of the occurrence", "10 CFR 50.72(b)(1)"),
                                                            Q("nuc-us-50-72", "within four hours of the occurrence", "10 CFR 50.72(b)(2)")],
                     hours=8, start="occurrence", inner=[1, 4]),
          "sanction": C("named", [Q("nuc-us-50-111", "provides for criminal sanctions for willful violation of, attempted violation of, or conspiracy to violate, any regulation issued under sections 161b, 161i, or 161o of the Act", "10 CFR 50.111(a)"),
                                  Q("nuc-us-50-110", "The Commission may obtain an injunction or other court order to prevent a violation", "10 CFR 50.110(a)")],
                      note="50.72 is not among the provisions 50.111(b) excepts from criminal sanction."),
          "public": C("single", [Q("pub-nrc-enr", "Event Notification Reports. Yearly indexes of licensee event reports, plus raw data file and data dictionary downloads.", "NRC, event notification reports page")],
                      note="Read through an extraction service: not byte-checkable."),
          "asked_visible": C("yes", [Q("nuc-us-nureg1022", "A retracted ENS report is retained in the ENS database, along with the retraction.", "NUREG-1022, section 2.8"),
                                     Q("pub-nrc-enr", "the NRC non-emergency 10CFR50.72(b)(3)(v)(D) report was not required and the NRC event report 57804 can be retracted", "NRC event notification report, raw data (a retraction of July 2025)")],
                             note="A published retraction: the public can read that the question was asked and answered no."),
      }, "10 CFR 50.72 read whole, 50.73 for reference, 50.110-50.111; NUREG-1022 sections 2.1, 2.8, 4.2.3 through an extraction service. Doubt terms (" + DOUBT_TERMS + ") in 50.72: none; NUREG-1022 whole not searched (refused directly)."),

    D("NUC-FR", "nuclear power", "France (for the EU)", "declaration of significant events", "the licensee (exploitant)",
      "the nuclear safety authority (now ASNR)", {
          "trigger": C("fixed", [Q("nuc-fr-order", "événement significatif : écart présentant une importance particulière, selon des critères précisés par l'Autorité de sûreté nucléaire", "Order of 7 February 2012, Art. 1.3",
                                   tr="significant event: a deviation of particular importance, according to criteria specified by the Nuclear Safety Authority")],
                       note="The law's own trigger is open ('de nature à porter une atteinte significative', Code de l'environnement L591-5); the order hands it to the authority's criteria, set out in its guide (annexes 5 to 9)."),
          "residual": C("yes", [Q("nuc-fr-guide", "Critère 10 - Tout autre événement susceptible d’affecter la sûreté de l’installation jugé significatif par l'exploitant ou par l'Autorité de sûreté nucléaire.", "Guide on the declaration of significant events, annex 5, criterion 10",
                                  tr="Criterion 10 - Any other event liable to affect the safety of the installation judged significant by the licensee or by the Nuclear Safety Authority.")]),
          "list_set_by": C("regulator", [Q("nuc-fr-guide", "l’Autorité de sûreté nucléaire définit les critères de déclaration aux pouvoirs publics des événements jugés significatifs", "Guide, introduction",
                                           tr="the Nuclear Safety Authority defines the criteria for declaring to the public authorities the events judged significant")]),
          "say_before": C("yes", [Q("nuc-fr-guide", "Critère 10 - Tout autre événement susceptible d’affecter la sûreté de l’installation jugé significatif par l'exploitant ou par l'Autorité de sûreté nucléaire.", "Guide, annex 5, criterion 10",
                                    tr="Criterion 10 - Any other event liable to affect the safety of the installation judged significant by the licensee or by the Nuclear Safety Authority.")],
                          note="The catch-all lets the authority judge a given event significant, which makes it one to declare. After a declaration the authority also settles the criterion and the INES level (shown below as after the report).",
                          doubt="The guide does not say when or how the authority's judgement reaches the licensee; coded as a say before because the judgement sets the duty off for that event, not because a procedure for it was found.",
                          say_after=[Q("nuc-fr-guide", "En cas de désaccord sur le domaine de déclaration ou le critère proposé, l’Autorité de sûreté nucléaire notifie au déclarant le domaine et le critère qu’elle considère applicables", "Guide, section VII.4",
                                       tr="In case of disagreement on the domain of declaration or the criterion proposed, the Authority notifies the declarant of the domain and criterion it considers applicable")]),
          "doubt_rule": C("no", note="The guide sends the declaration before the facts are known, which is a rule on timing, not on doubt over reportability.",
                          near=[Q("nuc-fr-guide", "La déclaration doit parvenir aux destinataires, même en l’absence des premiers résultats des investigations", "Guide, section VII.2",
                                  tr="The declaration must reach the addressees even in the absence of the first results of the investigations")],
                          doubt="Read again: the check may count this as 'report what is suspected'."),
          "clock": C("2 working days from detection", [Q("nuc-fr-guide", "Hors situation d’urgence avérée, un délai de 2 jours ouvrés suivant la détection de l’événement est toléré.", "Guide, section VI",
                                                        tr="Outside a confirmed emergency, a delay of 2 working days following the detection of the event is tolerated.")],
                     hours=48, start="discovery or awareness",
                     note="Working days x 24 = 48 hours (up to 96 calendar hours over a weekend). The law and the order say only 'dans les meilleurs délais' (as soon as possible)."),
          "sanction": C("named", [Q("nuc-fr-code", "Est puni d'un an d'emprisonnement et de 15 000 € d'amende le fait pour l'exploitant", "Code de l'environnement L596-11 V",
                                    tr="Punishable by one year's imprisonment and a fine of EUR 15,000 is the licensee's failure"),
                                  Q("nuc-fr-code", "de ne pas faire les déclarations prescrites par l'article L. 591-5", "Code de l'environnement L596-11 V",
                                    tr="to make the declarations prescribed by Article L. 591-5")],
                      note="Read through an extraction service (Légifrance refused direct fetches): not byte-checkable."),
          "public": C("single", [Q("nuc-fr-guide", "Tous les événements significatifs* classés au niveau 1 et au-dessus font systématiquement l’objet d’une information publiée sur le site Internet de l’Autorité de sûreté nucléaire.", "Guide, section on the INES scale",
                                   tr="All significant events classed at level 1 and above are systematically the subject of a notice published on the website of the Nuclear Safety Authority.")],
                      note="Level 0 events are not systematically made public (same section).",
                      doubt="Single by the guide, for level 1 and above only; the authority's news page opened on 2026-11-29 showed no incident notice."),
          "asked_visible": C("not said", note="The guide names no withdrawal of a declaration; on disagreement the authority sets the criterion and the INES level (sections VII.3-4)."),
      }, "Code de l'environnement L591-5 and L596-11 through an extraction service; the order of 7 February 2012 read (Arts. 1.3, 2.6.4, 2.6.5); the authority's guide (36 pages) read whole. Doubt terms in French (doute, incertain, retrait, retir, annul, déclass, requalif, conservat): none in guide or order bearing on declaration. Union law: Dir. 2009/71/Euratom as amended by Dir. 2014/87 searched: Art. 8b names a licensee's duty to report to the regulator but sets no list or clock; the Union sets none on the operator."),

    # ---------------- finance ----------------
    D("FIN-EU", "finance", "EU", "major ICT-related incidents", "the financial entity",
      "the competent authority", {
          "trigger": C("fixed", [Q("fin-eu-1772", "An incident shall be considered a major incident for the purposes of Article 19(1) of Regulation (EU) 2022/2554 where it has affected critical services", "Del. Reg. 2024/1772 Art. 8(1)")],
                       note="Plus one of the thresholds of Art. 9 (numbers of clients, hours of downtime, Member States, euros)."),
          "residual": C("yes", [Q("fin-eu-1772", "has or will have an adverse impact on the implementation of the business objectives", "Del. Reg. 2024/1772 Art. 9(5)(a)")],
                        note="A judgement, not a number, inside the data-loss threshold."),
          "list_set_by": C("regulator", [Q("fin-eu-dora", "including materiality thresholds for determining major ICT-related incidents", "Reg. 2022/2554 Art. 18(3)(a)")],
                           note="Regulatory technical standards drafted by the supervisory authorities and adopted by the Commission."),
          "say_before": C("no", [Q("fin-eu-dora", "Financial entities shall classify ICT-related incidents and shall determine their impact based on the following criteria", "Reg. 2022/2554 Art. 18(1)")],
                          note="The classification is the entity's own."),
          "doubt_rule": C("no", note="The time-limits act lets an entity later reclassify a reported incident as non-major, a correction, not a rule that a doubtful incident is to be reported."),
          "clock": C("24 hours from awareness (4 from classification)", [Q("fin-eu-301", "within four hours from the classification of the ICT-related incident as a major ICT-related incident and no later than 24 hours from the moment the financial entity has become aware of the ICT-related incident", "Del. Reg. 2025/301 Art. 5(1)(a)")],
                     hours=24, start="discovery or awareness", inner=[4]),
          "sanction": C("delegated", [Q("fin-eu-dora", "Member States shall lay down rules establishing appropriate administrative penalties and remedial measures for breaches of this Regulation", "Reg. 2022/2554 Art. 50(3)")]),
          "public": C("aggregate", [Q("fin-eu-dora", "on an anonymised and aggregated basis, report yearly on major ICT-related incidents", "Reg. 2022/2554 Art. 22(2)")]),
          "asked_visible": C("no", note=NO_AFTER),
      }, "Reg. 2022/2554 Arts. 17-20, 22, 50 read; Del. Regs. 2024/1772 and 2025/301 read whole. Doubt terms (" + DOUBT_TERMS + "): 'doubt' and 'uncertain' once each in the Regulation's recitals on sharing information among entities, not on reporting; none in the two delegated acts. No guidance named (the receiver's pages point to none)."),

    D("FIN-US", "finance", "US", "computer-security incident notification within 36 hours", "the banking organisation",
      "its primary federal regulator (the OCC's text of the joint rule)", {
          "trigger": C("open", [Q("fin-us-53", "Notification incident is a computer-security incident that has materially disrupted or degraded, or is reasonably likely to materially disrupt or degrade", "12 CFR 53.2(b)(7)")],
                       note="Materially, as applied to operations, business lines or the financial stability of the United States; no list or threshold fixes it."),
          "residual": C("—", note="Not applicable: the trigger is open."),
          "list_set_by": C("—"),
          "say_before": C("no", [Q("fin-us-preamble", "If a banking organization is in doubt as to whether it is experiencing a notification incident for purposes of notifying its primary Federal regulator, the agencies encourage it to contact its regulator.", "Final rule, preamble, 86 FR 66424 (2021)")],
                          consult=True, note="A consult; nothing says the regulator's answer settles it.",
                          doubt="Coded as no say before (ruling 2)."),
          "doubt_rule": C("yes", [Q("fin-us-preamble", "may file a notification, from time to time, upon a mistaken determination that a notification incident has occurred, and the agencies generally do not expect to take supervisory action in such situations.", "Final rule, preamble"),
                                  Q("fin-us-preamble", "may update its original notification if it later determines that its initial assessments were incorrect or overcautious.", "Final rule, preamble")],
                          form="report and retract", doubt_on="reportability",
                          doubt="The preamble tolerates a mistaken notice and its later correction; with the consult above it leans toward the report, but no sentence says to report when in doubt."),
          "clock": C("36 hours from determination", [Q("fin-us-53", "no later than 36 hours after the banking organization determines that a notification incident has occurred.", "12 CFR 53.3")],
                     hours=36, start="determination",
                     note="The only clock of the eight that starts at the reporter's own conclusion."),
          "sanction": C("none found", note="Part 53 names none; the agencies' general enforcement powers lie in statutes outside the corpus."),
          "public": C("none", [Q("fin-us-preamble", "The notifications, and any information related to the incident, would be subject to the agencies’ confidentiality rules.", "Final rule, preamble")]),
          "asked_visible": C("no", note=NO_AFTER),
      }, "12 CFR part 53 read whole; the joint rule's preamble (govinfo PDF) searched. Doubt terms (" + DOUBT_TERMS + "): as quoted, plus 'uncertain' and 'conservative' in the agencies' discussion of comments and of their own estimates; none in part 53."),
]

# ---------------- the four AI duties at the maker's door (step 7), from this practice's record ----------------
AI_SEARCHED = ("Not searched anew: coded from the passages of step 7 (blind97-shown.json, receivers94.json) and its "
               "finding that every open condition at the maker's door is settled by 'the sender' or 'not said' (codes97.json).")
AI = [
    D("EU4", "AI", "EU", "AI Act: report a serious incident", "the provider of a model with systemic risk", "the AI Office", {
        "trigger": C("fixed", [Q("rec-blind97", "‘serious incident’ means an incident or malfunctioning of an AI system that directly or indirectly leads to any of the following: (a) the death of a person, or serious harm to a person’s health;", "AI Act Art. 3(49)")]),
        "residual": C("yes", [Q("rec-blind97", "(d) serious harm to property or the environment;", "AI Act Art. 3(49)(d)")]),
        "list_set_by": C("legislator"),
        "say_before": C("no"), "doubt_rule": C("no"),
        "clock": C("without undue delay", [Q("rec-blind97", "keep track of, document, and report, without undue delay, to the AI Office and, as appropriate, to national competent authorities, relevant information about serious incidents", "AI Act Art. 55(1)(c)")],
                   hours=None, start="not said", label="no hours"),
        "sanction": C("named", [Q("rec-receivers94", "The Commission may impose on providers of general-purpose AI models fines not exceeding 3 % of their annual total worldwide turnover in the preceding financial year or EUR 15 000 000, whichever is higher.", "AI Act Art. 101(1)(a)")]),
        "public": C("none", [Q("rec-receivers94", "Any information or documentation obtained pursuant to this Article, including trade secrets, shall be treated in accordance with the confidentiality obligations set out in Article 78.", "AI Act Art. 55(3)")]),
        "asked_visible": C("no", note=NO_AFTER),
    }, AI_SEARCHED, kind="ai"),
    D("COP3", "AI", "EU", "Code of Practice: report a serious cybersecurity breach", "a signatory", "the AI Office", {
        "trigger": C("open", [Q("rec-blind97", "a serious cybersecurity breach, including the (self-)exfiltration of model weights and cyberattacks", "Code of Practice, Safety and Security, Measure 9.3")]),
        "residual": C("—", note="Not applicable: the trigger is open."),
        "list_set_by": C("—"),
        "say_before": C("no"),
        "doubt_rule": C("yes", [Q("rec-blind97", "or if the Signatories establish or suspect with reasonable likelihood such a causal relationship between their model and the breach", "Code of Practice, Measure 9.3")],
                        form="report what is suspected", doubt_on="cause"),
        "clock": C("5 days from awareness of involvement", [Q("rec-blind97", "not later than five days after the Signatories become aware of the involvement of their model in the incident", "Code of Practice, Measure 9.3")],
                   hours=120, start="discovery or awareness"),
        "sanction": C("none found", note="The Code names nothing; the Act's own duty and fine stand under EU4 (step 7)."),
        "public": C("none"),
        "asked_visible": C("no", note=NO_AFTER),
    }, AI_SEARCHED, kind="ai"),
    D("CA4", "AI", "US (California)", "SB 53: report a critical safety incident", "a frontier developer", "the Office of Emergency Services", {
        "trigger": C("fixed", [Q("rec-blind97", "A frontier model that uses deceptive techniques against the frontier developer to subvert the controls or monitoring of its frontier developer", "Bus. & Prof. Code § 22757.11 (critical safety incident, item d)")],
                     note="The item of the definition that step 7 read against the maker's words; the other items name harms."),
        "residual": C("yes", [Q("rec-blind97", "in a manner that demonstrates materially increased catastrophic risk", "Bus. & Prof. Code § 22757.11")]),
        "list_set_by": C("legislator"),
        "say_before": C("no"), "doubt_rule": C("no"),
        "clock": C("15 days from discovery", [Q("rec-blind97", "within 15 days of discovering the critical safety incident", "Bus. & Prof. Code § 22757.13(c)(1)")],
                   hours=360, start="discovery or awareness"),
        "sanction": C("named", [Q("rec-receivers94", "does not exceed one million dollars ($1,000,000) per violation", "Bus. & Prof. Code § 22757.15")]),
        "public": C("aggregate", [Q("rec-receivers94", "the Office of Emergency Services shall produce a report with anonymized and aggregated information about critical safety incidents", "Bus. & Prof. Code § 22757.13(g)(1)")],
                    note="From 2027; transmitted to the Legislature and the Governor, not said to be published. The reports themselves are exempt from the Public Records Act (§ 22757.13(f))."),
        "asked_visible": C("no", note=NO_AFTER),
    }, AI_SEARCHED, kind="ai"),
    D("CA5", "AI", "US (California)", "SB 53: disclose imminent danger within 24 hours", "a frontier developer", "an appropriate authority (law enforcement or public safety)", {
        "trigger": C("fixed", [Q("rec-blind97", "If a frontier developer discovers that a critical safety incident poses an imminent risk of death or serious physical injury, the frontier developer shall disclose that incident within 24 hours to an authority", "Bus. & Prof. Code § 22757.13(c)(2)")]),
        "residual": C("yes", [Q("rec-blind97", "poses an imminent risk of death or serious physical injury", "Bus. & Prof. Code § 22757.13(c)(2)")]),
        "list_set_by": C("legislator"),
        "say_before": C("no"), "doubt_rule": C("no"),
        "clock": C("24 hours from discovery", [Q("rec-blind97", "shall disclose that incident within 24 hours to an authority", "Bus. & Prof. Code § 22757.13(c)(2)")],
                   hours=24, start="discovery or awareness"),
        "sanction": C("named", [Q("rec-receivers94", "does not exceed one million dollars ($1,000,000) per violation", "Bus. & Prof. Code § 22757.15")],
                      doubt="Step 7 read § 22757.15 to include the 24-hour disclosure."),
        "public": C("none"),
        "asked_visible": C("no", note=NO_AFTER),
    }, AI_SEARCHED, kind="ai"),
]

ALL = DUTIES + AI


def holder(d):
    """Who, under the texts, settles a reporter's doubt on whether a given event sets the duty off (display only)."""
    c = d["codes"]
    if c["say_before"]["v"] == "yes":
        return "reporter or authority"
    if c["doubt_rule"]["v"] == "yes" and c["doubt_rule"].get("doubt_on") == "reportability":
        return "reporter, told to report"
    if c["doubt_rule"]["v"] == "yes":
        return "reporter, told to report on cause"
    return "reporter alone"


def all_quotes(d):
    for k in VARS:
        c = d["codes"][k]
        for q in c["quotes"]:
            yield k, q
        for extra in ("say_after", "near", "law"):
            for q in c.get(extra) or []:
                yield k + "." + extra, q
