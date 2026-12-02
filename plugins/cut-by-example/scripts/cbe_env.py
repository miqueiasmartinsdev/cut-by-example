"""Load Cut by Example settings from environment and .env files (cwd, then ~/.cut-by-example/.env)."""
import os

def load_env():
    for p in (os.path.join(os.getcwd(), '.env'), os.path.join(os.path.expanduser('~'), '.cut-by-example', '.env')):
        if os.path.exists(p):
            for line in open(p, encoding='utf-8'):
                line = line.split('#', 1)[0].strip() if not line.strip().startswith('#') else ''
                if '=' in line:
                    k, v = line.split('=', 1)
                    os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    return os.environ
