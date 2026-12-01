#!/usr/bin/env python3
"""NOT REQUIRED: build the data of the hall from its sources.

The left side of the hall is the public record of the US Nuclear Regulatory Commission for 2026: every daily
Event Notification Report the NRC has posted this year, fetched page by page from nrc.gov, every event on them
parsed, and for every notification later retracted the retraction as the NRC's page carries it. The right side is
the public record of the two cases of 2026 in which AI agents acted on their own: the maker's three early words
before the harm and its one settling of them, as this practice's sibling the Atelier read them from the maker's
technical report (Cannot Be Ruled Out, doubt.json), and the first public account of each case, as the Field coded
them (On Receipt, cases96.json). The Field's study 98 (codes98.json) gives the eight duties of four domains against
which the nuclear regulator's record is the one that keeps the asking public.

Python 3, standard library only. Fetches are throttled; pages are cached outside the repository (--cache) and only
their addresses and SHA-256 are committed (pages.json), never the pages. NRC event reports are works of the United
States government; this work commits headlines and short excerpts, not the reports.

  python3 build.py --cache /some/dir        (fetches what the cache lacks, then writes data.js, record.json, pages.json)
"""
import argparse, datetime as dt, hashlib, html, json, os, re, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
UA = {'User-Agent': 'Mozilla/5.0 (compatible; studio research build)'}
NRC_YEAR = 'https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/event-notification-reports/2026'
PINNED = {
    'codes98': ('https://raw.githubusercontent.com/frankbueltge/field-research/058d2023d9b04f5f28788c462582086c909a4152/'
                'artifacts/cycle-020/who-holds-the-doubt/codes98.json',
                "The Field, study 98, Who Holds the Doubt, state 1 (2026-11-29): eight duties to report early word in four "
                "domains and the four AI duties of step 7, each with who settles a reporter's doubt, by when, and what of "
                "one report the public sees."),
    'doubt': ('https://raw.githubusercontent.com/frankbueltge/ulysses/c9dcd90911f72770436491198db713c26aa7888d/'
              'artifacts/cycle-020/cannot-be-ruled-out/data/doubt.json',
              "The Atelier, Cannot Be Ruled Out, state 1 (2026-11-29): the maker's three words before the harm, quoted "
              "from its technical report, and the eight settlings on the record, each with when it was made and when it "
              "was made public."),
    'cases96': ('https://raw.githubusercontent.com/frankbueltge/field-research/828e88a6e9a3f037ba2b18ea55e0a072086448cc/'
                'artifacts/cycle-019/on-receipt/cases96.json',
                "The Field, study 96, On Receipt, state 3 (2026-11-27): the two cases of 2026, each act with its date and "
                "passage, and who first told the public."),
    # state 2 (session 269): the rule's light and the files the words were kept in
    'results99': ('https://raw.githubusercontent.com/frankbueltge/field-research/cf0dcb0d993412afa3b60fec83bd3bbcd735dbe5/'
                  'artifacts/cycle-020/who-holds-the-doubt/results99.json',
                  "The Field, study 99, Who Holds the Doubt, state 2 (2026-11-30): who is inside each of the twelve duties, "
                  "and a model: the maker's three words under each domain duty's rules, with who is inside fixed as that "
                  "domain fixes it; by when each word would have been owed, and what of it would have reached the public."),
    'sealed': ('https://raw.githubusercontent.com/frankbueltge/ulysses/41a09b732eb9598f5d114e01428eba2c0a66e54b/'
               'artifacts/cycle-020/cannot-be-ruled-out/data/sealed.json',
               "The Atelier, Cannot Be Ruled Out, state 2 (2026-11-30): the nine files of the case, who held each, under "
               "which seal, and when the public could first read anything of it, and by whose door."),
    # state 3 (session 270): the check. The Field's check 100 withdrew the model state 2 hung as light and ran it again;
    # the Atelier's check read the state's complaint, which alleges a fourth early word.
    'results100': ('https://raw.githubusercontent.com/frankbueltge/field-research/5293b27b676296ed417e8e72bbcd9a700fc76e7e/'
                   'artifacts/cycle-020/who-holds-the-doubt/results100.json',
                   "The Field, check 100, Who Holds the Doubt, state 3 (2026-12-01): the twelve duties read again blind, "
                   "whether each reaches the research stage, and the model of study 99 run again: the nuclear duty for "
                   "operating reactors does not reach a training run; the construction-stage rule that does would have "
                   "owed the first word on 25 July, after the harm."),
    'codes100': ('https://raw.githubusercontent.com/frankbueltge/field-research/5293b27b676296ed417e8e72bbcd9a700fc76e7e/'
                 'artifacts/cycle-020/who-holds-the-doubt/codes100.json',
                 "The Field, check 100 (2026-12-01): the reconciled codes of the twelve duties, among them whether the "
                 "receiver holds a file on the reporter before any event, and who opened it."),
    'check': ('https://raw.githubusercontent.com/frankbueltge/ulysses/ad101f292ef9a2943744ddec45b35d8e055c81fc/'
              'artifacts/cycle-020/cannot-be-ruled-out/data/check.json',
              "The Atelier, Cannot Be Ruled Out, state 3 (2026-12-01): its check, sixteen verdicts with their passages, "
              "among them the State of California's complaint of 16 November, which alleges a fourth early word."),
}
# the hall reads the NRC's log through this day; the check of 1 December read the same reports again and did not add the
# days posted since (a work's record does not grow in its check)
RECORD_TO = '20261125'


