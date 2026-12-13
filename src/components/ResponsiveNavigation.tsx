"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { MenuIcon, menuIconPaths } from "@/components/MenuIcon";
import messages from "@/utils/pt-BR.json";
import { Tooltip } from "./Tooltip";

const NavigationMotion = dynamic(
  () => import("./ResponsiveNavigationMotion").then((module) => module.ResponsiveNavigationMotion).catch(() => () => null),
  { ssr: false },
);

export interface NavigationMotionController {
  setOpen: (open: boolean, immediate?: boolean) => void;
  finish: () => void;
}

interface ResponsiveNavigationProps {
  children: ReactNode;
}

export function ResponsiveNavigation({ children }: ResponsiveNavigationProps) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<NavigationMotionController | null>(null);
  const openRef = useRef(false);
  const immediateRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const [motionRequested, setMotionRequested] = useState(false);
  const [motionRoot, setMotionRoot] = useState<HTMLDivElement | null>(null);

  const assignRoot = useCallback((element: HTMLDivElement | null) => {
    rootRef.current = element;
    setMotionRoot(element);
  }, []);

  const changeOpen = useCallback((open: boolean, immediate = false) => {
    openRef.current = open;
    immediateRef.current = immediate;
    setIsOpen(open);
  }, []);

  const fitPanel = useCallback(() => {
    const panel = panelRef.current;
    const scroll = panel?.querySelector<HTMLElement>("[data-menu-scroll]");
    if (panel && scroll) {
      // Offset medido do layout, sem acrescentar uma dimensão ao Design System.
      const top = Math.max(0, panel.getBoundingClientRect().top);
      scroll.style.maxHeight = `max(var(--ds-target-min), calc(100dvh - ${top}px - var(--ds-space-lg)))`;
    }
  }, []);

  useLayoutEffect(() => {
    if (isOpen) fitPanel();
    if (controllerRef.current) {
      controllerRef.current.setOpen(isOpen, immediateRef.current);
    } else {
      // A navegação não depende do download ou da execução do GSAP.
      if (panelRef.current) panelRef.current.style.visibility = isOpen ? "visible" : "hidden";
      rootRef.current?.querySelectorAll<SVGPathElement>("[data-menu-line]").forEach((line, index) => {
        line.setAttribute("d", menuIconPaths[isOpen ? "open" : "closed"][index]);
      });
      rootRef.current?.setAttribute("data-menu-state", isOpen ? "open" : "closed");
    }
  }, [isOpen, fitPanel]);

  useEffect(() => {
    // Prepara motion somente quando a navegação responsiva estiver visível.
    const controller = new AbortController();
    const resize = () => {
      if (!rootRef.current) return;
      if (getComputedStyle(rootRef.current).display === "none") {
        const hadFocus = rootRef.current.contains(document.activeElement);
        openRef.current = false;
        immediateRef.current = true;
        setIsOpen(false);
        controllerRef.current?.setOpen(false, true);
        if (hadFocus) rootRef.current.parentElement?.querySelector<HTMLAnchorElement>('nav a[aria-current="page"]')?.focus();
      } else {
        setMotionRequested(true);
        fitPanel();
        controllerRef.current?.setOpen(openRef.current, true);
      }
    };
    window.addEventListener("resize", resize, { signal: controller.signal });
    const observer = new ResizeObserver(resize);
    if (rootRef.current?.parentElement) observer.observe(rootRef.current.parentElement);
    return () => { controller.abort(); observer.disconnect(); };
  }, [fitPanel]);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    document.addEventListener("pointerdown", (event) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        changeOpen(false);
        if (panelRef.current?.contains(document.activeElement)) buttonRef.current?.focus({ preventScroll: true });
      }
    }, { signal: controller.signal });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        changeOpen(false, true);
        buttonRef.current?.focus({ preventScroll: true });
      }
    }, { signal: controller.signal });
    return () => controller.abort();
  }, [isOpen, changeOpen]);

  return (
    <div
      ref={assignRoot}
      data-responsive-navigation
      className="z-20 xl:hidden"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) changeOpen(false, true);
      }}
    >
      <Tooltip content={isOpen ? messages.PLATFORM_CLOSE_NAVIGATION : messages.PLATFORM_OPEN_NAVIGATION} disabled={isOpen} align="start"><button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={isOpen ? messages.PLATFORM_CLOSE_NAVIGATION : messages.PLATFORM_OPEN_NAVIGATION}
        onPointerEnter={() => setMotionRequested(true)}
        onFocus={() => setMotionRequested(true)}
        onPointerDown={() => setMotionRequested(true)}
        onClick={(event) => changeOpen(!openRef.current, event.detail === 0)}
        className={`ds-press relative z-10 inline-flex size-[calc(var(--ds-target-min)+var(--ds-space-sm)+var(--ds-border-width)*2)] items-center justify-center rounded-panel border-control-border [border-width:var(--ds-border-width)] ${isOpen ? "bg-primary text-primary-foreground" : "bg-background text-foreground pointer-fine:hover:bg-muted"}`}
      >
        <MenuIcon />
      </button></Tooltip>
      <div
        ref={panelRef}
        id={panelId}
        data-menu-panel
        data-expanding-panel
        inert={!isOpen}
        aria-hidden={!isOpen}
        className="invisible absolute start-ds-lg top-full isolate mt-ds-sm w-[calc(var(--ds-space-4xl)*5)] max-w-[calc(100vw-var(--ds-space-lg)*2)] rounded-overlay text-foreground sm:start-ds-2xl lg:start-ds-3xl"
        onFocusCapture={() => controllerRef.current?.finish()}
        onClick={(event) => {
          if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
          if (event.target instanceof Element && event.target.closest("a[href]")) {
            changeOpen(false, true);
            buttonRef.current?.focus({ preventScroll: true });
          }
        }}
      >
        <div data-menu-surface data-expanding-surface aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 rounded-overlay border-border bg-surface shadow-overlay [border-width:var(--ds-border-width)]" />
        <div data-menu-scroll className="max-h-[max(var(--ds-target-min),calc(100dvh-var(--ds-target-min)*3-var(--ds-space-3xl)))] overflow-y-auto overscroll-contain rounded-overlay p-ds-sm [&_a]:w-full [&_a]:rounded-card [&_a]:py-ds-md [&_a]:text-body [&_ul]:flex-col">
          <p className="px-ds-lg py-ds-md text-caption text-muted-foreground">{messages.PLATFORM_NAVIGATION_LABEL}</p>
          {children}
        </div>
      </div>
      {motionRequested && motionRoot && <NavigationMotion root={motionRoot} controllerRef={controllerRef} openRef={openRef} />}
    </div>
  );
}
