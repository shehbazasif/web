#!/usr/bin/env python3
"""MyVPN - a tiny personal WireGuard VPN control panel.

Runs on your VPS. Lets you add / disable / delete devices and shows a QR
code you scan with the official WireGuard app on your phone or laptop.

The web panel only listens on the VPN's internal address (10.8.0.1), so
nobody on the internet can even reach the login page - you must already be
connected to the VPN to open it.

Command line (run as root on the VPS):
    myvpn add "My Phone"      add a device and print its QR code
    myvpn list                list devices
    myvpn remove "My Phone"   delete a device
    myvpn passwd              set a new panel password
"""
import argparse
import getpass
import ipaddress
import json
import os
import re
import secrets
import subprocess
import sys
import time
from functools import wraps
from urllib.parse import quote

ETC = os.environ.get("MYVPN_DIR", "/etc/myvpn")
SETTINGS = os.path.join(ETC, "settings.json")
CLIENTS = os.path.join(ETC, "clients.json")
WG_CONF = "/etc/wireguard/wg0.conf"
SUBNET = ipaddress.ip_network("10.8.0.0/24")
SERVER_IP = "10.8.0.1"
WG_PORT = 51820
PANEL_PORT = 5000
DNS = "1.1.1.1, 1.0.0.1"
NAME_RE = re.compile(r"^[A-Za-z0-9 _.\-]{1,32}$")


# ---------------------------------------------------------------- helpers
def sh(args, inp=None):
    return subprocess.run(args, input=inp, capture_output=True, text=True,
                          check=True).stdout.strip()


def load(path, default):
    try:
        with open(path) as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def save(path, data):
    tmp = path + ".tmp"
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with open(fd, "w") as f:
        json.dump(data, f, indent=2)
    os.replace(tmp, path)


def write_secret(path, text):
    tmp = path + ".tmp"
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with open(fd, "w") as f:
        f.write(text)
    os.replace(tmp, path)


def settings():
    s = load(SETTINGS, None)
    if not s:
        sys.exit("MyVPN is not installed yet. Run install.sh first.")
    return s


def clients():
    return load(CLIENTS, [])


# ------------------------------------------------------------- wireguard
def server_conf(s, cs):
    wan, net = s["wan_if"], str(SUBNET)
    # -I (insert at top) so we win over REJECT rules some clouds ship (e.g. Oracle).
    up = (f"iptables -t nat -A POSTROUTING -s {net} -o {wan} -j MASQUERADE; "
          f"iptables -I INPUT -p udp --dport {WG_PORT} -j ACCEPT; "
          f"iptables -I INPUT -i wg0 -p tcp --dport {PANEL_PORT} -j ACCEPT; "
          "iptables -I FORWARD -i wg0 -j ACCEPT; "
          "iptables -I FORWARD -o wg0 -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT")
    down = up.replace(" -A ", " -D ").replace(" -I ", " -D ")
    out = ["[Interface]", f"Address = {SERVER_IP}/24", f"ListenPort = {WG_PORT}",
           f"PrivateKey = {s['private_key']}", f"PostUp = {up}", f"PostDown = {down}", ""]
    for c in cs:
        if c.get("enabled", True):
            out += ["[Peer]", f"# {c['name']}", f"PublicKey = {c['public_key']}",
                    f"PresharedKey = {c['psk']}", f"AllowedIPs = {c['ip']}/32", ""]
    return "\n".join(out)


def client_conf(s, c):
    return "\n".join([
        "[Interface]", f"PrivateKey = {c['private_key']}", f"Address = {c['ip']}/32",
        f"DNS = {DNS}", "",
        "[Peer]", f"PublicKey = {s['public_key']}", f"PresharedKey = {c['psk']}",
        f"Endpoint = {s['endpoint']}:{WG_PORT}",
        "AllowedIPs = 0.0.0.0/0, ::/0", "PersistentKeepalive = 25", ""])


