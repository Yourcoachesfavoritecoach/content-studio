import type { ReactElement } from "react";
import type { Brand } from "@/types";
import { POST_HEIGHT, POST_WIDTH } from "./png";

export const TEMPLATE_IDS = ["quote", "hook", "stat", "steps", "photo"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export type TemplateInput = {
  template: TemplateId;
  brand: Brand;
  headline: string;
  subhead?: string;
  stat?: string;
  statLabel?: string;
  steps?: string[];
  attribution?: string;
  photoDataUrl?: string;
};

const PAD = 96;
const HANDLE_PREFIX: Record<string, string> = {
  "the-coaching-dept": "@thecoachingdept",
  "dave-dunham": "@thedavedunham",
  "maxlife-md": "@maxlifemd",
  "strx-fd": "@strxfd",
};

function handleFor(brand: Brand): string {
  return HANDLE_PREFIX[brand.id] ?? `@${brand.name.replace(/\s+/g, "").toLowerCase()}`;
}

export function renderTemplate(input: TemplateInput): ReactElement {
  switch (input.template) {
    case "quote":
      return QuoteLayout(input);
    case "hook":
      return HookLayout(input);
    case "stat":
      return StatLayout(input);
    case "steps":
      return StepsLayout(input);
    case "photo":
      return PhotoLayout(input);
  }
}

function FrameBase({
  bg,
  children,
}: {
  bg: string;
  children: ReactElement | ReactElement[];
}): ReactElement {
  return (
    <div
      style={{
        width: POST_WIDTH,
        height: POST_HEIGHT,
        background: bg,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        fontFamily: "Inter",
      }}
    >
      {children}
    </div>
  );
}

function HandleFooter({
  brand,
  color,
}: {
  brand: Brand;
  color: string;
}): ReactElement {
  return (
    <div
      style={{
        position: "absolute",
        bottom: 56,
        left: PAD,
        right: PAD,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        color,
        fontSize: 28,
        fontWeight: 700,
        letterSpacing: 0.5,
      }}
    >
      <span style={{ display: "flex" }}>{handleFor(brand)}</span>
      <span style={{ display: "flex", opacity: 0.7, fontWeight: 400 }}>{brand.tagline}</span>
    </div>
  );
}

function QuoteLayout({ brand, headline, attribution }: TemplateInput): ReactElement {
  const bg = brand.colors.primary;
  const fg = brand.colors.text === brand.colors.background ? "#FFFFFF" : "#FFFFFF";
  return (
    <FrameBase bg={bg}>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: `${PAD}px`,
          color: fg,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 96,
            lineHeight: 1.05,
            fontWeight: 700,
            fontFamily: "Barlow Condensed",
            textTransform: "uppercase",
          }}
        >
          “{headline}”
        </div>
        {attribution ? (
          <div
            style={{
              display: "flex",
              marginTop: 48,
              fontSize: 32,
              opacity: 0.85,
              fontWeight: 700,
              fontFamily: "Barlow Condensed",
              textTransform: "uppercase",
              letterSpacing: 1.2,
            }}
          >
            {attribution}
          </div>
        ) : (
          <div style={{ display: "flex" }} />
        )}
      </div>
      <HandleFooter brand={brand} color={fg} />
    </FrameBase>
  );
}

function HookLayout({ brand, headline, subhead }: TemplateInput): ReactElement {
  const bg = brand.colors.background;
  const fg = brand.colors.text;
  const accent = brand.colors.primary;
  return (
    <FrameBase bg={bg}>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: `${PAD}px`,
          color: fg,
        }}
      >
        <div
          style={{
            display: "flex",
            width: 120,
            height: 8,
            background: accent,
            marginBottom: 40,
          }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 108,
            lineHeight: 1,
            fontWeight: 700,
            fontFamily: "Barlow Condensed",
            textTransform: "uppercase",
          }}
        >
          {headline}
        </div>
        {subhead ? (
          <div
            style={{
              display: "flex",
              marginTop: 40,
              fontSize: 36,
              lineHeight: 1.3,
              fontWeight: 400,
              opacity: 0.85,
              maxWidth: 820,
            }}
          >
            {subhead}
          </div>
        ) : (
          <div style={{ display: "flex" }} />
        )}
      </div>
      <HandleFooter brand={brand} color={fg} />
    </FrameBase>
  );
}

