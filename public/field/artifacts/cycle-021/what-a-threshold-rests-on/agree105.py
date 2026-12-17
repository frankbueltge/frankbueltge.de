"""Check 105 -- agreement between the first coding of study 104 and the four blind readers, and with the Atelier's codes.

Reads codes104.json and codes104s2.json (the first coding), quotes104.json (the pages of the first coding's calls),
blind105-A.json, blind105-B.json, blind105-C1.json, blind105-C2.json (the readers), and atelier-sense105.json (the
Atelier's codes of the same supplement lines). Writes agree105.json. Needs no download. The rules are those of
CODEBOOK105.md, "Agreement and reconciliation".
Usage: python3 agree105.py
"""
import json
import re
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
TOL = 0.1 + 1e-9
ORDER = ["REEF", "PFAT", "GrIS", "WAIS", "SPG", "GLCR", "WAM", "EASB", "AMAZ", "BORF", "AMOC", "EAIS"]


def load(name):
    return json.loads((HERE / name).read_text())


def kappa(pairs):
    """Cohen's kappa over (first, second) category pairs."""
    n = len(pairs)
    if n == 0:
        return None
    po = sum(1 for a, b in pairs if a == b) / n
    ca, cb = Counter(a for a, _ in pairs), Counter(b for _, b in pairs)
    pe = sum(ca[k] * cb.get(k, 0) for k in ca) / (n * n)
    return None if pe == 1 else round((po - pe) / (1 - pe), 3)


def block(pairs):
    return {"n": len(pairs), "agree": sum(1 for a, b in pairs if a == b), "kappa": kappa(pairs)}


def words(s):
    s = s.replace("\u2019", "'").replace("\u2018", "'")
    s = re.sub(r"-\s+(?=[a-z])", "", s)
    return re.findall(r"[a-z0-9.\u00b0']+", s.lower())


def run(a, b):
    """Longest run of consecutive words two passages share, as a share of the shorter one."""
    wa, wb = words(a), words(b)
    if not wa or not wb:
        return 0, 0.0
    best = 0
    prev = [0] * (len(wb) + 1)
    for i in range(1, len(wa) + 1):
        cur = [0] * (len(wb) + 1)
        for j in range(1, len(wb) + 1):
            if wa[i - 1] == wb[j - 1]:
                cur[j] = prev[j - 1] + 1
                best = max(best, cur[j])
        prev = cur
    return best, best / min(len(wa), len(wb))


def kind_norm(k):
    k = (k or "unstated").strip().lower()
    if k.startswith("other: mixed") or k.startswith("mixed"):
        parts = sorted(p for p in ("assessment", "paleo", "model", "obs") if p in k)
        return "+".join(parts) if parts else "other"
    if k.startswith("other"):
        return "other"
    if "+" in k:
        return "+".join(sorted(k.split("+")))
    return k


def bounds_class(lo, hi, mn, mx):
    lo_s = "coincide" if abs(mn - lo) <= TOL else ("wider" if mn < lo else "narrower")
    hi_s = "coincide" if abs(mx - hi) <= TOL else ("wider" if mx > hi else "narrower")
    sides = {lo_s, hi_s}
    if sides == {"coincide"}:
        return "coincide"
    if "wider" in sides and "narrower" in sides:
        return "mixed"
    return "wider" if "wider" in sides else "narrower"


def part_a(first, A):
    F = {e["id"]: e for e in first["elements"]}
    nums, basis, per_var, diffs = [], [], {k: [] for k in ("obs", "paleo", "model", "expert")}, []
    for e in A["elements"]:
        f = F[e["id"]]
        for k in ("central", "min", "max"):
            fv, rv = f["threshold"][k], e["threshold"][k]
            same = fv is not None and rv is not None and abs(fv - rv) <= 0.05 + 1e-9
            nums.append(same)
            if not same:
                diffs.append({"element": e["id"], "what": f"threshold {k}", "first": fv, "reader": rv})
        for k in ("obs", "paleo", "model", "expert"):
            pair = (f["basis"][k], e["basis"][k])
            basis.append((f"{k}:{pair[0]}", f"{k}:{pair[1]}"))
            per_var[k].append(pair)
            if pair[0] != pair[1]:
                diffs.append({"element": e["id"], "what": f"basis {k}", "first": pair[0], "reader": pair[1]})
    return {"numbers": {"n": len(nums), "agree": sum(nums)}, "basis": block(basis),
            "basis_per_var": {k: block(v) for k, v in per_var.items()}, "diffs": diffs}, basis


