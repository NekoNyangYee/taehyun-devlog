import { useId } from "react";
import { Check } from "lucide-react";
import { useTheme, type ThemeMode } from "@components/components/ThemeProvider";

function Preview({ mode }: { mode: ThemeMode }) {
  const id = useId().replace(/:/g, "");
  function scene(night: boolean) {
    const key = id + (night ? "night" : "day");
    const ink = night ? "#e2e8ff" : "#27385b";
    return (
      <g>
        <defs>
          <linearGradient id={key} x2="0" y2="1">
            <stop stopColor={night ? "#172456" : "#7fcaff"} />
            <stop offset="1" stopColor={night ? "#aa87ee" : "#ffe5b3"} />
          </linearGradient>
        </defs>
        <rect width="200" height="130" fill={night ? "#191e33" : "#e3edfc"} />
        <rect
          x="14"
          y="14"
          width="172"
          height="130"
          rx="10"
          fill={night ? "#101421" : "white"}
          stroke={night ? "#3b4159" : "#cdddf2"}
        />
        <g fill={ink}>
          {[25, 32, 39].map((x) => (
            <circle key={x} cx={x} cy="25" r="2" opacity=".5" />
          ))}
          <rect x="129" y="23" width="16" height="4" rx="2" opacity=".35" />
          <rect x="150" y="23" width="12" height="4" rx="2" opacity=".35" />
          <circle cx="173" cy="25" r="4" fill="#548bfa" />
        </g>
        <g clipPath={`url(#${id}hero)`}>
          <rect x="24" y="36" width="152" height="53" fill={`url(#${key})`} />
          {night ? (
            <>
              <path
                d="M137 44a10 10 0 1 0 11 14 12 12 0 0 1-11-14"
                fill="#fff3cf"
              />
              {[
                [35, 47],
                [52, 55],
                [78, 43],
                [96, 53],
                [121, 45],
                [158, 55],
                [167, 42],
              ].map(([x, y]) => (
                <circle key={x} cx={x} cy={y} r="1.1" fill="white" />
              ))}
            </>
          ) : (
            <>
              <circle cx="137" cy="55" r="10" fill="#fff5c5" />
              <path
                d="M34 55h35a6 6 0 0 0-8-5 9 9 0 0 0-17 1 8 8 0 0 0-10 4"
                fill="white"
                opacity=".85"
              />
            </>
          )}
          <path
            d="M20 77 57 58 73 65 93 51 133 77 166 60 180 70V95H20Z"
            fill={night ? "#6461ad" : "#83b7df"}
          />
          <path
            d="M20 69Q55 85 92 72T180 76V95H20Z"
            fill={night ? "#3b417c" : "#448bba"}
          />
          <path
            d="M20 79Q44 73 89 84T180 69V95H20Z"
            fill={night ? "#222857" : "#23577d"}
          />
        </g>
        <g fill={ink}>
          <rect x="24" y="98" width="93" height="6" rx="3" />
          <rect x="24" y="111" width="145" height="4" rx="2" opacity=".24" />
          <rect x="24" y="120" width="112" height="4" rx="2" opacity=".24" />
        </g>
      </g>
    );
  }
  return (
    <svg
      viewBox="0 0 200 130"
      className="block w-full rounded-lg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={id + "hero"}>
          <rect x="24" y="36" width="152" height="53" rx="5" />
        </clipPath>
        <clipPath id={id + "split"}>
          <path d="M100 0H200V130H100Z" />
        </clipPath>
      </defs>
      {scene(mode === "dark")}
      {mode === "system" && <g clipPath={`url(#${id}split)`}>{scene(true)}</g>}
    </svg>
  );
}

export default function ThemeCards() {
  const { theme, setTheme } = useTheme();
  return (
    <fieldset className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
      <legend className="sr-only">화면 테마</legend>
      {(
        [
          ["light", "라이트"],
          ["dark", "다크"],
          ["system", "시스템"],
        ] as const
      ).map(([id, label]) => (
        <label key={id} className="cursor-pointer">
          <input
            className="peer sr-only"
            type="radio"
            name="theme"
            checked={theme === id}
            onChange={() => setTheme(id)}
          />
          <span className="block rounded-xl border-2 border-transparent p-0.5 transition hover:border-gray-300 peer-checked:border-blue-500 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-400 peer-focus-visible:ring-offset-2">
            <Preview mode={id} />
          </span>
          <span className="mt-2 flex items-center justify-center gap-1 text-xs font-medium sm:text-sm">
            {theme === id && <Check size={15} className="text-blue-500" />}
            {label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
