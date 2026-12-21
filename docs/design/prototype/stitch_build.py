#!/usr/bin/env python3
"""Runner do Stitch: cria os projetos v2, gera tela a tela e posiciona no canvas.

Estado em stitch_state.json:
  {"consigport": {"id": "...", "screens": [{"title","id","width","height"}]}, ...}
"""
from __future__ import annotations

import json
import pathlib
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import stitch_push as sp  # noqa: E402

STATE = HERE / "stitch_state.json"
GAP = 400          # espaço entre telas no canvas
DS_TITLE = "ConsigPort Matrix v2"


def load_state() -> dict:
    if STATE.exists():
        return json.loads(STATE.read_text())
    return {}


def save_state(state: dict) -> None:
    STATE.write_text(json.dumps(state, indent=1, ensure_ascii=False))


def ensure_project(state: dict, name: str) -> str:
    if name in state and state[name].get("id"):
        return state[name]["id"]
    titles = {"consigport": "ConsigPort — produto (v2)",
              "payroll": "Payroll Hub — produto (v2)"}
    res = sp.call("create_project", {"title": titles[name]})
    pid = res["name"].split("/")[-1]
    state[name] = {"id": pid, "ds": None, "screens": []}
    save_state(state)
    return pid


def design_asset(state: dict, name: str) -> str | None:
    pid = state[name]["id"]
    systems = sp.call("list_design_systems", {"projectId": pid}).get("designSystems") or []
    if systems:
        asset = systems[0].get("name")
        state[name]["ds"] = asset
        save_state(state)
        return asset
    return None


def sync_canvas(state: dict, name: str) -> None:
    pid = state[name]["id"]
    instances = []
    x = 0
    for s in state[name]["screens"]:
        instances.append({"sourceScreen": s["source"], "id": s["id"], "label": s["title"],
                          "width": int(s["width"]), "height": int(s["height"]),
                          "x": x, "y": 0})
        x += int(s["width"]) + GAP
    sp.call("update_project", {"name": f"projects/{pid}", "screenInstances": instances,
                               "updateMask": ["screen_instances"]}, timeout=180)


def gen_one(name: str, index: int) -> dict:
    """Gera a tela `index` (1-based) do plano do produto e anexa ao canvas."""
    state = load_state()
    pid = ensure_project(state, name)
    ds = design_asset(state, name)
    plan = sp.load_plan()[name]
    title, prompt = plan[index - 1]

    done = {s["title"] for s in state[name]["screens"]}
    key = f"{index:02d} {title}"
    if key in done:
        return {"index": index, "title": title, "skipped": True}

    started = time.time()
    res = sp.call("generate_screen_from_text",
                  {"projectId": pid, "prompt": prompt, "deviceType": "DESKTOP",
                   "modelId": "GEMINI_3_8_FLASH", **( {"designSystem": ds} if ds else {} )},
                  timeout=900)
    screen = None
    for comp in res.get("outputComponents", []):
        for s in (comp.get("design") or {}).get("screens", []) or []:
            screen = s
            break
    if not screen:
        return {"index": index, "title": title, "error": "sem screen no retorno"}

    entry = {"title": key, "id": screen["id"], "source": screen["name"],
             "width": screen.get("width", 2560), "height": screen.get("height", 1600)}
    state = load_state()
    state[name]["screens"].append(entry)
    save_state(state)
    sync_canvas(state, name)
    return {"index": index, "title": key, "seconds": int(time.time() - started),
            "size": f"{entry['width']}x{entry['height']}"}


def status(name: str) -> None:
    state = load_state()
    if name not in state:
        print(f"{name}: projeto ainda não criado")
        return
    total = len(sp.load_plan()[name])
    done = state[name]["screens"]
    print(f"{name}: {len(done)}/{total} telas · projeto {state[name]['id']}")
    for s in done:
        print("  -", s["title"])


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "status"
    if cmd == "status":
        for n in ("consigport", "payroll"):
            status(n)
    elif cmd == "init":
        state = load_state()
        for n in ("consigport", "payroll"):
            print(n, "->", ensure_project(state, n))
    elif cmd == "gen":
        name, idx = sys.argv[2], int(sys.argv[3])
        print(json.dumps(gen_one(name, idx), ensure_ascii=False))
    elif cmd == "sync":
        state = load_state()
        sync_canvas(state, sys.argv[2])
        print("canvas sincronizado:", sys.argv[2])
