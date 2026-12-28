/**
 * Screenshots every page of the web app at several viewports, against a fake API
 * filled with awkward data, then lays the shots out on contact sheets.
 *
 * Nothing real is touched: no database, chain, Redis or backend is needed.
 *
 * One-time setup (does not change package.json or bun.lock):
 *   cd web && bun install && cd ..
 *   bun add --no-save playwright && bunx playwright install chromium
 *
 * Run:
 *   bun tests/screenshots.ts                      # all pages, all viewports
 *   bun tests/screenshots.ts --only=members,login # pages whose name contains these
 *   bun tests/screenshots.ts --viewports=360,1440 # widths or names
 *   bun tests/screenshots.ts --skip-build         # reuse the last build made here
 *   bun tests/screenshots.ts --empty              # every list empty
 *   bun tests/screenshots.ts --role=viewer        # owner | admin | issuer | viewer
 *
 * Output (gitignored): .tmp/screenshots/
 *   sheets/page-<name>.png      one page across all viewports
 *   sheets/all-<width>-<n>.png  all pages at one viewport
 *   <width>/<name>.png          the individual shots
 *   report.txt                  sideways overflow, page errors, unmocked requests
 *
 * The build step rewrites web/.next so that it points at the fake API. Run your
 * normal `bun run build` again before using `next start` for anything real.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

const API_PORT = 3999;
const WEB_PORT = 3111;
const WEB_URL = `http://localhost:${WEB_PORT}`;
const ROOT = resolve(import.meta.dir, "..");
const WEB_DIR = join(ROOT, "web");
const OUT_DIR = join(ROOT, ".tmp", "screenshots");
const SHEET_BG = "rgb(200, 0, 120)";
const NOW = "2026-12-20T10:00:00.000Z";
const MAX_HEIGHT = 7000;

const VIEWPORTS = [
  { name: "phone-small", width: 360, height: 640 },
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "laptop", width: 1280, height: 720 },
  { name: "desktop", width: 1440, height: 900 },
];

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const option = (name: string) =>
  args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

// ---------------------------------------------------------------------------
// Data: edit this block to try other edge cases
// ---------------------------------------------------------------------------

const uuid = (n: number) =>
  `${n.toString(16).padStart(8, "0")}-4a55-4f0d-9d0e-2b8f6a1c3e90`;
const hex = (char: string, length = 64) => `0x${char.repeat(length)}`;
const daysAgo = (days: number) =>
  new Date(Date.parse(NOW) - days * 86_400_000).toISOString();
const seconds = (iso: string) => Math.floor(Date.parse(iso) / 1000);
const at = <T>(list: T[], index: number) => list[index % list.length] as T;
const many = <T>(count: number, make: (index: number) => T) =>
  Array.from({ length: count }, (_, i) => make(i));

const TEXT = {
  longOrg:
    "The Bangabandhu Sheikh Mujibur Rahman International Institute of Advanced Science, Engineering and Technology",
  noSpaces:
    "Supercalifragilisticexpialidocioushighereducationaccreditationauthority",
  longPerson: "Dr. Alexandria Cassiopeia Montgomery-Whitfield Fernández de la Cruz III",
  bengali: "মোহাম্মদ আব্দুর রহমান চৌধুরী ভূঁইয়া",
  arabic: "عبد الرحمن بن محمد الفاسي",
  emoji: "Zoë 🎓✨ O'Brien-Nguyễn",
  tiny: "A",
  html: '<script>alert("x")</script> & "quotes"',
  longEmail:
    "firstname.middlename.lastname+certificates@department-of-computer-science.students.example-university.edu.bd",
  longUrl:
    "https://integrations.students-records.example-university.edu.bd/api/v2/webhooks/dockchain/documents/receive?tenant=faculty-of-engineering&environment=production",
  longRef: "REG/2026/FACULTY-OF-ENGINEERING/CSE/AUTUMN/000000012345/REISSUE-02",
  paragraph:
    "Awarded to students who have completed every core and elective course, the final year thesis, the industrial attachment and all co-curricular requirements of the four year programme.",
};

const PEOPLE = [
  TEXT.longPerson,
  TEXT.bengali,
  TEXT.arabic,
  TEXT.emoji,
  TEXT.tiny,
  TEXT.noSpaces,
  "Ada Lovelace",
  TEXT.html,
];

const user = { id: "u1", name: TEXT.longPerson, email: TEXT.longEmail, image: null };

const orgs = [
  { id: "org1", name: TEXT.longOrg, slug: "acme", logo: null, metadata: null, createdAt: daysAgo(400) },
  { id: "org2", name: TEXT.noSpaces, slug: "no-spaces", logo: null, metadata: null, createdAt: daysAgo(90) },
  { id: "org3", name: "MIT", slug: "mit", logo: null, metadata: null, createdAt: daysAgo(3) },
];

const wallets = [
  { label: "Treasury signer", status: "active", domain: "acme.edu", verified: true },
  {
    label: "Office of the Controller of Examinations: backup hardware wallet (Ledger Nano X, vault 3)",
    status: "active",
    domain: "certificates.students-records.example-university.edu.bd",
    verified: false,
  },
  { label: TEXT.noSpaces, status: "disabled", domain: null, verified: false },
  { label: "Old registrar key", status: "compromised", domain: null, verified: false },
  { label: TEXT.bengali, status: "active", domain: null, verified: false },
].map((w, i) => ({
  id: uuid(100 + i),
  organizationId: "org1",
  address: `0x8ba1f109551bD432803012645Ac136ddd64DBA7${i}`,
  chainId: i === 3 ? "84532" : "31337",
  label: w.label,
  status: w.status,
  domain: w.domain,
  domainVerifiedAt: w.verified ? daysAgo(20) : null,
  compromisedFrom: w.status === "compromised" ? daysAgo(12) : null,
  createdBy: "u1",
  createdAt: daysAgo(200 - i),
  updatedAt: daysAgo(1),
}));

const svg = (title: string, width: number, height: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#fffdf7"/><rect x="12" y="12" width="${width - 24}" height="${height - 24}" fill="none" stroke="#8a6d3b" stroke-width="3"/><text x="${width / 2}" y="${height * 0.25}" text-anchor="middle" font-size="${width / 20}" font-family="serif">${title}</text><text x="${width / 2}" y="${height * 0.5}" text-anchor="middle" font-size="${width / 26}">{{name}}</text><text x="${width / 2}" y="${height * 0.65}" text-anchor="middle" font-size="${width / 36}">{{course}}</text></svg>`;

const basicFields = [
  { key: "name", label: "Name", type: "text", required: true },
  { key: "course", label: "Course", type: "enum", required: true, options: ["Mathematics", "Computer Science and Engineering with a minor in Data Science"] },
];
const manyFields = [
  ...basicFields,
  { key: "cgpa", label: "Cumulative grade point average (out of 4.00)", type: "number", required: true },
  { key: "graduated_on", label: "Graduation date", type: "date", required: true },
  { key: "guardian_email", label: "Guardian email address", type: "email", required: false },
  { key: "extremely_long_field_key_without_any_break_points_at_all", label: TEXT.noSpaces, type: "text", required: false, maxLength: 500 },
  ...many(8, (i) => ({ key: `elective_${i + 1}`, label: `Elective course ${i + 1}`, type: "text", required: false })),
];

const templates = [
  { name: "Course certificate", description: "Awarded on completion", fields: basicFields, size: [400, 280] },
  { name: "Bachelor of Science in Computer Science & Engineering: Provisional Certificate", description: TEXT.paragraph, fields: manyFields, size: [400, 560] },
  { name: TEXT.noSpaces, description: null, fields: basicFields, size: [800, 200] },
  { name: "সনদপত্র (draft, never published)", description: "", fields: basicFields, size: [400, 280], draft: true },
  { name: "Retired 2019 transcript", description: "Archived", fields: basicFields, size: [400, 280], archived: true },
  ...many(9, (i) => ({ name: `Workshop attendance ${i + 1}`, description: "Short course", fields: basicFields, size: [400, 280] })),
].map((t, i) => {
  const id = uuid(200 + i);
  const version = (n: number, status: "draft" | "published") => ({
    id: uuid(300 + i * 10 + n),
    templateId: id,
    version: n,
    status,
    layout: svg(t.name.slice(0, 28).replace(/[<&]/g, ""), t.size[0] as number, t.size[1] as number),
    fieldSchema: { fields: t.fields },
    schemaHash: hex("e"),
    createdBy: "u1",
    createdAt: daysAgo(100 - n),
    updatedAt: daysAgo(100 - n),
    publishedAt: status === "published" ? daysAgo(99 - n) : null,
  });
  return {
    id,
    organizationId: "org1",
    name: t.name,
    description: t.description,
    archivedAt: "archived" in t ? daysAgo(5) : null,
    createdBy: "u1",
    createdAt: daysAgo(150 - i),
    updatedAt: daysAgo(i),
    versions:
      "draft" in t
        ? [version(1, "draft")]
        : i === 1
          ? [...many(6, (n) => version(n + 1, "published")), version(7, "draft")]
          : [version(1, "published")],
  };
});

const DOC_STATUSES = ["issued", "draft", "ready", "batched", "revoked"] as const;
const BATCH_STATUSES = ["confirmed", "awaiting_signature", "open", "signed", "submitted", "failed", "cancelled"] as const;

const batches = BATCH_STATUSES.map((status, i) => ({
  id: uuid(400 + i),
  organizationId: "org1",
  issuerWalletId: at(wallets, i).id,
  status,
  chainId: "31337",
  registryAddress: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  registryVersion: "1",
  leafCount: i === 0 ? 1_248_576 : i === 2 ? 0 : i * 7,
  root: status === "open" ? null : hex("a"),
  dataHash: hex("b"),
  dataObjectKey: null,
  typedData: null,
  signature: null,
  txHash: ["confirmed", "submitted", "failed"].includes(status) ? hex("c") : null,
  blockNumber: status === "confirmed" ? "987654321012" : null,
  attempts: status === "failed" ? 25 : 0,
  lastError:
    status === "failed"
      ? `ContractFunctionExecutionError: The contract function "anchorBatch" reverted with the following reason: IssuerNotAuthorised(${hex("d", 40)}). Request arguments: from: ${hex("8", 40)} data: ${hex("f", 320)}`
      : null,
  windowStart: daysAgo(i + 1),
  windowEnd: daysAgo(i),
  sealedAt: status === "open" ? null : daysAgo(i),
  signedAt: null,
  submittedAt: null,
  confirmedAt: status === "confirmed" ? daysAgo(i) : null,
  blockTimestamp: null,
  cancelledAt: status === "cancelled" ? daysAgo(i) : null,
  createdAt: daysAgo(i + 1),
  updatedAt: daysAgo(i),
}));

const documents = many(57, (i) => {
  const status = at([...DOC_STATUSES], i);
  const template = at(templates.slice(0, 3), i);
  return {
    id: uuid(500 + i),
    organizationId: "org1",
    templateId: template.id,
    templateVersionId: at(template.versions, 0).id,
    externalRef: i % 4 === 1 ? null : i % 3 === 0 ? TEXT.longRef : `PO-2026-${String(i).padStart(3, "0")}`,
    status,
    issuerWalletId: at(wallets, i).id,
    batchId: status === "draft" || status === "ready" ? null : at(batches, i).id,
    leaf: status === "issued" || status === "revoked" ? hex("a") : null,
    leafIndex: null,
    merkleProof: null,
    kekId: "kek1",
    payloadEnc: "",
    createdBy: "u1",
    createdAt: daysAgo(i),
    updatedAt: daysAgo(i),
    claimedIssuedAt: status === "issued" ? daysAgo(i) : null,
    expiresAt: i % 5 === 0 ? daysAgo(-365) : null,
  };
});

const documentDetail = (doc: (typeof documents)[number], i: number) => {
  const template = templates.find((t) => t.id === doc.templateId) ?? at(templates, 0);
  const version = at(template.versions, 0);
  const fields = (version.fieldSchema.fields as { key: string; type: string }[]).map((f) => [
    f.key,
    f.key === "name"
      ? at(PEOPLE, i)
      : f.type === "number"
        ? 3.999999
        : f.type === "date"
          ? "2026-12-20"
          : f.type === "email"
            ? TEXT.longEmail
            : f.key.startsWith("extremely")
              ? TEXT.paragraph.repeat(3)
              : f.key === "elective_8"
                ? null
                : TEXT.paragraph.slice(0, 60),
  ]);
  return {
    ...doc,
    fields: Object.fromEntries(fields),
    recipient: i % 4 === 2 ? null : { name: at(PEOPLE, i), email: TEXT.longEmail },
    templatePreview: version.layout,
  };
};

const ROLES = ["owner", "admin", "issuer", "viewer"] as const;
const members = many(23, (i) => ({
  id: `m${i + 1}`,
  organizationId: "org1",
  userId: `u${i + 1}`,
  role: i === 0 ? "owner" : at([...ROLES].slice(1), i),
  createdAt: daysAgo(i * 9),
  user:
    i === 0
      ? user
      : { id: `u${i + 1}`, name: at(PEOPLE, i), email: i % 2 ? TEXT.longEmail : `p${i}@a.co`, image: null },
}));

const invitations = many(6, (i) => ({
  id: `i${i + 1}`,
  organizationId: "org1",
  email: i % 2 ? `short${i}@a.co` : TEXT.longEmail,
  role: at([...ROLES].slice(1), i),
  status: "pending",
  inviterId: "u1",
  createdAt: daysAgo(i),
  expiresAt: daysAgo(i === 5 ? 2 : -7 + i),
}));

const apiKeys = [
  { name: "Student information system nightly synchronisation (production, do not delete)", lastUsed: daysAgo(0), expires: daysAgo(-30) },
  { name: TEXT.noSpaces, lastUsed: null, expires: null },
  { name: null, lastUsed: daysAgo(400), expires: daysAgo(10) },
  { name: "ci", lastUsed: daysAgo(1), expires: null },
].map((k, i) => ({
  id: `k${i + 1}`,
  name: k.name,
  prefix: "dc_live_",
  start: `dc_live_ab1${i}`,
  createdAt: daysAgo(60),
  expiresAt: k.expires,
  lastRequest: k.lastUsed,
  lastUsedAt: k.lastUsed,
  enabled: true,
  metadata: {
    organizationId: "org1",
    permissions: { document: ["create", "read", "revoke"], batch: ["read", "seal", "sign", "cancel"], template: ["read"] },
  },
}));

const webhooks = [
  { url: TEXT.longUrl, events: ["document.issued", "document.revoked", "batch.confirmed"], status: "active" },
  { url: "https://a.co/h", events: ["document.issued"], status: "disabled" },
  { url: `https://${TEXT.noSpaces.toLowerCase()}.example.com/hook`, events: ["batch.confirmed"], status: "active" },
].map((w, i) => ({
  id: uuid(600 + i),
  organizationId: "org1",
  secretEnc: "",
  createdBy: "u1",
  createdAt: daysAgo(30 + i),
  updatedAt: daysAgo(i),
  ...w,
}));

const deliveries = many(14, (i) => {
  const status = at(["delivered", "failed", "pending"], i);
  return {
    id: `d${i + 1}`,
    endpointId: uuid(600),
    event: at(["document.issued", "document.revoked", "batch.confirmed"], i),
    status,
    attempts: status === "failed" ? 12 : 1,
    lastStatusCode: status === "delivered" ? 200 : status === "failed" ? 503 : null,
    lastError: status === "failed" ? TEXT.paragraph : null,
    payload: {},
    createdAt: daysAgo(i),
    deliveredAt: status === "delivered" ? daysAgo(i) : null,
    nextAttemptAt: daysAgo(-1),
  };
});

const auditLogs = many(45, (i) => ({
  id: `l${i + 1}`,
  organizationId: "org1",
  action: at(["batch.sealed", "document.created", "document.revoked", "member.role_updated", "organization.settings.default_wallet_and_retention_policy_updated"], i),
  actorType: at(["user", "api_key", "system", "wallet"], i),
  actorId: i % 4 === 2 ? null : at(["u1", hex("8", 40), uuid(777)], i),
  targetType: at(["batch", "document", "member", "settings"], i),
  targetId: i % 7 === 0 ? null : uuid(400 + (i % 7)),
  ip: i % 2 ? "2001:0db8:85a3:0000:0000:8a2e:0370:7334" : null,
  requestId: uuid(900 + i),
  createdAt: new Date(Date.parse(NOW) - i * 5_400_000).toISOString(),
  metadata: { note: TEXT.paragraph, nested: { hash: hex("9") } },
}));

const settings = {
  organizationId: "org1",
  autoSeal: true,
  requireVerifiedDomain: true,
  batchWindowMinutes: 10_080,
  defaultExpiryDays: 36_500,
  defaultWalletId: at(wallets, 1).id,
  dataAvailability: "offchain_only",
  createdAt: daysAgo(300),
  updatedAt: daysAgo(2),
  updatedBy: "u1",
};

const chain = {
  chainId: 31_337,
  address: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  registryCodeExists: true,
  rpcReachable: true,
  relayer: { address: at(wallets, 0).address, balanceWei: "1234567890000000000000000" },
  indexer: { status: "running", lag: 0, lastBlock: "987654321012", haltedReason: null, recoveryCommand: null },
};
const HEALTH: Record<string, unknown> = {
  ok: chain,
  halted: {
    ...chain,
    indexer: {
      ...chain.indexer,
      status: "halted",
      haltedReason: `Reorg deeper than the confirmation window at block 987654321012 (expected ${hex("1")}, got ${hex("2")}).`,
      recoveryCommand: "CHAIN_ID=31337 bun run chain:reindex --from-block=0 --confirm-destructive-rebuild",
    },
  },
  offline: { ...chain, rpcReachable: false, registryCodeExists: false, relayer: null, indexer: null },
};

const VERIFY = {
  valid: "a",
  "unverified-issuer": "b",
  pending: "c",
  "not-found": "d",
  revoked: "e",
  expired: "f",
  "issuer-compromised": "1",
  invalid: "2",
} as const;

const verifyResult = (leaf: string) => {
  const status =
    Object.entries(VERIFY).find(([, char]) => leaf.startsWith(hex(char, 8)))?.[0] ?? "valid";
  const found = status !== "not-found";
  return {
    status,
    leaf,
    source: "chain",
    issuer: {
      organizationName: found ? TEXT.longOrg : null,
      address: at(wallets, 0).address,
      domain: found ? "certificates.students-records.example-university.edu.bd" : null,
      domainVerified: status !== "unverified-issuer",
    },
    claimedIssuedAt: found ? seconds(daysAgo(30)) : null,
    expiresAt: found ? seconds(daysAgo(status === "expired" ? 2 : -900)) : null,
    revocation:
      status === "revoked"
        ? { reasonCode: "ISSUED_IN_ERROR", blockTimestamp: seconds(daysAgo(3)), txHash: hex("7") }
        : null,
    anchor: found
      ? { chainId: 31_337, registry: chain.address, root: hex("3"), txHash: hex("4"), blockNumber: "120", blockTimestamp: seconds(daysAgo(29)) }
      : null,
  };
};

const invitation = {
  id: "inv1",
  email: user.email,
  role: "issuer",
  organizationId: "org1",
  organizationName: TEXT.longOrg,
  organizationSlug: "acme",
  inviterId: "u9",
  inviterEmail: "office.of.the.controller.of.examinations@example-university.edu.bd",
  status: "pending",
  expiresAt: daysAgo(-14),
};

const bundle = { version: 1, leaf: hex("a"), chainId: 31_337 };

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

/** Only what this script uses, so it type-checks without Playwright installed. */
interface Locator {
  click: (options?: object) => Promise<void>;
  first: () => Locator;
  setInputFiles: (files: object) => Promise<void>;
}
interface Page {
  clock: { setFixedTime: (time: string) => Promise<void> };
  close: () => Promise<void>;
  evaluate: (script: string) => Promise<any>;
  getByRole: (role: string, options?: object) => Locator;
  goto: (url: string, options?: object) => Promise<unknown>;
  locator: (selector: string) => Locator;
  on: (event: string, handler: (error: Error) => void) => void;
  screenshot: (options: object) => Promise<unknown>;
  setContent: (html: string) => Promise<void>;
  setViewportSize: (size: { width: number; height: number }) => Promise<void>;
  url: () => string;
  waitForLoadState: (state: string, options?: object) => Promise<void>;
  waitForTimeout: (ms: number) => Promise<void>;
  waitForURL: (url: string, options?: object) => Promise<void>;
}