def get(url, tries=4):
    for k in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
        except Exception as e:  # recorded, retried, never guessed past
            print('  retry', url, e, file=sys.stderr)
            time.sleep(3 * (k + 1))
    raise SystemExit('could not fetch ' + url)


def sha(b):
    return hashlib.sha256(b).hexdigest()


# ------------------------------------------------------------------------------------------------ the NRC's pages
def nrc_pages(cache):
    os.makedirs(cache, exist_ok=True)
    idx = get(NRC_YEAR)
    days = sorted(set(re.findall(r'event-notification-reports/2026/(2026\d{4}en)', idx.decode('utf-8', 'replace'))))
    days = [d for d in days if d[:8] <= RECORD_TO]
    pages = []
    for d in days:
        p = os.path.join(cache, d + '.html')
        if not (os.path.exists(p) and os.path.getsize(p) > 5000):
            open(p, 'wb').write(get(NRC_YEAR + '/' + d))
            time.sleep(0.6)
        b = open(p, 'rb').read()
        pages.append({'day': d[:8], 'url': NRC_YEAR + '/' + d, 'sha256': sha(b), 'bytes': len(b), 'path': p})
    return {'index': NRC_YEAR, 'index_sha256': sha(idx), 'pages': pages}


def clean(s):
    s = re.sub(r'<br\s*/?\s*\??>', '\n', s)
    s = re.sub(r'<[^>]+>', '', s)
    return html.unescape(s).replace('\xa0', ' ')


def parse_page(path, day):
    t = open(path, encoding='utf-8', errors='replace').read()
    blocks = re.split(r'<div class="grid border" id="en(\d+)">', t)
    out = []
    for i in range(1, len(blocks), 2):
        num, b = int(blocks[i]), blocks[i + 1]
        m = re.search(r'<div class="th">([^<]*)</div>', b)

        def field(name):
            mm = re.search(r'<b>' + re.escape(name) + r':?</b>\s*([^<]*)', b)
            return mm.group(1).strip() if mm else None
        et = re.search(r'<b>Event Text</b>\s*<div class="border">(.*?)</div>', b, re.S)
        sec = re.search(r'10 CFR Section:(.*?)</div>', b, re.S)
        out.append(dict(num=num, page=day, kind=m.group(1).strip() if m else None,
                        site=field('Facility') or field('Licensee') or field('Rep Org'), state=field('State'),
                        ndate=field('Notification Date'), ntime=field('Notification Time'),
                        edate=field('Event Date'), etime=field('Event Time'), cfr=' '.join(clean(sec.group(1)).split()) if sec else '',
                        text=clean(et.group(1)).strip() if et else ''))
    return out


# US daylight saving time in 2026: 8 March to 1 November (02:00 local)
DST = (dt.date(2026, 3, 8), dt.date(2026, 11, 1))
STD = {'E': -5, 'C': -6, 'M': -7, 'P': -8, 'AK': -9, 'H': -10}


def utc(datestr, timestr):
    """A notification or event time as the page prints it ('13:38 [ET]', '08:35 [CST]') to UTC; None where unknown."""
    if not datestr or not timestr:
        return None
    m = re.match(r'(\d{1,2}):(\d{2})\s*\[([A-Z]+)\]', timestr)
    if not m:
        return None
    d = dt.datetime.strptime(datestr, '%m/%d/%Y')
    hh, mm, z = int(m.group(1)), int(m.group(2)), m.group(3)
    if (hh, mm) == (0, 0) and z != 'ET':
        return None                   # 00:00 in a local zone is how the pages write an event time not given
    zone = re.match(r'(AK|[ECMPH])', z)
    if not zone:
        return None
    off = STD[zone.group(1)]
    if z.endswith('DT') or (z in ('ET', 'CT', 'MT', 'PT') and DST[0] <= d.date() < DST[1]):
        off += 1
    return d.replace(hour=hh, minute=mm) - dt.timedelta(hours=off)


MONTHS = {m: i + 1 for i, m in enumerate(['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST',
                                           'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'])}


