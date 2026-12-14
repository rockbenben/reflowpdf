/**
 * Pure inline-SVG schematics illustrating each PDF conversion layout mode
 * and the empty dropzone transformation. Decorative (`aria-hidden`) and styled
 * strictly via CSS custom properties so they follow theme tokens with zero
 * hard-coded palette literals in TSX.
 */

export type ModeDiagramKind = "magnify" | "hybrid" | "preserve" | "reflow" | "dropzone";

export interface ModeDiagramProps {
  kind: ModeDiagramKind;
}

export function ModeDiagram({ kind }: ModeDiagramProps) {
  if (kind === "dropzone") {
    return (
      <svg
        className="rp-drop-diagram"
        viewBox="0 0 132 56"
        fill="none"
        aria-hidden="true"
      >
        {/* Source multi-column desktop sheet */}
        <rect
          x="4"
          y="6"
          width="44"
          height="44"
          rx="5"
          fill="var(--panel, #ffffff)"
          stroke="var(--line, #dce3ea)"
          strokeWidth="1.5"
        />
        <rect x="10" y="13" width="14" height="3" rx="1.5" fill="var(--muted, #5f6b76)" opacity="0.55" />
        <rect x="10" y="19" width="14" height="2.5" rx="1.2" fill="var(--line, #dce3ea)" />
        <rect x="10" y="24" width="14" height="2.5" rx="1.2" fill="var(--line, #dce3ea)" />
        <rect x="10" y="29" width="11" height="2.5" rx="1.2" fill="var(--line, #dce3ea)" />
        <rect x="28" y="13" width="14" height="3" rx="1.5" fill="var(--muted, #5f6b76)" opacity="0.55" />
        <rect x="28" y="19" width="14" height="2.5" rx="1.2" fill="var(--line, #dce3ea)" />
        <rect x="28" y="24" width="14" height="2.5" rx="1.2" fill="var(--line, #dce3ea)" />
        <rect x="28" y="29" width="10" height="2.5" rx="1.2" fill="var(--line, #dce3ea)" />
        <rect x="10" y="36" width="32" height="8" rx="2" fill="var(--lens-soft, #ebf3fc)" />

        {/* Transition arrow */}
        <path
          d="M57 28h16m0 0-4.5-4.5M73 28l-4.5 4.5"
          stroke="var(--lens, #1664c0)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Target portrait phone page */}
        <rect
          x="84"
          y="3"
          width="34"
          height="50"
          rx="6"
          fill="var(--panel, #ffffff)"
          stroke="var(--lens, #1664c0)"
          strokeWidth="1.6"
        />
        <rect x="97" y="7" width="8" height="2" rx="1" fill="var(--line, #dce3ea)" />
        <rect x="90" y="14" width="22" height="4" rx="1.5" fill="var(--lens, #1664c0)" />
        <rect x="90" y="21" width="22" height="3" rx="1.5" fill="var(--graphite-2, #475460)" opacity="0.55" />
        <rect x="90" y="27" width="20" height="3" rx="1.5" fill="var(--graphite-2, #475460)" opacity="0.45" />
        <rect x="90" y="34" width="22" height="12" rx="2.5" fill="var(--lens-soft, #ebf3fc)" />
      </svg>
    );
  }

  return (
    <svg
      className="rp-mode-svg"
      viewBox="0 0 88 38"
      fill="none"
      aria-hidden="true"
    >
      {kind === "magnify" && (
        <>
          {/* 2-col source */}
          <rect x="2" y="4" width="30" height="30" rx="4" fill="var(--panel, #ffffff)" stroke="var(--line, #dce3ea)" strokeWidth="1.2" />
          <rect x="6" y="9" width="10" height="20" rx="1.5" fill="var(--lens-soft, #ebf3fc)" stroke="var(--lens, #1664c0)" strokeWidth="1" />
          <rect x="18" y="9" width="10" height="20" rx="1.5" fill="var(--surface-subtle, #eef2f6)" />
          {/* arrow */}
          <path d="M38 19h10m0 0-3-3m3 3-3 3" stroke="var(--lens, #1664c0)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* magnified single column phone page */}
          <rect x="54" y="2" width="28" height="34" rx="4.5" fill="var(--panel, #ffffff)" stroke="var(--lens, #1664c0)" strokeWidth="1.4" />
          <rect x="59" y="8" width="18" height="3.5" rx="1.2" fill="var(--lens, #1664c0)" />
          <rect x="59" y="14" width="18" height="2.8" rx="1.2" fill="var(--graphite-2, #475460)" opacity="0.55" />
          <rect x="59" y="19" width="15" height="2.8" rx="1.2" fill="var(--graphite-2, #475460)" opacity="0.45" />
          <rect x="59" y="24" width="18" height="7" rx="1.5" fill="var(--lens-soft, #ebf3fc)" />
        </>
      )}

      {kind === "hybrid" && (
        <>
          {/* Title band + 2-col body */}
          <rect x="2" y="4" width="30" height="30" rx="4" fill="var(--panel, #ffffff)" stroke="var(--line, #dce3ea)" strokeWidth="1.2" />
          <rect x="6" y="8" width="22" height="5" rx="1.2" fill="var(--reticle, #c8372d)" opacity="0.24" />
          <rect x="6" y="16" width="10" height="13" rx="1.2" fill="var(--lens-soft, #ebf3fc)" stroke="var(--lens, #1664c0)" strokeWidth="1" />
          <rect x="18" y="16" width="10" height="13" rx="1.2" fill="var(--surface-subtle, #eef2f6)" />
          {/* arrow */}
          <path d="M38 19h10m0 0-3-3m3 3-3 3" stroke="var(--lens, #1664c0)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* large heading + magnified column */}
          <rect x="54" y="2" width="28" height="34" rx="4.5" fill="var(--panel, #ffffff)" stroke="var(--lens, #1664c0)" strokeWidth="1.4" />
          <rect x="59" y="7" width="18" height="4" rx="1.2" fill="var(--reticle, #c8372d)" opacity="0.72" />
          <rect x="59" y="13" width="14" height="3" rx="1.2" fill="var(--graphite-2, #475460)" opacity="0.55" />
          <rect x="59" y="19" width="18" height="12" rx="1.8" fill="var(--lens-soft, #ebf3fc)" stroke="var(--lens, #1664c0)" strokeWidth="0.9" />
        </>
      )}

      {kind === "preserve" && (
        <>
          {/* Framed page with figure & lines */}
          <rect x="2" y="4" width="30" height="30" rx="4" fill="var(--panel, #ffffff)" stroke="var(--line, #dce3ea)" strokeWidth="1.2" />
          <rect x="6" y="9" width="10" height="10" rx="1.5" fill="var(--lens-soft, #ebf3fc)" />
          <rect x="18" y="9" width="10" height="2.2" rx="1" fill="var(--muted, #5f6b76)" opacity="0.55" />
          <rect x="18" y="13" width="10" height="2.2" rx="1" fill="var(--line, #dce3ea)" />
          <rect x="18" y="17" width="8" height="2.2" rx="1" fill="var(--line, #dce3ea)" />
          <rect x="6" y="22" width="22" height="2.2" rx="1" fill="var(--line, #dce3ea)" />
          <rect x="6" y="26" width="18" height="2.2" rx="1" fill="var(--line, #dce3ea)" />
          {/* arrow */}
          <path d="M38 19h10m0 0-3-3m3 3-3 3" stroke="var(--lens, #1664c0)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* proportionally scaled page */}
          <rect x="55" y="5" width="26" height="28" rx="4" fill="var(--panel, #ffffff)" stroke="var(--lens, #1664c0)" strokeWidth="1.4" />
          <rect x="59" y="9.5" width="8" height="8" rx="1.2" fill="var(--lens-soft, #ebf3fc)" stroke="var(--lens, #1664c0)" strokeWidth="0.8" />
          <rect x="69" y="9.5" width="8" height="2" rx="1" fill="var(--graphite-2, #475460)" opacity="0.55" />
          <rect x="69" y="13" width="8" height="2" rx="1" fill="var(--graphite-2, #475460)" opacity="0.4" />
          <rect x="59" y="20" width="18" height="2" rx="1" fill="var(--graphite-2, #475460)" opacity="0.4" />
          <rect x="59" y="24" width="15" height="2" rx="1" fill="var(--graphite-2, #475460)" opacity="0.35" />
        </>
      )}

      {kind === "reflow" && (
        <>
          {/* Dense small lines */}
          <rect x="2" y="4" width="30" height="30" rx="4" fill="var(--panel, #ffffff)" stroke="var(--line, #dce3ea)" strokeWidth="1.2" />
          <rect x="6" y="9" width="22" height="2" rx="1" fill="var(--muted, #5f6b76)" opacity="0.5" />
          <rect x="6" y="13" width="22" height="2" rx="1" fill="var(--muted, #5f6b76)" opacity="0.45" />
          <rect x="6" y="17" width="20" height="2" rx="1" fill="var(--muted, #5f6b76)" opacity="0.45" />
          <rect x="6" y="21" width="22" height="2" rx="1" fill="var(--muted, #5f6b76)" opacity="0.45" />
          <rect x="6" y="25" width="16" height="2" rx="1" fill="var(--muted, #5f6b76)" opacity="0.4" />
          {/* arrow */}
          <path d="M38 19h10m0 0-3-3m3 3-3 3" stroke="var(--lens, #1664c0)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* wide spaced large text lines */}
          <rect x="54" y="2" width="28" height="34" rx="4.5" fill="var(--panel, #ffffff)" stroke="var(--lens, #1664c0)" strokeWidth="1.4" />
          <rect x="59" y="8" width="18" height="4" rx="1.5" fill="var(--lens, #1664c0)" />
          <rect x="59" y="15" width="18" height="4" rx="1.5" fill="var(--graphite-2, #475460)" opacity="0.6" />
          <rect x="59" y="22" width="18" height="4" rx="1.5" fill="var(--graphite-2, #475460)" opacity="0.55" />
          <rect x="59" y="29" width="12" height="4" rx="1.5" fill="var(--graphite-2, #475460)" opacity="0.45" />
        </>
      )}
    </svg>
  );
}