def part_b(first, quotes, B):
    pages = {}
    for q in quotes["quotes"]:
        m = re.match(r"call (C\d+)$", q["where"])
        if m:
            pages[m.group(1)] = set(q["pages"])
    cand = []
    for c in first["calls"]:
        for r in B["calls"]:
            if r["doc"] != c["doc"]:
                continue
            n, share = run(c["quote"], r["quote"])
            if n >= 6 or share >= 0.999:
                same_page = bool(pages.get(c["id"], set()) & set(r["pages"]))
                cand.append((same_page, share, n, c["id"], r["id"]))
    cand.sort(reverse=True)
    used_f, used_r, pairs = set(), set(), []
    for same_page, share, n, cf, cr in cand:
        if cf in used_f or cr in used_r:
            continue
        used_f.add(cf)
        used_r.add(cr)
        pairs.append((cf, cr, same_page, round(share, 2)))
    FC = {c["id"]: c for c in first["calls"]}
    RC = {c["id"]: c for c in B["calls"]}
    call_pairs, ground_pairs, gper, diffs = [], [], {k: [] for k in ("range", "state", "ews", "model")}, []
    for cf, cr, sp, sh in sorted(pairs):
        f, r = FC[cf], RC[cr]
        call_pairs.append((f"call:{f['call']}", f"call:{r['call']}"))
        if f["call"] != r["call"]:
            diffs.append({"first": cf, "reader": cr, "what": "call", "first_code": f["call"], "reader_code": r["call"]})
        for k in ("range", "state", "ews", "model"):
            p = (f["grounds"][k], r["grounds"][k])
            ground_pairs.append((f"{k}:{p[0]}", f"{k}:{p[1]}"))
            gper[k].append(p)
            if p[0] != p[1]:
                diffs.append({"first": cf, "reader": cr, "what": f"grounds {k}", "first_code": p[0], "reader_code": p[1]})
    return {"first_calls": len(first["calls"]), "reader_calls": len(B["calls"]),
            "matched": [{"first": a, "reader": b, "same_page": c, "share": d} for a, b, c, d in sorted(pairs)],
            "first_unmatched": sorted(set(FC) - used_f), "reader_unmatched": sorted(set(RC) - used_r, key=lambda x: int(x[1:])),
            "call": block(call_pairs), "grounds": block(ground_pairs),
            "grounds_per_var": {k: block(v) for k, v in gper.items()}, "diffs": diffs}, call_pairs + ground_pairs


def estimates(lines, ref_key):
    est, vals = set(), []
    for l in lines:
        if not l.get("values") or l.get("not_threshold"):
            continue
        vals += l["values"]
        for r in l["refs"]:
            est.add(ref_key(r, l))
    return est, vals


