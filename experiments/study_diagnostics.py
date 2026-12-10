"""Reconstruct bypass choices and check that the study repeats from its snapshots."""

from concurrent.futures import ProcessPoolExecutor
from itertools import product
from tempfile import TemporaryDirectory
from pathlib import Path

from study_inputs import CITIES, OUT, SPLITS, fingerprint, freeze_city, load_map, masks, read, save, sha
from study_plans import PracticeGains, fit_all, load_plans, practice_events, strength_score, train_all, weights


def path_record(option, net, strength):
    path, length, gain = option
    return dict(roads=path, lengthM=length, gain=gain,
                strength=strength_score(net, strength, path, length) if strength is not None else None)


def trace(net, plan, strength, scoring, *, audit_samples=False):
    selection = plan["roads"]
    cap = plan["cap"]
    cursor = len(net.base())
    completed = net.served(set(selection), scoring.practice)
    output = []
    checked_witness = False
    while cursor < len(selection):
        current = frozenset(selection[:cursor])
        spare = cap - net.used(current)
        limit = min(500, spare)
        options = scoring.options(current, limit)
        chosen, = [option for option in options
                   if option[0] == selection[cursor:cursor + len(option[0])]]
        best_gain = max(options, key=lambda option: (option[2] / option[1], -option[1]))
        if strength is None:
            assert chosen == best_gain
        else:
            def key(option):
                path, length, gain = option
                prior = (strength_score(net, strength, path, length), -length)
                return (gain > 0, *prior) if plan["planner"].endswith("-revised") else prior
            assert chosen == max(options, key=key)
        if audit_samples and len(output) == 1:
            scoring.audit(current, limit)
        path, _, gain = chosen
        if gain == 0 and best_gain[2] > 0 and not checked_witness:
            before = net.served(current, scoring.practice)
            for witness_path, _, expected in (chosen, best_gain):
                assert net.served(current.union(witness_path), scoring.practice) - before == expected
            checked_witness = True
        if gain == 0:
            later_drop = completed - net.served(set(selection).difference(path), scoring.practice)
        else:
            later_drop = None
        output.append(dict(step=len(output) + 1, prefixSHA256=fingerprint(sorted(current)), spareM=spare,
                           feasible=len(options), positive=sum(o[2] > 0 for o in options),
                           chosen=path_record(chosen, net, strength),
                           bestGainPerMetre=best_gain[2] / best_gain[1],
                           bestGain=path_record(best_gain, net, strength), laterDrop=later_drop))
        cursor += len(path)
    assert not scoring.options(frozenset(selection), min(500, cap - plan["used"]))
    return dict(steps=output, stopSpareM=cap - plan["used"], practiceDelivered=completed)


def first_difference(a, b):
    for first, second in zip(a["steps"], b["steps"]):
        if first["chosen"]["roads"] != second["chosen"]["roads"]:
            assert first["prefixSHA256"] == second["prefixSHA256"]
            return first["step"]
    assert len(a["steps"]) == len(b["steps"])
    return None


def diagnose():
    city = "velachery"
    net = load_map(city)
    base = frozenset(net.base())
    records = []
    for split in (0, *SPLITS):
        scoring = PracticeGains(net, masks(practice_events(city, split)))
        scoring.audit(base, 500)
        plans = load_plans(city, split, ("controls",))
        split_rows = {}
        for plan in plans:
            planner, seed, cap = (plan[name] for name in ("planner", "seed", "cap"))
            strength = weights(city, split, planner, seed)[0] if seed is not None else None
            row = trace(net, plan, strength, scoring, audit_samples=seed == 51 and cap == 8750)
            decisions = row["steps"]
            zero = [d for d in decisions if not d["chosen"]["gain"] and d["positive"]]
            row.update(city=city, split=split, cap=cap, planner=planner, seed=seed,
                       zeroDespitePositive=len(zero), metresOnZero=sum(d["chosen"]["lengthM"] for d in zero),
                       allZero=sum(not d["positive"] for d in decisions),
                       positiveButLessEfficient=sum(
                           0 < d["chosen"]["gain"] / d["chosen"]["lengthM"] < d["bestGainPerMetre"]
                           for d in decisions),
                       initiallyZeroLaterDependency=sum(bool(d["laterDrop"]) for d in decisions),
                       planSHA256=fingerprint(sorted(plan["roads"])))
            split_rows[cap, planner, seed] = row
        for (cap, planner, seed), row in split_rows.items():
            if planner == "flood":
                row["firstDifferentFromDry"] = first_difference(row, split_rows[cap, "dry", seed])
                row["firstDifferentFromConventional"] = first_difference(row, split_rows[cap, "conventional", None])
            records.append(row)
        print("Diagnosed practice decisions", city, split, flush=True)

    historical = [r for r in records if r["split"] == 0 and r["planner"] == "flood"]
    checks = (
        (8750, [1, 1, 0, 1, 0], [341, 104, 0, 341, 0]),
        (10500, [4, 7, 7, 5, 5], [951, 1288, 1594, 1251, 967]),
        (12250, [10, 10, 11, 11, 9], [2632, 2353, 3184, 3049, 2405]),
    )
    for cap, counts, costs in checks:
        rows = [r for r in historical if r["cap"] == cap]
        assert [r["zeroDespitePositive"] for r in rows] == counts
        assert [r["metresOnZero"] for r in rows] == costs
    save(OUT / "diagnostics" / "practice.json", records)


def audit_final_plans(city):
    net = load_map(city)
    audited = 0
    for split in SPLITS:
        scoring = PracticeGains(net, masks(practice_events(city, split)))
        original_curves = {}
        for plan in load_plans(city, split, ("controls", "variants")):
            name, seed, cap = (plan[k] for k in ("planner", "seed", "cap"))
            strength = weights(city, split, name.removesuffix("-revised"), seed)[0] if seed is not None else None
            steps = trace(net, plan, strength, scoring)
            key = name.removesuffix("-revised"), cap, seed
            if name.endswith("-revised"):
                prior = original_curves[key]
                divergence = first_difference(prior, steps)
                if divergence is not None:
                    assert prior["steps"][divergence - 1]["chosen"]["gain"] == 0
                    assert steps["steps"][divergence - 1]["chosen"]["gain"] > 0
            else:
                original_curves[key] = steps
            audited += 1
    return audited


def repeat(workers):
    from study_results import score_city
    with TemporaryDirectory(dir=OUT) as work:
        target = Path(work)
        for city in CITIES:
            freeze_city(city, target / city)
            original = OUT / "splits" / city
            for name in ("manifest.json", *read(original / "manifest.json")["roles"]):
                assert sha(target / city / name) == sha(original / name), name
    train_all(workers, repeat=True)
    for group in ("controls", "variants"):
        fit_all(group, workers, repeat=True)
    for city in CITIES:
        score_city(city, "comparison", repeat=True)
        score_city(city, "final", repeat=True)
    score_city("velachery", "validation", repeat=True)
    with ProcessPoolExecutor(max_workers=min(workers, len(CITIES))) as pool:
        counts = dict(zip(CITIES, pool.map(audit_final_plans, CITIES), strict=True))
    save(OUT / "diagnostics" / "reproduction.json",
         dict(reproducedMaskCities=list(CITIES), retrainedSplits={city: 1 for city in CITIES},
              independentlyRescoredSplits={city: 1 for city in CITIES}, auditedPlans=counts))