def retraction(text):
    """The retraction header as the NRC writes it, '* * * RETRACTION ON 1/6/2026 AT 1340 EST FROM ... * * *', and
    what follows it. The names in the header are left out of the work: who retracted is given by role."""
    # a header may read '* * * PARTIAL RETRACTION ON ...' (EN 58148): state 1 missed that form, and the Field found it
    m = re.search(r'\*\s*\*\s*\*\s*(PARTIAL\s+)?RETRACTION ON ([^*]*?) AT (\d{3,4}) ?([A-Z]{2,4})', text)
    if not m:
        return None
    raw = m.group(2).strip().rstrip(',')
    try:
        if re.match(r'\d', raw):
            d = dt.datetime.strptime(raw, '%m/%d/%Y').date()
        else:
            mo, dd, yy = re.match(r'([A-Z]+) (\d+), (\d{4})', raw).groups()
            d = dt.date(int(yy), MONTHS[mo], int(dd))
    except Exception:
        return None
    after = text[m.end():]
    after = after[after.find('*', after.find('*') + 1) + 1:] if '*' in after[:120] else after
    after = re.sub(r'^[\s*]+', '', after)
    body = ' '.join(after.split())
    by = re.search(r'provided by (the [^\n:]+?)(?: via| by |:|\.|,)', body) or re.search(r'provided by ([A-Z][^:]+?) via', body)
    by = by.group(1).strip() if by else 'the licensee'
    if re.search(r'representative', body[:160]):
        by = 'a representative of the licensee'
    # the first sentence that is not the page's own lead-in, cut at a sentence end
    s = re.sub(r'^The following (?:information was|is a summary of information that was|is a summary of information) '
               r'provided by [^:]*:\s*', '', body).lstrip('"')
    s = re.split(r'(?<=[.])\s+(?=["A-Z])', s)
    why = s[0] if s else ''
    if len(why) < 60 and len(s) > 1:
        why = why + ' ' + s[1]
    why = why.rstrip('"').strip()
    if m.group(1):   # a partial retraction: the sentence that says what is no longer reported, not the restated report
        why = reason(re.split(SENT, s if isinstance(s, str) else ' '.join(s))) or why
    if len(why) > 300:
        why = why[:297].rsplit(' ', 1)[0] + ' …'
    return {'on': d.isoformat(), 'at': m.group(3).zfill(4)[:2] + ':' + m.group(3).zfill(4)[2:] + ' ' + m.group(4),
            'by': by, 'why': why, 'partial_header': bool(m.group(1))}


PARTLY = r'\[partially\] retracting|constitutes a retraction of'
SENT = r'(?:(?<=\.)|(?<=\.\')|(?<=\.\"))\s+(?=[\"\'A-Z])'


def reason(sents):
    """Of a retraction's sentences, the one that says what was found not reportable: first one that says so outright,
    then one that says what was determined."""
    sents = [x.strip('"\' ') for x in sents if x.strip()]
    for pat in (r'not reportable|not to meet|does not meet|did not meet', r'determined'):
        hit = next((x for x in sents if re.search(pat, x)), None)
        if hit:
            return hit
    return None


def retraction_in_update(text):
    """A retraction written inside an update rather than under a RETRACTION header (EN 58211): dated by the header of
    the update that carries it, not by the first update on the page (state 1 took the first, 19 March, for the
    retraction of 31 March). The reason is the sentence that says what was determined."""
    k = re.search(PARTLY, text)
    if not k:
        return None
    heads = list(re.finditer(r'\*\s*\*\s*\*\s*UPDATE ON (\d+/\d+/\d{4}) AT (\d{3,4}) ?([A-Z]{2,4})', text[:k.start()]))
    if not heads:
        return None
    h = heads[-1]
    body = text[h.end():]
    nxt = re.search(r'\*\s*\*\s*\*\s*(UPDATE|RETRACTION)', body[3:])
    body = ' '.join((body[:nxt.start() + 3] if nxt else body).replace('*', ' ').split())
    sents = [x.strip('" ') for x in re.split(SENT, body)]
    why = reason(sents) or (sents[0] if sents else '')
    if len(why) > 300:
        why = why[:297].rsplit(' ', 1)[0] + ' …'
    return {'on': dt.datetime.strptime(h.group(1), '%m/%d/%Y').date().isoformat(),
            'at': h.group(2).zfill(4)[:2] + ':' + h.group(2).zfill(4)[2:] + ' ' + h.group(3), 'by': 'the licensee', 'why': why}


def headline(text):
    t = re.sub(r'^EN Revision Imported Date:[^\n]*\n', '', text.strip())
    t = re.sub(r'^\s*EN Revision Text:\s*', '', t.strip())
    for line in t.split('\n'):
        line = ' '.join(line.split())
        if line:
            return line
    return ''


