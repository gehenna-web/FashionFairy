"""Runs on Vercel at every deployment: prepares the database."""
import os
import subprocess
import sys

if not (os.environ.get("DATABASE_URL") or os.environ.get("POSTGRES_URL")):
    sys.exit("No database yet. In Vercel open Storage, add Neon (Postgres), connect it to "
             "this project, then redeploy. See README.md, step 3.")

for command in (["migrate", "--noinput"], ["seed"]):
    subprocess.run([sys.executable, "manage.py", *command], check=True)
