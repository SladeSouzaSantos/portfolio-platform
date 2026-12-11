import messages from "@/utils/pt-BR.json";

export function PlatformIntro() {
  return (
    <section data-home-intro aria-labelledby="page-title" className="max-w-3xl space-y-ds-xl">
      <p className="font-mono text-caption font-medium text-muted-foreground" lang="en">
        {messages.PLATFORM_HUB_LABEL}
      </p>
      <h1 id="page-title" className="text-heading-lg font-semibold sm:text-heading-xl">
        {messages.PLATFORM_NAME}
      </h1>
      <p className="text-body-lg text-muted-foreground">{messages.PLATFORM_DESCRIPTION}</p>
      <a
        href="#modules-title"
        className="inline-flex min-h-(--ds-target-min) items-center gap-ds-lg rounded-control bg-primary px-ds-xl py-ds-md font-medium text-primary-foreground no-underline transition-colors duration-(--ds-duration-fast) ease-standard hover:bg-primary-hover active:bg-primary-active"
      >
        {messages.PLATFORM_EXPLORE_MODULES}
        <span aria-hidden="true">↓</span>
      </a>
    </section>
  );
}
