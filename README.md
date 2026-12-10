# DockChain V2

A blockchain-based document management and verification system.

DockChain enables document issuance, management, and verification using
a backend API and blockchain integration.

> **Status:** Under active development.

## Tech Stack

- **Runtime:** Bun
- **Backend:** Elysia
- **Database:** PostgreSQL
- **ORM:** Drizzle ORM
- **Authentication:** Better Auth
- **Background Jobs:** BullMQ and Redis
- **File Storage:** S3-compatible storage
- **API Documentation:** OpenAPI
- **Testing:** Bun Test
- **Code Quality:** TypeScript, Ultracite
- **Infrastructure:** Docker Compose

## Prerequisites

- Bun
- Docker and Docker Compose
- Git

## Local Development Setup

Clone the repository:

\`\`\`bash
git clone https://github.com/Mkn0021/dockchain-v2.git
cd dockchain-v2
bun install
\`\`\`

Install the frontend and contracts dependencies:

\`\`\`bash
cd web && bun install
cd ../contracts && bun install
cd ..
\`\`\`

Create the backend and frontend environment files:

\`\`\`bash
cp .env.example .env
cp web/.env.example web/.env
\`\`\`

These `.env` files are local-only and ignored by Git. If either already exists,
update it instead of overwriting it.
For the local containers, the backend `.env` should use the `elysia_db`
database, `redis://localhost:6379`, and MinIO at `http://localhost:9000` with
the `dockchain` bucket, as shown in `.env.example`.
Generate a local document encryption key with `openssl rand -base64 32` and
put the output in `DOCUMENT_ENCRYPTION_KEYS` in the root `.env` as the value
for `kek-1`, for example `{"kek-1":"<generated-key>"}`. The example MinIO
credentials and local Hardhat private key are for local development only;
never use them in a deployed environment.

Start the local database, Redis, and MinIO. The compose setup also runs database
migrations:

\`\`\`bash
bun run docker:up
\`\`\`

In a separate terminal, start the local Hardhat node:

\`\`\`bash
bun run blockchain:dev
\`\`\`

Keep this terminal running. **On first setup, before starting the backend,**
deploy the registry to that node from the `contracts/` directory and generate
the deployment manifest and ABI used by the backend:

\`\`\`bash
cd contracts
bun run deploy:local
bun run scripts/write-deployment.ts
cd ..
\`\`\`

Use the `address` printed by the deployment script (also recorded in
`contracts/deployments/31337.json`) for both `REGISTRY_ADDRESS` in the root
`.env` and `NEXT_PUBLIC_REGISTRY_ADDRESS` in `web/.env`. Keep the chain ID at
`31337` and the RPC URL at `http://127.0.0.1:8545` in both files. The example
address is the current local deployment; replace it if your deployment differs.

Start the backend and frontend in separate terminals:

\`\`\`bash
bun run dev
\`\`\`

\`\`\`bash
cd web
bun dev
\`\`\`

The frontend is available at `http://localhost:3000`. The API runs on
`http://localhost:4000`, with OpenAPI documentation at `/openapi`.

The local Hardhat chain is in-memory and loses its state when the node stops.
After restarting it, reset and redeploy from `contracts/`, then regenerate the
manifest:

\`\`\`bash
bunx hardhat ignition deploy ignition/modules/document-registry.ts --network localhost --reset
bun run scripts/write-deployment.ts
\`\`\`

Update both environment files if the registry address changed.

### Local Setup Troubleshooting

- **Deployment file not found** or **ABI hash mismatch**: keep the Hardhat node
  running, deploy the contract, and run `bun run scripts/write-deployment.ts`
  from `contracts/` before starting the backend.
- **Connection refused at `127.0.0.1:8545`**: start the local chain with
  `bun run blockchain:dev`.
- **Registry address does not match**: set both environment files to the
  `address` in `contracts/deployments/31337.json`, then restart the backend and
  frontend.
- **Database connection or migration errors**: check `bun run docker:ps` and
  `bun run docker:logs`; the local database name is `elysia_db`.

## Development Commands

| Command                  | Purpose                      |
| ------------------------ | ---------------------------- |
| `bun run dev`            | Start development server     |
| `bun run build`          | Build the application        |
| `bun run start`          | Start the application        |
| `bun run typecheck`      | Run TypeScript checks        |
| `bun run lint`           | Check code quality           |
| `bun run format`         | Format code                  |
| `bun test`               | Run tests                    |
| `bun run db:generate`    | Generate database migrations |
| `bun run db:migrate`     | Apply migrations             |
| `bun run db:studio`      | Open Drizzle Studio          |
| `bun run docker:up`      | Start local dependencies     |
| `bun run docker:down`    | Stop local dependencies      |
| `bun run blockchain:dev` | Start the local Hardhat node |
| `bun run frontend:dev`   | Start the frontend           |

## Project Structure

\`\`\`text
src/
├── auth/
├── config/
├── db/
│ └── schema/
├── email/
├── features/
├── queues/
├── redis/
├── s3/
└── shared/

tests/
\`\`\`

Application features belong under `src/features/`.
Database schemas belong under `src/db/schema/`.
Tests belong in the root `tests/` directory.

## Development Workflow

- Keep changes focused on one feature per branch.
- Add tests for new behavior and regression fixes.
- Use database migrations for schema changes.
- Run typecheck, lint, and tests before merging.
- Merge completed feature branches into `main` after review.

## License

See [LICENSE](LICENSE).
