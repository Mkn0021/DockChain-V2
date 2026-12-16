import { join } from "node:path";

const CONTRACTS_DIR = join(import.meta.dirname, "..", "contracts");
const RPC_URL = "http://127.0.0.1:8545";
const STARTUP_TIMEOUT_MS = 60_000;

interface RpcResponse {
  result?: string;
  error?: { message?: string };
}

async function waitForLocalNode(node: Bun.Subprocess): Promise<void> {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  let lastError = "No response from the local RPC node.";

  while (Date.now() < deadline) {
    if (node.exitCode !== null) {
      throw new Error(
        `Local blockchain node exited with code ${node.exitCode}.`
      );
    }

    let response: Response;
    try {
      response = await fetch(RPC_URL, {
        body: JSON.stringify({
          id: 1,
          jsonrpc: "2.0",
          method: "eth_chainId",
          params: [],
        }),
        headers: { "content-type": "application/json" },
        method: "POST",
        signal: AbortSignal.timeout(1000),
      });
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      await Bun.sleep(500);
      continue;
    }

    if (!response.ok) {
      lastError = `RPC returned HTTP ${response.status}.`;
      await Bun.sleep(500);
      continue;
    }

    const body = (await response.json()) as RpcResponse;
    if (body.error) {
      throw new Error(body.error.message ?? "Local RPC request failed.");
    }
    if (body.result !== "0x7a69") {
      throw new Error(
        `Expected local chain ID 31337, received ${body.result ?? "no result"}.`
      );
    }

    return;
  }

  throw new Error(`Local blockchain node did not become ready: ${lastError}`);
}

async function runContractsCommand(...args: string[]): Promise<void> {
  const command = Bun.spawn(["bun", ...args], {
    cwd: CONTRACTS_DIR,
    stderr: "inherit",
    stdin: "inherit",
    stdout: "inherit",
  });
  const exitCode = await command.exited;

  if (exitCode !== 0) {
    throw new Error(`bun ${args.join(" ")} exited with code ${exitCode}.`);
  }
}

async function main(): Promise<void> {
  const node = Bun.spawn(["bun", "node"], {
    cwd: CONTRACTS_DIR,
    stderr: "inherit",
    stdin: "inherit",
    stdout: "inherit",
  });

  try {
    await waitForLocalNode(node);
    await runContractsCommand("run", "deploy:local:reset");
    await runContractsCommand("run", "scripts/write-deployment.ts");

    console.log(
      "Local blockchain and registry are ready. Press Ctrl+C to stop."
    );

    const exitCode = await node.exited;
    if (exitCode !== 0) {
      throw new Error(`Local blockchain node exited with code ${exitCode}.`);
    }
  } catch (error) {
    if (node.exitCode === null) {
      node.kill("SIGTERM");
      await node.exited;
    }
    throw error;
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
