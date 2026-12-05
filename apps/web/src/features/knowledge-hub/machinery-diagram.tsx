'use client';

interface MachineryDiagramProps {
  machineryName: string;
  categoryCode: string;
  subsystemNames: string[];
}

export function MachineryDiagram({
  machineryName,
  categoryCode,
  subsystemNames,
}: MachineryDiagramProps) {
  const blocks = subsystemNames.slice(0, 4);
  while (blocks.length < 4) {
    blocks.push(`Subsystem ${blocks.length + 1}`);
  }

  return (
    <figure className="rounded-xl border border-surface-border bg-slate-50 p-4">
      <svg
        viewBox="0 0 720 220"
        className="w-full h-auto"
        role="img"
        aria-label={`Conceptual engineering block diagram for ${machineryName}`}
      >
        <defs>
          <marker
            id="flow-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369a1" />
          </marker>
        </defs>

        <rect x="8" y="8" width="704" height="204" rx="12" fill="#ffffff" stroke="#cbd5e1" />
        <text x="24" y="34" fontSize="13" fontWeight="700" fill="#0f172a">
          Conceptual System Flow — Category {categoryCode}: {machineryName}
        </text>
        <text x="24" y="52" fontSize="11" fill="#475569">
          Educational architecture overview (not an OEM piping &amp; instrumentation schematic)
        </text>

        {blocks.map((label, idx) => {
          const x = 24 + idx * 172;
          return (
            <g key={`${label}-${idx}`}>
              <rect
                x={x}
                y="78"
                width="148"
                height="74"
                rx="10"
                fill={idx === 0 ? '#e0f2fe' : idx === 3 ? '#ecfdf5' : '#f8fafc'}
                stroke="#0284c7"
                strokeWidth="1.5"
              />
              <text x={x + 12} y="102" fontSize="10" fontWeight="700" fill="#0369a1">
                STAGE {idx + 1}
              </text>
              <text x={x + 12} y="124" fontSize="11.5" fontWeight="600" fill="#0f172a">
                {label.length > 20 ? `${label.slice(0, 18)}...` : label}
              </text>
              {idx < 3 ? (
                <line
                  x1={x + 148}
                  y1="115"
                  x2={x + 170}
                  y2="115"
                  stroke="#0369a1"
                  strokeWidth="2"
                  markerEnd="url(#flow-arrow)"
                />
              ) : null}
            </g>
          );
        })}

        <rect x="24" y="168" width="672" height="30" rx="6" fill="#fefce8" stroke="#fde047" />
        <text x="36" y="187" fontSize="10.5" fill="#854d0e">
          Monitoring, alarms, interlocks, and OEM operating envelopes govern live operation. Always consult vessel-specific manuals.
        </text>
      </svg>
      <figcaption className="mt-2 text-xs text-slate-600">
        Conceptual block diagram illustrating primary subsystems and functional flow for{' '}
        <span className="font-medium text-navy-900">{machineryName}</span>.
      </figcaption>
    </figure>
  );
}

