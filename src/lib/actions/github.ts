"use server";

import { parsePublicCalendar, type GithubCalendarData } from "@/lib/github-calendar";

export async function fetchGithubContributions(username: string): Promise<GithubCalendarData | null> {
  if (!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username)) return null;

  // The public profile is authoritative for both date attribution and visibility.
  try {
    const result = await fetch("https://github.com/users/" + username + "/contributions", {
      headers: { "Accept-Language": "en-US" },
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 300 },
    });
    return result.ok ? parsePublicCalendar(await result.text()) : null;
  } catch {
    return null;
  }
}
