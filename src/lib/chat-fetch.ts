export const RATE_LIMITED =
  "You've asked a lot of questions. Please wait 10 minutes, then try again.";

// The rate limit is applied by Vercel before our code runs, and it replies with
// raw JSON. Turn that into a message a visitor can understand.
export const chatFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (response.status === 429) throw new Error(RATE_LIMITED);
  return response;
};
