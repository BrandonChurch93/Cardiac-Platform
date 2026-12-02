"""Rehydrate a private witness delta without copying an entire earlier capture.

The archive hash must come from the sender's independent handoff. A base
reference only saves space: the bytes must still satisfy this run's own record.
No browser, image conversion, writes to inputs, or extraction of arbitrary paths.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import tarfile
import zipfile


def digest(b):
    return hashlib.sha256(b).hexdigest()


def relative(name):
    path = PurePosixPath(name)
    if not name or path.is_absolute() or path.as_posix() != name or any(
        not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_. -]*", part)
        or part in (".", "..") for part in path.parts
    ):
        raise ValueError(f"Unsafe logical name: {name}")
    return path


def bounded(root, name):
    p = root.joinpath(relative(name))
    if not p.resolve().is_relative_to(root):
        raise ValueError(f"Escaping path: {name}")
    return p


def restore():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=Path)
    p.add_argument("sha256")
    p.add_argument("destination", type=Path)
    p.add_argument("--base", type=Path, action="append", default=[])
    a = p.parse_args()
    if not re.fullmatch(r"[a-f0-9]{64}", a.sha256) or digest(a.archive.read_bytes()) != a.sha256:
        raise ValueError("Wrong incoming archive; no files restored")
    root = a.destination.resolve()
    root.mkdir(exist_ok=True, parents=True)
    dirs = [x.resolve() for x in a.base if x.is_dir()]
    zips = [zipfile.ZipFile(x) for x in a.base if x.is_file()]
    zipped = zipfile.is_zipfile(a.archive)
    package = zipfile.ZipFile(a.archive) if zipped else tarfile.open(a.archive, "r:gz")
    names = package.namelist() if zipped else package.getnames()
    if len(set(names)) != len(names):
        raise ValueError("Duplicate archive entry")

    def unpack(name):
        relative(name)
        if zipped:
            return package.read(name)
        entry = package.getmember(name)
        if not entry.isfile():
            raise ValueError(f"Not a regular archive member: {name}")
        return package.extractfile(entry).read()

    if zipped:
        manifest_name = "manifest.json"
        manifest = json.loads(unpack(manifest_name))
        if manifest["version"] != 1 or manifest["base"] != "fit-ecb81c4":
            raise ValueError("Unknown route delta family")
        rows = manifest["entries"]
    else:
        candidates = [s for s in names if "/" not in s and s.endswith("-delta.json")]
        if len(candidates) != 1:
            raise ValueError("Unknown case delta family")
        manifest_name = candidates[0]
        manifest = json.loads(unpack(manifest_name))
        if manifest.get("product") != "87ae0ac3ce50e75eca877d72ab8233b4231ef5c2":
            raise ValueError("Incorrect case capture pin")
        rows = [dict(path=k, ref=v["identicalFile"], sha256=v["sha256"],
                     bytes=v["bytes"], store="self" if v["identicalFile"] in names else "base")
                for k, v in manifest["files"].items()]
    observed, blobs, written = set(), {}, 0
    for r in rows:
        name, ref, pin, size = r["path"], r["ref"], r["sha256"], r["bytes"]
        dst = bounded(root, name)
        relative(ref)
        # A silent successful command may legitimately have a zero-byte log.
        empty_log = size == 0 and name.endswith(".log") and pin == hashlib.sha256(b"").hexdigest()
        if name in observed or not re.fullmatch(r"[0-9a-f]{64}", pin) or not (empty_log or 0 < size < 95_000_000):
            raise ValueError(f"Invalid record: {name}")
        observed.add(name)
        if dst.is_symlink():
            raise ValueError(f"Symlink output: {name}")
        src, data = None, None
        if dst.is_file():
            src = dst
        elif pin in blobs:
            src = blobs[pin]
        elif r["store"] == "self":
            data = unpack(ref)
        else:
            for base in [root] + dirs:
                loc = bounded(base, ref)
                if loc.is_file() and loc.stat().st_size == size and digest(loc.read_bytes()) == pin:
                    src = loc
                    break
            if src is None:
                for z in zips:
                    if ref in z.NameToInfo and z.getinfo(ref).file_size == size:
                        candidate = z.read(ref)
                        if digest(candidate) == pin:
                            data = candidate
                            break
        b = src.read_bytes() if src is not None else data
        if b is None or len(b) != size or digest(b) != pin:
            raise ValueError(f"Missing/incorrect native bytes: {name} via {ref}")
        if not dst.exists():
            dst.parent.mkdir(exist_ok=True, parents=True)
            if src is None:
                with dst.open("xb") as f:
                    f.write(b)
                written += len(b)
            else:
                os.link(src, dst)
        blobs[pin] = dst
    package.close()
    for z in zips:
        z.close()
    print(f"{a.archive.name}: {len(rows)} exact files; {len(blobs)} distinct hashes; "
          f"{written:,} new bytes. No image redrawn.")


if __name__ == "__main__":
    restore()