function StatLayout({ brand, stat, statLabel, headline }: TemplateInput): ReactElement {
  const bg = brand.colors.background;
  const fg = brand.colors.text;
  const accent = brand.colors.primary;
  return (
    <FrameBase bg={bg}>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: `${PAD}px`,
          color: fg,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 320,
            lineHeight: 0.9,
            fontWeight: 700,
            color: accent,
            fontFamily: "Barlow Condensed",
          }}
        >
          {stat ?? "0"}
        </div>
        {statLabel ? (
          <div
            style={{
              display: "flex",
              marginTop: 8,
              fontSize: 40,
              fontWeight: 700,
              fontFamily: "Barlow Condensed",
              textTransform: "uppercase",
              letterSpacing: 1.5,
            }}
          >
            {statLabel}
          </div>
        ) : (
          <div style={{ display: "flex" }} />
        )}
        <div
          style={{
            display: "flex",
            marginTop: 48,
            fontSize: 44,
            lineHeight: 1.25,
            fontWeight: 400,
            maxWidth: 820,
          }}
        >
          {headline}
        </div>
      </div>
      <HandleFooter brand={brand} color={fg} />
    </FrameBase>
  );
}

function StepsLayout({ brand, headline, steps }: TemplateInput): ReactElement {
  const bg = brand.colors.background;
  const fg = brand.colors.text;
  const accent = brand.colors.primary;
  const items = (steps && steps.length > 0 ? steps : [""]).slice(0, 5);
  return (
    <FrameBase bg={bg}>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          padding: `${PAD}px`,
          color: fg,
          paddingTop: 140,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 72,
            lineHeight: 1.05,
            fontWeight: 700,
            fontFamily: "Barlow Condensed",
            textTransform: "uppercase",
            marginBottom: 56,
          }}
        >
          {headline}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          {items.map((step, i) => (
            <div
              key={i}
              style={{ display: "flex", alignItems: "flex-start", gap: 28 }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  background: accent,
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: 36,
                  fontFamily: "Barlow Condensed",
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              <div
                style={{
                  display: "flex",
                  flex: 1,
                  fontSize: 38,
                  lineHeight: 1.35,
                  fontWeight: 400,
                  paddingTop: 8,
                }}
              >
                {step}
              </div>
            </div>
          ))}
        </div>
      </div>
      <HandleFooter brand={brand} color={fg} />
    </FrameBase>
  );
}

function PhotoLayout({ brand, headline, photoDataUrl }: TemplateInput): ReactElement {
  return (
    <FrameBase bg="#000000">
      {photoDataUrl ? (
        <img
          src={photoDataUrl}
          width={POST_WIDTH}
          height={POST_HEIGHT}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: POST_WIDTH,
            height: POST_HEIGHT,
            objectFit: "cover",
          }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: POST_WIDTH,
            height: POST_HEIGHT,
            background:
              "linear-gradient(135deg, " +
              brand.colors.primary +
              " 0%, " +
              brand.colors.secondary +
              " 100%)",
            display: "flex",
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: POST_WIDTH,
          height: POST_HEIGHT,
          background:
            "linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.85) 100%)",
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 160,
          left: PAD,
          right: PAD,
          display: "flex",
          flexDirection: "column",
          color: "#FFFFFF",
        }}
      >
        <div
          style={{
            display: "flex",
            width: 120,
            height: 8,
            background: brand.colors.primary,
            marginBottom: 32,
          }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 96,
            lineHeight: 1,
            fontWeight: 700,
            fontFamily: "Barlow Condensed",
            textTransform: "uppercase",
          }}
        >
          {headline}
        </div>
      </div>
      <HandleFooter brand={brand} color="#FFFFFF" />
    </FrameBase>
  );
}
