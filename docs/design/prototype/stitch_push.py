#!/usr/bin/env python3
"""Empurra as telas do protótipo para os dois projetos do Stitch.

Autenticação: STITCH_API_KEY (env ou ~/.hermes/.env), enviada como X-Goog-Api-Key.
Endpoint: https://stitch.googleapis.com/mcp (JSON-RPC 2.0 sobre HTTP, respostas SSE).

Comandos:
  python3 stitch_push.py list
  python3 stitch_push.py plan
  python3 stitch_push.py design  <projeto>          # envia DESIGN.md do projeto
  python3 stitch_push.py gen     <projeto> [--only N] [--model GEMINI_3_PRO]
  python3 stitch_push.py order   <projeto>          # reposiciona o canvas na ordem do plano
"""
from __future__ import annotations

import base64
import json
import os
import pathlib
import re
import sys
import time
import urllib.error
import urllib.request

ENDPOINT = "https://stitch.googleapis.com/mcp"
HERE = pathlib.Path(__file__).resolve().parent

PROJECTS = {
    "consigport": "17292363377025621223",
    "payroll": "7464737624277572032",
}

PROMPTS = HERE / "PROMPTS-STITCH.md"


# ── transporte ──────────────────────────────────────────────────────────────
def api_key() -> str:
    key = os.environ.get("STITCH_API_KEY", "").strip()
    if key:
        return key
    env = pathlib.Path.home() / ".hermes" / ".env"
    if env.exists():
        for line in env.read_text(errors="replace").splitlines():
            if line.strip().startswith("STITCH_API_KEY="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit("STITCH_API_KEY não encontrada (env ou ~/.hermes/.env)")


def rpc(method: str, params: dict | None = None, *, timeout: int = 300) -> dict:
    payload = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method,
                          "params": params or {}}).encode()
    req = urllib.request.Request(
        ENDPOINT, data=payload, method="POST",
        headers={"Content-Type": "application/json",
                 "Accept": "application/json, text/event-stream",
                 "X-Goog-Api-Key": api_key()})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode()
    except urllib.error.HTTPError as exc:
        raise SystemExit(f"HTTP {exc.code}: {exc.read().decode()[:400]}")
    if raw.lstrip().startswith(("event:", "data:")):
        for line in raw.splitlines():
            if line.startswith("data:"):
                raw = line[5:].strip()
                break
    data = json.loads(raw)
    if "error" in data:
        raise SystemExit(f"erro JSON-RPC: {data['error']}")
    return data["result"]


def call(name: str, args: dict, *, timeout: int = 300) -> dict:
    res = rpc("tools/call", {"name": name, "arguments": args}, timeout=timeout)
    if res.get("isError"):
        text = "".join(c.get("text", "") for c in res.get("content", []))
        raise SystemExit(f"{name} falhou: {text[:400]}")
    if "structuredContent" in res:
        return res["structuredContent"]
    text = "".join(c.get("text", "") for c in res.get("content", []))
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"text": text}


# ── plano de telas (ordem oficial) ─────────────────────────────────────────
def load_plan() -> dict[str, list[tuple[str, str]]]:
    """Lê PROMPTS-STITCH.md e devolve {projeto: [(titulo, prompt)]}."""
    text = PROMPTS.read_text(encoding="utf-8")
    blocks = re.split(r"\n### ", text)
    plan: dict[str, list[tuple[str, str]]] = {"consigport": [], "payroll": []}
    for block in blocks[1:]:
        head, _, rest = block.partition("\n")
        head = head.strip()
        m = re.match(r"(\d+)\.\s*(.+)", head)
        if not m:
            continue
        num, raw_title = int(m.group(1)), m.group(2)
        title = re.split(r"\s+—\s+|\s*\(", raw_title)[0].strip()
        body = rest.split("```")
        prompt = body[1].strip() if len(body) > 1 else ""
        if not prompt:
            continue
        target = "payroll" if num >= 11 else "consigport"
        plan[target].append((title, prompt))
    return plan


# ── comandos ────────────────────────────────────────────────────────────────
def cmd_list() -> None:
    for label, pid in PROJECTS.items():
        screens = call("list_screens", {"projectId": pid})
        items = screens.get("screens") or []
        print(f"\n{label} · {pid} · {len(items)} tela(s)")
        for s in items:
            name = s.get("name", "").split("/")[-1]
            print(f"  - {s.get('title') or '(sem título)':48} {name[:12]}")


def cmd_plan() -> None:
    plan = load_plan()
    for label, items in plan.items():
        print(f"\n{label}: {len(items)} telas")
        for i, (title, prompt) in enumerate(items, 1):
            print(f"  {i:2}. {title}  ({len(prompt.split())} palavras)")


def cmd_design(project: str) -> None:
    pid = PROJECTS[project]
    md = (HERE / "DESIGN-v2.md").read_bytes()
    call("upload_design_md", {"projectId": pid,
                              "designMdBase64": base64.b64encode(md).decode()})
    print(f"design system enviado para {project} ({len(md)} bytes)")


def cmd_gen(project: str, only: int | None, model: str) -> None:
    pid = PROJECTS[project]
    items = load_plan()[project]
    if only:
        items = [items[only - 1]]
    existing = {s.get("title") for s in (call("list_screens", {"projectId": pid}).get("screens") or [])}
    for i, (title, prompt) in enumerate(items, 1):
        if title in existing:
            print(f"[{i}/{len(items)}] {title} — já existe, pulando")
            continue
        print(f"[{i}/{len(items)}] gerando: {title} ...", flush=True)
        started = time.time()
        try:
            res = call("generate_screen_from_text",
                       {"projectId": pid, "prompt": prompt, "deviceType": "DESKTOP",
                        "modelId": model},
                       timeout=600)
        except SystemExit as exc:
            print(f"   falhou: {exc}")
            continue
        ids = [s.get("name", "").split("/")[-1] for s in res.get("screens", [])]
        print(f"   ok em {int(time.time() - started)}s · {ids or 'sem id no retorno'}")


def cmd_order(project: str) -> None:
    pid = PROJECTS[project]
    items = load_plan()[project]
    screens = call("list_screens", {"projectId": pid}).get("screens") or []
    by_title = {s.get("title"): s for s in screens}
    instances = []
    x = 0
    for title, _ in items:
        screen = by_title.get(title)
        if not screen:
            print(f"  aviso: '{title}' não existe no projeto")
            continue
        instances.append({
            "sourceScreen": screen["name"],
            "x": str(x), "y": "0",
        })
        x += 1440
    if not instances:
        raise SystemExit("nada para ordenar")
    call("update_project", {"name": f"projects/{pid}", "screenInstances": instances,
                            "updateMask": "screenInstances"})
    print(f"{len(instances)} tela(s) reposicionadas em sequência no {project}")


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    cmd, *rest = sys.argv[1:]
    only = None
    model = "GEMINI_3_PRO"
    if "--only" in rest:
        only = int(rest[rest.index("--only") + 1])
    if "--model" in rest:
        model = rest[rest.index("--model") + 1]
    args = [a for a in rest if not a.startswith("--") and not a.isdigit() and a != model]

    if cmd == "list":
        cmd_list()
    elif cmd == "plan":
        cmd_plan()
    elif cmd == "design":
        cmd_design(args[0])
    elif cmd == "gen":
        cmd_gen(args[0], only, model)
    elif cmd == "order":
        cmd_order(args[0])
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
