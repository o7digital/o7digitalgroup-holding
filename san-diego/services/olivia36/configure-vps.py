"""Prepare the dedicated Olivia service and install its scoped HTTPS routes."""
import json
import os
import secrets
import shutil
import subprocess
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

root = Path(__file__).resolve().parent
core = Path("/opt/o7/apps/business-suites-sg-olivia36/core")
proxy_dir = Path("/opt/o7/mailcow/data/conf/nginx")
proxy = proxy_dir / "olivia-private-chat.conf"
proxy_container = "mailcowdockerized-nginx-mailcow-1"


def prepare():
    # Reuse the shared v3.6 engine modules only. The site has its own instructions.
    runtime = root / "runtime"
    runtime.mkdir(exist_ok=True)
    for name in ("config.py", "chat_engine.py", "language_policy.py", "circuit.py"):
        shutil.copyfile(core / "app" / name, runtime / name)
    revision = (core / "REVISION").read_text().strip()
    if not (root / ".env").exists():
        source = {}
        for line in Path("/opt/o7/apps/olivia-v3/.env").read_text().splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                key, value = line.split("=", 1)
                source[key.strip()] = value.strip().strip("\"'")
        values = {key: source[key] for key in ("OPENAI_API_KEY", "OPENAI_API_URL", "OPENAI_MODEL_BALANCED") if source.get(key)}
        if not values.get("OPENAI_API_KEY"):
            raise SystemExit("The VPS provider credential is missing.")
        values.update(OLIVIA_WIDGET_GATEWAY_KEY=secrets.token_urlsafe(48), LOCAL_LLM_ENABLED="false", CHAT_TIMEOUT_SECONDS="40")
        fd = os.open(root / ".env", os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "w") as stream:
            stream.writelines(f"{key}={value}\n" for key, value in values.items())
    print(f"Shared Olivia core revision: {revision}")


def publish():
    original = proxy.read_text()
    rule = (root / "proxy-location.conf").read_text()
    if rule not in original:
        marker = "    location / {"
        if "server_name olivia.o7digitalgroup.com;" not in original or marker not in original or "/o7digitalgroup/" in original:
            raise SystemExit("Olivia proxy layout requires review.")
        backup_dir = Path("/opt/o7/backups/o7digitalgroup-olivia36")
        backup_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
        stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
        shutil.copy2(proxy, backup_dir / f"olivia-private-chat.{stamp}.conf")
        proxy.write_text(original.replace(marker, rule + "\n" + marker, 1))
        try:
            for flags in (["-t"], ["-s", "reload"]):
                subprocess.run(["docker", "exec", proxy_container, "nginx", *flags], check=True)
            request = urllib.request.Request("https://olivia.o7digitalgroup.com/o7digitalgroup/health")
            with urllib.request.urlopen(request, timeout=10) as response:
                health = json.load(response)
            if health.get("site") != "o7digitalgroup" or health.get("provider_configured") is not True:
                raise RuntimeError("The new HTTPS route did not reach the site’s gateway.")
        except Exception:
            proxy.write_text(original)
            subprocess.run(["docker", "exec", proxy_container, "nginx", "-s", "reload"], check=True)
            raise


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ("prepare", "publish"):
        raise SystemExit("Usage: configure-vps.py prepare|publish")
    if sys.argv[1] == "prepare":
        prepare()
    else:
        publish()
