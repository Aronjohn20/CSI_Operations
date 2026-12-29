import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/auth";

async function shortenWithBitly(
  longUrl: string
): Promise<{ bitlyUrl: string | null; error?: string }> {
  const token = process.env.BITLY_ACCESS_TOKEN?.trim();
  if (!token) {
    return {
      bitlyUrl: null,
      error: "BITLY_ACCESS_TOKEN is not configured in .env.local or Vercel Environment Variables.",
    };
  }

  const cleanLongUrl = typeof longUrl === "string" ? longUrl.trim() : "";
  if (!cleanLongUrl || (!cleanLongUrl.startsWith("https://") && !cleanLongUrl.startsWith("http://"))) {
    return {
      bitlyUrl: null,
      error: "A valid Google Form URL (https://...) is required to create a Bitly link.",
    };
  }

  try {
    const bitlyRes = await fetch("https://api-ssl.bitly.com/v4/shorten", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        long_url: cleanLongUrl,
        domain: "bit.ly",
      }),
    });

    const bitlyData = await bitlyRes.json().catch(() => ({}));
    if (bitlyRes.ok && bitlyData?.link) {
      return { bitlyUrl: bitlyData.link };
    }

    const msg =
      bitlyData?.description ||
      bitlyData?.message ||
      `Bitly API responded with HTTP ${bitlyRes.status}`;
    console.warn("Bitly API error:", bitlyRes.status, msg);
    return { bitlyUrl: null, error: msg };
  } catch (err: any) {
    const msg = err?.message || "Bitly network request failed.";
    console.warn("Bitly shortening failed:", msg);
    return { bitlyUrl: null, error: msg };
  }
}

export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(req, ["admin", "coordinator"]);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, error: auth.error },
        { status: auth.status }
      );
    }

    const payload = await req.json();
    const action = payload.action || "";

    // Action: Standalone Bitly URL shortening
    if (action === "shorten_url") {
      const longUrl = payload.longUrl;
      if (!longUrl) {
        return NextResponse.json(
          { success: false, error: "longUrl is required" },
          { status: 400 }
        );
      }
      const { bitlyUrl, error: bitlyError } = await shortenWithBitly(longUrl);
      if (!bitlyUrl) {
        return NextResponse.json(
          {
            success: false,
            error: bitlyError || "Bitly failed to shorten the URL.",
            bitlyUrl: null,
          },
          { status: 502 }
        );
      }
      return NextResponse.json({
        success: true,
        bitlyUrl,
      });
    }

    // Route feedback actions to feedback webhook (or master fallback), and registration actions to master webhook (or feedback fallback)
    const isFeedbackAction = action.includes("feedback");
    const webhookUrl = isFeedbackAction
      ? (process.env.CSI_FEEDBACK_WEBHOOK_URL || process.env.CSI_GOOGLE_WEBHOOK_URL)
      : (process.env.CSI_GOOGLE_WEBHOOK_URL || process.env.CSI_FEEDBACK_WEBHOOK_URL);

    if (!webhookUrl) {
      return NextResponse.json(
        {
          success: false,
          error: "Google Drive webhook is not configured on the server.",
        },
        { status: 500 }
      );
    }

    // Call Google Apps Script Web App with automatic retry for cold starts / transient timeouts
    let lastError: any = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 28000); // 28s timeout

        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          redirect: "follow",
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`Google Apps Script responded with HTTP ${response.status}`);
        }

        const result = await response.json();
        
        // Auto-shorten Registration Form URL if created
        if (action === "create_form" && result.success && result.formUrl) {
          const { bitlyUrl, error: bitlyError } = await shortenWithBitly(result.formUrl);
          if (bitlyUrl) {
            result.bitlyUrl = bitlyUrl;
          } else if (bitlyError) {
            result.bitlyError = bitlyError;
          }
        }

        return NextResponse.json(result);
      } catch (err: any) {
        lastError = err;
        if (attempt === 1) {
          // Wait 800ms before second attempt if cold start or network glitch
          await new Promise((res) => setTimeout(res, 800));
        }
      }
    }

    throw lastError || new Error("Failed to communicate with CSI Google Webhook after retrying.");
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to communicate with CSI Google Webhook",
      },
      { status: 500 }
    );
  }
}