interface Scenario {
  health?: keyof typeof HEALTH;
  fail?: boolean;
}

interface Shot {
  name: string;
  path: string;
  /** Visit without a session cookie. */
  anonymous?: boolean;
  scenario?: Scenario;
  /** Runs after the page loads, to open a dialog, menu and so on. */
  action?: (page: Page) => Promise<void>;
  /** Screenshot only what is on screen (for overlays). */
  viewportOnly?: boolean;
  maxWidth?: number;
}

const click = (name: RegExp) => async (page: Page) => {
  await page.getByRole("button", { name }).first().click({ timeout: 4000 });
};
const overlay = { action: undefined, viewportOnly: true };
const org = "/acme";
const longTemplate = at(templates, 1).id;

const SHOTS: Shot[] = [
  { name: "home", path: "/", anonymous: true },
  { name: "login", path: "/login", anonymous: true },
  { name: "signup", path: "/login?mode=signup", anonymous: true },
  { name: "onboarding", path: "/onboarding?new=1" },
  { name: "accept-invitation", path: "/accept-invitation/inv1" },
  { name: "verify", path: "/verify", anonymous: true },
  ...Object.entries(VERIFY).map(([status, char]) => ({
    name: `verify-${status}`,
    path: `/verify/${hex(char)}`,
    anonymous: true,
  })),
  {
    name: "verify-bundle",
    path: "/verify",
    anonymous: true,
    action: async (page) => {
      await page.locator('input[type="file"]').setInputFiles({
        name: "certificate.bundle.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(bundle)),
      });
      await page.waitForURL("**/verify/bundle", { timeout: 8000 });
    },
  },

  { name: "dashboard", path: `${org}/dashboard` },
  { name: "documents", path: `${org}/documents` },
  { name: "documents-api-error", path: `${org}/documents`, scenario: { fail: true } },
  { name: "document-issued", path: `${org}/documents/${uuid(500)}` },
  { name: "document-draft", path: `${org}/documents/${uuid(501)}` },
  { name: "document-revoked", path: `${org}/documents/${uuid(504)}` },
  { name: "document-missing", path: `${org}/documents/${uuid(9999)}` },
  { name: "issue-pick-template", path: `${org}/documents/new` },
  { name: "issue-details", path: `${org}/documents/new?template=${longTemplate}` },
  { name: "batches", path: `${org}/batches` },
  ...batches.map((b) => ({ name: `batch-${b.status}`, path: `${org}/batches/${b.id}` })),
  { name: "templates", path: `${org}/templates` },
  { name: "template", path: `${org}/templates/${longTemplate}` },
  { name: "template-new", path: `${org}/templates/new` },
  { name: "template-edit", path: `${org}/templates/${longTemplate}/edit` },
  { name: "wallets", path: `${org}/wallets` },
  { name: "wallet", path: `${org}/wallets/${at(wallets, 1).id}` },
  { name: "wallet-compromised", path: `${org}/wallets/${at(wallets, 3).id}` },
  { name: "help", path: `${org}/help` },
  { name: "settings-general", path: `${org}/settings/general` },
  { name: "settings-issuing", path: `${org}/settings/issuing` },
  { name: "settings-members", path: `${org}/settings/members` },
  { name: "settings-invitations", path: `${org}/settings/invitations` },
  { name: "settings-api-keys", path: `${org}/settings/api-keys` },
  { name: "settings-webhooks", path: `${org}/settings/webhooks` },
  { name: "settings-webhook", path: `${org}/settings/webhooks/${uuid(600)}` },
  { name: "settings-audit-log", path: `${org}/settings/audit-log` },
  { name: "settings-system", path: `${org}/settings/system` },
  { name: "settings-system-halted", path: `${org}/settings/system`, scenario: { health: "halted" } },
  { name: "settings-system-offline", path: `${org}/settings/system`, scenario: { health: "offline" } },

  // Overlays
  { ...overlay, name: "open-mobile-menu", path: `${org}/dashboard`, maxWidth: 767, action: click(/open menu/i) },
  { ...overlay, name: "open-row-menu", path: `${org}/settings/members`, action: click(/actions/i) },
  { ...overlay, name: "open-invite-member", path: `${org}/settings/members`, action: click(/invite member/i) },
  { ...overlay, name: "open-create-api-key", path: `${org}/settings/api-keys`, action: click(/create api key/i) },
  { ...overlay, name: "open-add-webhook", path: `${org}/settings/webhooks`, action: click(/(add|create|new) (webhook|endpoint)/i) },
  { ...overlay, name: "open-seal-batch", path: `${org}/batches`, action: click(/seal/i) },
];

