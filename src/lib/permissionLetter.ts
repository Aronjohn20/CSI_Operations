export interface PermissionParagraphs {
  paragraph1: string;
  paragraph2: string;
}

/**
 * Local rule-based fallback generator for crisp, formal 2-paragraph
 * Permission Letter body text. Never invents facts (such as "software-based platform").
 */
export function generateLocalPermissionParagraphs(params: {
  eventName: string;
  briefDescription?: string;
  branchesString: string;
  mode?: "Offline" | "Online" | "Hybrid" | string;
  venue: string;
}): PermissionParagraphs {
  const { eventName, briefDescription, branchesString, mode, venue } = params;

  const cleaned = (briefDescription || "")
    .replace(/\s+/g, " ")
    .trim();

  // Extract at most 1-2 crisp core sentences without granular examples or twists
  let summarySentence = "";
  if (cleaned) {
    // Drop leading boilerplate if the user already pasted "The Computer Society of India..."
    const withoutBoilerplate = cleaned.replace(
      /^The Computer Society of India.*?titled\s+[^.]+\.\s*/i,
      ""
    );
    const sentences = (withoutBoilerplate || cleaned)
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const core = sentences[0] || "";
    summarySentence = core.length > 260 ? core.slice(0, 257).trimEnd() + "..." : core;
  }

  const paragraph1 = summarySentence
    ? `The Computer Society of India (CSI) Student Branch, RSET, is planning to organize a technical event titled ${eventName}. ${summarySentence}`
    : `The Computer Society of India (CSI) Student Branch, RSET, is planning to organize a technical event titled ${eventName}, aimed at encouraging creativity, technical learning, and active student participation.`;

  const isOnline =
    (mode || "").toLowerCase() === "online" ||
    /google\s*meet|zoom|teams|online|virtual/i.test(venue || "");

  const locationPhrase = isOnline
    ? `online via ${venue || "an online platform"}`
    : `at ${venue || "the college campus"}`;

  const paragraph2 = `The event is open to students from the ${branchesString} departments and will be conducted ${locationPhrase}. It will be coordinated under the supervision of the faculty and student coordinators of the CSI Student Branch to ensure smooth and disciplined execution.`;

  return { paragraph1, paragraph2 };
}