def apply():
    """Write wg0.conf and hot-reload it without dropping connections."""
    write_secret(WG_CONF, server_conf(settings(), clients()))
    if subprocess.run(["wg", "show", "wg0"], capture_output=True).returncode == 0:
        sh(["wg", "syncconf", "wg0", "/dev/stdin"], inp=sh(["wg-quick", "strip", "wg0"]))


def live_status():
    """{public_key: {handshake, rx, tx, endpoint}} from the running interface."""
    try:
        lines = sh(["wg", "show", "wg0", "dump"]).splitlines()[1:]
    except (subprocess.CalledProcessError, FileNotFoundError):
        return {}
    out = {}
    for line in lines:
        p = line.split("\t")
        out[p[0]] = {"endpoint": p[2], "handshake": int(p[4]), "rx": int(p[5]), "tx": int(p[6])}
    return out


def add_client(name):
    name = name.strip()
    if not NAME_RE.match(name):
        raise ValueError("Name: 1-32 letters, numbers, spaces, - _ . only")
    cs = clients()
    if any(c["name"].lower() == name.lower() for c in cs):
        raise ValueError(f"A device called '{name}' already exists")
    used = {c["ip"] for c in cs} | {SERVER_IP}
    ip = next((str(h) for h in SUBNET.hosts() if str(h) not in used), None)
    if not ip:
        raise ValueError("No free addresses left (max 253 devices)")
    priv = sh(["wg", "genkey"])
    c = {"id": secrets.token_hex(4), "name": name, "ip": ip, "private_key": priv,
         "public_key": sh(["wg", "pubkey"], inp=priv), "psk": sh(["wg", "genpsk"]),
         "enabled": True, "created": int(time.time())}
    cs.append(c)
    save(CLIENTS, cs)
    apply()
    return c


def update_clients(fn):
    cs = fn(clients())
    save(CLIENTS, cs)
    apply()


def human_bytes(n):
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if n < 1024:
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.1f} {unit}"
        n /= 1024
    return f"{n:.1f} PB"


def ago(ts):
    if not ts:
        return "never"
    d = int(time.time()) - ts
    if d < 60:
        return f"{d}s ago"
    if d < 3600:
        return f"{d // 60}m ago"
    if d < 86400:
        return f"{d // 3600}h ago"
    return f"{d // 86400}d ago"


def qr_svg(text):
    return sh(["qrencode", "-t", "SVG", "-m", "2", "-o", "-"], inp=text)


# ----------------------------------------------------------------- web UI
PAGE = """<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>MyVPN</title>
<style>
:root{--bg:#0f1115;--card:#181b22;--line:#262a33;--text:#e8eaf0;--mute:#8a90a0;--acc:#4f8cff;--ok:#2ecc71;--bad:#ff5c5c}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.5 system-ui,sans-serif}
main{max-width:760px;margin:0 auto;padding:24px 16px}h1{font-size:22px;margin:0}
header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;margin-bottom:14px}
input{background:var(--bg);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:10px 12px;font:inherit;width:100%}
button,.btn{background:var(--acc);color:#fff;border:0;border-radius:8px;padding:10px 14px;font:inherit;cursor:pointer;text-decoration:none;display:inline-block;white-space:nowrap}
.ghost{background:transparent;border:1px solid var(--line);color:var(--text)}.danger{background:transparent;color:var(--bad);border:1px solid var(--line)}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.grow{flex:1;min-width:160px}
.mute{color:var(--mute);font-size:13px}.dot{width:9px;height:9px;border-radius:50%;display:inline-block;background:var(--mute)}
.on{background:var(--ok)}.err{color:var(--bad)}form{margin:0}
.qr{background:#fff;border-radius:12px;padding:8px;max-width:320px;margin:12px auto}.qr svg{width:100%;height:auto;display:block}
pre{background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:12px;overflow-x:auto;font-size:12px}
</style></head><body><main>{{ body|safe }}</main></body></html>"""


