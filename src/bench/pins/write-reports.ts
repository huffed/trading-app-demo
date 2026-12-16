/**
 * `make bench-quality`: rewrites data/quality/<id>.json for every registered
 * pin, run from the repository root. It prints nothing; `git status` shows
 * which reports changed, and they are committed with the pin that changed them.
 */
import { writeReports } from "./reports";

writeReports(process.cwd());