def first_sentence(text):
    t = re.sub(r'^EN Revision Imported Date:[^\n]*\n', '', text.strip())
    t = re.sub(r'^\s*EN Revision Text:\s*', '', t.strip())
    head = headline(text)
    t = t.strip()
    if t.startswith(head):
        t = t[len(head):]
    t = ' '.join(t.split())
    t = re.sub(r'^The following (?:information was|is a summary of information that was|is a summary of information) '
               r'provided by [^:]*:\s*', '', t).lstrip('"')
    s = re.split(r'(?<=[.])\s+(?=["A-Z])', t)[0].rstrip('"')
    return s if len(s) <= 260 else s[:257].rsplit(' ', 1)[0] + ' …'


def nrc_record(manifest):
    seen = {}
    for p in manifest['pages']:
        for e in parse_page(p['path'], p['day']):
            seen.setdefault(e['num'], []).append(e)
    rows = []
    for num, es in sorted(seen.items()):
        es.sort(key=lambda e: e['page'])
        first, last = es[0], es[-1]
        nd = dt.datetime.strptime(first['ndate'], '%m/%d/%Y').date()
        ed = dt.datetime.strptime(first['edate'], '%m/%d/%Y').date() if first['edate'] else nd
        nt, et = utc(first['ndate'], first['ntime']), utc(first['edate'], first['etime'])
        r = retraction(last['text'])
        partial = bool(r and r.pop('partial_header')) or bool(re.search(PARTLY, last['text']))
        if not r and partial:
            r = retraction_in_update(last['text'])
        if r:
            pubs = [e['page'] for e in es if retraction(e['text']) or (partial and re.search(PARTLY, e['text']))]
            r['pub'] = dt.datetime.strptime(pubs[0], '%Y%m%d').date().isoformat() if pubs else None
            r['partial'] = partial
        rows.append({
            'n': num, 'kind': first['kind'], 'site': first['site'], 'st': first['state'],
            'ev': ed.isoformat(), 'nd': nd.isoformat(), 'nt': first['ntime'], 'et': first['etime'],
            'h': round((nt - et).total_seconds() / 3600, 1) if (nt and et and nt >= et) else None,
            # a notification made before 2026 was first posted on an earlier year's pages, which this work does not read:
            # it is on the record when the hall opens, and its first posting is not given
            'pub': dt.datetime.strptime(first['page'], '%Y%m%d').date().isoformat() if nd.year >= 2026 else None,
            'seen_2026': dt.datetime.strptime(first['page'], '%Y%m%d').date().isoformat(),
            'pages': [e['page'] for e in es],
            'head': headline(first['text']), 'first': first_sentence(first['text']),
            'cfr': first['cfr'][:160], 'ret': r,
        })
    return rows


# ------------------------------------------------------------------------------------------------ the right side
def pinned(key):
    url, what = PINNED[key]
    b = get(url)
    return json.loads(b.decode('utf-8')), {'url': url, 'sha256': sha(b), 'what': what}


def right_side(doubt, cases):
    words = []
    st = {s['id']: s for s in doubt['settlings']}
    notreq = st['s-notreq']
    for wid in ('W1', 'W2', 'W3'):
        w = doubt['words'][wid]
        words.append({'id': wid, 'ev': w['date'], 'bound': w['bound'], 'what': w['what'], 'quote': w['quote'],
                      'pub': notreq['public'], 'pub_where': notreq['where_public'],
                      'settled': ({'on': notreq['made'], 'who': notreq['who'], 'quote': doubt['passages'][notreq['passage']]['text'],
                                   'kind': notreq['kind']} if wid in notreq['words'] else None)})
    told = []
    for c in cases['cases']:
        for door in cases['doors']:
            for a in door.get('acts', []):
                if door.get('case') == c['id'] and a.get('code') == 'tell_public' and a.get('date') == c['first_public'] \
                        and door['name'].lower().find(c['first_public_who'].split()[-1]) >= 0:
                    told.append({'case': c['id'], 'name': c['name'], 'ev': c['acts_began'] if c['id'] == 'wiki' else doubt['harm'],
                                 'pub': c['first_public'], 'who': c['first_public_who'],
                                 'quote': a['quote'], 'src': a.get('src')})
    told = [t for i, t in enumerate(told) if t['case'] not in [x['case'] for x in told[:i]]]
    return {'harm': doubt['harm'], 'words': words, 'told': told}


