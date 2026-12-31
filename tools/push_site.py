#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Commit and push the built site to ENG0CR7/sturdy main.

    MSG="Publish <code>" python3 tools/push_site.py

Token comes from $GH_TOKEN or the vault file
/home/sandbox/.vault/github-token-sturdy-and-sara-b226b0/password
"""
import os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
VAULT = "/home/sandbox/.vault/github-token-sturdy-and-sara-b226b0/password"
REMOTE = "github.com/ENG0CR7/sturdy.git"


def run(args, **kw):
    r = subprocess.run(args, cwd=SITE, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        print(r.stdout)
        print(r.stderr, file=sys.stderr)
        sys.exit(r.returncode)
    return r.stdout


token = os.environ.get("GH_TOKEN") or (open(VAULT).read().strip() if os.path.exists(VAULT) else "")
if not token:
    sys.exit("no GitHub token: set GH_TOKEN or materialise the vault entry")
msg = os.environ.get("MSG") or "Publish pages"

run(["git", "add", "-A", "."])
staged = run(["git", "diff", "--cached", "--name-only"]).strip()
if not staged:
    print("nothing to commit")
    sys.exit(0)
print("staging:\n" + staged)
run(["git", "commit", "-q", "-m", msg])
url = "https://x-access-token:%s@%s" % (token, REMOTE)
run(["git", "push", "-q", url, "HEAD:main"])
print(run(["git", "log", "--oneline", "-1"]).strip())
print("pushed")
