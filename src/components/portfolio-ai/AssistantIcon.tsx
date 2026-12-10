interface AssistantIconProps {
  name: "assistant" | "user" | "copy" | "send";
}

const paths: Record<AssistantIconProps["name"], string> = {
  assistant: "m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z",
  user: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2",
  copy: "M9 9h12v12H9V9ZM15 5V3H3v12h2",
  send: "M12 20V4m-7 7 7-7 7 7",
};

export function AssistantIcon({ name }: AssistantIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="var(--ds-focus-width)"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="size-ds-xl shrink-0"
    >
      <path d={paths[name]} />
    </svg>
  );
}