def rule_light(res, rows, right):
    """The Field's model of study 99, as the hall hangs it: were the maker inside the duty as the US nuclear rule fixes
    who is inside (by a public act, not by its own count), each word owed by the day the model gives, and posted for the
    public as the NRC posts a power reactor's notification, the median number of days after the call in this record.
    A model, not a record: the hall hangs it as light, never as paper."""
    nuc = res['transfer']['NUC-US']
    lag = sorted((dt.date.fromisoformat(r['pub']) - dt.date.fromisoformat(r['nd'])).days
                 for r in rows if r['kind'] == 'Power Reactor' and r['nd'] >= '2026-01-01')
    lag = lag[len(lag) // 2]
    # the research stage: a research or test reactor's call ('Non-Power Reactor') is posted later; the light's posting day
    # is given as a span from a power reactor's pace to a research reactor's (the critique of state 2)
    lag_r = sorted((dt.date.fromisoformat(r['pub']) - dt.date.fromisoformat(r['nd'])).days
                   for r in rows if r['kind'] == 'Non-Power Reactor' and r['nd'] >= '2026-01-01')
    lag_r_n, lag_r = len(lag_r), lag_r[len(lag_r) // 2]
    out = []
    for w in right['words']:
        cells = [c for c in nuc['domain']['cells'] if c['word'] == w['id']]
        due = min(c['due'] for c in cells if c['owed'])
        out.append({'id': w['id'], 'ev': w['ev'], 'due': due, 'duties': [c['duty'] for c in cells if c['owed']],
                    'pub': (dt.date.fromisoformat(due) + dt.timedelta(days=lag)).isoformat(),
                    'pub_research': (dt.date.fromisoformat(due) + dt.timedelta(days=lag_r)).isoformat()})
    av = res['transfer']['AV-EU']['domain']
    return {'lights': out, 'post_lag_days': lag, 'post_lag_research_days': lag_r, 'research_reactor_n': lag_r_n, 'first_due': nuc['domain']['first_due'],
            'first_public': nuc['domain']['public_first']['power_reactor'], 'hours': nuc['hours'], 'start': nuc['start'],
            'domains_public_before_harm': res['transfer_summary']['public_before_harm'],
            'domains_owed_before_harm': res['transfer_summary']['domain_before_harm'],
            'aviation_first_due': av['first_due'], 'aviation_public': res['transfer']['AV-EU']['public'],
            'texts_owed': res['transfer_summary']['texts_owed_any'],
            'scope_domain_public_act': res['scope_counts']['domain']['public act'],
            'scope_domains': sum(res['scope_counts']['domain'].values()),
            'scope_ai_self': res['scope_counts']['ai']['self-assessed'], 'scope_ai': sum(res['scope_counts']['ai'].values())}


def rerun(res100, rows, report_days, right):
    """The check of 1 December. The Field's check 100 withdrew the light of state 2: the nuclear duty the model used
    (10 CFR 50.72) binds only the licensee of an operating power reactor, and a training run is the stage of research.
    It ran the model again with the rule of that stage, the construction-stage rule (10 CFR 50.55(e)), whose clock
    for a word still in doubt is an interim report within 60 days of discovery. The hall hangs that light where the
    state-2 light hung, on the day the NRC's log would have carried it: an interim report is posted on this log, as
    this year's three were ('21.21(a)(2) - Interim Eval Of Deviation'), so the posting day is given as a span from the
    fastest to the slowest of them, each end moved to the first day the NRC posted a report."""
    nuc = res100['transfer']['NUC-US']
    interim = sorted((dt.date.fromisoformat(r['pub']) - dt.date.fromisoformat(r['nd'])).days
                     for r in rows if r['nd'] >= '2026-01-01' and 'Interim' in (r.get('cfr') or ''))
    lo, hi = interim[0], interim[-1]

    def posted(due, lag):
        d = (dt.date.fromisoformat(due) + dt.timedelta(days=lag)).strftime('%Y%m%d')
        nxt = [x for x in report_days if x >= d]
        return (nxt[0][:4] + '-' + nxt[0][4:6] + '-' + nxt[0][6:]) if nxt else None

    out = []
    for w in right['words']:
        cells = [c for c in nuc['research']['cells'] if c['word'] == w['id'] and c['owed']]
        due = min(c['due'] for c in cells)
        out.append({'id': w['id'], 'ev': w['ev'], 'due': due, 'duties': [c['duty'] for c in cells],
                    'pub': posted(due, lo), 'pub_late': posted(due, hi)})
    rd = res100['research_duties']['NUC-US']
    return {'lights': out, 'rule': rd['name'], 'clock': rd['clock'], 'hours': rd['hours'], 'public_doubt': rd['public_doubt'],
            'interim_n': len(interim), 'interim_lag_min': lo, 'interim_lag_max': hi,
            'field_first_due': nuc['research']['first_due'], 'field_public_first': nuc['research']['public_first'],
            'domain_owed': nuc['domain']['owed'], 'research_owed': nuc['research']['owed'],
            'public_before_harm': res100['transfer_summary']['public_before_harm'],
            'domain_before_harm': res100['transfer_summary']['domain_before_harm'],
            'aviation_first_due': res100['transfer']['AV-EU']['domain']['first_due'],
            'aviation_public': res100['transfer']['AV-EU']['domain']['public'],
            'nuc_research': next(k for k, v in res100['new_cells'].items() if 'NUC-US' in v and k.startswith('research_')),
            'withdrawn_on': '2026-12-01'}


def rails(codes100):
    """The four rails of the AI duties, in the hall's order, and whether the receiver holds a file on the maker before
    any word: the Field's codes of check 100."""
    out = []
    for rid in ('EU4', 'COP3', 'CA4', 'CA5'):
        c = codes100['rows'][rid]
        out.append({'id': rid, 'duty': c['duty'], 'receiver': c['receiver'], 'file_before': c['file_before'],
                    'opened_by': c['opened_by'], 'public': c['public']})
    nuc = codes100['rows']['NUC-US']
    return {'rails': out, 'nuc_file_before': nuc['file_before'], 'nuc_opened_by': nuc['opened_by'],
            'domain_file_before': sum(1 for k, c in codes100['rows'].items() if k not in ('EU4', 'COP3', 'CA4', 'CA5') and c['file_before'] == 'yes')}


def alleged(check):
    """The fourth word, alleged: the State of California's complaint of 16 November lists four red flags before the harm,
    the maker's account three. The fourth is the wiki: visits by the maker's staff from 21 to 26 June. An allegation,
    not a finding; the Atelier's check quotes it from the complaint, and this work read the complaint again."""
    it = next(i for i in check['items'] if i['id'] == 'three')
    src = check['sources']['complaint']
    return {'from': '2026-06-21', 'to': '2026-06-26', 'pub': '2026-11-16', 'quote': check['passages']['c-wiki-flag']['text'],
            'quote_ip': check['passages']['c-wiki-ip']['text'], 'heed': check['passages']['c-heed']['text'],
            'red_flags': check['counts']['red_flags_complaint'], 'verdict': it['verdict'],
            'src': {'url': src['url'], 'sha256': src['sha256'], 'title': src['title']}}


def kept(sealed, right):
    """Where each of the maker's words was kept until the public could read it, as the Atelier has the files."""
    out = {}
    for f in sealed['files']:
        ws = [o for o in f['openings'] for p in o['passages'] if p.startswith('word:')]
        for o in ws:
            wid = [p for p in o['passages'] if p.startswith('word:')][0][5:]
            out[wid] = {'file': f['id'], 'name': f['name'], 'holder': f['holder'], 'seal': f['seal'],
                        'openings': [{'date': x['date'], 'door': x['door'], 'what': x['what'], 'by': x['by']} for x in f['openings']]}
    assert set(out) == {w['id'] for w in right['words']}, out.keys()
    return {'words': out, 'files': sealed['counts']['files'], 'openings_before_harm': sealed['counts']['openings_before_harm'],
            'first_opening': sealed['counts']['first_opening'],
            'first_opening_days_after_harm': sealed['counts']['first_opening_days_after_harm']}


def field_counts(codes):
    rows = [r for r in codes['rows'] if r['kind'] == 'domain']
    ai = [r for r in codes['rows'] if r['kind'] != 'domain']
    c = lambda rs, k, v: sum(1 for r in rs if r['codes'][k]['v'] == v)
    return {
        'domains': len(rows), 'ai': len(ai),
        'say_before_yes': c(rows, 'say_before', 'yes'), 'doubt_rule_yes': c(rows, 'doubt_rule', 'yes'),
        'public_single': c(rows, 'public', 'single'), 'asked_visible_yes': c(rows, 'asked_visible', 'yes'),
        'asked_visible_ids': [r['id'] for r in rows if r['codes']['asked_visible']['v'] == 'yes'],
        'ai_say_before_yes': c(ai, 'say_before', 'yes'), 'ai_public_single': c(ai, 'public', 'single'),
        'ai_asked_visible_yes': c(ai, 'asked_visible', 'yes'),
        'nuc_us_asked_visible': [q['text'] for q in next(r for r in rows if r['id'] == 'NUC-US')['codes']['asked_visible']['quotes']],
        'nuc_us_doubt_rule': [q['text'] for q in next(r for r in rows if r['id'] == 'NUC-US')['codes']['doubt_rule']['quotes']],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cache', default=os.path.join(HERE, '.cache'))
    a = ap.parse_args()
    man = nrc_pages(a.cache)
    rows = nrc_record(man)
    codes, s_codes = pinned('codes98')
    doubt, s_doubt = pinned('doubt')
    cases, s_cases = pinned('cases96')
    right = right_side(doubt, cases)
    fc = field_counts(codes)
    res, s_res = pinned('results99')
    sealed, s_sealed = pinned('sealed')
    right['rule'] = rule_light(res, rows, right)
    right['kept'] = kept(sealed, right)
    res100, s_res100 = pinned('results100')
    codes100, s_codes100 = pinned('codes100')
    check, s_check = pinned('check')
    right['rerun'] = rerun(res100, rows, [p['day'] for p in man['pages']], right)
    right['files'] = rails(codes100)
    right['alleged'] = alleged(check)

    # the check: the same daily reports read again, byte for byte and event for event, against what state 2 committed
    recheck = None
    try:
        old_pages = {p['day']: p['sha256'] for p in json.load(open(os.path.join(HERE, 'pages.json')))['pages']}
        old_rec = json.load(open(os.path.join(HERE, 'record.json')))['events']
        new_by = {r['n']: r for r in rows}
        recheck = {'read_on': dt.date.today().isoformat(), 'pages': len(man['pages']),
                   'pages_same_bytes': sum(1 for p in man['pages'] if old_pages.get(p['day']) == p['sha256']),
                   # the NRC's pages carry a token their delivery network changes with every request, so no page comes
                   # back byte for byte; what the check compares is what they say, event by event
                   'pages_changed_bytes': sum(1 for p in man['pages'] if old_pages.get(p['day']) != p['sha256']),
                   'events_before': len(old_rec), 'events_same': sum(1 for r in old_rec if new_by.get(r['n']) == r),
                   'events_changed': [r['n'] for r in old_rec if new_by.get(r['n']) != r]}
    except FileNotFoundError:
        pass

    y26 = [r for r in rows if r['nd'] >= '2026-01-01']
    ret = [r for r in rows if r['ret']]
    full = [r for r in ret if not r['ret']['partial']]
    lag_pub = sorted((dt.date.fromisoformat(r['pub']) - dt.date.fromisoformat(r['nd'])).days for r in y26)
    pr = [r['h'] for r in y26 if r['kind'] == 'Power Reactor' and r['h'] is not None]
    window = [r for r in y26 if '2026-05-26' <= r['nd'] <= right['harm']]
    window_pub_before = [r for r in window if r['pub'] <= right['harm']]
    counts = {
        'pages': len(man['pages']), 'first_page': man['pages'][0]['day'], 'last_page': man['pages'][-1]['day'],
        'events': len(rows), 'events_2026': len(y26), 'events_before_2026': len(rows) - len(y26),
        'retracted': len(full), 'retracted_partly': len(ret) - len(full),
        'retracted_2026': sum(1 for r in full if r['nd'] >= '2026-01-01'),
        # taken back before the public first read them: the retraction is on the report that first carries the notification
        'arrived_retracted': sum(1 for r in full if r['pub'] and r['ret']['pub'] <= r['pub']),
        'retractions': len(ret),
        'kinds': {k: sum(1 for r in y26 if r['kind'] == k) for k in sorted(set(r['kind'] for r in y26))},
        'pub_lag_median_days': lag_pub[len(lag_pub) // 2],
        'pub_lag_within_7': sum(1 for x in lag_pub if x <= 7),
        'power_reactor_with_times': len(pr), 'power_reactor_median_hours': sorted(pr)[len(pr) // 2] if pr else None,
        'power_reactor_within_8h': sum(1 for x in pr if x <= 8),
        'window_from': '2026-05-26', 'window_to': right['harm'], 'window_events': len(window),
        'window_public_before_harm': len(window_pub_before),
        'window_retracted': sum(1 for r in window if r['ret'] and not r['ret']['partial']),
        'longest_standing_days': max((dt.date.fromisoformat(r['ret']['pub']) - dt.date.fromisoformat(r['pub'])).days for r in full if r['pub']),
        'longest_standing_n': max((r for r in full if r['pub']), key=lambda r: (dt.date.fromisoformat(r['ret']['pub']) - dt.date.fromisoformat(r['pub'])).days)['n'],
        'oldest_retracted_n': min(full, key=lambda r: r['nd'])['n'], 'oldest_retracted_nd': min(full, key=lambda r: r['nd'])['nd'],
        'oldest_retracted_on': min(full, key=lambda r: r['nd'])['ret']['on'],
        'right_words': len(right['words']), 'right_words_before_harm': sum(1 for w in right['words'] if w['ev'] < right['harm']),
        'right_words_public_before_harm': sum(1 for w in right['words'] if w['pub'] < right['harm']),
        'right_settled_before_harm': sum(1 for w in right['words'] if w['settled'] and w['settled']['on'] < right['harm']),
        'right_first_word_days_to_public': (dt.date.fromisoformat(right['words'][0]['pub']) - dt.date.fromisoformat(right['words'][0]['ev'])).days,
        'right_settled_days_to_public': (dt.date.fromisoformat(right['words'][1]['pub']) - dt.date.fromisoformat(right['words'][1]['settled']['on'])).days,
        'field': fc,
        'rule_lights': len(right['rule']['lights']),
        'rule_lights_before_harm': sum(1 for g in right['rule']['lights'] if g['pub'] < right['harm']),
        'rule_lights_before_harm_research': sum(1 for g in right['rule']['lights'] if g['pub_research'] < right['harm']),
        'rule_first_days_before_harm': (dt.date.fromisoformat(right['harm']) - dt.date.fromisoformat(right['rule']['lights'][0]['pub'])).days,
        'rule_first_days_before_laid': (dt.date.fromisoformat(right['words'][0]['pub']) - dt.date.fromisoformat(right['rule']['lights'][0]['pub'])).days,
    }
    sources = {'nrc': {'url': NRC_YEAR, 'what': "US Nuclear Regulatory Commission, Event Notification Reports for 2026: "
                       "the year's index and every daily report on it, fetched directly on " + dt.date.today().isoformat() +
                       "; addresses and SHA-256 in pages.json.", 'index_sha256': man['index_sha256']},
               'codes98': s_codes, 'doubt': s_doubt, 'cases96': s_cases, 'results99': s_res, 'sealed': s_sealed,
               'results100': s_res100, 'codes100': s_codes100, 'check': s_check,
               'cfr5072': {'url': 'https://www.ecfr.gov/current/title-10/chapter-I/part-50/section-50.72',
                           'what': '10 CFR 50.72(a)(1): the duty binds each nuclear power reactor licensee holding an operating '
                                   'licence (or a combined licence after the finding under 52.103(g)); read on the eCFR '
                                   'on 1 December 2026 (as amended to 25 November 2026).'},
               'cfr5055e': {'url': 'https://www.ecfr.gov/current/title-10/chapter-I/part-50/section-50.55',
                            'what': '10 CFR 50.55(e)(3)(ii): where the evaluation of a deviation cannot be completed '
                                    'within 60 days from discovery, an interim report is submitted; (e)(4)(i): the two-day '
                                    'initial notification does not apply to interim reports. Read on the eCFR on 1 December '
                                    '2026 (as amended to 25 November 2026).'},
               'doubt_texts': {t['id']: {'url': t['url']} for t in doubt['texts']},
               'nureg1022': {'url': 'https://www.nrc.gov/docs/ML1303/ML13032A220.pdf',
                             'what': 'NUREG-1022 Rev. 3, Event Reporting Guidelines 10 CFR 50.72 and 50.73, sections 2.8 and '
                                     '4.2.3, as quoted by the Field in study 98 (read there through an extraction service).'}}
    rr = right['rerun']
    counts.update({
        'rerun_lights': len(rr['lights']),
        'rerun_before_harm': sum(1 for g in rr['lights'] if g['pub'] < right['harm']),
        'rerun_first_days_after_harm': (dt.date.fromisoformat(rr['lights'][0]['pub']) - dt.date.fromisoformat(right['harm'])).days,
        'rerun_after_paper': sum(1 for g in rr['lights'] if g['pub'] > right['words'][0]['pub']),
        'interim_n': rr['interim_n'],
        'ai_file_none': sum(1 for r in right['files']['rails'] if r['file_before'] != 'yes'),
        'ai_file_by_maker': sum(1 for r in right['files']['rails'] if r['file_before'] == 'yes' and r['opened_by'] == 'reporter'),
    })
    data = {'built': dt.date.today().isoformat(), 'hall_from': '2026-01-01', 'record_to': man['pages'][-1]['day'],
            'nrc': rows, 'right': right, 'counts': counts, 'sources': sources, 'recheck': recheck}
    open(os.path.join(HERE, 'record.json'), 'w').write(json.dumps({'what': 'The NRC record of 2026 as this work reads it',
                                                                   'events': rows}, indent=1, ensure_ascii=False) + '\n')
    open(os.path.join(HERE, 'pages.json'), 'w').write(json.dumps({'index': man['index'], 'index_sha256': man['index_sha256'],
        'pages': [{k: p[k] for k in ('day', 'url', 'sha256', 'bytes')} for p in man['pages']]}, indent=1) + '\n')
    open(os.path.join(HERE, 'data.js'), 'w').write('// NOT REQUIRED: written by build.py; do not edit by hand.\n'
                                                   'window.NOT_REQUIRED = ' + json.dumps(data, ensure_ascii=False) + ';\n')
    print(json.dumps({k: v for k, v in counts.items() if k != 'field'}, indent=1))
    print(json.dumps(fc, indent=1)[:1200])


if __name__ == '__main__':
    main()
