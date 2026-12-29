import { NextRequest, NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/auth";
import { generateLocalPermissionParagraphs } from "@/lib/permissionLetter";

export async function POST(req: NextRequest) {
  try {
    const auth = await authorizeRequest(req, ["admin", "coordinator"]);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, error: auth.error },
        { status: auth.status }
      );
    }

    const body = await req.json();
    const eventName = typeof body?.eventName === "string" ? body.eventName.trim() : "";
    const briefDescription =
      typeof body?.briefDescription === "string" ? body.briefDescription.trim() : "";
    const branchesString =
      typeof body?.branchesString === "string" && body.branchesString.trim()
        ? body.branchesString.trim()
        : "all eligible";
    const mode = typeof body?.mode === "string" ? body.mode.trim() : "Offline";
    const venue = typeof body?.venue === "string" ? body.venue.trim() : "";

    if (!eventName) {
      return NextResponse.json(
        { success: false, error: "eventName is required." },
        { status: 400 }
      );
    }

    const fallback = generateLocalPermissionParagraphs({
      eventName,
      briefDescription,
      branchesString,
      mode,
      venue,
    });

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({
        success: true,
        ...fallback,
        mode: "local_fallback",
        notice: "GEMINI_API_KEY is not set; used crisp local formatter.",
      });
    }

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
    const prompt = [
      "You are writing the body of a formal college Permission Letter addressed to the Principal of Rajagiri School of Engineering and Technology (RSET), Kakkanad.",
      "Rewrite the provided event details into EXACTLY 2 crisp, concise, formal paragraphs (JSON format only).",
      "Strict rules:",
      "- Paragraph 1 (2 sentences max): State that the Computer Society of India (CSI) Student Branch, RSET, is planning to organize the event titled <eventName>, and briefly summarize what the event is and its core purpose.",
      "- Paragraph 2 (2 sentences max): State who can participate (using the provided target departments), where/how it will be conducted (using only the provided mode and venue), and a brief high-level line that it will be conducted smoothly under faculty/student coordination.",
      "- DO NOT include detailed implementation steps, specific software/tools, example topics, surprise twists, or judging rubrics.",
      "- DO NOT invent any facts not present in the input (for example, NEVER say 'software-based platform' unless explicitly stated).",
      "- Output ONLY valid JSON with keys \"paragraph1\" and \"paragraph2\". No markdown fences, no extra keys.",
      "",
      `Event Name: ${eventName}`,
      `Mode: ${mode}`,
      `Venue/Platform: ${venue}`,
      `Target Departments: ${branchesString}`,
      `Detailed Description: ${briefDescription || "N/A"}`,
    ].join("\n");

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text().catch(() => "");
      console.warn("Gemini API error:", geminiRes.status, errText);
      return NextResponse.json({
        success: true,
        ...fallback,
        mode: "local_fallback",
        notice: `Gemini API returned HTTP ${geminiRes.status}; used local fallback.`,
      });
    }

    const geminiData = await geminiRes.json();
    const rawText: string =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    try {
      const parsed = JSON.parse(rawText);
      const paragraph1 = typeof parsed?.paragraph1 === "string" ? parsed.paragraph1.trim() : "";
      const paragraph2 = typeof parsed?.paragraph2 === "string" ? parsed.paragraph2.trim() : "";

      if (paragraph1 && paragraph2) {
        return NextResponse.json({
          success: true,
          paragraph1,
          paragraph2,
          mode: "gemini",
        });
      }
    } catch {
      console.warn("Failed to parse Gemini JSON output, falling back.");
    }

    return NextResponse.json({
      success: true,
      ...fallback,
      mode: "local_fallback",
      notice: "Could not parse Gemini response; used local fallback.",
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to generate permission letter." },
      { status: 500 }
    );
  }
}

