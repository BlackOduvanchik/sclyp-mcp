export function rgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
export function colorDistance(a, b) {
    const p = rgb(a), q = rgb(b);
    return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / (255 * Math.sqrt(3));
}
const round = (n) => +n.toFixed(5);
function centerDistance([ax, ay, aw, ah], [bx, by, bw, bh]) {
    return Math.hypot(ax - bx + (aw - bw) / 2, ay - by + (ah - bh) / 2);
}
/** The caller supplies paired absolute sample times. Compare within-shot displacement,
 * never the photographed subjects, expressions, words or aesthetic similarity. */
export function compareStudioMeasurements(reference, result) {
    const pairs = [], warnings = [];
    let cameraPairs = 0, accentPairs = 0, refStart = -1, outStart = -1;
    if (reference.points.length !== result.points.length)
        warnings.push("Only common sample indices are paired.");
    for (let i = 0; i < Math.min(reference.points.length, result.points.length); i++) {
        const a = reference.points[i], b = result.points[i];
        if (a.status === "anchor" || a.status === "cut")
            refStart = i;
        if (b.status === "anchor" || b.status === "cut")
            outStart = i;
        const pair = {
            referenceUs: a.us, resultUs: b.us, positionDelta: null, scaleRatio: null, angleDelta: null,
            accentPositionDelta: null, accentColorDelta: null,
            lumaDelta: a.tone && b.tone ? b.tone.median - a.tone.median : null,
            warmthDelta: a.tone && b.tone ? b.tone.redMinusBlue - a.tone.redMinusBlue : null,
        };
        if (a.pose && b.pose && a.status === "tracked" && b.status === "tracked" && refStart === outStart
            && i > 0 && a.us > reference.points[i - 1].us && b.us > result.points[i - 1].us) {
            pair.positionDelta = round(Math.hypot(b.pose[0] - a.pose[0], b.pose[1] - a.pose[1]));
            pair.scaleRatio = round(b.pose[2] / a.pose[2]);
            pair.angleDelta = round((b.pose[3] - a.pose[3] + 540) % 360 - 180);
            cameraPairs++;
        }
        if (a.accent && b.accent) {
            pair.accentPositionDelta = round(centerDistance(a.accent.box, b.accent.box));
            pair.accentColorDelta = round(colorDistance(a.accent.color, b.accent.color));
            accentPairs++;
        }
        pairs.push(pair);
    }
    if (cameraPairs < 2)
        warnings.push("Fewer than two comparable camera motions with aligned anchors.");
    if (!accentPairs)
        warnings.push("No simultaneous accent candidates.");
    if (reference.cutsUs.length !== result.cutsUs.length)
        warnings.push("Different numbers of possible cuts.");
    warnings.push("Numeric differences only. These do not verify subject, typography or creative similarity.");
    const timing = (a, b) => (b - result.points[0].us) - (a - reference.points[0].us);
    const onset = (a, b) => a.length && b.length ? timing(a[0].startUs, b[0].startUs) : null;
    return {
        pairs, cameraPairs, accentPairs, warnings,
        accentOnsetDeltaUs: onset(reference.accentRanges, result.accentRanges),
        lightTextOnsetDeltaUs: onset(reference.lightTextRanges, result.lightTextRanges),
        cutDeltasUs: reference.cutsUs.slice(0, result.cutsUs.length).map((us, i) => timing(us, result.cutsUs[i])),
    };
}
