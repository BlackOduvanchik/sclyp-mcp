const obj = (properties, required) => ({ type: "object", properties, required, additionalProperties: false });
const list = (items, minItems = 1, maxItems = 128) => ({ type: "array", items, minItems, maxItems });
const num = (minimum, maximum, type = "number") => ({ type, minimum, maximum });
const int = (min, max) => num(min, max, "integer");
const choice = (...values) => ({ type: "string", enum: values });
const flag = { type: "boolean" };
const us = int(0, Number.MAX_SAFE_INTEGER), axis = num(-2, 3), size = num(.001, 4), fraction = num(0, 1);
const blur = num(0, .08), radius = num(0, .5), pixelSize = num(.005, .25);
const color = { type: "string", pattern: "^#[0-9a-fA-F]{6}$" };
const ease = choice("linear", "smooth", "in", "out", "back", "hold");
const pose = { x: axis, y: axis, scale: num(.001, 8), angle: num(-1080, 1080), opacity: fraction };
const stage = obj({ atUs: us, ...pose, ease }, ["atUs"]);
const key = obj({ ...stage.properties, progress: fraction, fill: fraction, blur }, ["atUs"]);
const camera = obj({ atUs: us, x: fraction, y: fraction, scale: num(1, 8), angle: pose.angle, headroom: num(0, .4), ease },
  ["atUs", "x", "y", "scale", "angle"]);
const box = { width: size, height: size };
const ink = { color, glow: blur, shadow: blur };
const lettering = {
  ...ink, text: { type: "string", minLength: 1, maxLength: 256, pattern: "^(?=[\\s\\S]*\\S)[^\\x00-\\x09\\x0b-\\x1f\\x7f]+$" },
  font: { type: "string", minLength: 1, maxLength: 64, pattern: "^[a-zA-Z0-9 -]+$", description: "Bundled family or id, e.g. Inter Tight, golos-text, Cormorant." },
  weight: int(100, 900), align: choice("left", "center", "right"),
};
const outline = { outline: num(0, .1), outlineColor: color, fill: fraction };
const tile = { ...box, ...ink, ...outline };
const layer = (kind, fields, ...required) => obj({
  kind: { const: kind }, startUs: us, endUs: us, ...pose, space: choice("screen", "source"), behindPerson: flag,
  enterUs: us, exitUs: us, blur, keyframes: list(key), ...fields,
}, ["kind", "startUs", "endUs", ...required]);

const curve = list(int(0, 255), 9, 9);
export const studioCompositionSchema = obj({
  grade: { ...obj({ red: curve, green: curve, blue: curve, vignette: fraction, centerX: fraction, centerY: fraction }, []),
    description: "Source only, before overlays. RGB curve outputs at input bytes 0,10,24,55,95,140,179,224,255. Optional vignette strength and center in frame fractions." },
  camera: { ...list(camera), description: "Cover source. x,y are source fractions at screen center. Optional headroom shifts the source down with a shaded upper edge. Angles in CCW degrees. Ease enters the named key." },
  stage: { ...list(stage), description: "Shared motion of screen-space graphics about the canvas center." },
  layers: {
    ...list({ oneOf: [
      layer("text", {
        ...box, ...lettering, ...outline, personOnly: { ...flag, description: "Keep ink only on the person mask. Pair with behindPerson on an identical outline outside." }, staggerUs: us, arc: num(-1, 1), tracking: num(-.3, 1),
        unit: choice("letter", "word", "line"), motion: choice("up", "down", "left", "right", "arc", "zoom", "stretch", "flip", "none"),
        distance: num(0, 8), motionBlur: fraction,
      }, "text", "width"),
      layer("badge", { ...box, ...lettering, background: color, radius, pixelSize }, "text", "width", "height"),
      layer("image", {
        ...box, mediaId: { type: "string", pattern: "^m[0-9]{1,16}-[0-9]{1,2}$" }, fit: choice("cover", "contain"), radius,
      }, "mediaId", "width", "height"),
      layer("rect", { ...tile, radius, gradient: color }, "width", "height"),
      layer("ellipse", tile, "width", "height"),
      layer("line", { ...ink, points: list(obj({ x: axis, y: axis }, ["x", "y"]), 2), strokeWidth: num(.0001, .2), radius }, "points"),
      layer("grid", {
        ...box, ...ink, rows: int(1, 32), columns: int(1, 32), active: int(0, 1024),
        inactiveColor: color, gap: num(0, .9), radius, play: flag,
      }, "width", "height", "rows", "columns", "active"),
      layer("silhouette", { color, edgeColor: color, pixelSize }),
      layer("flash", { ...box, color }),
    ] }, 0, 96),
    description: "Back to front. All times relative to the take in µs, start inclusive, end exclusive. Coordinates and dimensions are frame fractions, effects and radii are fractions of frame width. Text enterUs per unit, staggerUs between units. Other enterUs draws the object. All entries must fit before exitUs.",
  },
}, ["layers"]);
