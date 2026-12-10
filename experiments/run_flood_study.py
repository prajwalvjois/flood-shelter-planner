"""Run the frozen two-city flood experiment from the repository root."""

import argparse
from unittest.mock import patch

from study_inputs import CITIES, OUT, freeze_city, frozen_rules, prepare, read, save
from study_plans import fit_all, train_all


def repeat_study(workers):
    import study_results

    def read_for_repeat(path):
        data = read(path)
        if path.name.endswith(".summary.json"):
            # JSON object keys are strings. Match the locked scorer's in-memory
            # radius histogram when comparing an archived summary with a rerun.
            stats = data["eventStatistics"]
            stats["radii"] = {int(radius): count for radius, count in stats["radii"].items()}
        return data

    with patch.object(study_results, "read", read_for_repeat):
        study_results.run_stage("repeat", workers)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=("prepare", "freeze", "fit-controls", "compare", "diagnose",
                                         "fit-variant", "validate", "final", "report", "repeat"))
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    stage = args.stage
    if stage == "prepare":
        prepare()
    elif stage == "freeze":
        save(OUT / "frozen-rules.json", frozen_rules())
        for city in CITIES:
            freeze_city(city, OUT / "splits" / city)
    elif stage == "fit-controls":
        train_all(args.workers)
        fit_all("controls", args.workers, historical_only=True)
        fit_all("controls", args.workers)
    elif stage == "repeat":
        repeat_study(args.workers)
    else:
        from study_results import run_stage
        run_stage(stage, args.workers)


if __name__ == "__main__":
    main()
