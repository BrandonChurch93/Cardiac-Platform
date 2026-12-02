"""Use the project's strict range reader; capture verified bytes in the ignored cache.
The checked core reader is not forked. Insert the cache hook only after its CRC check.
Run from the repository root with Python 3 (standard library).
"""
import ast
from pathlib import Path
import sys

cache = Path("out/cache/atlas-heart")
cache.mkdir(parents=True, exist_ok=True)
p = Path("tools/anatomy-range.py")
tree = ast.parse(p.read_text())
for fn in tree.body:
    if isinstance(fn, ast.FunctionDef) and fn.name == "fetch_obj":
        where = next(i for i, st in enumerate(fn.body) if isinstance(st, ast.Assign)
                     and isinstance(st.targets[0], ast.Name) and st.targets[0].id == "lines")
        fn.body[where:where] = ast.parse('(cache/(code+".obj")).write_bytes(obj)').body
sys.argv = [str(p), "--verify-heart"]
ns = {"cache": cache, "__name__": "__main__"}
exec(compile(ast.fix_missing_locations(tree), str(p), "exec"), ns)
(cache / "crosswalk.tsv").write_bytes(ns["mapping"])
