import { createHttpClient } from "@ably/pubsub-server";
import {
  CHANNEL_PREFIX,
  TICTACTOE_CHANNEL_PREFIX,
  TONGITS_CHANNEL_PREFIX,
} from "@/utils/online/room";

/**
 * Mints a short-lived Ably token for one browser.
 *
 * The API key stays on the server; the client only ever sees a token that can
 * publish and subscribe on Dama room channels.
 */
export async function GET() {
  const apiKey = process.env.ABLY_API_KEY;
  if (!apiKey) {
    return Response.json(
      {
        error: "missing_key",
        message:
          "Online play needs ABLY_API_KEY. Create a free Ably app and add its API key to .env.local.",
      },
      { status: 503 },
    );
  }

  // The token owns the client id: browsers never have to agree on one.
  const clientId = `dama-${crypto.randomUUID().slice(0, 12)}`;

  try {
    const ably = createHttpClient({ key: apiKey });
    const tokenRequest = await ably.auth.createTokenRequest({
      clientId,
      ttl: 1000 * 60 * 60 * 4,
      capability: {
        [`${CHANNEL_PREFIX}:*`]: ["publish", "subscribe", "presence"],
        [`${TONGITS_CHANNEL_PREFIX}:*`]: ["publish", "subscribe", "presence"],
        [`${TICTACTOE_CHANNEL_PREFIX}:*`]: ["publish", "subscribe", "presence"],
      },
    });
    return Response.json(tokenRequest);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to mint an Ably token.";
    return Response.json({ error: "token_failed", message }, { status: 500 });
  }
}
