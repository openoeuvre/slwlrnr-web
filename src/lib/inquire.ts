/** The Inquire form's topics. The legal pages link to /inquire?topic=<id>. */
export const INQUIRE_TOPICS = [
  { id: "general", label: "General question" },
  { id: "support", label: "Help with an account, membership or order" },
  { id: "feedback", label: "Feedback" },
  { id: "press", label: "Press, marketing or collaboration" },
  { id: "dispute", label: "A dispute or legal notice" },
  { id: "privacy", label: "Privacy request (copy, correct or delete my data)" },
  { id: "report", label: "Report content or a Create problem" },
] as const;

export type InquireTopic = (typeof INQUIRE_TOPICS)[number]["id"];

export const isInquireTopic = (v: unknown): v is InquireTopic =>
  INQUIRE_TOPICS.some((t) => t.id === v);

export const INQUIRE_LIMITS = {
  name: 120,
  email: 254,
  message: 5000,
  minMessage: 10,
  perHourPerVisitor: 5,
  minSecondsOnPage: 3, // faster than this is almost certainly a bot
};
