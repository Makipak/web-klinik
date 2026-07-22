#!/usr/bin/env node
// Setup otomatis + self-diagnosis untuk dev pertama kali. Jalankan: pnpm setup
const { execSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const isWin = process.platform === "win32";

function run(cmd, opts = {}) {
  console.log(`\n$ ${cmd}`);
  execSync(cmd, { cwd: root, stdio: "inherit", ...opts });
}

function step(label) {
  console.log(`\n=== ${label} ===`);
}

function checkPortOwners(port) {
  try {
    if (isWin) {
      const out = execSync(`netstat -ano | findstr :${port}`, {
        cwd: root,
      }).toString();
      const pids = [...new Set(
        out
          .split("\n")
          .map((l) => l.trim().split(/\s+/).pop())
          .filter((pid) => pid && /^\d+$/.test(pid))
      )];
      return { raw: out.trim(), pids };
    }
    const out = execSync(`lsof -i :${port} -P -n || true`, {
      cwd: root,
    }).toString();
    return { raw: out.trim(), pids: [] };
  } catch {
    return { raw: "", pids: [] };
  }
}

function diagnosePortConflict(port, service) {
  const { raw, pids } = checkPortOwners(port);
  console.log(`\nProses yang memegang port ${port} (${service}):`);
  console.log(raw || "(tidak terdeteksi — port kemungkinan bebas)");

  if (isWin && pids.length > 1) {
    console.log(
      `\n>> Ada ${pids.length} proses beda yang pegang port ${port}. Ini biasanya bentrok Docker vs service native ` +
        `(Laragon, XAMPP, atau PostgreSQL/Redis yang ke-install terpisah).`
    );
    console.log(
      `>> Cek satu-satu: Get-Process -Id <PID> di PowerShell. Kalau ketemu Laragon/PostgreSQL/Redis native,` +
        ` stop dulu (lihat panduan "Windows + Laragon" di README.md) baru ulangi 'pnpm setup'.`
    );
    console.log(
      `>> Kalau service native itu WAJIB tetap nyala (dipakai project lain), jangan distop — pakai ` +
        `'docker-compose.override.yml' buat remap port Docker-nya proyek ini aja (lihat contoh di README.md).`
    );
  } else if (!isWin) {
    console.log(
      `>> Kalau ada proses postgres/redis di luar Docker yang muncul di atas, stop dulu ` +
        `(mis. 'sudo systemctl disable --now postgresql' / 'redis-server') baru ulangi 'pnpm setup'.`
    );
  }
}

try {
  step("1/5 Install dependencies");
  run("pnpm install");

  step("2/5 Copy .env");
  const envPath = path.join(root, ".env");
  const envExamplePath = path.join(root, ".env.example");
  if (!fs.existsSync(envPath)) {
    fs.copyFileSync(envExamplePath, envPath);
    console.log("Dibuat .env dari .env.example");
  } else {
    console.log(".env sudah ada, tidak ditimpa.");
  }

  step("3/5 Jalankan Postgres + Redis (Docker)");
  run("docker compose up -d");

  step("4/5 Generate Prisma client & migration");
  run("pnpm db:generate");
  try {
    run("pnpm db:migrate");
  } catch (err) {
    console.log("\n'pnpm db:migrate' gagal.");
    diagnosePortConflict(5432, "PostgreSQL");
    diagnosePortConflict(6379, "Redis");
    console.log(
      "\nSetelah service yang bentrok dimatikan, jalankan ulang: pnpm setup"
    );
    process.exit(1);
  }

  step("5/5 Selesai");
  console.log(
    "Setup berhasil. Jalankan 'pnpm dev' untuk start semua app (API :3001, public-site :3000, patient-portal :3002, clinic-console :3003)."
  );
} catch (err) {
  console.error("\nSetup berhenti karena ada perintah yang gagal di atas.");
  process.exit(1);
}