def part_c(first, C, atelier):
    F = {e["id"]: e for e in first["elements"]}
    AT = atelier["lines"]
    rows, kind_pairs, sense_pairs, horizon_pairs, line_pairs = [], [], [], [], []
    for who in C:
        for e in who["elements"]:
            eid = e["id"]
            f = F[eid]
            f_lines = [l for l in f["lines"]]
            r_lines = e["lines"]
            # counts, by the first coding's rule (a reference, or a reference and its variant, cited with a value)
            f_est, f_vals = estimates([l for l in f_lines if not l.get("not_threshold")], lambda r, l: (r, l.get("variant", "")))
            r_est, r_vals = estimates(r_lines, lambda r, l: (re.sub(r"\s*\(.*", "", r), l.get("variant", "")))
            am = f["am22"]
            row = {"element": eid, "reader": who["reader"],
                   "first": {"estimates": len(f_est), "lines": len(f_lines), "lines_with_value": sum(1 for l in f_lines if l.get("values") and not l.get("not_threshold")),
                             "low": min(f_vals), "high": max(f_vals), "bounds": bounds_class(min(f_vals), max(f_vals), am["min"], am["max"])},
                   "reader_counts": {"estimates": len(r_est), "lines": len(r_lines), "lines_with_value": sum(1 for l in r_lines if l.get("values") and not l.get("not_threshold")),
                                     "low": min(r_vals), "high": max(r_vals), "bounds": bounds_class(min(r_vals), max(r_vals), am["min"], am["max"])},
                   "reader_table1": e.get("am22_table1")}
            # line matching: shared references first, then shared values, then shared words; one to one
            cand = []
            for fl in f_lines:
                fr = set(fl["refs"])
                for i, rl in enumerate(r_lines):
                    rr = set(re.sub(r"\s*\(.*", "", x) for x in rl["refs"])
                    if not fr & rr:
                        continue
                    jac = len(fr & rr) / len(fr | rr)
                    vshare = 1.0 if (set(fl.get("values") or []) & set(rl.get("values") or [])) else 0.0
                    n, share = run(fl["quote"], rl["quote"])
                    cand.append((jac + vshare + share, fl["id"], i))
            cand.sort(reverse=True)
            uf, ur, matched = set(), set(), []
            for s, fid, i in cand:
                if fid in uf or i in ur:
                    continue
                uf.add(fid)
                ur.add(i)
                matched.append((fid, i))
            FL = {l["id"]: l for l in f_lines}
            for fid, i in matched:
                fl, rl = FL[fid], r_lines[i]
                fk, rk = kind_norm(fl["kind"]), kind_norm(rl["kind"])
                kind_pairs.append((f"kind:{fk}", f"kind:{rk}"))
                at = AT.get(f"{eid}:{fid}")
                rs = {"defined": "own"}.get(rl.get("sense"), rl.get("sense"))
                if at:
                    sense_pairs.append((at["sense"], rs))
                    horizon_pairs.append(("commitment" if at["committed"] else "not", "commitment" if rl.get("horizon") == "commitment" else "not"))
                line_pairs.append({"element": eid, "first": fid, "reader": f"{who['reader']}:{eid}:{rl['n']}",
                                   "kind": [fk, rk], "values_same": sorted(fl.get("values") or []) == sorted(rl.get("values") or []),
                                   "sense": [at["sense"] if at else None, rs], "horizon": [at["committed"] if at else None, rl.get("horizon")]})
            row["matched"] = len(matched)
            row["first_unmatched"] = sorted(set(FL) - uf, key=lambda x: int(re.sub(r"\D", "", x) or 0))
            row["reader_unmatched"] = [r_lines[i]["n"] for i in range(len(r_lines)) if i not in ur]
            rows.append(row)
    rows.sort(key=lambda r: ORDER.index(r["element"]))
    tot_f = sum(r["first"]["estimates"] for r in rows)
    tot_r = sum(r["reader_counts"]["estimates"] for r in rows)
    same_bounds = [r["element"] for r in rows if r["first"]["bounds"] == r["reader_counts"]["bounds"]]
    return {"rows": rows, "estimates_first": tot_f, "estimates_readers": tot_r,
            "bounds_same": len(same_bounds), "bounds_same_elements": same_bounds,
            "kind": block(kind_pairs), "sense_vs_atelier": block(sense_pairs), "commitment_vs_atelier": block(horizon_pairs),
            "lines_matched": len(line_pairs), "line_pairs": line_pairs}, kind_pairs


def main():
    c1, c2 = load("codes104.json"), load("codes104s2.json")
    q1 = load("quotes104.json")
    A, B = load("blind105-A.json"), load("blind105-B.json")
    C = [load("blind105-C1.json"), load("blind105-C2.json")]
    at = load("atelier-sense105.json")
    ra, pa = part_a(c1, A)
    rb, pb = part_b(c1, q1, B)
    rc, pc = part_c(c2, C, at)
    pooled = pa + pb + pc
    out = {"what": "Agreement of the blind second coding (check 105) with the first coding of study 104, and of the supplement readers' sense and horizon codes with the Atelier's.",
           "pooled": block(pooled), "part_a": ra, "part_b": rb, "part_c": rc}
    (HERE / "agree105.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(json.dumps({"pooled": out["pooled"], "a_numbers": ra["numbers"], "a_basis": ra["basis"], "b_call": rb["call"],
                      "b_grounds": rb["grounds"], "b_unmatched": [rb["first_unmatched"], rb["reader_unmatched"]],
                      "c_kind": rc["kind"], "c_est": [rc["estimates_first"], rc["estimates_readers"]],
                      "c_bounds_same": rc["bounds_same"], "c_sense": rc["sense_vs_atelier"], "c_commit": rc["commitment_vs_atelier"]}, indent=1))


if __name__ == "__main__":
    main()
