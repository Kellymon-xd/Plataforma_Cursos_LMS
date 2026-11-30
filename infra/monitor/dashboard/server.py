"""Monitor existente de AulaNexo: estado Docker, recursos y tráfico.

Consulta únicamente los contenedores/redes identificados con la etiqueta
com.docker.compose.project=lms-semestral-8410. Nunca acepta operaciones de
escritura o ejecución de Docker desde la interfaz web.
"""

from __future__ import annotations

import http.client
import json
import os
import socket
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote

PROJECT = os.environ.get("AULANEXO_DOCKER_PROJECT", "lms-semestral-8410")
SOCKET_PATH = "/var/run/docker.sock"
TRAFFIC_LOG = Path(os.environ.get("TRAFFIC_LOG", "/var/log/aulanexo/packets.log"))
PORT = int(os.environ.get("PORT", "8080"))
FILES = Path(__file__).resolve().parent

_previous = {}
_lock = threading.Lock()
_snap_lock = threading.Lock()


class DockerConnection(http.client.HTTPConnection):
    def __init__(self, timeout=4):
        super().__init__("localhost", timeout=timeout)

    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        self.sock.settimeout(self.timeout)
        self.sock.connect(SOCKET_PATH)


def docker_get(path, timeout=4):
    """Fixed, read-only paths only; no client-controlled Docker API arguments."""
    conn = DockerConnection(timeout=timeout)
    try:
        conn.request("GET", path, headers={"Host": "docker"})
        resp = conn.getresponse()
        body = resp.read(4_500_000)
        if resp.status != 200:
            raise RuntimeError(f"Docker API HTTP {resp.status}")
        return json.loads(body)
    finally:
        conn.close()


def docker_project_filter():
    filters = json.dumps({"label": [f"com.docker.compose.project={PROJECT}"]}, separators=(",", ":"))
    return quote(filters, safe="")


def safe_float(v, default=0.0):
    try:
        return float(v)
    except (ValueError, TypeError):
        return default


def extract_stats(info, stats, tick):
    container_id = info.get("Id", "")
    service = (info.get("Labels") or {}).get("com.docker.compose.service", "-")
    mem = stats.get("memory_stats", {})
    raw_mem = safe_float(mem.get("usage"))
    cache = safe_float((mem.get("stats") or {}).get("inactive_file"))
    mem_used = max(0, raw_mem - cache)
    mem_limit = safe_float(mem.get("limit"))
    cpu = safe_float(((stats.get("cpu_stats") or {}).get("cpu_usage") or {}).get("total_usage"))
    nets = stats.get("networks") or {}
    rx = sum(safe_float(v.get("rx_bytes")) for v in nets.values())
    tx = sum(safe_float(v.get("tx_bytes")) for v in nets.values())
    
    with _lock:
        old = _previous.get(container_id)
        _previous[container_id] = (tick, cpu, rx, tx)
    cpu_pct = rx_rate = tx_rate = 0.0
    if old and tick > old[0]:
        elapsed = max(0.01, tick - old[0])
        cpu_pct = max(0.0, (cpu - old[1]) / (elapsed * 1_000_000_000) * 100.0)
        rx_rate = max(0.0, (rx - old[2]) / elapsed)
        tx_rate = max(0.0, (tx - old[3]) / elapsed)
    else:
        # First sample: Docker can provide a pre-CPU reference in its stats.
        cur = stats.get("cpu_stats") or {}
        pre = stats.get("precpu_stats") or {}
        delta = cpu - safe_float(((pre.get("cpu_usage") or {}).get("total_usage")))
        delta_system = safe_float(cur.get("system_cpu_usage")) - safe_float(pre.get("system_cpu_usage"))
        n = safe_float(cur.get("online_cpus"), 1.0)
        if delta_system > 0 and delta >= 0:
            cpu_pct = max(0.0, delta / delta_system * max(1, n) * 100.0)

    state = info.get("State", "unknown")
    health = (info.get("Status", "").lower().split("(")[-1].split(")")[0]
              if "(" in info.get("Status", "") else "")
    if health not in ("healthy", "unhealthy", "health: starting"):
        health = ""

    ip_list = []
    for net_name, net_details in (info.get("NetworkSettings", {}).get("Networks") or {}).items():
        ip = net_details.get("IPAddress")
        if ip:
            ip_list.append({"network": net_name.removeprefix(f"{PROJECT}_"), "ip": ip})

    return {
        "id": container_id[:12], "service": service,
        "state": state, "health": health,
        "cpu": round(min(cpu_pct, 100000), 1),
        "memory": int(mem_used), "memory_limit": int(mem_limit),
        "rx": int(rx), "tx": int(tx),
        "rx_rate": round(rx_rate, 1), "tx_rate": round(tx_rate, 1),
        "ips": ip_list,
        "image": info.get("Image", ""),
    }