// ---------------------------------------------------------------------------
// Fake API
// ---------------------------------------------------------------------------

const unmocked = new Set<string>();

function startApi(role: string, empty: boolean) {
  const rows = <T>(list: T[]) => (empty ? [] : list);
  const paged = <T>(list: T[], query: URLSearchParams) => {
    const limit = Number(query.get("limit") ?? 20);
    const offset = Number(query.get("offset") ?? 0);
    return {
      data: rows(list).slice(offset, offset + limit),
      meta: { total: rows(list).length, limit, offset },
    };
  };
  const byId = <T extends { id: string }>(list: T[], id?: string) =>
    list.find((item) => item.id === id);

  const route = (path: string, query: URLSearchParams, cookie: string, scenario: Scenario): unknown => {
    const signedIn = cookie.includes("session_token");

    if (path === "/api/auth/get-session") {
      return signedIn
        ? { user, session: { id: "s1", userId: "u1", activeOrganizationId: "org1", expiresAt: "2030-01-01T00:00:00Z" } }
        : null;
    }
    if (path === "/api/auth/organization/list") {
      return orgs;
    }
    if (path === "/api/auth/organization/get-full-organization") {
      return { ...at(orgs, 0), members: [{ userId: "u1", role }] };
    }
    if (path === "/api/auth/organization/get-invitation") {
      return invitation;
    }
    if (path === "/health") {
      return { status: "ok", timestamp: NOW, chain: HEALTH[scenario.health ?? "ok"] };
    }
    if (path === "/verify/bundle") {
      return {
        ...verifyResult(hex("a")),
        checks: ["shape", "chain-id", "registry-address", "leaf-match", "merkle-proof", "rpcs", "rpc-consensus", "official-registry", "anchor-exists", "not-revoked", "claimed-issued-at", "issuer-domain", "not-expired"].map(
          (name, i) => ({ name, ok: i !== 11, detail: i === 11 ? TEXT.paragraph : undefined })
        ),
      };
    }
    if (path.startsWith("/verify/")) {
      return verifyResult(path.slice("/verify/".length));
    }
    if (path === "/organizations") {
      return orgs;
    }

    const [, root, , resource, id, sub] = path.split("/");
    if (root !== "organizations") {
      return undefined;
    }
    switch (resource) {
      case undefined: {
        return { ...at(orgs, 0), members: rows(members), invitations: rows(invitations) };
      }
      case "documents": {
        if (id) {
          const index = documents.findIndex((d) => d.id === id);
          return index === -1 ? undefined : documentDetail(at(documents, index), index);
        }
        const status = query.get("status");
        const batchId = query.get("batchId");
        return paged(
          documents.filter((d) => (!status || d.status === status) && (!batchId || d.batchId === batchId)),
          query
        );
      }
      case "batches": {
        if (sub === "typed-data") {
          return {
            domain: { chainId: 31_337, name: "DockChain", version: "1", verifyingContract: chain.address },
            message: { count: 3, dataHash: hex("b"), issuer: at(wallets, 0).address, root: hex("a"), windowStart: "0", windowEnd: "0" },
            primaryType: "Anchor",
            types: { Anchor: [] },
          };
        }
        if (id) {
          return byId(batches, id);
        }
        const status = query.get("status");
        return paged(batches.filter((b) => !status || b.status === status), query);
      }
      case "templates": {
        if (sub === "versions") {
          return byId(templates, id)?.versions;
        }
        return id ? byId(templates, id) : paged(templates, query);
      }
      case "wallets": {
        return id ? byId(wallets, id) : rows(wallets);
      }
      case "members": {
        const limit = Number(query.get("limit") ?? 50);
        const offset = Number(query.get("offset") ?? 0);
        return { members: rows(members).slice(offset, offset + limit), total: rows(members).length };
      }
      case "invitations": {
        return rows(invitations);
      }
      case "api-keys": {
        return rows(apiKeys);
      }
      case "webhooks": {
        if (sub === "deliveries") {
          return paged(deliveries, query);
        }
        return id ? byId(webhooks, id) : rows(webhooks);
      }
      case "audit-logs": {
        return paged(auditLogs, query);
      }
      case "settings": {
        return settings;
      }
      case "assets": {
        return [];
      }
      default: {
        return undefined;
      }
    }
  };

  return Bun.serve({
    port: API_PORT,
    fetch(request) {
      const url = new URL(request.url);
      const path = url.pathname.replace(/(.)\/$/, "$1");
      const cookie = request.headers.get("cookie") ?? "";
      const scenario: Scenario = JSON.parse(
        decodeURIComponent(/shot_scenario=([^;]+)/.exec(cookie)?.[1] ?? "%7B%7D")
      );

      if (scenario.fail && path === "/organizations/org1/documents") {
        return Response.json({ error: { code: "INTERNAL", message: `Database connection timed out. ${TEXT.paragraph}` } }, { status: 500 });
      }

      const body = route(path, url.searchParams, cookie, scenario);
      if (body === undefined) {
        if (!path.includes(uuid(9999))) {
          unmocked.add(`${request.method} ${path}`);
        }
        return Response.json({ error: { code: "NOT_FOUND", message: "Not found" } }, { status: 404 });
      }
      return Response.json(body);
    },
  });
}

