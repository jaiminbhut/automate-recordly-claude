// Generated from Recordly's src/lib/autoVideo/script.ts. Do not edit by hand; see README.md to regenerate.
const AUTO_VIDEO_SCRIPT_VERSION = 1;
const AUTO_VIDEO_LIMITS = {
  maxSteps: 1e3,
  maxWaitMs: 10 * 60 * 1e3,
  maxMoveDurationMs: 1e4,
  maxTypeDelayMs: 2e3,
  maxTextLength: 1e4,
  maxScrollLines: 1e3,
  maxClickCount: 3
};
const AUTO_VIDEO_DEFAULTS = {
  stepDelayMs: 400,
  moveDurationMs: 600,
  typeDelayMs: 60
};
const AUTO_VIDEO_EXPORT_QUALITIES = ["medium", "good", "high", "source"];
const ROOT_FIELDS = [
  "version",
  "name",
  "stepDelayMs",
  "export",
  "output",
  "exportQuality",
  "steps",
  "comment"
];
const STEP_TYPES = [
  "open",
  "move",
  "click",
  "type",
  "key",
  "scroll",
  "wait",
  "zoom"
];
const STEP_FIELDS = {
  open: ["url", "app"],
  move: ["x", "y", "durationMs"],
  click: ["x", "y", "button", "count", "moveDurationMs"],
  type: ["text", "delayMs"],
  key: ["combo"],
  scroll: ["dx", "dy"],
  wait: ["ms"],
  zoom: []
};
const MODIFIER_ALIASES = {
  cmd: "cmd",
  command: "cmd",
  meta: "cmd",
  ctrl: "ctrl",
  control: "ctrl",
  alt: "alt",
  opt: "alt",
  option: "alt",
  shift: "shift",
  fn: "fn"
};
const MODIFIER_ORDER = ["ctrl", "alt", "shift", "cmd", "fn"];
const KEY_ALIASES = {
  return: "enter",
  esc: "escape",
  del: "forwarddelete",
  arrowup: "up",
  arrowdown: "down",
  arrowleft: "left",
  arrowright: "right",
  pgup: "pageup",
  pgdn: "pagedown"
};
const NAMED_KEYS = /* @__PURE__ */ new Set([
  "enter",
  "tab",
  "space",
  "escape",
  "backspace",
  "forwarddelete",
  "up",
  "down",
  "left",
  "right",
  "home",
  "end",
  "pageup",
  "pagedown",
  ...Array.from({ length: 20 }, (_, index) => `f${index + 1}`)
]);
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function parseKeyCombo(input) {
  const parts = input.trim().toLowerCase().split("+").map((part) => part.trim());
  if (parts.length >= 2 && parts[parts.length - 1] === "" && parts[parts.length - 2] === "") {
    parts.splice(-2, 2, "+");
  }
  if (parts.some((part) => part === "")) {
    return null;
  }
  const rawKey = parts.pop();
  if (rawKey === void 0) {
    return null;
  }
  const modifiers = /* @__PURE__ */ new Set();
  for (const part of parts) {
    const modifier = MODIFIER_ALIASES[part];
    if (!modifier || modifiers.has(modifier)) {
      return null;
    }
    modifiers.add(modifier);
  }
  const key = KEY_ALIASES[rawKey] ?? rawKey;
  if (key.length !== 1 && !NAMED_KEYS.has(key)) {
    return null;
  }
  return {
    key,
    modifiers: MODIFIER_ORDER.filter((modifier) => modifiers.has(modifier))
  };
}
class StepReader {
  constructor(fields, path, errors) {
    this.fields = fields;
    this.path = path;
    this.errors = errors;
  }
  fail(field, message) {
    this.errors.push(`${this.path ? `${this.path}.` : ""}${field} ${message}`);
  }
  has(field) {
    return this.fields[field] !== void 0;
  }
  coordinate(field) {
    const value = this.fields[field];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      this.fail(field, "must be a number");
      return 0;
    }
    return value;
  }
  integer(field, min, max, fallback) {
    const value = this.fields[field];
    if (value === void 0 && fallback !== void 0) {
      return fallback;
    }
    if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
      this.fail(field, `must be a whole number from ${min} to ${max}`);
      return fallback ?? min;
    }
    return value;
  }
  string(field, maxLength, allowBlank = false) {
    const value = this.fields[field];
    if (typeof value !== "string" || value === "" || !allowBlank && value.trim() === "") {
      this.fail(field, "must be a non-empty string");
      return "";
    }
    if (value.length > maxLength) {
      this.fail(field, `must be at most ${maxLength} characters`);
    }
    return value;
  }
  oneOf(field, options, fallback) {
    const value = this.fields[field];
    if (value === void 0) {
      return fallback;
    }
    if (typeof value !== "string" || !options.includes(value)) {
      this.fail(field, `must be one of ${options.join(", ")}`);
      return fallback;
    }
    return value;
  }
  error(field, message) {
    this.fail(field, message);
  }
}
function readOpenStep(reader) {
  const hasUrl = reader.has("url");
  const hasApp = reader.has("app");
  if (hasUrl === hasApp) {
    reader.error("url", 'or "app" is required, but not both');
    return { type: "open", url: "" };
  }
  if (hasApp) {
    return { type: "open", app: reader.string("app", 1024).trim() };
  }
  const url = reader.string("url", 4096).trim();
  if (url !== "") {
    let parsed = null;
    try {
      parsed = new URL(url);
    } catch {
      parsed = null;
    }
    if (!parsed || !/^[a-z][a-z0-9+.-]*:$/i.test(parsed.protocol)) {
      reader.error("url", "must be a full URL such as https://example.com");
    }
  }
  return { type: "open", url };
}
function readStep(value, index, errors) {
  const path = `steps[${index}]`;
  if (!isPlainObject(value)) {
    errors.push(`${path} must be an object`);
    return null;
  }
  const type = value.type;
  if (typeof type !== "string" || !STEP_TYPES.includes(type)) {
    errors.push(`${path}.type must be one of ${STEP_TYPES.join(", ")}`);
    return null;
  }
  const stepType = type;
  const allowed = STEP_FIELDS[stepType];
  for (const field of Object.keys(value)) {
    if (field !== "type" && field !== "comment" && !allowed.includes(field)) {
      errors.push(`${path}.${field} is not allowed on a "${stepType}" step`);
    }
  }
  const reader = new StepReader(value, path, errors);
  const limits = AUTO_VIDEO_LIMITS;
  switch (stepType) {
    case "open":
      return readOpenStep(reader);
    case "move":
      return {
        type: "move",
        x: reader.coordinate("x"),
        y: reader.coordinate("y"),
        durationMs: reader.integer(
          "durationMs",
          0,
          limits.maxMoveDurationMs,
          AUTO_VIDEO_DEFAULTS.moveDurationMs
        )
      };
    case "click":
      return {
        type: "click",
        x: reader.coordinate("x"),
        y: reader.coordinate("y"),
        button: reader.oneOf("button", ["left", "right", "middle"], "left"),
        count: reader.integer("count", 1, limits.maxClickCount, 1),
        moveDurationMs: reader.integer(
          "moveDurationMs",
          0,
          limits.maxMoveDurationMs,
          AUTO_VIDEO_DEFAULTS.moveDurationMs
        )
      };
    case "type":
      return {
        type: "type",
        text: reader.string("text", limits.maxTextLength, true),
        delayMs: reader.integer(
          "delayMs",
          0,
          limits.maxTypeDelayMs,
          AUTO_VIDEO_DEFAULTS.typeDelayMs
        )
      };
    case "key": {
      const raw = reader.string("combo", 64);
      const combo = raw === "" ? null : parseKeyCombo(raw);
      if (raw !== "" && !combo) {
        reader.error("combo", `"${raw}" is not a key combo such as cmd+shift+4 or enter`);
      }
      return { type: "key", combo: combo ?? { key: "", modifiers: [] } };
    }
    case "scroll": {
      if (!reader.has("dx") && !reader.has("dy")) {
        reader.error("dy", 'or "dx" is required');
      }
      const dx = reader.integer("dx", -limits.maxScrollLines, limits.maxScrollLines, 0);
      const dy = reader.integer("dy", -limits.maxScrollLines, limits.maxScrollLines, 0);
      return { type: "scroll", dx, dy };
    }
    case "wait":
      return { type: "wait", ms: reader.integer("ms", 0, limits.maxWaitMs) };
    case "zoom":
      return { type: "zoom" };
  }
}
function validateAutoVideoScript(input) {
  const errors = [];
  if (!isPlainObject(input)) {
    return { ok: false, errors: ["script must be a JSON object"] };
  }
  for (const field of Object.keys(input)) {
    if (!ROOT_FIELDS.includes(field)) {
      errors.push(`${field} is not a script field`);
    }
  }
  if (input.version !== AUTO_VIDEO_SCRIPT_VERSION) {
    errors.push(`version must be ${AUTO_VIDEO_SCRIPT_VERSION}`);
  }
  let name;
  if (input.name !== void 0) {
    if (typeof input.name !== "string") {
      errors.push("name must be a string");
    } else if (input.name.trim() !== "") {
      name = input.name.trim();
    }
  }
  const rootReader = new StepReader(input, "", errors);
  const stepDelayMs = rootReader.integer(
    "stepDelayMs",
    0,
    AUTO_VIDEO_LIMITS.maxWaitMs,
    AUTO_VIDEO_DEFAULTS.stepDelayMs
  );
  let exportVideo = true;
  if (input.export !== void 0) {
    if (typeof input.export !== "boolean") {
      errors.push("export must be true or false");
    } else {
      exportVideo = input.export;
    }
  }
  let output;
  if (input.output !== void 0) {
    if (typeof input.output !== "string" || input.output.trim() === "") {
      errors.push("output must be a non-empty file path");
    } else if (!/\.mp4$/i.test(input.output.trim())) {
      errors.push("output must end in .mp4");
    } else {
      output = input.output.trim();
    }
  }
  const exportQuality = rootReader.oneOf("exportQuality", AUTO_VIDEO_EXPORT_QUALITIES, "good");
  const steps = [];
  if (!Array.isArray(input.steps) || input.steps.length === 0) {
    errors.push("steps must be a non-empty list");
  } else if (input.steps.length > AUTO_VIDEO_LIMITS.maxSteps) {
    errors.push(`steps must have at most ${AUTO_VIDEO_LIMITS.maxSteps} entries`);
  } else {
    input.steps.forEach((value, index) => {
      const step = readStep(value, index, errors);
      if (step) {
        steps.push(step);
      }
    });
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    script: {
      version: AUTO_VIDEO_SCRIPT_VERSION,
      ...name ? { name } : {},
      stepDelayMs,
      export: exportVideo,
      ...output ? { output } : {},
      exportQuality,
      steps
    }
  };
}
function parseAutoVideoScript(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { ok: false, errors: [`script is not valid JSON: ${detail}`] };
  }
  return validateAutoVideoScript(parsed);
}
export {
  AUTO_VIDEO_DEFAULTS,
  AUTO_VIDEO_EXPORT_QUALITIES,
  AUTO_VIDEO_LIMITS,
  AUTO_VIDEO_SCRIPT_VERSION,
  parseAutoVideoScript,
  parseKeyCombo,
  validateAutoVideoScript
};