def load_stats(info, tick):
    if info.get("State") != "running":
        return {
            "id": info.get("Id", "")[:12],
            "service": (info.get("Labels") or {}).get("com.docker.compose.service", "-"),
            "state": info.get("State", "unknown"), "health": "",
            "cpu": 0.0, "memory": 0, "memory_limit": 0,
            "rx": 0, "tx": 0, "rx_rate": 0, "tx_rate": 0,
            "ips": [], "image": info.get("Image", ""),
        }
    try:
        stats = docker_get(f"/containers/{info['Id']}/stats?stream=false&one-shot=true", timeout=6)
        return extract_stats(info, stats, tick)
    except Exception as exc:
        return {
            "id": info.get("Id", "")[:12],
            "service": (info.get("Labels") or {}).get("com.docker.compose.service", "-"),
            "state": info.get("State", "unknown"), "health": "",
            "cpu": None, "memory": None, "memory_limit": 0,
            "rx": None, "tx": None, "rx_rate": None, "tx_rate": None,
            "ips": [], "error": f"No se pudieron leer métricas: {type(exc).__name__}",
        }


def snapshot():
    # Prevent overlapping refreshes from competing for samples/deltas.
    with _snap_lock:
        t = time.monotonic()
        flt = docker_project_filter()
        containers = docker_get(f"/containers/json?all=1&filters={flt}", timeout=5)
        containers = [c for c in containers
                      if (c.get("Labels") or {}).get("com.docker.compose.project") == PROJECT]
        with ThreadPoolExecutor(max_workers=8) as pool:
            futs = [pool.submit(load_stats, info, t) for info in containers]
            results = [f.result() for f in as_completed(futs)]
        results.sort(key=lambda c: c["service"])
        try:
            nets = docker_get(f"/networks?filters={flt}", timeout=5)
        except Exception:
            nets = []
        networks = []
        for net in nets:
            if (net.get("Labels") or {}).get("com.docker.compose.project") != PROJECT:
                continue
            cfg = (net.get("IPAM") or {}).get("Config") or []
            networks.append({
                "name": net.get("Name", "").removeprefix(f"{PROJECT}_"),
                "subnet": (cfg[0].get("Subnet") if cfg else "") or "",
                "gateway": (cfg[0].get("Gateway") if cfg else "") or "",
                "internal": bool(net.get("Internal")),
            })
        networks.sort(key=lambda n: n["name"])
        return {
            "project": PROJECT,
            "timestamp": int(time.time()),
            "containers": results,
            "networks": networks,
            "note": "RX/TX: todos los contenedores de AulaNexo. tcpdump: tráfico visible desde backend1.",
        }


def packet_lines(limit=45):
    # Bound reads, even if the log grows between rotations.
    try:
        with TRAFFIC_LOG.open("rb") as fp:
            fp.seek(0, 2)
            size = fp.tell()
            fp.seek(max(0, size - 32_768))
            raw = fp.read(32_768)
        lines = raw.decode("utf-8", errors="replace").splitlines()[-limit:]
        return [line[:280] for line in lines if line.strip()]
    except FileNotFoundError:
        return []


class Handler(BaseHTTPRequestHandler):
    server_version = "AulaNexoPanel/1.0"

    def log_message(self, fmt, *args):
        # Keep output short; omit any HTTP request bodies.
        if self.path.startswith("/api/"):
            return
        super().log_message(fmt, *args)

    def headers_common(self, content_type):
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; font-src 'self'")

    def send_body(self, status, data, content_type):
        body = data if isinstance(data, bytes) else data.encode("utf-8")
        self.send_response(status)
        self.headers_common(content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/metrics":
            try:
                result = snapshot()
                self.send_body(200, json.dumps(result).encode(), "application/json; charset=utf-8")
            except Exception as exc:
                self.send_body(503, json.dumps({"error": "Docker no está disponible", "detail": type(exc).__name__}).encode(), "application/json; charset=utf-8")
            return
        if path == "/api/packets":
            self.send_body(200, json.dumps({"lines": packet_lines()}).encode(), "application/json; charset=utf-8")
            return
        files = {"/": ("index.html", "text/html; charset=utf-8"),
                 "/app.js": ("app.js", "application/javascript; charset=utf-8"),
                 "/style.css": ("style.css", "text/css; charset=utf-8")}
        if path in files:
            file, mime = files[path]
            self.send_body(200, (FILES / file).read_bytes(), mime)
        else:
            self.send_body(404, b"No encontrado", "text/plain; charset=utf-8")


if __name__ == "__main__":
    print(f"Panel AulaNexo escuchando en 0.0.0.0:{PORT} (publicar solo en localhost)", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