// ---------------------------------------------------------------------------
// Web server
// ---------------------------------------------------------------------------

const webEnv = {
  ...process.env,
  // Bun loads the repo's .env into this script, and a NODE_ENV=development in it
  // makes `next build` fail while prerendering /_global-error.
  NODE_ENV: "production",
  API_URL: `http://localhost:${API_PORT}`,
  NEXT_TELEMETRY_DISABLED: "1",
};
const nextBin = join(WEB_DIR, "node_modules", "next", "dist", "bin", "next");

async function startWeb() {
  if (!(await Bun.file(nextBin).exists())) {
    throw new Error("Web dependencies are missing. Run: cd web && bun install");
  }
  if (await fetch(WEB_URL).catch(() => null)) {
    throw new Error(`Something is already running on ${WEB_URL}. Stop it first.`);
  }
  if (!flag("skip-build")) {
    console.log("Building web (use --skip-build next time)…");
    const build = Bun.spawn([process.execPath, "run", "build"], { cwd: WEB_DIR, env: webEnv, stdout: "inherit", stderr: "inherit" });
    if ((await build.exited) !== 0) {
      throw new Error("web build failed");
    }
  }
  const server = Bun.spawn([process.execPath, nextBin, "start", "-p", String(WEB_PORT)], { cwd: WEB_DIR, env: webEnv, stdout: "ignore", stderr: "inherit" });
  for (let i = 0; i < 60; i++) {
    if (await fetch(`${WEB_URL}/help-does-not-exist`).catch(() => null)) {
      return server;
    }
    await Bun.sleep(500);
  }
  server.kill();
  throw new Error("next start did not come up");
}

