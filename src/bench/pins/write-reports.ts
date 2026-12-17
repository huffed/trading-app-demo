/**
 * `make bench-quality`: rewrites data/quality/<id>.json for every registered
 * pin, run from the repository root. The script writes no output of its own
 * (make echoes the command); `git status` shows which reports changed, and
 * they are committed with the pin that changed them.
 */
import { writeReports } from "./reports";

writeReports(process.cwd());
