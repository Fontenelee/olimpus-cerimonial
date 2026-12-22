export function PortalIcon({
  name,
  size = 20,
}: {
  name:
    | "profile"
    | "chat"
    | "team"
    | "send"
    | "back"
    | "search"
    | "logout"
    | "event"
    | "check"
    | "settings"
    | "lock"
    | "close";
  size?: number;
}) {
  const paths = {
    profile: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-1a8 6 0 0 1 16 0v1",
    chat: "M21 11a9 9 0 0 1-9 9H4l-2 2V11a9 9 0 0 1 19 0ZM7 10h10M7 14h6",
    team: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87",
    send: "m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13",
    back: "m15 18-6-6 6-6M9 12h12",
    search: "m21 21-5-5",
    logout: "M9 21H3V3h6M16 17l5-5-5-5M21 12H9",
    event: "M4 5h16v16H4V5ZM4 10h16M8 2v6M16 2v6",
    check: "m5 12 4 4L20 5",
    settings:
      "M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2m8.8 8.8 2 2M5.6 18.4l2-2m8.8-8.8 2-2",
    lock: "M5 11h14v10H5V11ZM8 11V7a4 4 0 0 1 8 0v4",
    close: "m6 6 12 12M6 18 18 6",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
      {name === "team" && <circle cx="9" cy="7" r="4" />}
      {name === "search" && <circle cx="10.5" cy="10.5" r="6.5" />}
      {name === "settings" && <circle cx="12" cy="12" r="5" />}
    </svg>
  );
}
