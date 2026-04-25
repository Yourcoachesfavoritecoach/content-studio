import type { ReactElement } from "react";
import type { Brand } from "@/types";
import { POST_HEIGHT, POST_WIDTH } from "./png";

import type { SlideInput } from "./carousel-types";
export type { SlideInput } from "./carousel-types";

export type RenderSlideArgs = {
  slide: SlideInput;
  brand: Brand;
  index: number;
  total: number;
  isBookend: boolean;
};

const PAD = 88;
const HANDLE_PREFIX: Record<string, string> = {
  "the-coaching-dept": "@thecoachingdept",
  "dave-dunham": "@thedavedunham",
  "maxlife-md": "@maxlifemd",
  "strx-fd": "@strxfd",
};

function handleFor(brand: Brand): string {
  return HANDLE_PREFIX[brand.id] ?? `@${brand.name.replace(/\s+/g, "").toLowerCase()}`;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function pickTone(slide: SlideInput, brand: Brand, isBookend: boolean, index: number) {
  if (isBookend) {
    return {
      bg: brand.colors.primary,
      fg: "#FFFFFF",
      accent: "#FFFFFF",
      muted: "rgba(255,255,255,0.85)",
    };
  }
  // Alternate dark/light interior slides for The Coaching Dept feel.
  const isDark = index % 2 === 1;
  if (isDark) {
    return {
      bg: brand.colors.background === "#FFFFFF" ? "#1A1A1A" : brand.colors.background,
      fg: "#FFFFFF",
      accent: brand.colors.primary,
      muted: "rgba(255,255,255,0.78)",
    };
  }
  return {
    bg: brand.colors.background === "#1A1A1A" ? "#FFFFFF" : brand.colors.background,
    fg: brand.colors.background === "#1A1A1A" ? "#1A1A1A" : brand.colors.text,
    accent: brand.colors.primary,
    muted: "rgba(0,0,0,0.65)",
  };
}

export function renderSlide(args: RenderSlideArgs): ReactElement {
  const tone = pickTone(args.slide, args.brand, args.isBookend, args.index);
  return (
    <div
      style={{
        width: POST_WIDTH,
        height: POST_HEIGHT,
        background: tone.bg,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        fontFamily: "Inter",
        color: tone.fg,
      }}
    >
      <SlideBody {...args} tone={tone} />
      <SlideFooter {...args} tone={tone} />
    </div>
  );
}

type Tone = ReturnType<typeof pickTone>;

function SlideBody({
  slide,
  isBookend,
  tone,
}: RenderSlideArgs & { tone: Tone }): ReactElement {
  const padding = `${PAD}px ${PAD}px ${PAD + 80}px ${PAD}px`;
  if (slide.type === "cover" || isBookend) {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding,
        }}
      >
        <div
          style={{
            display: "flex",
            width: 120,
            height: 8,
            background: tone.accent,
            marginBottom: 40,
          }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 124,
            lineHeight: 0.95,
            fontWeight: 700,
            fontFamily: "Barlow Condensed",
            textTransform: "uppercase",
          }}
        >
          {slide.headline}
        </div>
        {slide.subhead ? (
          <div
            style={{
              display: "flex",
              marginTop: 36,
              fontSize: 38,
              lineHeight: 1.3,
              fontWeight: 400,
              color: tone.muted,
              maxWidth: 820,
            }}
          >
            {slide.subhead}
          </div>
        ) : (
          <div style={{ display: "flex" }} />
        )}
      </div>
    );
  }

  if (slide.type === "hook") {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding,
        }}
      >
        <div
          style={{
            display: "flex",
            width: 120,
            height: 8,
            background: tone.accent,
            marginBottom: 40,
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
          {slide.headline}
        </div>
        {slide.body ? (
          <div
            style={{
              display: "flex",
              marginTop: 40,
              fontSize: 36,
              lineHeight: 1.35,
              fontWeight: 400,
              color: tone.muted,
              maxWidth: 820,
            }}
          >
            {slide.body}
          </div>
        ) : (
          <div style={{ display: "flex" }} />
        )}
      </div>
    );
  }

  if (slide.type === "list") {
    const items = (slide.items && slide.items.length > 0 ? slide.items : [""]).slice(0, 6);
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          padding,
          paddingTop: 132,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 64,
            lineHeight: 1.05,
            fontWeight: 700,
            fontFamily: "Barlow Condensed",
            textTransform: "uppercase",
          }}
        >
          {slide.headline}
        </div>
        <div
          style={{
            display: "flex",
            width: 96,
            height: 6,
            background: tone.accent,
            marginTop: 24,
            marginBottom: 36,
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {items.map((item, i) => (
            <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 22 }}>
              <div
                style={{
                  display: "flex",
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  background: tone.accent,
                  marginTop: 18,
                  flexShrink: 0,
                }}
              />
              <div
                style={{
                  display: "flex",
                  flex: 1,
                  fontSize: 36,
                  lineHeight: 1.35,
                  fontWeight: 400,
                }}
              >
                {item}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slide.type === "quote") {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 88,
            lineHeight: 1.05,
            fontWeight: 700,
            fontFamily: "Barlow Condensed",
            textTransform: "uppercase",
          }}
        >
          “{slide.headline}”
        </div>
        {slide.attribution ? (
          <div
            style={{
              display: "flex",
              marginTop: 40,
              fontSize: 30,
              fontWeight: 700,
              fontFamily: "Barlow Condensed",
              textTransform: "uppercase",
              letterSpacing: 1.2,
              color: tone.muted,
            }}
          >
            {slide.attribution}
          </div>
        ) : (
          <div style={{ display: "flex" }} />
        )}
      </div>
    );
  }

  // cta
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding,
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 108,
          lineHeight: 0.95,
          fontWeight: 700,
          fontFamily: "Barlow Condensed",
          textTransform: "uppercase",
        }}
      >
        {slide.headline}
      </div>
      {slide.body ? (
        <div
          style={{
            display: "flex",
            marginTop: 32,
            fontSize: 38,
            lineHeight: 1.35,
            fontWeight: 400,
            color: tone.muted,
            maxWidth: 820,
          }}
        >
          {slide.body}
        </div>
      ) : (
        <div style={{ display: "flex" }} />
      )}
      {slide.cta ? (
        <div
          style={{
            display: "flex",
            marginTop: 56,
            paddingLeft: 28,
            paddingRight: 28,
            paddingTop: 18,
            paddingBottom: 18,
            background: tone.accent,
            color: "#FFFFFF",
            fontSize: 32,
            fontWeight: 700,
            fontFamily: "Barlow Condensed",
            textTransform: "uppercase",
            letterSpacing: 1.2,
            alignSelf: "flex-start",
          }}
        >
          {slide.cta}
        </div>
      ) : (
        <div style={{ display: "flex" }} />
      )}
    </div>
  );
}

function SlideFooter({
  brand,
  index,
  total,
  isBookend,
  tone,
}: RenderSlideArgs & { tone: Tone }): ReactElement {
  const showCounter = !isBookend;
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
        color: tone.fg,
        fontSize: 26,
        fontWeight: 700,
        letterSpacing: 0.4,
      }}
    >
      <span style={{ display: "flex" }}>{handleFor(brand)}</span>
      {showCounter ? (
        <span
          style={{
            display: "flex",
            fontWeight: 400,
            color: tone.muted,
          }}
        >
          {pad2(index + 1)} / {pad2(total)}
        </span>
      ) : (
        <span style={{ display: "flex", fontWeight: 400, color: tone.muted }}>
          {brand.tagline}
        </span>
      )}
    </div>
  );
}