// ---------------------------------------------------------------------------
// Capture
// ---------------------------------------------------------------------------

/** Height hidden inside inner scroll areas (the dashboard scrolls <main>). */
const HIDDEN_HEIGHT = `(() => {
  const main = document.querySelector("main");
  if (!main || !/(auto|scroll)/.test(getComputedStyle(main).overflowY)) return 0;
  return main.scrollHeight - main.clientHeight;
})()`;

/** Scrolls through once so that reveal-on-scroll content is visible. */
const SCROLL_THROUGH = `(async () => {
  const scroller = document.querySelector("main") ?? document.scrollingElement;
  for (const target of [scroller, document.scrollingElement]) {
    for (let y = 0; y < target.scrollHeight; y += 400) {
      target.scrollTop = y;
      await new Promise((r) => setTimeout(r, 40));
    }
    target.scrollTop = 0;
  }
})()`;

/** Elements sticking out past the right edge without a scroll container. */
const OVERFLOW = `(() => {
  const width = document.documentElement.clientWidth;
  const clipped = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (p.tagName !== "MAIN" && /(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return true;
    }
    return false;
  };
  const bad = [];
  for (const el of document.body.querySelectorAll("*")) {
    const box = el.getBoundingClientRect();
    if (box.width && box.right > width + 1 && !clipped(el)) {
      bad.push(el.tagName.toLowerCase() + "." + String(el.getAttribute("class")).slice(0, 50));
    }
  }
  const main = document.querySelector("main");
  if (main && main.scrollWidth > main.clientWidth + 1) bad.unshift("main scrolls sideways");
  return bad.slice(0, 3);
})()`;

