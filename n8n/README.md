# n8n

Runs n8n in Docker. n8n is the backend for this project: both frontends talk only to its webhooks. The workflows themselves are built by hand in the n8n editor and are not stored in this folder.

- Image: `docker.n8n.io/n8nio/n8n:3.6.8` (pinned; Data Tables are built in)
- Editor: http://localhost:5678 (bound to `127.0.0.1` only)
- Timezone: Europe/Berlin
- n8n data (database, Data Tables, credentials): Docker volume `cv-screening_n8n_data`
- Uploaded PDFs: `../data/uploads` on Windows, `/data/uploads` inside the container
- Ollama (later): `http://host.docker.internal:11434` from inside n8n

## One-time setup: Docker Desktop

Docker Desktop on Windows Home needs WSL2. In an **admin** PowerShell:

```powershell
wsl --install --no-distribution
winget install -e --id Docker.DockerDesktop
```

Reboot, start Docker Desktop once and accept its terms. Then check it works:

```powershell
docker run --rm hello-world
```

## Start / stop

Run these from the repo root (`cv-screening`):

```powershell
docker compose -f n8n/docker-compose.yml up -d        # start (pulls the image the first time)
docker compose -f n8n/docker-compose.yml logs -f n8n  # watch logs, Ctrl+C to leave
docker compose -f n8n/docker-compose.yml stop         # stop, keep everything
docker compose -f n8n/docker-compose.yml down         # remove the container, keep data
```

`down -v` would also delete the `n8n_data` volume, which holds all your workflows and Data Tables. Avoid it unless you want a clean slate. Export your workflows first.

## Settings that matter for this project

| Setting | Value | Why |
|---|---|---|
| `N8N_PAYLOAD_SIZE_MAX` | 32 (MiB) | Two 5 MB PDFs per application, plus form fields and multipart overhead |
| `N8N_FORMDATA_FILE_SIZE_MAX` | 10 (MiB) | Per-file backstop. The real 5 MB rule lives in the UI and the workflow |
| `N8N_RESTRICT_FILE_ACCESS_TO` | `/data/uploads` | The Read/Write Files from Disk node can only touch the uploads folder |
| `N8N_DEFAULT_BINARY_DATA_MODE` | `filesystem` | PDFs are held on disk during runs, not in RAM |
| `EXECUTIONS_DATA_MAX_AGE` | 168 h | Execution logs contain CV text, so they are deleted after 7 days |
| `extra_hosts` | `host.docker.internal:host-gateway` | Lets n8n reach Ollama running natively on Windows |

In workflows, save uploads as `/data/uploads/<uuid>_cv.pdf` and `/data/uploads/<uuid>_cover.pdf`.

## Things to know

- **Task runner timeout is 60 s** in n8n 3.x. That only affects Code nodes. Ollama calls through the HTTP Request or model nodes have their own timeouts.
- **Ollama reachability.** Docker Desktop forwards `host.docker.internal` to the Windows host, which normally reaches an Ollama listening on `127.0.0.1`. If n8n can't connect later, set the Windows env var `OLLAMA_HOST=0.0.0.0` and restart Ollama. That exposes Ollama on your LAN, so only do it on a trusted network or add a firewall rule.
- **No auth on webhooks.** Fine for localhost only. See the root README for what a real deployment needs.
