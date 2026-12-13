import type { CaseObjectKind } from '../../game/caseTypes';

interface InspectIllustrationProps {
  kind: CaseObjectKind;
}

/** Crisp pixel-art SVG close-up scenes in a muted Papers, Please bureaucratic palette. */
export function InspectIllustration({ kind }: InspectIllustrationProps) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        backgroundColor: '#141712',
        border: '3px solid #151813',
        boxShadow: 'inset 0 0 0 2px #3b4036',
        overflow: 'hidden',
      }}
    >
      <svg
        viewBox="0 0 320 180"
        shapeRendering="crispEdges"
        style={{
          display: 'block',
          width: '100%',
          height: 'auto',
          imageRendering: 'pixelated',
        }}
      >
        {renderScene(kind)}
      </svg>
      <div
        className="pp-scanlines"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      />
    </div>
  );
}

function renderScene(kind: CaseObjectKind) {
  switch (kind) {
    case 'body_marker':
      return (
        <>
          {/* Wooden floor & rug */}
          <rect x="0" y="0" width="320" height="180" fill="#322820" />
          <rect x="0" y="36" width="320" height="2" fill="#251d17" />
          <rect x="0" y="72" width="320" height="2" fill="#251d17" />
          <rect x="0" y="108" width="320" height="2" fill="#251d17" />
          <rect x="0" y="144" width="320" height="2" fill="#251d17" />
          <rect x="20" y="20" width="210" height="140" fill="#4f222c" />
          <rect x="24" y="24" width="202" height="132" fill="#5e2935" />

          {/* Occipital blood pool */}
          <rect x="84" y="54" width="44" height="34" fill="#591216" />
          <rect x="90" y="48" width="32" height="44" fill="#6e171b" />
          <rect x="78" y="64" width="14" height="14" fill="#470d10" />

          {/* Chalk outline */}
          <rect x="102" y="52" width="28" height="2" fill="#d4cfc2" />
          <rect x="130" y="54" width="2" height="24" fill="#d4cfc2" />
          <rect x="132" y="78" width="56" height="2" fill="#d4cfc2" />
          <rect x="188" y="80" width="2" height="42" fill="#d4cfc2" />
          <rect x="100" y="122" width="88" height="2" fill="#d4cfc2" />
          <rect x="98" y="54" width="2" height="68" fill="#d4cfc2" />

          {/* Victim top-down pixel body */}
          <rect x="106" y="60" width="24" height="24" fill="#c9a589" />
          <rect x="104" y="58" width="20" height="14" fill="#8b8e94" />
          <rect x="130" y="58" width="48" height="40" fill="#2c333f" />
          <rect x="132" y="98" width="44" height="16" fill="#232830" />
          <rect x="178" y="66" width="36" height="12" fill="#1e232b" />
          <rect x="178" y="84" width="36" height="12" fill="#1e232b" />
          <rect x="214" y="66" width="10" height="10" fill="#121417" />
          <rect x="214" y="84" width="10" height="10" fill="#121417" />
          {/* Arm bent */}
          <rect x="138" y="44" width="14" height="16" fill="#2c333f" />
          <rect x="140" y="38" width="10" height="8" fill="#c9a589" />

          {/* Fallen broken glasses */}
          <rect x="64" y="112" width="10" height="6" fill="#9bc5d4" />
          <rect x="76" y="114" width="10" height="6" fill="#9bc5d4" />
          <rect x="74" y="113" width="2" height="2" fill="#1d1e20" />

          {/* Yellow Evidence Marker #01 */}
          <polygon points="246,128 272,128 266,104 252,104" fill="#d9b44a" />
          <rect x="246" y="128" width="26" height="4" fill="#997b28" />
          <text
            x="259"
            y="122"
            textAnchor="middle"
            fill="#1b1a16"
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
          >
            01
          </text>
        </>
      );

    case 'window':
      return (
        <>
          {/* Exterior night sky & backyard lawn visible outside */}
          <rect x="0" y="0" width="320" height="180" fill="#262a23" />
          <rect x="34" y="14" width="252" height="108" fill="#101824" />
          {/* Yard ground outside */}
          <rect x="34" y="86" width="252" height="36" fill="#1a291e" />
          {/* Moonlit fence silhouette */}
          <rect x="34" y="72" width="252" height="14" fill="#141e18" />
          <rect x="52" y="68" width="6" height="18" fill="#1f2c23" />
          <rect x="108" y="68" width="6" height="18" fill="#1f2c23" />
          <rect x="164" y="68" width="6" height="18" fill="#1f2c23" />
          <rect x="220" y="68" width="6" height="18" fill="#1f2c23" />
          <rect x="270" y="68" width="6" height="18" fill="#1f2c23" />

          {/* Glass shards scattered OUTSIDE on the grass */}
          <polygon points="78,98 88,94 84,104" fill="#8ad4eb" />
          <polygon points="118,108 132,102 126,114" fill="#a8e2f5" />
          <polygon points="154,96 168,92 162,104" fill="#77c3db" />
          <polygon points="188,110 202,104 196,116" fill="#a8e2f5" />
          <polygon points="222,98 234,94 230,104" fill="#8ad4eb" />
          <polygon points="140,114 148,110 146,118" fill="#c7eefb" />

          {/* Window wooden frame & remaining jagged glass edges */}
          <rect x="28" y="10" width="264" height="8" fill="#4f3723" />
          <rect x="28" y="10" width="8" height="114" fill="#4f3723" />
          <rect x="284" y="10" width="8" height="114" fill="#4f3723" />
          <rect x="156" y="18" width="8" height="104" fill="#4f3723" />
          <polygon points="36,18 68,18 48,46 36,64" fill="#4d788a" opacity="0.65" />
          <polygon points="284,18 248,18 268,48 284,72" fill="#4d788a" opacity="0.65" />

          {/* Interior sill (clean, almost no shards inside) */}
          <rect x="22" y="122" width="276" height="14" fill="#5e432c" />
          <rect x="22" y="136" width="276" height="44" fill="#2d2620" />

          {/* Label pointing outside */}
          <rect x="108" y="148" width="104" height="18" fill="#151813" />
          <text
            x="160"
            y="160"
            textAnchor="middle"
            fill="#d9b44a"
            fontSize="9"
            fontWeight="bold"
            fontFamily="monospace"
          >
            CACOS NO QUINTAL
          </text>
        </>
      );

    case 'painting':
      return (
        <>
          <rect x="0" y="0" width="320" height="180" fill="#2e312b" />
          {/* Wood wall paneling */}
          <rect x="0" y="138" width="320" height="42" fill="#3c2b1e" />
          <rect x="0" y="136" width="320" height="4" fill="#543c2a" />

          {/* Outer mahogany frame */}
          <rect x="38" y="22" width="244" height="104" fill="#422614" />
          <rect x="46" y="30" width="228" height="88" fill="#633a1f" />
          {/* Brass plaque */}
          <rect x="56" y="38" width="208" height="72" fill="#b8923a" />
          <rect x="60" y="42" width="200" height="64" fill="#d1ab4f" />
          {/* Corner rivets */}
          <rect x="64" y="46" width="4" height="4" fill="#5c4412" />
          <rect x="252" y="46" width="4" height="4" fill="#5c4412" />
          <rect x="64" y="98" width="4" height="4" fill="#5c4412" />
          <rect x="252" y="98" width="4" height="4" fill="#5c4412" />

          <text
            x="160"
            y="62"
            textAnchor="middle"
            fill="#2b2009"
            fontSize="11"
            fontWeight="bold"
            fontFamily="monospace"
          >
            NOGUEIRA &amp; VASCONCELOS
          </text>
          <rect x="86" y="68" width="148" height="2" fill="#5c4412" />
          <text
            x="160"
            y="84"
            textAnchor="middle"
            fill="#2b2009"
            fontSize="10"
            fontFamily="monospace"
          >
            DISTRIBUIDORA LOCAL
          </text>
          <text
            x="160"
            y="99"
            textAnchor="middle"
            fill="#5e1616"
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
          >
            FUNDADA EM 14/08
          </text>
        </>
      );

    case 'drawer':
      return (
        <>
          <rect x="0" y="0" width="320" height="180" fill="#231c16" />
          {/* Desk top edge */}
          <rect x="24" y="10" width="272" height="24" fill="#523722" />
          {/* Open drawer box */}
          <rect x="44" y="34" width="232" height="128" fill="#3a2617" />
          <rect x="54" y="42" width="212" height="104" fill="#24180f" />
          {/* Drawer handle front */}
          <rect x="44" y="146" width="232" height="16" fill="#5a3d26" />
          <rect x="132" y="151" width="56" height="6" fill="#9ca3af" />

          {/* Office pens & clips */}
          <rect x="68" y="56" width="48" height="6" fill="#1e3a5f" />
          <rect x="74" y="66" width="42" height="5" fill="#7c2d12" />
          <rect x="220" y="54" width="18" height="8" fill="#cbd5e1" />

          {/* Handwritten Note */}
          <rect x="118" y="54" width="96" height="78" fill="#dfd5b8" />
          <rect x="118" y="54" width="96" height="8" fill="#c9bd9d" />
          <text
            x="128"
            y="78"
            fill="#292524"
            fontSize="9"
            fontWeight="bold"
            fontFamily="monospace"
          >
            ADIANTAMENTO:
          </text>
          <text
            x="128"
            y="94"
            fill="#7f1d1d"
            fontSize="11"
            fontWeight="bold"
            fontFamily="monospace"
          >
            R$ 500 - SONIA
          </text>
          <rect x="128" y="106" width="74" height="2" fill="#78716c" />
          <rect x="128" y="114" width="58" height="2" fill="#78716c" />
        </>
      );

    case 'statuette':
      return (
        <>
          {/* Shelf background */}
          <rect x="0" y="0" width="320" height="180" fill="#24201c" />
          <rect x="28" y="138" width="264" height="20" fill="#4f3622" />
          <rect x="28" y="158" width="264" height="22" fill="#322114" />

          {/* Pedestal */}
          <rect x="126" y="116" width="68" height="22" fill="#3a2a1d" />
          <rect x="132" y="112" width="56" height="6" fill="#523c29" />

          {/* Bronze statuette silhouette */}
          <rect x="142" y="82" width="36" height="30" fill="#a16207" />
          <rect x="146" y="50" width="28" height="32" fill="#ca8a04" />
          <rect x="150" y="30" width="20" height="20" fill="#d97706" />
          {/* Highlight */}
          <rect x="150" y="54" width="6" height="22" fill="#eab308" />

          {/* Subtle dark-reddish washed residue in the metal grooves & base */}
          <rect x="140" y="96" width="16" height="10" fill="#6b1d1d" opacity="0.82" />
          <rect x="154" y="102" width="20" height="8" fill="#541616" opacity="0.88" />
          <rect x="134" y="114" width="22" height="4" fill="#6b1d1d" opacity="0.7" />
          <rect x="164" y="82" width="8" height="6" fill="#541616" opacity="0.65" />
        </>
      );

    case 'safe':
      return (
        <>
          <rect x="0" y="0" width="320" height="180" fill="#232722" />
          {/* Safe body */}
          <rect x="64" y="18" width="140" height="144" fill="#374151" />
          <rect x="74" y="28" width="120" height="124" fill="#111827" />
          {/* Shelf inside */}
          <rect x="74" y="88" width="120" height="6" fill="#4b5563" />

          {/* Dust outline where contracts folder was removed */}
          <rect x="86" y="104" width="96" height="40" fill="#1f2937" />
          <rect
            x="90"
            y="108"
            width="88"
            height="32"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <text
            x="134"
            y="128"
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="9"
            fontFamily="monospace"
          >
            CONTRATOS?
          </text>

          {/* Swung open heavy door on right */}
          <rect x="204" y="18" width="66" height="144" fill="#4b5563" />
          <rect x="210" y="26" width="54" height="128" fill="#334155" />
          {/* Intact combination dial */}
          <rect x="226" y="72" width="22" height="22" fill="#cbd5e1" />
          <rect x="231" y="77" width="12" height="12" fill="#1e293b" />
          {/* Intact handle */}
          <rect x="216" y="104" width="6" height="28" fill="#94a3b8" />
        </>
      );

    case 'sink':
      return (
        <>
          <rect x="0" y="0" width="320" height="180" fill="#2d3540" />
          {/* Tiled wall */}
          <rect x="0" y="14" width="320" height="2" fill="#1e252d" />
          <rect x="0" y="54" width="320" height="2" fill="#1e252d" />
          {/* Porcelain counter & basin */}
          <rect x="44" y="34" width="232" height="126" fill="#cbd5e1" />
          <rect x="64" y="50" width="192" height="94" fill="#94a3b8" />
          <rect x="74" y="58" width="172" height="78" fill="#e2e8f0" />

          {/* Damp sheen & subtle diluted dark-red residue near drain */}
          <rect x="128" y="80" width="64" height="40" fill="#cbd5e1" opacity="0.65" />
          <rect x="138" y="84" width="44" height="32" fill="#7c2d2d" opacity="0.45" />
          <rect x="108" y="72" width="14" height="8" fill="#7c2d2d" opacity="0.35" />
          <rect x="192" y="106" width="12" height="8" fill="#7c2d2d" opacity="0.35" />

          {/* Faucet */}
          <rect x="148" y="22" width="24" height="32" fill="#64748b" />
          <rect x="154" y="42" width="12" height="18" fill="#94a3b8" />

          {/* Drain */}
          <rect x="148" y="88" width="24" height="24" fill="#334155" />
          <rect x="154" y="94" width="12" height="12" fill="#0f172a" />
        </>
      );

    case 'trash':
      return (
        <>
          <rect x="0" y="0" width="320" height="180" fill="#1e242c" />
          {/* Service area tiled concrete floor */}
          <rect x="0" y="132" width="320" height="48" fill="#29313b" />
          {/* Bin & open black garbage bag */}
          <rect x="36" y="34" width="248" height="122" fill="#11161d" />
          <rect x="44" y="42" width="232" height="106" fill="#090c10" />
          {/* Bag folds */}
          <rect x="40" y="28" width="60" height="14" fill="#1c222b" />
          <rect x="220" y="28" width="60" height="14" fill="#1c222b" />

          {/* Stolen gold watches discarded inside */}
          <rect x="66" y="74" width="26" height="10" fill="#b45309" />
          <rect x="74" y="70" width="12" height="18" fill="#eab308" />
          <rect x="77" y="73" width="6" height="12" fill="#fef3c7" />

          <rect x="98" y="96" width="24" height="10" fill="#92400e" />
          <rect x="104" y="92" width="12" height="18" fill="#d97706" />

          {/* Victim's smashed 2010 phone */}
          <rect x="142" y="64" width="34" height="58" fill="#334155" />
          <rect x="146" y="70" width="26" height="36" fill="#0f172a" />
          <polygon points="146,72 172,96 168,100 146,78" fill="#64748b" />
          <rect x="155" y="110" width="8" height="6" fill="#94a3b8" />

          {/* 21:32 Pharmacy receipt (bandages & antiseptic) */}
          <rect x="196" y="54" width="64" height="82" fill="#e5e0cf" />
          <rect x="196" y="54" width="64" height="10" fill="#cfc9b4" />
          <text
            x="228"
            y="75"
            textAnchor="middle"
            fill="#1e293b"
            fontSize="7"
            fontWeight="bold"
            fontFamily="monospace"
          >
            DROGARIA 24H
          </text>
          <text
            x="228"
            y="88"
            textAnchor="middle"
            fill="#991b1b"
            fontSize="8"
            fontWeight="bold"
            fontFamily="monospace"
          >
            21:32 SEG
          </text>
          <text x="202" y="104" fill="#334155" fontSize="6.5" fontFamily="monospace">
            CURATIVOS
          </text>
          <text x="202" y="116" fill="#334155" fontSize="6.5" fontFamily="monospace">
            ANTISSÉPTICO
          </text>
          <rect x="202" y="124" width="50" height="2" fill="#78716c" />
        </>
      );

    case 'mailbox':
      return (
        <>
          <rect x="0" y="0" width="320" height="180" fill="#2c241d" />
          {/* Entryway wooden side table */}
          <rect x="26" y="20" width="268" height="140" fill="#4f3622" />
          <rect x="34" y="28" width="252" height="124" fill="#5e412a" />
          {/* Brass house keys */}
          <rect x="52" y="48" width="16" height="16" fill="#d97706" />
          <rect x="68" y="54" width="22" height="4" fill="#d97706" />

          {/* Handwritten neighbor note */}
          <rect x="92" y="34" width="164" height="114" fill="#eae2c9" />
          <rect x="92" y="34" width="164" height="12" fill="#d3c9ab" />
          <text
            x="104"
            y="58"
            fill="#1e293b"
            fontSize="9"
            fontWeight="bold"
            fontFamily="monospace"
          >
            RECADO - VIZINHA (Nº 15)
          </text>
          <rect x="104" y="64" width="140" height="2" fill="#9ca3af" />
          <text x="104" y="82" fill="#292524" fontSize="8.5" fontFamily="monospace">
            SEDÃ CINZA ESTACIONADO
          </text>
          <text x="104" y="96" fill="#292524" fontSize="8.5" fontFamily="monospace">
            EM FRENTE À CASA 14:
          </text>
          <text
            x="174"
            y="116"
            textAnchor="middle"
            fill="#7f1d1d"
            fontSize="13"
            fontWeight="bold"
            fontFamily="monospace"
          >
            BRA-4E29
          </text>
          <text
            x="174"
            y="134"
            textAnchor="middle"
            fill="#334155"
            fontSize="9"
            fontWeight="bold"
            fontFamily="monospace"
          >
            20:45 ÀS 21:20 (SEG)
          </text>
        </>
      );

    default:
      return (
        <>
          <rect x="0" y="0" width="320" height="180" fill="#232720" />
          <rect x="52" y="34" width="216" height="112" fill="#3b4036" />
          <rect x="64" y="46" width="192" height="88" fill="#1e221b" />
          <text
            x="160"
            y="94"
            textAnchor="middle"
            fill="#d9b44a"
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
          >
            EXAME DE EVIDÊNCIA
          </text>
        </>
      );
  }
}