async function capture(browser: any, viewport: (typeof VIEWPORTS)[number], shots: Shot[], report: string[]) {
  const dir = join(OUT_DIR, String(viewport.width));
  await mkdir(dir, { recursive: true });
  const taken: string[] = [];

  for (const shot of shots) {
    if (shot.maxWidth && viewport.width > shot.maxWidth) {
      continue;
    }
    // A fresh context per shot keeps cookies and storage from leaking across.
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      hasTouch: viewport.width < 1024,
      isMobile: viewport.width < 1024,
      reducedMotion: "reduce",
      locale: "en-US",
      timezoneId: "Asia/Dhaka",
    });
    const cookies = [
      { name: "shot_scenario", value: encodeURIComponent(JSON.stringify(shot.scenario ?? {})) },
      ...(shot.anonymous ? [] : [{ name: "better-auth.session_token", value: "screenshot" }]),
    ];
    await context.addCookies(cookies.map((c) => ({ ...c, domain: "localhost", path: "/" })));

    const page: Page = await context.newPage();
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(`page error: ${error.message.slice(0, 160)}`));
    const settle = async () => {
      await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(700);
    };

    try {
      await page.clock.setFixedTime(NOW);
      await page.goto(`${WEB_URL}${shot.path}`, { timeout: 30_000 });
      await settle();
      const landed = new URL(page.url()).pathname;
      if (landed !== new URL(shot.path, WEB_URL).pathname) {
        problems.push(`redirected to ${landed}`);
      }
      if (shot.action) {
        await shot.action(page);
        await settle();
      }
      if (!shot.viewportOnly) {
        await page.evaluate(SCROLL_THROUGH);
        const hidden: number = await page.evaluate(HIDDEN_HEIGHT);
        if (hidden > 0) {
          await page.setViewportSize({
            width: viewport.width,
            height: Math.min(viewport.height + hidden, MAX_HEIGHT),
          });
        }
        await page.waitForTimeout(500);
      }
      const overflow: string[] = await page.evaluate(OVERFLOW);
      if (overflow.length > 0) {
        problems.push(`overflow: ${overflow.join(" | ")}`);
      }
      await page.screenshot({ path: join(dir, `${shot.name}.png`), fullPage: !shot.viewportOnly });
      taken.push(shot.name);
    } catch (error) {
      problems.push(`failed: ${String((error as Error).message).split("\n")[0]}`);
    }

    for (const problem of problems) {
      report.push(`${viewport.width}  ${shot.name}  ${problem}`);
    }
    console.log(`${String(viewport.width).padStart(4)}  ${shot.name}${problems.length ? "  ⚠" : ""}`);
    await context.close();
  }
  return taken;
}

