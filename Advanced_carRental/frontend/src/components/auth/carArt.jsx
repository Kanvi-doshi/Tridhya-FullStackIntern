// Small side-view car for the logo
export const CarLogo = ({ className = "" }) => (
  <svg
    viewBox="0 0 40 24"
    className={className}
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M7 18H3V12Q4 10 9 9L14 4H25L31 10Q37 11 37 14V18H33M15 18H25M9 9.5H31" />
    <circle cx="11" cy="18" r="3.5" />
    <circle cx="29" cy="18" r="3.5" />
  </svg>
);

// Large glowing outline sedan for the bottom of the blue panel
export const CarArt = ({ className = "" }) => (
  <svg
    viewBox="0 0 300 102"
    className={className}
    aria-hidden="true"
    fill="none"
    stroke="#e0f2fe"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ filter: "drop-shadow(0 0 5px #7dd3fc)" }}
  >
    <path d="M22 73C14 70 12 62 14 52Q17 43 40 38C72 20 105 10 142 11C176 12 200 24 220 40C252 44 274 52 283 61C289 68 286 75 274 76H256A28 28 0 0 0 200 76H100A28 28 0 0 0 44 76Z" />
    <path d="M62 38C88 22 112 16 138 17L142 39ZM149 17C172 18 192 28 207 40L153 39Z" />
    <path d="M104 57Q150 53 196 57M262 54Q272 56 279 63M15 50H30M116 46H127M176 46H187M207 40L217 35L222 42M103 70H197" />
    {[72, 228].map((x) => (
      <g key={x}>
        <circle cx={x} cy="77" r="22" />
        <circle cx={x} cy="77" r="15" />
        <circle cx={x} cy="77" r="4" />
      </g>
    ))}
  </svg>
);
