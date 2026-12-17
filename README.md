# DockChain V2

<p align="center">
  <img src="docs/images/dockchain-banner.png" alt="DockChain V2 — Document issuance and on-chain verification" width="100%">
</p>

<p align="center">
  <a href="https://bun.sh"><img src="https://img.shields.io/badge/Bun-Runtime-fbf0df?logo=bun&logoColor=000" alt="Bun"></a>
  <a href="https://elysiajs.com"><img src="https://img.shields.io/badge/Elysia-Backend-8b5cf6" alt="Elysia"></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://www.postgresql.org"><img src="https://img.shields.io/badge/PostgreSQL-Database-4169e1?logo=postgresql&logoColor=white" alt="PostgreSQL"></a>
  <a href="https://hardhat.org"><img src="https://img.shields.io/badge/Hardhat-3-yellow?logo=ethereum" alt="Hardhat"></a>
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#how-it-works">How It Works</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#technology-stack">Technology Stack</a> ·
  <a href="#getting-started">Getting Started</a>
</p>

DockChain is a blockchain-based document issuance and verification platform for certificates and other verifiable credentials. Organizations can create reusable document templates, issue documents to recipients, and anchor their integrity proofs to an Ethereum-compatible blockchain.

Each issued document can be delivered as a PDF containing a QR code, accompanied by a cryptographic proof bundle. Its authenticity can be independently verified against the on-chain registry without relying on the platform as a trusted authority.

> **Project Status:** Under active development. The verification API is operational; the public-facing verification experience is still in development.

## Overview

DockChain provides an end-to-end workflow for issuing, managing, and verifying digital credentials.

- **Template Management** — Create reusable document templates using SVG layouts and dynamic placeholders.
- **Document Issuance** — Generate individual documents, issue documents in bulk, or import recipient data through CSV.
- **Batch Anchoring** — Group documents into batches and anchor their Merkle roots on-chain.
- **Wallet-Based Authorization** — Allow issuers to authorize batch submissions using their own registered wallets.
- **Independent Verification** — Verify document integrity using cryptographic proofs and blockchain state.
- **Document Delivery** — Generate PDF documents with QR codes and deliver them to recipients.
- **Revocation Management** — Revoke issued documents and handle compromised issuer credentials.
- **Organization Management** — Manage organization members, invitations, permissions, and API access.

## How It Works

DockChain uses Merkle trees to anchor multiple documents through a single blockchain transaction.

1. An organization creates documents using a published template.
2. Documents are sealed into a batch, and a Merkle tree is generated.
3. The issuer signs the batch using their registered wallet.
4. A relayer submits the signed Merkle root to the `DocumentRegistry` smart contract.
5. An indexer processes contract events and synchronizes the on-chain state with the database.
6. Recipients receive their PDF documents and associated proof bundles.

### Document Lifecycle

```mermaid
sequenceDiagram
    actor I as Issuer
    participant A as DockChain API
    participant C as DocumentRegistry
    actor H as Holder

    I->>A: Create documents
    A->>A: Seal batch and build Merkle tree
    I->>A: Sign batch with wallet
    A->>C: Relay anchor transaction
    C-->>A: Anchored event
    A->>A: Index contract event
    A->>H: Deliver PDF and proof bundle

    I->>C: Revoke document
    C-->>A: Revocation event
    A->>A: Update indexed state
    A->>H: Send revocation notification
```

### Verification

Each document is associated with a cryptographic commitment included in its batch's Merkle root.

A verifier can use the document's proof bundle to:

- Reconstruct and verify the Merkle proof.
- Check the corresponding batch against the registry contract.
- Validate issuer authorization.
- Check the document's revocation status.

Verification does not require trusting DockChain's database for the document's integrity.

### Revocation and Issuer Compromise

Documents can be revoked through the issuer's wallet or through an authorized relayed transaction.

If an issuer's signing key is compromised, the issuer can report the compromise and establish a cutoff date. Documents anchored after that cutoff can subsequently be identified as affected by the issuer compromise.

## Architecture

```mermaid
flowchart LR
    I([Issuer]) --> W[Next.js Dashboard]
    W --> A[Elysia API]

    A --> DB[(PostgreSQL)]
    A --> S3[(S3 Storage)]
    A --> R[(Redis)]

    R --> Q[BullMQ Workers]

    Q --> C[[DocumentRegistry]]
    Q --> E[Email Delivery]

    C --> IDX[Chain Indexer]
    IDX --> DB

    H([Recipient / Verifier]) --> V[Verification API]
    V --> C
```

