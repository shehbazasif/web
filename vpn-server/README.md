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
| **Oracle Cloud "Always Free"** | **$0 forever** | Best free choice. Needs a card for identity check only (not charged). See the Oracle steps below. |
| GitHub Student Pack | $0 (credits) | If you're a student: Azure for Students ($100, no card) or DigitalOcean ($200 credit). |
| Hostinger VPS KVM 1 | ~$5/mo | Easiest if you can pay later. |

When creating the VPS choose the operating system **Ubuntu 24.04** (plain, no panel).

## Free server: Oracle Cloud step by step

1. Sign up at <https://www.oracle.com/cloud/free/>. Pick your **home region** carefully
   (it can't be changed; choose the country you want to appear in). A debit or credit card is
   needed for verification; prepaid or virtual cards are often rejected. Stay on the free tier
   and you won't be charged.
2. Menu → **Compute → Instances → Create instance**.
   - Image: **Canonical Ubuntu 24.04**
   - Shape: **Ampere A1 (VM.Standard.A1.Flex)**, 1 OCPU, 6 GB RAM (labelled "Always Free eligible").
     If it says "out of capacity", try again later or choose **VM.Standard.E2.1.Micro**.
   - Under **Add SSH keys** choose **Generate a key pair** and **download the private key**.
   - Click **Create** and copy the **Public IP address** once it's running.
3. Open the VPN port: on the instance page click the **Subnet** → **Security List** →
   **Add Ingress Rules**: Source CIDR `0.0.0.0/0`, IP protocol **UDP**, destination port **51820**.
4. Connect from your computer's terminal (Windows: PowerShell):
   `ssh -i path/to/downloaded.key ubuntu@YOUR_PUBLIC_IP`
5. Continue with **Setup → step 2** below (the commands are the same).

> Oracle may reclaim free instances that sit almost completely idle for a week. If your server
> disappears, just create a new one and run the installer again.

## Setup (about 10 minutes)

**1. Open a terminal on your server.**
Oracle: see step 4 above. Hostinger: hPanel → VPS → **Browser terminal**.

**2. Get the files and run the installer.** Paste these commands:

```bash
sudo apt-get update && sudo apt-get install -y git
git clone -b claude/wonderful-feynman-aki0pk https://github.com/shehbazasif/web.git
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

**4. If it doesn't connect:** make sure **UDP port 51820** is allowed in your provider's
firewall (Oracle: Security List, step 3 above; Hostinger: hPanel → VPS → Firewall).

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