def create_app():
    from flask import Flask, abort, redirect, render_template_string, request, session
    from markupsafe import escape
    from werkzeug.security import check_password_hash

    app = Flask(__name__)
    app.secret_key = settings()["flask_secret"]
    app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Strict")

    def page(body):
        return render_template_string(PAGE, body=body)

    def csrf_field():
        if "csrf" not in session:
            session["csrf"] = secrets.token_hex(16)
        return f'<input type="hidden" name="csrf" value="{session["csrf"]}">'

    def login_required(fn):
        @wraps(fn)
        def wrapper(*a, **kw):
            if not session.get("ok"):
                return redirect("/login")
            if request.method == "POST" and request.form.get("csrf") != session.get("csrf"):
                abort(400)
            return fn(*a, **kw)
        return wrapper

    def find(cid):
        c = next((c for c in clients() if c["id"] == cid), None)
        if not c:
            abort(404)
        return c

    @app.route("/login", methods=["GET", "POST"])
    def login():
        err = ""
        if request.method == "POST":
            if check_password_hash(settings()["password_hash"], request.form.get("password", "")):
                session.clear()
                session["ok"] = True
                return redirect("/")
            time.sleep(1.5)
            err = '<p class="err">Wrong password</p>'
        return page(f"""<div class="card" style="max-width:360px;margin:60px auto">
          <h1>MyVPN</h1><p class="mute">Enter your panel password</p>{err}
          <form method="post"><input type="password" name="password" autofocus>
          <p><button style="width:100%">Log in</button></p></form></div>""")

    @app.route("/logout")
    def logout():
        session.clear()
        return redirect("/login")

    @app.route("/")
    @login_required
    def index():
        st, rows = live_status(), []
        for c in clients():
            live = st.get(c["public_key"], {})
            hs = live.get("handshake", 0)
            online = c.get("enabled", True) and hs and time.time() - hs < 180
            traffic = (f"↓ {human_bytes(live.get('tx', 0))} · ↑ {human_bytes(live.get('rx', 0))}"
                       if live else "")
            state = "Disabled" if not c.get("enabled", True) else f"Last seen {ago(hs)}"
            rows.append(f"""<div class="card row">
              <span class="dot {'on' if online else ''}"></span>
              <div class="grow"><b>{escape(c['name'])}</b><br>
                <span class="mute">{c['ip']} · {state} {('· ' + traffic) if traffic else ''}</span></div>
              <a class="btn ghost" href="/c/{c['id']}">QR / Config</a>
              <form method="post" action="/c/{c['id']}/toggle">{csrf_field()}
                <button class="ghost">{'Disable' if c.get('enabled', True) else 'Enable'}</button></form>
              <form method="post" action="/c/{c['id']}/delete" onsubmit="return confirm('Delete this device?')">
                {csrf_field()}<button class="danger">Delete</button></form></div>""")
        err = f'<p class="err">{escape(request.args.get("err", ""))}</p>' if request.args.get("err") else ""
        return page(f"""<header><h1>MyVPN</h1><a class="mute" href="/logout">Log out</a></header>
          <div class="card"><form method="post" action="/add" class="row">{csrf_field()}
            <input class="grow" name="name" placeholder="New device name, e.g. Laptop" required maxlength="32">
            <button>Add device</button></form>{err}</div>
          {''.join(rows) or '<p class="mute">No devices yet.</p>'}
          <p class="mute">Server: {escape(settings()['endpoint'])}:{WG_PORT}</p>""")

    @app.route("/add", methods=["POST"])
    @login_required
    def add():
        try:
            c = add_client(request.form.get("name", ""))
        except ValueError as e:
            return redirect("/?err=" + quote(str(e)))
        return redirect(f"/c/{c['id']}")

    @app.route("/c/<cid>")
    @login_required
    def show(cid):
        c = find(cid)
        conf = client_conf(settings(), c)
        return page(f"""<header><h1>{escape(c['name'])}</h1><a class="btn ghost" href="/">← Back</a></header>
          <div class="card" style="text-align:center">
            <p>Open the <b>WireGuard</b> app → <b>+</b> → <b>Scan QR code</b></p>
            <div class="qr">{qr_svg(conf)}</div>
            <a class="btn" href="/c/{c['id']}/download">Download .conf (for computers)</a></div>
          <details class="card"><summary>Show config text</summary><pre>{escape(conf)}</pre></details>""")

    @app.route("/c/<cid>/download")
    @login_required
    def download(cid):
        c = find(cid)
        fname = re.sub(r"[^A-Za-z0-9_-]", "_", c["name"])[:15] or "myvpn"
        return app.response_class(client_conf(settings(), c), mimetype="text/plain",
                                  headers={"Content-Disposition": f'attachment; filename="{fname}.conf"'})

    @app.route("/c/<cid>/toggle", methods=["POST"])
    @login_required
    def toggle(cid):
        find(cid)
        update_clients(lambda cs: [dict(c, enabled=not c.get("enabled", True)) if c["id"] == cid else c
                                   for c in cs])
        return redirect("/")

    @app.route("/c/<cid>/delete", methods=["POST"])
    @login_required
    def delete(cid):
        find(cid)
        update_clients(lambda cs: [c for c in cs if c["id"] != cid])
        return redirect("/")

    return app