async function writeSheet(browser: any, file: string, title: string, images: { label: string; src: string; width: number }[], maxWidth: number) {
  const figures = images
    .map((i) => `<figure style="width:${i.width}px"><figcaption>${i.label}</figcaption><img src="${i.src}"></figure>`)
    .join("");
  const html = join(OUT_DIR, "sheets", "_sheet.html");
  await writeFile(
    html,
    `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:32px;background:${SHEET_BG};font:600 16px system-ui,sans-serif;color:#fff;width:max-content;max-width:${maxWidth}px}h1{margin:0 0 24px;font-size:24px}div{display:flex;flex-wrap:wrap;align-items:flex-start;gap:28px}figure{margin:0}figcaption{margin-bottom:8px}img{display:block;width:100%;box-shadow:0 12px 32px #0006}</style><h1>${title}</h1><div>${figures}</div>`
  );
  const context = await browser.newContext({ viewport: { width: 800, height: 600 } });
  const page: Page = await context.newPage();
  await page.goto(Bun.pathToFileURL(html).href, { waitForLoadState: "load" });
  await page.screenshot({ path: join(OUT_DIR, "sheets", file), fullPage: true });
  await context.close();
}

async function writeSheets(browser: any, viewports: typeof VIEWPORTS, taken: Map<number, string[]>) {
  await mkdir(join(OUT_DIR, "sheets"), { recursive: true });
  const names = [...new Set([...taken.values()].flat())];
  const src = (width: number, name: string) => `../${width}/${name}.png`;

  for (const name of names) {
    const images = viewports
      .filter((v) => taken.get(v.width)?.includes(name))
      .map((v) => ({ label: `${v.name} · ${v.width}px`, src: src(v.width, name), width: v.width }));
    await writeSheet(browser, `page-${name}.png`, name, images, 8000);
  }

  const PER_SHEET = 12;
  for (const viewport of viewports) {
    const list = taken.get(viewport.width) ?? [];
    const thumb = Math.min(viewport.width, 480);
    for (let i = 0; i * PER_SHEET < list.length; i++) {
      const images = list
        .slice(i * PER_SHEET, (i + 1) * PER_SHEET)
        .map((name) => ({ label: name, src: src(viewport.width, name), width: thumb }));
      const columns = viewport.width < 700 ? 6 : 4;
      await writeSheet(browser, `all-${viewport.width}-${i + 1}.png`, `${viewport.name} · ${viewport.width}px`, images, columns * (thumb + 28));
    }
  }
  await rm(join(OUT_DIR, "sheets", "_sheet.html"), { force: true });
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  // Imported by variable so the repo type-checks without Playwright installed.
  const specifier = "playwright";
  const playwright = await import(specifier).catch(() => {
    throw new Error("Playwright is missing. Run: bun add --no-save playwright && bunx playwright install chromium");
  });

  const role = option("role") ?? "owner";
  const only = option("only")?.split(",");
  const wanted = option("viewports")?.split(",");
  const viewports = VIEWPORTS.filter((v) => !wanted || wanted.includes(v.name) || wanted.includes(String(v.width)));
  const shots = SHOTS.filter((s) => !only || only.some((part) => s.name.includes(part)));
  if (viewports.length === 0 || shots.length === 0) {
    throw new Error("Nothing matches --only / --viewports");
  }

  const api = startApi(role, flag("empty"));
  let web: Awaited<ReturnType<typeof startWeb>> | undefined;
  process.on("SIGINT", () => {
    web?.kill();
    process.exit(130);
  });

  try {
    web = await startWeb();
    const browser = await playwright.chromium.launch();
    await rm(OUT_DIR, { recursive: true, force: true });
    const report: string[] = [];
    const taken = new Map<number, string[]>();

    await Promise.all(
      viewports.map(async (viewport) => {
        taken.set(viewport.width, await capture(browser, viewport, shots, report));
      })
    );

    console.log("Building contact sheets…");
    await writeSheets(browser, viewports, taken);
    await browser.close();

    const lines = [...report.sort(), ...[...unmocked].map((u) => `unmocked request: ${u}`)];
    await writeFile(join(OUT_DIR, "report.txt"), `${lines.join("\n") || "No problems found."}\n`);
    const total = [...taken.values()].reduce((sum, list) => sum + list.length, 0);
    console.log(`\n${total} screenshots, ${lines.length} notes → ${OUT_DIR}`);
  } finally {
    web?.kill();
    api.stop(true);
  }
}

await main();