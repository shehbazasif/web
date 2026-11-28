# MyVPN: your own personal VPN

A private VPN built on **WireGuard** (fast, modern, used by big VPN companies),
with a small Python control panel for adding devices by QR code.

```
 Your phone / laptop  ──encrypted──►  Your VPS (MyVPN)  ──►  Internet
 (WireGuard app)                      sees your traffic        sees the VPS's IP, not yours
```

## Why not shared hosting or PythonAnywhere?

A VPN server needs **root access, an open UDP port and its own network device**.
Shared web hosting (Hostinger "Premium/Business") and PythonAnywhere only run websites,
so a VPN **cannot** run there. You need a **VPS**, a small virtual server of your own:

| Option | Price | Notes |
|---|---|---|
| **Hostinger VPS KVM 1** | ~$5/mo | Easiest because you already use Hostinger. Pick a country close to you, or the country you want to appear in. |
| Oracle Cloud "Always Free" | $0 | Free forever, but signup needs a card and setup is fiddlier. |
| Hetzner / DigitalOcean / Vultr | $4–6/mo | All work the same way. |

When creating the VPS choose the operating system **Ubuntu 24.04** (plain, no panel).

## Setup (about 10 minutes)

**1. Open a terminal on your VPS.**
In Hostinger: hPanel → VPS → your server → **Browser terminal**.
(Or from your computer: `ssh root@YOUR_VPS_IP`.)

**2. Get the files and run the installer.** Paste these commands:

```bash
apt-get update && apt-get install -y git
git clone https://github.com/shehbazasif/web.git
cd web/vpn-server && sudo bash install.sh
```

> If the GitHub repo is private, `git clone` will ask for a login. The easier route is to copy
> the `vpn-server` folder from your computer instead:
> `scp -r vpn-server root@YOUR_VPS_IP:~` then on the VPS run `cd ~/vpn-server && sudo bash install.sh`.

**3. Connect your phone.**
The installer prints a **QR code** and a **panel password** (write the password down).
- Install the free **WireGuard** app ([Android](https://play.google.com/store/apps/details?id=com.wireguard.android) / [iPhone](https://apps.apple.com/app/wireguard/id1441195209))
- Tap **+** → **Scan from QR code** → scan it → switch it **on**
- Visit <https://whatismyipaddress.com>. It should now show your VPS's IP. 🎉

**4. If it doesn't connect:** in Hostinger hPanel → VPS → **Firewall**, add a rule
allowing **UDP port 51820**. (Other providers call this a "security group" or "firewall".)

## Adding more devices

**Option A: the web panel.** While connected to the VPN, open **http://10.8.0.1:5000**,
log in, type a name like `Laptop`, and press **Add device**. Scan the QR code, or for a
computer download the `.conf` file and import it into the WireGuard desktop app.

From the panel you can also see which devices are online and how much data they used,
and **disable** or **delete** a device (e.g. a lost phone).

**Option B: the terminal on the VPS:**

```bash
myvpn add "Laptop"
```

```bash
myvpn list
```

```bash
myvpn remove "Laptop"
```

```bash
myvpn passwd
```

## Security notes

- The panel is **only reachable from inside the VPN**: it listens on `10.8.0.1`, which
  doesn't exist on the public internet. Strangers can't even see the login page.
- Every device gets its own keys and a pre-shared key, so deleting one device doesn't affect the others.
- All traffic (IPv4 and IPv6) goes through the tunnel; DNS uses Cloudflare (1.1.1.1).
- Keep the VPS updated now and then: `apt-get update && apt-get upgrade -y`.
- Use it legally: VPNs are restricted in some countries, and the VPS provider's terms still apply.

## Updating

Pull the new files and run `sudo bash install.sh` again. Your keys, devices and
password are kept.

## Files

- `install.sh`: one-time setup (WireGuard, firewall/NAT, panel service, first device)
- `panel/app.py`: the control panel and `myvpn` command (Python + Flask)
- On the VPS: data lives in `/etc/myvpn/` and the WireGuard config in `/etc/wireguard/wg0.conf`