# -------------------------------------------------------------------- CLI
def cmd_init(a):
    os.makedirs(ETC, mode=0o700, exist_ok=True)
    from werkzeug.security import generate_password_hash
    s = load(SETTINGS, {})
    if "private_key" not in s:
        s["private_key"] = sh(["wg", "genkey"])
        s["public_key"] = sh(["wg", "pubkey"], inp=s["private_key"])
    s.setdefault("flask_secret", secrets.token_hex(32))
    s["endpoint"], s["wan_if"] = a.endpoint, a.wan
    if a.password:
        s["password_hash"] = generate_password_hash(a.password)
    save(SETTINGS, s)
    if not os.path.exists(CLIENTS):
        save(CLIENTS, [])
    write_secret(WG_CONF, server_conf(s, clients()))


def cmd_add(a):
    try:
        c = add_client(a.name)
    except ValueError as e:
        sys.exit(str(e))
    conf = client_conf(settings(), c)
    print(sh(["qrencode", "-t", "ansiutf8"], inp=conf))
    print(f"\nDevice '{c['name']}' added ({c['ip']}). Scan the QR code above with the WireGuard app.")


def cmd_list(_):
    st = live_status()
    for c in clients():
        hs = st.get(c["public_key"], {}).get("handshake", 0)
        flag = "" if c.get("enabled", True) else "  [disabled]"
        print(f"{c['ip']:<12} {c['name']:<32} last seen {ago(hs)}{flag}")


def cmd_remove(a):
    cs = clients()
    if not any(c["name"].lower() == a.name.lower() for c in cs):
        sys.exit(f"No device called '{a.name}'")
    update_clients(lambda cs: [c for c in cs if c["name"].lower() != a.name.lower()])
    print("Removed.")


def cmd_passwd(_):
    from werkzeug.security import generate_password_hash
    pw = getpass.getpass("New panel password: ")
    if len(pw) < 8:
        sys.exit("Use at least 8 characters.")
    s = settings()
    s["password_hash"] = generate_password_hash(pw)
    save(SETTINGS, s)
    print("Password changed.")


def cmd_serve(_):
    # Bound to the VPN-only address: unreachable from the public internet.
    create_app().run(host=SERVER_IP, port=PANEL_PORT)


def main():
    p = argparse.ArgumentParser(prog="myvpn", description="Personal WireGuard VPN manager")
    sub = p.add_subparsers(dest="cmd", required=True)
    i = sub.add_parser("init")
    i.add_argument("--endpoint", required=True)
    i.add_argument("--wan", required=True)
    i.add_argument("--password")
    i.set_defaults(fn=cmd_init)
    x = sub.add_parser("add")
    x.add_argument("name")
    x.set_defaults(fn=cmd_add)
    sub.add_parser("list").set_defaults(fn=cmd_list)
    r = sub.add_parser("remove")
    r.add_argument("name")
    r.set_defaults(fn=cmd_remove)
    sub.add_parser("passwd").set_defaults(fn=cmd_passwd)
    sub.add_parser("serve").set_defaults(fn=cmd_serve)
    a = p.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