The backend coordinates document creation, authentication, storage, batch processing, and delivery. BullMQ workers handle asynchronous operations, while the chain indexer processes smart contract events and reconciles blockchain state with the application database.

## Technology Stack

| Layer                  | Technology                |
| ---------------------- | ------------------------- |
| Runtime                | Bun                       |
| Language               | TypeScript                |
| Backend Framework      | Elysia                    |
| Frontend Framework     | Next.js 16, React 19      |
| Styling                | Tailwind CSS 4, shadcn/ui |
| Data Fetching          | TanStack Query            |
| Authentication         | Better Auth               |
| Validation             | Zod                       |
| Database               | PostgreSQL                |
| ORM                    | Drizzle ORM               |
| Background Jobs        | BullMQ                    |
| Queue Storage          | Redis                     |
| Object Storage         | S3-compatible storage     |
| Smart Contracts        | Solidity                  |
| Contract Development   | Hardhat 3                 |
| Contract Libraries     | OpenZeppelin              |
| Blockchain Integration | viem, wagmi               |
| API Documentation      | OpenAPI                   |
| PDF and QR Generation  | pdf-lib, qrcode           |
| Email                  | React Email, Resend       |
| Local Infrastructure   | Docker Compose            |
| Verification           | `@dockchain/verify`       |

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- [Bun](https://bun.sh)
- [Docker](https://www.docker.com/) with Docker Compose
- [Git](https://git-scm.com/)
- Node.js 22+

### 1. Clone the Repository

```bash
git clone https://github.com/Mkn0021/DockChain-V2.git

cd DockChain-V2
```

### 2. Install Dependencies

Install the root, frontend, and smart contract dependencies:

```bash
bun install

cd web && bun install

cd ../contracts && bun install

cd ..
```

### 3. Configure Environment Variables

Create the environment files:

```bash
cp .env.example .env
cp web/.env.example web/.env
```

If either file already exists, update it instead of overwriting it.

Generate a document encryption key:

```bash
openssl rand -base64 32
```

Add the generated key to the root `.env` file:

```env
DOCUMENT_ENCRYPTION_KEYS={"kek-1":"<generated-base64-key>"}
DOCUMENT_ENCRYPTION_ACTIVE_KEY_ID=kek-1
```

The example credentials and local blockchain private key are intended exclusively for local development. Never use them in production.

### 4. Start Local Infrastructure

Start PostgreSQL, Redis, and MinIO:

```bash
bun run docker:up
```

The local Compose configuration also handles database migrations.

Check the running services:

```bash
bun run docker:ps
```

View service logs:

```bash
bun run docker:logs
```

### 5. Start the Local Blockchain

In a separate terminal, start the local Hardhat network and deploy the `DocumentRegistry` contract:

```bash
bun run blockchain:local
```

Keep this process running while developing.

The deployment manifest is generated at:

```text
contracts/deployments/31337.json
```

Copy the deployed contract address into both environment files:

| File        | Variable                       |
| ----------- | ------------------------------ |
| Root `.env` | `REGISTRY_ADDRESS`             |
| `web/.env`  | `NEXT_PUBLIC_REGISTRY_ADDRESS` |

For local development, use:

```env
CHAIN_ID=31337
RPC_URLS=http://127.0.0.1:8545
```

Configure the corresponding public chain ID and RPC URL in `web/.env` as well.

> **Note:** The local Hardhat network is in-memory. Restarting it resets the blockchain state. Run `bun run blockchain:local` again and update the registry address if the deployment changes.

### 6. Start the Application

Start the backend API:

```bash
bun run dev
```

Start the frontend in another terminal:

```bash
bun run frontend:dev
```

### Local Services

| Service               | URL                           |
| --------------------- | ----------------------------- |
| Dashboard             | http://localhost:3000         |
| Backend API           | http://localhost:4000         |
| OpenAPI Documentation | http://localhost:4000/openapi |
| MinIO API             | http://localhost:9000         |
| MinIO Console         | http://localhost:9001         |

## Configuration

Environment variables are documented in:

- Root `.env.example` — Backend, database, blockchain, storage, and queue configuration.
- `web/.env.example` — Frontend, API, and public blockchain configuration.

Important backend variables:

| Variable                   | Description                                    |
| -------------------------- | ---------------------------------------------- |
| `DATABASE_URL`             | PostgreSQL connection string                   |
| `REDIS_URL`                | Redis connection string                        |
| `APP_PUBLIC_URL`           | Public application URL used in generated links |
| `BETTER_AUTH_SECRET`       | Authentication secret                          |
| `BETTER_AUTH_URL`          | Backend authentication URL                     |
| `CHAIN_ID`                 | Blockchain network identifier                  |
| `RPC_URLS`                 | Blockchain RPC endpoint                        |
| `REGISTRY_ADDRESS`         | Deployed DocumentRegistry address              |
| `RELAYER_PRIVATE_KEY`      | Relayer wallet private key                     |
| `DOCUMENT_ENCRYPTION_KEYS` | Document encryption key set                    |
| `S3_*`                     | S3-compatible storage configuration            |
| `RESEND_*`                 | Email delivery configuration                   |
| `BULL_BOARD_*`             | Queue dashboard credentials                    |

## API Overview

Organization-specific resources are managed under:

```text
/organizations/:organizationId
```

| Resource   | Endpoint      | Operations                                            |
| ---------- | ------------- | ----------------------------------------------------- |
| Templates  | `/templates`  | Create, version, preview, publish                     |
| Assets     | `/assets`     | Upload, list, delete                                  |
| Documents  | `/documents`  | Create, bulk issue, import, PDF, proof bundle, revoke |
| Batches    | `/batches`    | Seal, sign, retry, cancel                             |
| Wallets    | `/wallets`    | Register, verify domain, report compromise            |
| Webhooks   | `/webhooks`   | Manage, test, retry deliveries                        |
| Settings   | `/settings`   | Organization configuration                            |
| API Keys   | `/api-keys`   | Manage API credentials                                |
| Audit Logs | `/audit-logs` | Review organization activity                          |

### Public Endpoints

| Method | Endpoint            | Description                                 |
| ------ | ------------------- | ------------------------------------------- |
| `GET`  | `/verify/:leaf`     | Verify a document using its leaf identifier |
| `POST` | `/verify/bundle`    | Verify a document proof bundle              |
| `GET`  | `/issuers/:address` | Retrieve issuer information                 |
| `GET`  | `/registry`         | Retrieve active registry deployment         |
| `GET`  | `/health`           | Service health check                        |

Interactive API documentation is available at `/openapi`.

## Project Structure

```text
.
├── src/
│   ├── auth/             # Authentication
│   ├── config/           # Application configuration
│   ├── db/               # Database schemas and migrations
│   ├── email/            # Email templates and delivery
│   ├── features/         # API feature modules
│   ├── queues/           # Background jobs and workers
│   ├── redis/            # Redis integration
│   ├── s3/               # Object storage
│   └── shared/           # Shared utilities and infrastructure
│
├── web/                  # Next.js frontend
├── contracts/            # Solidity contracts and Hardhat configuration
├── packages/
│   └── verify/           # Verification library and CLI
├── scripts/              # Development and maintenance scripts
├── tests/                # Backend and integration tests
│
├── docker-compose.local.yml
├── package.json
└── README.md
```

## Development

### Available Commands

| Command                    | Description                           |
| -------------------------- | ------------------------------------- |
| `bun run dev`              | Start the backend in watch mode       |
| `bun run build`            | Build the backend                     |
| `bun run start`            | Start the backend                     |
| `bun run typecheck`        | Run TypeScript checks                 |
| `bun run lint`             | Check code quality                    |
| `bun run format`           | Apply formatting and fixes            |
| `bun run db:generate`      | Generate database migrations          |
| `bun run db:migrate`       | Apply database migrations             |
| `bun run db:studio`        | Open Drizzle Studio                   |
| `bun run db:seed`          | Seed development data                 |
| `bun run chain:reindex`    | Rebuild indexed blockchain state      |
| `bun run docker:up`        | Start local dependencies              |
| `bun run docker:down`      | Stop local dependencies               |
| `bun run blockchain:local` | Start local chain and deploy registry |
| `bun run frontend:dev`     | Start the frontend                    |

### Testing

Run backend tests:

```bash
bun test
```

Run smart contract tests:

```bash
cd contracts
bunx hardhat test
```

Run verification package tests:

```bash
cd packages/verify
bun test
```

Run backend type checking and linting:

```bash
bun run typecheck
bun run lint
```

Run frontend checks:

```bash
cd web

bun run typecheck
bun run lint
```

## Contributing

Contributions, bug reports, and suggestions are welcome.

For substantial changes, open an issue first to discuss the proposed implementation.

When contributing:

- Keep changes focused on a single feature or improvement.
- Follow the existing project conventions.
- Include tests for new functionality and regression fixes.
- Use database migrations for schema changes.
- Run relevant type checks, linting, and tests before submitting a pull request.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

## License

See [LICENSE](LICENSE) for license information.
