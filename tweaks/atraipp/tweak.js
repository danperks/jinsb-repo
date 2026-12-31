// atrai++ — a JS port of Atria's moveable page label + page background for jinsb.
// Credit: Atria by ren7995, CySxL's iOS 16/17 fork, moderntweaks' iOS 27 / iPhone Duo fork.

const LABEL_TAG = 0xA7A10001;
const BG_TAG    = 0xA7A10002;
const SHADOW_TAG = 0xA7A10003;

function num(k, fallback) {
  const v = pref(k);
  return v === undefined || v === null ? fallback : Number(v);
}

function bool(k, fallback) {
  const v = pref(k);
  return v === undefined || v === null ? fallback : !!v;
}

function pageIndexFor(list) {
  try {
    const win = list.window();
    if (!win) return 0;
    const all = views("SBIconListView").filter(v => {
      try { return v.window() === win; } catch (e) { return false; }
    });
    all.sort((a, b) => {
      try { return a.frame()[0] - b.frame()[0]; } catch (e) { return 0; }
    });
    for (let i = 0; i < all.length; i++) {
      if (all[i] === list) return i + 1;
    }
  } catch (e) {}
  return 0;
}

function updateList(list) {
  if (!bool("enabled", true)) {
    // hide our additions when the tweak is off
    try {
      const l = list.viewWithTag_(LABEL_TAG);
      if (l) l.setHidden_(true);
      const b = list.viewWithTag_(BG_TAG);
      if (b) b.setHidden_(true);
    } catch (e) {}
    return;
  }

  // Background view, pinned behind the icons.
  let bg;
  try {
    bg = list.viewWithTag_(BG_TAG);
  } catch (e) { bg = null; }
  if (!bg) {
    try {
      bg = cls("UIView").new();
      bg.setTag_(BG_TAG);
      bg.setAutoresizingMask_(18); // flexible width + height
      list.insertSubview_atIndex_(bg, 0);
    } catch (e) { bg = null; }
  }
  if (bg) {
    try {
      bg.setFrame_(list.bounds());
      bg.setHidden_(!bool("showBackground", false));
      const alpha = num("backgroundAlpha", 0.3);
      bg.setBackgroundColor_(cls("UIColor").colorWithWhite_alpha_(0, Math.max(0, Math.min(1, alpha))));
      bg.layer().setCornerRadius_(18);
    } catch (e) {}
  }

  // Page label.
  let label;
  try {
    label = list.viewWithTag_(LABEL_TAG);
  } catch (e) { label = null; }
  if (!label) {
    try {
      label = cls("UILabel").new();
      label.setTag_(LABEL_TAG);
      label.setTextAlignment_(1); // NSTextAlignmentCenter
      label.setNumberOfLines_(1);
      label.setAdjustsFontSizeToFitWidth_(true);
      label.setMinimumScaleFactor_(0.5);
      list.addSubview_(label);
    } catch (e) { label = null; }
  }
  if (label) {
    try {
      const show = bool("showLabel", true);
      label.setHidden_(!show);
      if (show) {
        const size = num("labelSize", 18);
        label.setFont_(cls("UIFont").boldSystemFontOfSize_(size));
        label.setTextColor_(cls("UIColor").labelColor());
        let text = String(pref("labelText") || "");
        if (text.includes("%d")) {
          const idx = pageIndexFor(list);
          text = text.replace("%d", idx ? String(idx) : "?");
        }
        label.setText_(text);
        label.sizeToFit();
        const bounds = list.bounds();
        const w = Math.max(60, label.frame()[2] + 20);
        const h = Math.max(30, label.frame()[3] + 10);
        const cx = bounds[0] + bounds[2] / 2 + num("labelX", 0);
        const cy = bounds[1] + bounds[3] / 2 + num("labelY", 40);
        label.setFrame_([cx - w / 2, cy - h / 2, w, h]);
      }
    } catch (e) {}
  }
}

function applyAll() {
  for (const list of views("SBIconListView")) {
    try { updateList(list); } catch (e) {}
  }
}

// Hook layoutSubviews so the label/background follow rotation, scrolling and page changes.
try {
  hook("SBIconListView", "layoutSubviews", (self, orig) => {
    orig();
    try { updateList(self); } catch (e) {}
  });
} catch (e) {
  log("atrai++: could not hook SBIconListView.layoutSubviews", e);
}

applyAll();
onPrefs(applyAll);
onSwitch(on => applyAll());
every(5, applyAll);

log("atrai++ loaded on", device.model, "iOS", device.system);
