import fs from "node:fs";
import path from "node:path";

const emailArg = process.argv[2]?.trim().toLowerCase();
if (!emailArg) {
  console.error("Usage: node scripts/promote-admin.mjs <user-email-or-phone>");
  process.exit(1);
}

const dbFile = path.join(process.cwd(), ".data", "users-db.json");
if (!fs.existsSync(dbFile)) {
  console.error(
    `Database file not found at ${dbFile}. Start the app once so initial seed is created.`
  );
  process.exit(1);
}

const users = JSON.parse(fs.readFileSync(dbFile, "utf8"));
const target = users.find(
  (u) => u.email?.toLowerCase() === emailArg || u.phone === emailArg
);

if (!target) {
  console.error(`User "${emailArg}" not found in ${dbFile}`);
  process.exit(1);
}

target.role = "admin";
fs.writeFileSync(dbFile, JSON.stringify(users, null, 2), "utf8");
console.log(`Promoted "${target.name}" (${target.email}) to role="admin".`);
